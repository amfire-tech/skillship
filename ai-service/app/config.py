"""
File:    ai-service/app/config.py
Purpose: Typed settings loaded from env vars (pydantic-settings).
Owner:   Navanish
"""

from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_SERVICE_DIR = Path(__file__).resolve().parent.parent  # ai-service/
_REPO_ROOT = _SERVICE_DIR.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Gemini — the root .env names it GOOGLE_API_KEY; GEMINI_API_KEY still works.
    GEMINI_API_KEY: str = Field(validation_alias=AliasChoices("GOOGLE_API_KEY", "GEMINI_API_KEY"))

    # Model Configuration
    MODEL_NAME: str = "gemini-2.5-flash"
    # Comma-separated models tried in order when MODEL_NAME is overloaded,
    # rate-limited, retired or slow. The old single-value FALLBACK_MODEL_NAME
    # env var is still read. _SAFETY_NET models are always appended after these.
    FALLBACK_MODEL_NAMES: str = Field(
        default="gemini-3.5-flash-lite",
        validation_alias=AliasChoices("FALLBACK_MODEL_NAMES", "FALLBACK_MODEL_NAME"),
    )
    EMBEDDING_MODEL: str = "models/text-embedding-004"

    # Time limits. One Gemini call may take LLM_CALL_TIMEOUT_SECONDS before we
    # move to the next model; all calls in one request share
    # LLM_REQUEST_BUDGET_SECONDS. The budget must stay below Django's 45 s read
    # timeout so Django always gets our real error instead of timing out.
    LLM_CALL_TIMEOUT_SECONDS: float = 25.0
    LLM_REQUEST_BUDGET_SECONDS: float = 40.0

    # Service Configuration
    AI_SERVICE_INTERNAL_KEY: str
    ALLOWED_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:8000"]

    # Database
    PGVECTOR_URL: str

    # Logging
    LOG_LEVEL: str = "INFO"

    # Dev mock mode — set true when Gemini API is unavailable
    USE_MOCK_AI: bool = False

    # Root .env first, ai-service/.env second (later file wins on duplicate keys).
    # Missing files are skipped, so containers relying on real env vars are unaffected.
    model_config = SettingsConfigDict(
        env_file=(_REPO_ROOT / ".env", _SERVICE_DIR / ".env"),
        case_sensitive=True,
        extra="ignore",
    )

    def model_chain(self) -> list[str]:
        """MODEL_NAME, the configured fallbacks, then the safety net — deduplicated."""
        chain: list[str] = []
        for name in [self.MODEL_NAME, *self.FALLBACK_MODEL_NAMES.split(","), *_SAFETY_NET]:
            name = name.strip()
            if name and name not in chain:
                chain.append(name)
        return chain


# Always-on last resorts, picked from separate Gemini capacity pools and
# checked against this API key on 2026-11-27. "-latest" aliases are never
# retired, so the chain survives a model being switched off.
_SAFETY_NET = ("gemini-flash-lite-latest", "gemini-3.1-flash-lite")


# Global settings instance
settings = Settings()
