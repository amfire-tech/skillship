"""
File:    ai-service/app/utils/context.py
Purpose: Per-request context — request id (shared with Django via X-Request-ID)
         and the LLM time budget — plus the log format that stamps every line
         with the request id so one failure can be traced across services.
Owner:   Navanish
"""

from __future__ import annotations

import contextvars
import logging
import re
import time
import uuid

request_id_var: contextvars.ContextVar[str] = contextvars.ContextVar("request_id", default="-")
_deadline_var: contextvars.ContextVar[float | None] = contextvars.ContextVar("llm_deadline", default=None)

# Ids arrive from another service — keep them short and log-safe.
_SAFE_ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


def resolve_request_id(incoming: str | None) -> str:
    if incoming and _SAFE_ID.match(incoming):
        return incoming
    return uuid.uuid4().hex[:12]


def start_budget(seconds: float) -> None:
    """Every LLM call made while handling this request shares one deadline."""
    _deadline_var.set(time.monotonic() + seconds)


def remaining_budget() -> float | None:
    """Seconds left for LLM calls in this request; None outside a request."""
    deadline = _deadline_var.get()
    return None if deadline is None else deadline - time.monotonic()


class RequestIdFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = request_id_var.get()
        return True


def configure_logging(level: str) -> None:
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter(
        "%(asctime)s %(levelname)s [rid=%(request_id)s] %(name)s %(message)s",
    ))
    handler.addFilter(RequestIdFilter())
    root = logging.getLogger()
    root.handlers[:] = [handler]
    root.setLevel(level)
