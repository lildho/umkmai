"""User management endpoints (FR-03). Owner only (PRD section 3)."""

from fastapi import APIRouter, status

from app.core.deps import DbSession, OwnerUser
from app.schemas.auth import UserOut
from app.schemas.users import PasswordReset, UserCreate, UserUpdate
from app.services import users as user_service

router = APIRouter(prefix="/users", tags=["users"])


@router.get("", response_model=list[UserOut])
def list_users(db: DbSession, _: OwnerUser) -> list[UserOut]:
    """List accounts (FR-03). Owner only."""
    return [UserOut.model_validate(user) for user in user_service.list_users(db)]


@router.post("", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: DbSession, _: OwnerUser) -> UserOut:
    """Create an account (FR-03). Owner only."""
    user = user_service.create_user(db, payload)
    db.commit()
    return UserOut.model_validate(user)


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int, payload: UserUpdate, db: DbSession, owner: OwnerUser
) -> UserOut:
    """Rename or deactivate an account (FR-03). Owner only."""
    user = user_service.update_user(db, user_id, payload, owner)
    db.commit()
    return UserOut.model_validate(user)


@router.post("/{user_id}/reset-password", response_model=UserOut)
def reset_password(
    user_id: int, payload: PasswordReset, db: DbSession, _: OwnerUser
) -> UserOut:
    """Reset another account password (FR-03). Owner only."""
    user = user_service.reset_password(db, user_id, payload.new_password)
    db.commit()
    return UserOut.model_validate(user)
