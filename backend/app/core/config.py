"""Application configuration, loaded from environment variables only."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings. No secret has a usable default value."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_name: str = "UMKM Kuliner API"
    app_env: str = "development"
    api_prefix: str = "/api"

    # Database (application role: read/write)
    database_url: str = "postgresql+psycopg://umkm:umkm@localhost:5432/umkm"

    # Database (AI role: SELECT-only on whitelisted views). Created in phase 4.
    ai_database_url: str | None = None

    # LLM provider. Never hardcode a model or key in source.
    llm_provider: str | None = None
    llm_model: str | None = None
    llm_api_key: str | None = None

    # Auth
    session_secret: str = "change-me-in-env"
    session_cookie_name: str = "umkm_session"

    cors_origins: str = "http://localhost:3000"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
