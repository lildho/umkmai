"""Health endpoint tests. These run without a live database."""

from fastapi.testclient import TestClient


def test_health_returns_payload(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200

    body = response.json()
    assert body["status"] in {"ok", "degraded"}
    assert body["database"] in {"ok", "unavailable"}
    assert "app" in body


def test_health_available_under_api_prefix(client: TestClient) -> None:
    assert client.get("/api/health").status_code == 200


def test_health_does_not_leak_configuration(client: TestClient) -> None:
    body = client.get("/health").json()
    for key in ("database_url", "llm_api_key", "session_secret"):
        assert key not in body
