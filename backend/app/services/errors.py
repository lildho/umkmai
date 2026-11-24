"""Domain errors raised by the service layer.

The service layer does not import FastAPI. Route handlers translate these into
HTTP responses, which keeps the business rules testable without a web request.
"""


class DomainError(Exception):
    """Base class for a rule violation the caller can fix."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NotFoundError(DomainError):
    """The requested record does not exist."""


class ConflictError(DomainError):
    """The request clashes with existing data, for example a duplicate SKU."""


class ValidationError(DomainError):
    """The request is well formed but breaks a business rule."""


class InsufficientStockError(ValidationError):
    """A sale was rejected because stock is too low (FR-14)."""

    def __init__(self, product_name: str, requested: int, available: int) -> None:
        super().__init__(
            f"Stok {product_name} tidak mencukupi. "
            f"Diminta {requested}, tersedia {available}."
        )
        self.product_name = product_name
        self.requested = requested
        self.available = available
