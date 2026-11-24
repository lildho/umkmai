"""Authentication and user management rules (FR-01, FR-03)."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models import User, UserRole
from app.schemas.users import UserCreate, UserUpdate
from app.services.errors import ConflictError, NotFoundError, ValidationError


def authenticate(db: Session, email: str, password: str) -> User | None:
    """Return the user for valid credentials, or None.

    One None for every failure, so a caller cannot tell an unknown email from a
    wrong password or a deactivated account. The hash is verified even when the
    email is unknown, to keep the response time from revealing which it was.
    """
    user = db.scalar(select(User).where(User.email == email.strip().lower()))
    if user is None:
        # Compare against a throwaway hash so the work done is the same either way.
        verify_password(password, hash_password("timing-equaliser"))
        return None
    if not verify_password(password, user.password_hash):
        return None
    if not user.is_active:
        return None
    return user


def list_users(db: Session) -> list[User]:
    """Return every account, owners first then by name."""
    return list(db.scalars(select(User).order_by(User.role, User.name)))


def create_user(db: Session, payload: UserCreate) -> User:
    """Create an account (FR-03)."""
    email = payload.email.strip().lower()
    existing = db.scalar(select(User).where(User.email == email))
    if existing is not None:
        raise ConflictError(f"Email {email} sudah terdaftar.")

    user = User(
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=True,
    )
    db.add(user)
    db.flush()
    return user


def get_user(db: Session, user_id: int) -> User:
    """Fetch one account or raise NotFoundError."""
    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError("Pengguna tidak ditemukan.")
    return user


def update_user(db: Session, user_id: int, payload: UserUpdate, acting_user: User) -> User:
    """Rename or deactivate an account (FR-03).

    An owner cannot deactivate their own account, which would otherwise be a way
    to lock every owner out of the system.
    """
    user = get_user(db, user_id)
    data = payload.model_dump(exclude_unset=True)

    if data.get("is_active") is False and user.id == acting_user.id:
        raise ValidationError("Anda tidak dapat menonaktifkan akun Anda sendiri.")
    if data.get("name") is not None:
        data["name"] = data["name"].strip()

    for field, value in data.items():
        setattr(user, field, value)
    db.flush()
    return user


def reset_password(db: Session, user_id: int, new_password: str) -> User:
    """Set a new password for another account (FR-03)."""
    user = get_user(db, user_id)
    user.password_hash = hash_password(new_password)
    db.flush()
    return user


def change_own_password(db: Session, user: User, current_password: str, new_password: str) -> User:
    """Change the password of the signed-in user (screen 12)."""
    if not verify_password(current_password, user.password_hash):
        raise ValidationError("Password saat ini tidak sesuai.")
    user.password_hash = hash_password(new_password)
    db.flush()
    return user


def count_active_owners(db: Session) -> int:
    """How many active owner accounts exist. Used by the seed script."""
    return len(
        list(
            db.scalars(
                select(User).where(User.role == UserRole.OWNER, User.is_active.is_(True))
            )
        )
    )
