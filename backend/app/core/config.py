"""Application configuration, loaded from environment variables."""

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _ensure_psycopg_driver(url: str) -> str:
    """Normalize managed-Postgres URLs (postgresql:// or postgres://) to psycopg v3."""
    if not url:
        return url
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


class Settings(BaseSettings):
    """Runtime settings. Values come from the environment or a local .env file."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "UMKM Kuliner API"
    app_env: str = "development"
    debug: bool = False

    # Database
    database_url: str = "postgresql+psycopg://umkm:umkm@localhost:5432/umkm"

    # AI read-only database role (used from phase 4 onwards)
    ai_database_url: str = ""

    # LLM provider. Never hardcode these; they always come from the environment.
    # The base URL is what actually selects the provider, since Groq and most
    # others serve an OpenAI-compatible API. llm_provider only names it in logs.
    llm_provider: str = ""
    llm_model: str = ""
    llm_api_key: str = ""
    llm_base_url: str = ""
    # Short ceiling for one assistant call, so a slow provider cannot hold a
    # request open. PRD NFR-04 reports median and worst-case latency.
    llm_timeout_seconds: float = 30.0

    # Auth
    secret_key: str = "change-me-in-env"
    access_token_expire_minutes: int = 720

    # Business timezone. Timestamps are stored as UTC, but "today" on the
    # dashboard and in reports has to mean today for the shop, not today in UTC.
    # Without this a sale at 21.00 Jakarta would be counted on the next day.
    business_timezone: str = "Asia/Jakarta"

    # CORS (comma-separated origins allowed for production + preview deployments)
    frontend_origin: str = "http://localhost:3000"

    @field_validator("database_url", "ai_database_url", mode="before")
    @classmethod
    def _normalize_db_urls(cls, value: str) -> str:
        return _ensure_psycopg_driver(value) if isinstance(value, str) else value

    @property
    def allowed_origins(self) -> list[str]:
        origins = [
            origin.strip().rstrip("/")
            for origin in self.frontend_origin.split(",")
            if origin.strip()
        ]
        return origins or ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
