"""
File:    ai-service/app/utils/llm.py
Purpose: Single entry point for Gemini generate_content. Walks the model chain
         (MODEL_NAME, then each fallback) until one answers, inside the
         request's time budget, and logs why every model that failed did so.
Owner:   Navanish

Why a chain and not one fallback: Gemini overload ("503 high demand") is per
model and comes and goes; models also get retired (404) without notice. Models
from different families sit in different capacity pools, so one of them is
almost always up.
"""

from __future__ import annotations

import asyncio
import logging
import time

import httpx
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.config import settings
from app.utils.context import remaining_budget

logger = logging.getLogger(__name__)

# Gemini status codes that mean "this model can't serve you right now" — the
# request itself is fine, so the next model in the chain can answer it.
#   404 NOT_FOUND           — model retired or misspelled in config
#   429 RESOURCE_EXHAUSTED  — quota / rate limit
#   500 INTERNAL, 503 UNAVAILABLE ("high demand"), 504 DEADLINE_EXCEEDED
# Anything else (400 bad prompt, 401/403 bad API key) is raised immediately:
# another model would fail the same way.
_FALLBACK_CODES = frozenset({404, 429, 500, 503, 504})

# A model that just failed is tried last for this long, so we don't spend a
# doomed request on it before every fallback call.
_COOLDOWN_SECONDS = {404: 3600.0, 429: 60.0}
_DEFAULT_COOLDOWN_SECONDS = 30.0
_cooldown_until: dict[str, float] = {}

# Don't start a call that has less than this left in the request budget.
_MIN_CALL_SECONDS = 3.0


class LLMUnavailable(Exception):
    """Every model in the chain failed, or the request's time budget ran out."""

    def __init__(self, attempts: list[str]):
        self.attempts = attempts
        super().__init__("All Gemini models failed — " + "; ".join(attempts))


def _short(text: object, limit: int = 160) -> str:
    s = " ".join(str(text or "").split())
    return s if len(s) <= limit else s[: limit - 1] + "…"


async def generate_content(
    client: genai.Client,
    *,
    contents,
    config: types.GenerateContentConfig | None = None,
) -> types.GenerateContentResponse:
    chain = settings.model_chain()
    now = time.monotonic()
    # Cooling models go last rather than being dropped — if every model is
    # struggling we still try them all before giving up.
    ordered = sorted(chain, key=lambda m: _cooldown_until.get(m, 0.0) > now)

    attempts: list[str] = []
    for model in ordered:
        remaining = remaining_budget()
        if remaining is not None and remaining < _MIN_CALL_SECONDS:
            attempts.append(f"{model}: skipped, request time budget used up")
            break
        timeout = settings.LLM_CALL_TIMEOUT_SECONDS
        if remaining is not None:
            timeout = min(timeout, remaining)

        t0 = time.perf_counter()
        try:
            response = await asyncio.wait_for(
                client.aio.models.generate_content(model=model, contents=contents, config=config),
                timeout=timeout,
            )
        except TimeoutError:
            reason, cooldown = f"no answer within {timeout:.0f}s", _DEFAULT_COOLDOWN_SECONDS
        except genai_errors.APIError as exc:
            if exc.code not in _FALLBACK_CODES:
                logger.error(
                    "Gemini %s rejected the request — %s %s: %s",
                    model, exc.code, exc.status, _short(exc.message, 300),
                )
                raise
            reason = f"{exc.code} {exc.status}: {_short(exc.message)}"
            cooldown = _COOLDOWN_SECONDS.get(exc.code, _DEFAULT_COOLDOWN_SECONDS)
            if exc.code == 404:
                logger.error(
                    "Gemini model %s does not exist for this API key — fix MODEL_NAME / "
                    "FALLBACK_MODEL_NAMES in the env file", model,
                )
        except (httpx.HTTPError, OSError) as exc:
            reason = f"network error {type(exc).__name__}: {_short(exc)}"
            cooldown = _DEFAULT_COOLDOWN_SECONDS
        else:
            elapsed = time.perf_counter() - t0
            if model != chain[0]:
                logger.info("Gemini %s (fallback) answered in %.1fs", model, elapsed)
            else:
                logger.info("Gemini %s answered in %.1fs", model, elapsed)
            return response

        elapsed = time.perf_counter() - t0
        _cooldown_until[model] = time.monotonic() + cooldown
        attempts.append(f"{model}: {reason} ({elapsed:.1f}s)")
        logger.warning("Gemini %s failed — %s (%.1fs); trying next model", model, reason, elapsed)

    error = LLMUnavailable(attempts)
    logger.error("%s", error)
    raise error
