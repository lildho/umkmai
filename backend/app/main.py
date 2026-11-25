"""FastAPI application entry point."""

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import ai, auth, catalog, health, reports, sales, stock, users
from app.api.errors import register_error_handlers
from app.core.config import get_settings

API_PREFIX = "/api"


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    settings = get_settings()
    app = FastAPI(title=settings.app_name, version="0.2.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_origin],
        # Required so the browser sends the httpOnly session cookie.
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_error_handlers(app)

    # /health stays unprefixed so container checks and the README keep working.
    app.include_router(health.router)

    api = APIRouter(prefix=API_PREFIX)
    api.include_router(auth.router)
    api.include_router(catalog.router)
    api.include_router(stock.router)
    api.include_router(sales.router)
    api.include_router(reports.router)
    api.include_router(users.router)
    api.include_router(ai.router)
    app.include_router(api)

    return app


app = create_app()
