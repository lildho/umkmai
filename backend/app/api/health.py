"""Health check endpoint."""

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.db import get_db

router = APIRouter(tags=["health"])


@router.get("/health")
def health(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict[str, str]:
    """Report service and database status. Never exposes secrets."""
    try:
        db.execute(text("SELECT 1"))
        database = "ok"
    except Exception:  # noqa: BLE001 - report degraded state instead of a 500
        database = "unavailable"

    return {
        "status": "ok" if database == "ok" else "degraded",
        "app": settings.app_name,
        "env": settings.app_env,
        "database": database,
    }
