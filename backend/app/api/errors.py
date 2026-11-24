"""Translate domain errors into HTTP responses.

Keeping this in one place means route handlers do not repeat try/except blocks,
and the service layer stays free of HTTP concerns.
"""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.services.errors import (
    ConflictError,
    DomainError,
    NotFoundError,
    ValidationError,
)

_STATUS_BY_ERROR = {
    NotFoundError: status.HTTP_404_NOT_FOUND,
    ConflictError: status.HTTP_409_CONFLICT,
    ValidationError: status.HTTP_422_UNPROCESSABLE_ENTITY,
}


def register_error_handlers(app: FastAPI) -> None:
    """Install the domain error handler on an application."""

    @app.exception_handler(DomainError)
    async def _handle_domain_error(_: Request, exc: DomainError) -> JSONResponse:
        # Subclasses are checked before their bases, so InsufficientStockError
        # resolves through ValidationError rather than the DomainError default.
        for error_type, code in _STATUS_BY_ERROR.items():
            if isinstance(exc, error_type):
                return JSONResponse(status_code=code, content={"detail": exc.message})
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST, content={"detail": exc.message}
        )
