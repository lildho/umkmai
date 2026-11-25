"""AI assistant schemas (FR-20 to FR-25)."""

from datetime import date, datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class AskRequest(BaseModel):
    """A question from the owner (FR-20)."""

    question: str = Field(min_length=3, max_length=500)


class AskResponse(BaseModel):
    """The answer, with the SQL that produced it (FR-21).

    The SQL is shown to the user on purpose. PRD section 1 calls the assistant
    transparent, and an owner who can see the query can judge the answer.
    """

    log_id: int
    status: str
    intent: str
    answer: str
    sql: str | None
    columns: list[str]
    rows: list[dict[str, Any]]
    row_count: int
    chart: str
    repaired: bool
    notes: list[str]
    error: str | None
    latency_ms: int


class FeedbackRequest(BaseModel):
    """Whether an answer helped (FR-25, priority S)."""

    helpful: bool


class AiQueryLogOut(BaseModel):
    """One logged interaction (FR-24)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int | None
    question: str
    generated_sql: str | None
    status: str
    error_message: str | None
    row_count: int | None
    latency_ms: int | None
    feedback: bool | None
    created_at: datetime


class RestockItemOut(BaseModel):
    """One restock line (FR-23)."""

    product_id: int
    sku: str
    product_name: str
    unit: str
    stock: int
    min_stock: int
    sold_last_period: int
    avg_daily_sales: float
    days_of_cover: float | None
    suggested_purchase: int
    urgency: str
    reason: str


class RestockResponse(BaseModel):
    """The restock recommendation, with the inputs that produced it (FR-23).

    The numbers come from plain code. explanation is the only part the model
    writes, and it describes figures it was given rather than computing any.
    """

    generated_for: date
    lookback_days: int
    target_days: int
    total_items: int
    urgent_items: int
    items: list[RestockItemOut]
    explanation: str | None
