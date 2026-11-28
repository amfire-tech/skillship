"""
File:    ai-service/tests/test_llm_fallback.py
Purpose: Gemini model chain — fallback on overload/quota/retired/slow models, time
         budget, and the JSON error shape Django relies on to log the real cause.
Owner:   Navanish
"""

from __future__ import annotations

import asyncio

import pytest
from fastapi.testclient import TestClient
from google.genai import errors as genai_errors

from app import config as config_mod
from app.config import settings
from app.utils import context, llm

PRIMARY = "primary-model"
FALLBACK = "fallback-model"


def _api_error(code: int) -> genai_errors.APIError:
    return genai_errors.APIError(code, {"error": {"code": code, "message": "boom", "status": "X"}})


class _Models:
    def __init__(self, behaviour: dict[str, object]):
        self.behaviour = behaviour
        self.calls: list[str] = []

    async def generate_content(self, *, model, contents, config):
        self.calls.append(model)
        action = self.behaviour.get(model)
        if isinstance(action, int):
            raise _api_error(action)
        if action == "hang":
            await asyncio.sleep(10)
        return f"served-by-{model}"


class _Client:
    def __init__(self, behaviour: dict[str, object]):
        self.aio = type("Aio", (), {})()
        self.aio.models = _Models(behaviour)


@pytest.fixture(autouse=True)
def _chain(monkeypatch):
    monkeypatch.setattr(settings, "MODEL_NAME", PRIMARY)
    monkeypatch.setattr(settings, "FALLBACK_MODEL_NAMES", FALLBACK)
    monkeypatch.setattr(config_mod, "_SAFETY_NET", ())
    llm._cooldown_until.clear()
    yield
    llm._cooldown_until.clear()


def _run(client, budget: float | None = None):
    async def go():
        if budget is not None:
            context.start_budget(budget)
        return await llm.generate_content(client, contents="hi")
    return asyncio.run(go())


@pytest.mark.parametrize("code", [404, 429, 500, 503, 504])
def test_unavailable_primary_falls_back(code):
    client = _Client({PRIMARY: code})
    assert _run(client) == f"served-by-{FALLBACK}"
    assert client.aio.models.calls == [PRIMARY, FALLBACK]


def test_slow_primary_times_out_and_falls_back(monkeypatch):
    monkeypatch.setattr(settings, "LLM_CALL_TIMEOUT_SECONDS", 0.05)
    client = _Client({PRIMARY: "hang"})
    assert _run(client) == f"served-by-{FALLBACK}"


def test_cooling_primary_is_tried_last():
    _run(_Client({PRIMARY: 503}))
    client = _Client({})
    assert _run(client) == f"served-by-{FALLBACK}"
    assert client.aio.models.calls == [FALLBACK]


def test_client_error_is_not_masked_by_fallback():
    client = _Client({PRIMARY: 400})
    with pytest.raises(genai_errors.APIError):
        _run(client)
    assert client.aio.models.calls == [PRIMARY]


def test_all_models_down_reports_every_reason():
    client = _Client({PRIMARY: 503, FALLBACK: 429})
    with pytest.raises(llm.LLMUnavailable) as info:
        _run(client)
    assert [a.split(":")[0] for a in info.value.attempts] == [PRIMARY, FALLBACK]
    assert "503" in info.value.attempts[0] and "429" in info.value.attempts[1]


def test_exhausted_budget_stops_the_chain():
    client = _Client({})
    with pytest.raises(llm.LLMUnavailable) as info:
        _run(client, budget=1.0)  # below _MIN_CALL_SECONDS
    assert client.aio.models.calls == []
    assert "budget" in info.value.attempts[0]


def test_model_chain_dedupes_and_appends_safety_net(monkeypatch):
    monkeypatch.setattr(config_mod, "_SAFETY_NET", ("net-a", PRIMARY))
    monkeypatch.setattr(settings, "FALLBACK_MODEL_NAMES", f" {FALLBACK}, ,{PRIMARY}")
    assert settings.model_chain() == [PRIMARY, FALLBACK, "net-a"]


def test_llm_unavailable_returns_structured_503(monkeypatch):
    from app.main import app
    from app.engines import question_gen

    async def down(**_kw):
        raise llm.LLMUnavailable(["m1: 503 UNAVAILABLE (1.0s)"])

    from app.deps import get_gemini

    monkeypatch.setattr(question_gen, "generate", down)
    monkeypatch.setitem(app.dependency_overrides, get_gemini, lambda: None)
    res = TestClient(app).post(
        "/api/quiz/generate",
        json={"topic": "x", "grade": "8"},
        headers={"X-Internal-Key": settings.AI_SERVICE_INTERNAL_KEY, "X-Request-ID": "rid123"},
    )
    assert res.status_code == 503
    body = res.json()
    assert body["error_code"] == "llm_unavailable"
    assert body["request_id"] == "rid123"
    assert body["attempts"] == ["m1: 503 UNAVAILABLE (1.0s)"]
    assert res.headers["X-Request-ID"] == "rid123"
