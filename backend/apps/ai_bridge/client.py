"""
File:    backend/apps/ai_bridge/client.py
Purpose: Synchronous httpx client — the only place in Django that calls the AI service.
Owner:   Navanish

Design rules:
  - Every request carries X-Internal-Key so the AI service rejects direct browser calls.
  - Every request also carries X-Request-ID, so one id ties the Django and
    ai-service log lines (and the AiJob row) for a call together.
  - Connect errors and bare 5xx (service restarting, proxy hiccup) are retried with
    back-off (1 s, 2 s), only while the call is young. NOT retried: 4xx (bad payload),
    read timeouts (the LLM call is already running), and structured ai-service errors
    (it already walked its whole model chain — resending only burns the time budget).
  - Every failure raises AiServiceUnavailable/AiServiceError carrying status_code,
    error_code, detail, attempts and request_id from the ai-service, so callers and
    logs see the real cause. httpx never leaks to callers.
  - Thread-safety: httpx.Client is thread-safe. The module-level singleton is safe to
    share across gunicorn threads — each pre-fork worker process gets its own copy.
"""

from __future__ import annotations

import logging
import time
from typing import Any

import httpx
from django.conf import settings

from apps.common.request_id import current_request_id

logger = logging.getLogger(__name__)

# Read budget must stay under gunicorn's --timeout 60 and nginx's
# proxy_read_timeout 60s, otherwise the worker is killed mid-call and the
# browser gets a bare 502 instead of our 503 JSON.
_TIMEOUT = httpx.Timeout(connect=5.0, read=45.0, write=10.0, pool=5.0)
_RETRYABLE_STATUS = frozenset({500, 502, 503, 504})
_MAX_RETRIES = 3
_BACKOFF_SECONDS = (1.0, 2.0, 4.0)  # delay before attempt 2, 3, 4
# Never start a retry this late into a call — keeps the total under gunicorn's 60 s.
_RETRY_WINDOW_SECONDS = 10.0


class AiBridgeError(Exception):
    """Base for AI-call failures. Carries what the ai-service said went wrong."""

    def __init__(
        self,
        message: str,
        *,
        status_code: int | None = None,
        error_code: str = "",
        detail: str = "",
        attempts: list[str] | None = None,
        request_id: str = "",
    ) -> None:
        self.status_code = status_code
        self.error_code = error_code
        self.detail = detail
        self.attempts = attempts or []
        self.request_id = request_id
        super().__init__(message)

    def describe(self) -> str:
        """Everything known about the failure on one line — for logs and AiJob.error."""
        parts = [str(self)]
        if self.attempts:
            parts.append("models tried: " + "; ".join(self.attempts))
        if self.request_id:
            parts.append(f"rid={self.request_id}")
        return " | ".join(parts)


class AiServiceUnavailable(AiBridgeError):
    """AI service is unreachable, timed out, or every model it tried was down."""


class AiServiceError(AiBridgeError):
    """AI service rejected the call (4xx) or answered with something unusable."""


def _error_fields(r: httpx.Response) -> dict[str, Any]:
    """Pull {error_code, detail, attempts, request_id} out of an ai-service error."""
    fields: dict[str, Any] = {
        "status_code": r.status_code,
        "request_id": r.headers.get("X-Request-ID", ""),
        "error_code": "",
        "detail": r.text[:500],
        "attempts": [],
    }
    try:
        body = r.json()
    except ValueError:
        return fields
    if isinstance(body, dict):
        detail = body.get("detail", "")
        fields["detail"] = (detail if isinstance(detail, str) else str(detail))[:500]
        fields["error_code"] = str(body.get("error_code") or "")
        fields["attempts"] = [str(a) for a in (body.get("attempts") or [])][:10]
        fields["request_id"] = str(body.get("request_id") or fields["request_id"])
    return fields


class AiClient:
    """Thin, synchronous wrapper around the FastAPI ai-service."""

    def __init__(self) -> None:
        # Note: Content-Type is set per-request by httpx (`json=` → JSON,
        # `files=` → multipart). Do not set it at client level.
        self._http = httpx.Client(
            base_url=settings.AI_SERVICE_URL,
            headers={"X-Internal-Key": settings.AI_SERVICE_INTERNAL_KEY},
            timeout=_TIMEOUT,
        )

    # ── Plan 01 endpoints only ────────────────────────────────────────────────

    def career_ask(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/career/ask", payload)

    def college_finder(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/career/college-finder", payload)

    def career_roadmap(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/career/roadmap", payload)

    def career_recommendations(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/career/recommendations", payload)

    def career_roadmap_detail(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/career/roadmap-detail", payload)

    def career_checklist(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/career/checklist", payload)

    def generate_questions(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/quiz/generate", payload)

    def generate_from_pdf(
        self,
        *,
        pdf_bytes: bytes,
        filename: str,
        form_fields: dict[str, Any],
    ) -> dict[str, Any]:
        """Multipart upload — AI service parses PDF and returns generated questions.

        httpx serialises list-valued dict entries as repeated form parts, which
        is exactly how FastAPI's `Form()` expects `list[QuestionType]` to arrive.
        """
        files = {"file": (filename, pdf_bytes, "application/pdf")}
        data: dict[str, Any] = {}
        for k, v in form_fields.items():
            if v is None:
                continue
            if isinstance(v, list):
                data[k] = [str(item) for item in v]
            else:
                data[k] = str(v)
        return self._post("/api/quiz/generate-from-pdf", body=None, files=files, data=data)

    def adaptive_next(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/quiz/adaptive-next", payload)

    def grade_short(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/quiz/grade-short", payload)

    def content_search(self, payload: dict[str, Any]) -> dict[str, Any]:
        return self._post("/api/content/search", payload)

    # ── Internal ──────────────────────────────────────────────────────────────

    def _post(
        self,
        path: str,
        body: dict[str, Any] | None = None,
        *,
        files: dict[str, tuple[str, bytes, str]] | None = None,
        data: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        """JSON post by default. If `files` is given, switch to multipart and skip JSON.

        Multipart uploads cannot reuse the client's default `Content-Type: application/json`
        header — httpx must set the boundary itself. We strip the header per-request.
        """
        is_multipart = files is not None
        headers = {"X-Request-ID": current_request_id()}
        t0 = time.monotonic()
        last_exc: Exception | None = None

        for attempt, backoff in enumerate(_BACKOFF_SECONDS, start=1):
            try:
                if is_multipart:
                    r = self._http.post(path, files=files, data=data or {}, headers=headers)
                else:
                    r = self._http.post(path, json=body, headers=headers)
            except httpx.ReadTimeout as exc:
                # The AI service has the request and is still generating.
                # Re-sending would rerun the whole LLM call and blow past the
                # gunicorn/nginx 60 s limit, so give up now with a clean 503.
                raise AiServiceUnavailable(
                    f"ai-service {path} sent no answer within {_TIMEOUT.read:.0f}s",
                    error_code="timeout",
                ) from exc
            except (httpx.TimeoutException, httpx.ConnectError) as exc:
                # Never reached the service (connect/pool/write) — safe to retry.
                last_exc = exc
                if self._may_retry(attempt, t0):
                    logger.warning(
                        "ai_bridge: %s unreachable (%s), retry %d/%d",
                        path, type(exc).__name__, attempt, _MAX_RETRIES,
                    )
                    time.sleep(backoff)
                    continue
                break

            if r.status_code < 400:
                try:
                    return r.json()
                except ValueError as exc:
                    raise AiServiceError(
                        f"ai-service {path} returned non-JSON ({r.status_code}): {r.text[:200]}",
                        status_code=r.status_code, error_code="bad_response",
                    ) from exc

            fields = _error_fields(r)
            message = (
                f"ai-service {path} -> {r.status_code}"
                f"{' ' + fields['error_code'] if fields['error_code'] else ''}: {fields['detail']}"
            )
            if r.status_code not in _RETRYABLE_STATUS:
                raise AiServiceError(message, **fields)
            # A structured error means the ai-service already handled it (walked
            # its model chain); only bare 5xx from a restart/proxy is worth a resend.
            if not fields["error_code"] and self._may_retry(attempt, t0):
                logger.warning("ai_bridge: %s, retry %d/%d", message, attempt, _MAX_RETRIES)
                time.sleep(backoff)
                continue
            raise AiServiceUnavailable(message, **fields)

        # Only connect/pool/write failures get here.
        raise AiServiceUnavailable(
            f"ai-service {path} unreachable ({settings.AI_SERVICE_URL}): "
            f"{type(last_exc).__name__}: {last_exc}",
            error_code="unreachable",
        )

    @staticmethod
    def _may_retry(attempt: int, t0: float) -> bool:
        return attempt < _MAX_RETRIES and time.monotonic() - t0 < _RETRY_WINDOW_SECONDS

    def close(self) -> None:
        self._http.close()


# One connection pool per Django worker process.
ai_client = AiClient()
