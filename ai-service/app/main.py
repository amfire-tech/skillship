"""
File:    ai-service/app/main.py
Purpose: FastAPI app entrypoint — mounts routers, adds middleware, health check.
Owner:   Navanish
"""

import asyncio
import logging
import os
import time
from contextlib import asynccontextmanager

import psycopg
from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from google import genai
from google.genai import errors as genai_errors
from pgvector.psycopg import register_vector_async
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import settings
from app.routers import career, quiz, content
from app.utils.context import configure_logging, request_id_var, resolve_request_id, start_budget
from app.utils.llm import LLMUnavailable

configure_logging(settings.LOG_LEVEL)
logger = logging.getLogger(__name__)


# ── Sentry (silent unless SENTRY_DSN_AI_SERVICE is set) ──────────────────────
# Init BEFORE the FastAPI app is built so the Sentry middleware catches every
# request, including the startup path. Errors-only by default; toggle traces
# via SENTRY_TRACES_SAMPLE_RATE if you want performance traces (costs Sentry
# quota — leave at 0.05 for a single-school production deployment).
_sentry_dsn = os.environ.get("SENTRY_DSN_AI_SERVICE", "").strip()
if _sentry_dsn:
    import sentry_sdk
    sentry_sdk.init(
        dsn=_sentry_dsn,
        traces_sample_rate=float(os.environ.get("SENTRY_TRACES_SAMPLE_RATE", "0.05")),
        profiles_sample_rate=0.0,
        send_default_pii=False,
        environment=os.environ.get("SENTRY_ENVIRONMENT", "production"),
        release=os.environ.get("SENTRY_RELEASE") or None,
    )
    logger.info("Sentry initialised for ai-service")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Gemini client (always required)
    app.state.gemini = genai.Client(api_key=settings.GEMINI_API_KEY)
    app.state.model_status = {}
    logger.info("Skillship AI Service starting — model chain: %s", " → ".join(settings.model_chain()))
    # Checked in the background so a slow Gemini never delays startup.
    check = None
    if not settings.USE_MOCK_AI:
        check = asyncio.create_task(_check_models(app))

    # DB connection (optional — routes that need it will 503 if unavailable)
    try:
        conn = await psycopg.AsyncConnection.connect(settings.PGVECTOR_URL)
        await register_vector_async(conn)
        app.state.db = conn
        logger.info("pgvector DB connection established")
    except Exception as e:
        app.state.db = None
        logger.warning(f"DB unavailable — RAG routes will return 503. Reason: {e}")

    yield

    if check is not None and not check.done():
        check.cancel()
    if app.state.db:
        await app.state.db.close()
    logger.info("Skillship AI Service shutting down")


async def _check_models(app: FastAPI) -> None:
    """Log loudly at startup if a configured model name doesn't exist (e.g. a
    non-Gemini MODEL_NAME copied from a template, or a retired model)."""
    for model in settings.model_chain():
        try:
            await asyncio.wait_for(app.state.gemini.aio.models.get(model=model), timeout=10)
            app.state.model_status[model] = "ok"
        except Exception as exc:  # noqa: BLE001 — any failure here is only reported
            app.state.model_status[model] = f"unavailable: {type(exc).__name__}"
            logger.error("Startup check: Gemini model %s is not usable — %s", model, exc)
    usable = [m for m, s in app.state.model_status.items() if s == "ok"]
    if not usable:
        logger.error("Startup check: NO configured Gemini model is usable — every AI feature will fail")
    else:
        logger.info("Startup check: usable models %s", ", ".join(usable))


app = FastAPI(
    title="Skillship AI Service",
    description="Separate Python service that owns all LLM + agent calls",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*", "X-Internal-Key"],
)


@app.middleware("http")
async def verify_internal_key_middleware(request, call_next):
    if request.url.path in ["/healthz", "/docs", "/openapi.json", "/redoc", "/"]:
        return await call_next(request)
    x_internal_key = request.headers.get("X-Internal-Key")
    if not x_internal_key or x_internal_key != settings.AI_SERVICE_INTERNAL_KEY:
        return JSONResponse(
            status_code=status.HTTP_403_FORBIDDEN,
            content={"detail": "Invalid or missing X-Internal-Key header"},
        )
    return await call_next(request)


# Registered after the key check, so it runs first (outermost) and every
# request — rejected ones included — gets an id and an access log line.
@app.middleware("http")
async def request_context_middleware(request: Request, call_next):
    rid = resolve_request_id(request.headers.get("X-Request-ID"))
    request_id_var.set(rid)
    request.state.request_id = rid
    start_budget(settings.LLM_REQUEST_BUDGET_SECONDS)
    t0 = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Request-ID"] = rid
    if request.url.path != "/healthz":
        level = (
            logging.ERROR if response.status_code >= 500
            else logging.WARNING if response.status_code >= 400
            else logging.INFO
        )
        logger.log(
            level, "%s %s -> %s in %.0fms",
            request.method, request.url.path, response.status_code,
            (time.perf_counter() - t0) * 1000,
        )
    return response


# ── Error responses ──────────────────────────────────────────────────────────
# Every error leaves as JSON {detail, error_code, request_id}, and the reason
# is logged here once, so Django and the logs always carry the real cause.

def _rid(request: Request) -> str:
    return getattr(request.state, "request_id", None) or request_id_var.get()


def _error(request: Request, status_code: int, error_code: str, detail, **extra) -> JSONResponse:
    body = {"detail": detail, "error_code": error_code, "request_id": _rid(request), **extra}
    return JSONResponse(status_code=status_code, content=jsonable_encoder(body))


@app.exception_handler(LLMUnavailable)
async def _llm_unavailable(request: Request, exc: LLMUnavailable):
    # Already logged in detail by utils.llm.
    return _error(request, 503, "llm_unavailable",
                  "All AI models are busy or unavailable right now.", attempts=exc.attempts)


@app.exception_handler(genai_errors.APIError)
async def _gemini_rejected(request: Request, exc: genai_errors.APIError):
    logger.error("Gemini error on %s — %s %s: %s", request.url.path, exc.code, exc.status, exc.message)
    return _error(request, 502, "llm_rejected", f"Gemini {exc.code} {exc.status}: {exc.message}")


@app.exception_handler(StarletteHTTPException)
async def _http_error(request: Request, exc: StarletteHTTPException):
    log = logger.error if exc.status_code >= 500 else logger.warning
    log("%s %s failed — %s: %s", request.method, request.url.path, exc.status_code, exc.detail)
    return _error(request, exc.status_code, f"http_{exc.status_code}", exc.detail)


@app.exception_handler(RequestValidationError)
async def _validation_error(request: Request, exc: RequestValidationError):
    logger.warning("%s %s rejected payload — %s", request.method, request.url.path, exc.errors())
    return _error(request, 422, "validation_error", exc.errors())


@app.exception_handler(Exception)
async def _unhandled(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return _error(request, 500, "internal_error", f"Internal AI service error: {type(exc).__name__}: {exc}")


@app.get("/healthz", tags=["health"])
async def health_check():
    db = getattr(app.state, "db", None)
    return {
        "service": "Skillship AI",
        "status": "ok",
        "model": settings.MODEL_NAME,
        "model_chain": settings.model_chain(),
        "model_status": getattr(app.state, "model_status", {}),
        "db": "connected" if db else "unavailable",
    }


app.include_router(career.router, prefix="/api", tags=["career"])
app.include_router(quiz.router, prefix="/api", tags=["quiz"])
app.include_router(content.router, prefix="/api", tags=["content"])


@app.get("/", tags=["root"])
async def root():
    return {"service": "Skillship AI", "version": "1.0.0", "docs": "/docs"}
