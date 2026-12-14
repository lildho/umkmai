"""Login, logout and the current-session endpoint (FR-01)."""

from fastapi import APIRouter, HTTPException, Response, status

from app.core.config import get_settings
from app.core.deps import CurrentUser, DbSession
from app.core.security import SESSION_COOKIE_NAME, create_session_token
from app.schemas.auth import LoginRequest, UserOut
from app.schemas.users import PasswordChange
from app.services import users as user_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=UserOut)
def login(payload: LoginRequest, response: Response, db: DbSession) -> UserOut:
    """Sign in and set the session cookie (FR-01, NFR-01).

    The cookie is httpOnly so page scripts cannot read it, and SameSite=lax so
    it is not sent on cross-site requests.
    """
    user = user_service.authenticate(db, payload.email, payload.password)
    if user is None:
        # One message for every failure, so this does not reveal which emails exist.
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau password salah.",
        )

    settings = get_settings()
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=create_session_token(user.id, user.role),
        httponly=True,
        samesite="lax",
        # Secure cookies need HTTPS, which local development does not use.
        secure=settings.app_env == "production",
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )
    return UserOut.model_validate(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response) -> None:
    """Clear the session cookie (FR-01)."""
    settings = get_settings()
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        httponly=True,
        samesite="lax",
        secure=settings.app_env == "production",
        path="/",
    )


@router.get("/me", response_model=UserOut)
def me(user: CurrentUser) -> UserOut:
    """Return the signed-in user, for the frontend to render the right menu."""
    return UserOut.model_validate(user)


@router.post("/change-password", response_model=UserOut)
def change_password(payload: PasswordChange, user: CurrentUser, db: DbSession) -> UserOut:
    """Change your own password (screen 12). Available to every role."""
    updated = user_service.change_own_password(
        db, user, payload.current_password, payload.new_password
    )
    db.commit()
    return UserOut.model_validate(updated)
