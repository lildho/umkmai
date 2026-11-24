"""Password hashing and session tokens.

NFR-01: passwords are stored with a strong hash and the session travels in an
httpOnly cookie. Argon2id is the hash; it is the current password-hashing
competition winner and needs no separate salt handling.
"""

from datetime import UTC, datetime, timedelta
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.core.config import get_settings

_hasher = PasswordHasher()

ALGORITHM = "HS256"
SESSION_COOKIE_NAME = "umkm_session"


def hash_password(plain: str) -> str:
    """Return an Argon2id hash of a plaintext password."""
    return _hasher.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    """Check a plaintext password against a stored hash.

    Returns False rather than raising, so a malformed stored hash cannot be
    told apart from a wrong password by the caller.
    """
    try:
        return _hasher.verify(hashed, plain)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def create_session_token(user_id: int, role: str) -> str:
    """Create a signed session token for a user."""
    settings = get_settings()
    now = datetime.now(UTC)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=ALGORITHM)


def decode_session_token(token: str) -> dict[str, Any] | None:
    """Decode a session token, or return None if it is invalid or expired."""
    try:
        return jwt.decode(token, get_settings().secret_key, algorithms=[ALGORITHM])
    except jwt.PyJWTError:
        return None
