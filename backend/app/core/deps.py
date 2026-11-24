"""Shared FastAPI dependencies, including the server-side authorisation checks.

FR-02 and NFR-01: every protected endpoint declares one of these dependencies,
so authorisation is decided on the server. Hiding a button in the frontend is
not security.
"""

from typing import Annotated

from fastapi import Cookie, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.db import get_db
from app.core.security import SESSION_COOKIE_NAME, decode_session_token
from app.models import User, UserRole

CREDENTIALS_ERROR = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Sesi tidak valid atau sudah berakhir. Silakan masuk kembali.",
)
FORBIDDEN_ERROR = HTTPException(
    status_code=status.HTTP_403_FORBIDDEN,
    detail="Akun Anda tidak memiliki hak akses untuk tindakan ini.",
)


def get_current_user(
    db: Annotated[Session, Depends(get_db)],
    session_cookie: Annotated[str | None, Cookie(alias=SESSION_COOKIE_NAME)] = None,
) -> User:
    """Resolve the signed-in user from the session cookie.

    A user who was deactivated after signing in is rejected, so revoking access
    takes effect on the next request instead of when the token expires.
    """
    if not session_cookie:
        raise CREDENTIALS_ERROR

    payload = decode_session_token(session_cookie)
    if payload is None:
        raise CREDENTIALS_ERROR

    try:
        user_id = int(payload["sub"])
    except (KeyError, TypeError, ValueError) as exc:
        raise CREDENTIALS_ERROR from exc

    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise CREDENTIALS_ERROR
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_owner(user: CurrentUser) -> User:
    """Allow only the owner role (PRD section 3)."""
    if user.role != UserRole.OWNER:
        raise FORBIDDEN_ERROR
    return user


OwnerUser = Annotated[User, Depends(require_owner)]
DbSession = Annotated[Session, Depends(get_db)]
