"""Enumerations shared by the data model.

The values are the ones stored in the database, so they stay in English and
snake_case even though the user interface is in Indonesian.
"""

from enum import StrEnum


class UserRole(StrEnum):
    """Roles from PRD section 3."""

    OWNER = "owner"
    CASHIER = "cashier"


class MovementType(StrEnum):
    """Stock movement kinds from PRD section 6."""

    IN = "in"
    OUT = "out"
    ADJUST = "adjust"
    VOID_RETURN = "void_return"


class SaleStatus(StrEnum):
    """Sale lifecycle states from PRD section 6."""

    COMPLETED = "completed"
    VOIDED = "voided"


class PaymentMethod(StrEnum):
    """Payment labels only. There is no payment gateway (PRD section 2)."""

    CASH = "cash"
    QRIS_MANUAL = "qris_manual"
    TRANSFER_MANUAL = "transfer_manual"


class AiQueryStatus(StrEnum):
    """Outcome of an AI assistant interaction (PRD section 6)."""

    OK = "ok"
    BLOCKED = "blocked"
    ERROR = "error"
