"""Tests for the health endpoint."""

from fastapi.testclient import TestClient


def test_health_returns_ok(client: TestClient) -> None:
    """The endpoint answers 200 and reports the service as ok."""
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"


def test_health_reports_database_state(client: TestClient) -> None:
    """The endpoint always reports a database state, reachable or not."""
    body = client.get("/health").json()
    assert body["database"] in {"ok", "unavailable"}
