"""User management schemas (FR-03)."""

from pydantic import BaseModel, EmailStr, Field

from app.models import UserRole

# A short floor, not a policy. The PRD does not specify one, so this only stops
# trivially empty passwords.
MIN_PASSWORD_LENGTH = 8


class UserCreate(BaseModel):
    """Payload for the owner creating an account (FR-03)."""

    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=200)
    role: UserRole = UserRole.CASHIER


class UserUpdate(BaseModel):
    """Payload for renaming or deactivating an account (FR-03)."""

    name: str | None = Field(default=None, min_length=1, max_length=120)
    is_active: bool | None = None


class PasswordReset(BaseModel):
    """Payload for the owner resetting another account password (FR-03)."""

    new_password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=200)


class PasswordChange(BaseModel):
    """Payload for a user changing their own password (screen 12).

    The current password is required, so a stolen session alone cannot be used
    to lock the real owner out of their account.
    """

    current_password: str
    new_password: str = Field(min_length=MIN_PASSWORD_LENGTH, max_length=200)
