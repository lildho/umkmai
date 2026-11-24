"""Authorisation tests (FR-02, PRD section 10).

The definition of done requires proof that a cashier cannot reach owner-only
endpoints. Each case asserts the status code, so a route that silently loses its
dependency fails here.
"""

import pytest
from fastapi.testclient import TestClient

from tests.conftest import CASHIER_PASSWORD, make_product

# Endpoints the PRD restricts to the owner, as (method, path, json body).
OWNER_ONLY = [
    ("post", "/api/categories", {"name": "Kategori Baru"}),
    ("put", "/api/categories/1", {"name": "Ganti Nama"}),
    ("delete", "/api/categories/1", None),
    ("post", "/api/products", {"sku": "X-1", "name": "Produk", "price": 1000, "cost": 500}),
    ("put", "/api/products/1", {"price": 2000}),
    ("post", "/api/stock/in", {"product_id": 1, "qty": 5}),
    ("post", "/api/stock/adjust", {"product_id": 1, "counted_qty": 3, "reason": "opname"}),
    ("get", "/api/reports/sales", None),
    ("get", "/api/dashboard", None),
    ("get", "/api/users", None),
    ("post", "/api/users", {"name": "Baru", "email": "b@example.com", "password": "secret-123"}),
    ("put", "/api/users/1", {"name": "Ganti"}),
    ("post", "/api/users/1/reset-password", {"new_password": "secret-12345"}),
]


@pytest.mark.parametrize(("method", "path", "body"), OWNER_ONLY)
def test_cashier_is_forbidden_on_owner_endpoints(
    cashier_client: TestClient, method: str, path: str, body: dict | None
) -> None:
    """A signed-in cashier gets 403 on every owner-only endpoint."""
    response = getattr(cashier_client, method)(path, json=body) if body else getattr(
        cashier_client, method
    )(path)
    assert response.status_code == 403, f"{method.upper()} {path} returned {response.status_code}"


@pytest.mark.parametrize(("method", "path", "body"), OWNER_ONLY)
def test_anonymous_is_unauthorised_on_owner_endpoints(
    client: TestClient, method: str, path: str, body: dict | None
) -> None:
    """Without a session cookie the same endpoints answer 401, not 403."""
    response = getattr(client, method)(path, json=body) if body else getattr(client, method)(path)
    assert response.status_code == 401, f"{method.upper()} {path} returned {response.status_code}"


def test_cashier_may_read_products_and_stock(cashier_client: TestClient, db) -> None:
    """A cashier can read the catalogue and stock history (PRD section 3)."""
    make_product(db, sku="READ-1", name="Produk Baca")
    assert cashier_client.get("/api/products").status_code == 200
    assert cashier_client.get("/api/categories").status_code == 200
    assert cashier_client.get("/api/stock/movements").status_code == 200


def test_owner_may_reach_owner_endpoints(owner_client: TestClient) -> None:
    """The same endpoints answer successfully for the owner."""
    assert owner_client.get("/api/dashboard").status_code == 200
    assert owner_client.get("/api/reports/sales").status_code == 200
    assert owner_client.get("/api/users").status_code == 200


def test_deactivated_user_session_stops_working(client: TestClient, db, cashier) -> None:
    """Deactivating an account invalidates its existing session immediately.

    Otherwise a dismissed cashier would keep access until the token expired.
    """
    response = client.post(
        "/api/auth/login", json={"email": cashier.email, "password": CASHIER_PASSWORD}
    )
    assert response.status_code == 200
    assert client.get("/api/auth/me").status_code == 200

    cashier.is_active = False
    db.commit()

    assert client.get("/api/auth/me").status_code == 401


def test_login_rejects_wrong_password(client: TestClient, owner) -> None:
    """A wrong password gets 401 and sets no cookie."""
    response = client.post(
        "/api/auth/login", json={"email": owner.email, "password": "not-the-password"}
    )
    assert response.status_code == 401
    assert "umkm_session" not in response.cookies


def test_login_rejects_inactive_account(client: TestClient, db, cashier) -> None:
    """A deactivated account cannot sign in at all (FR-03)."""
    cashier.is_active = False
    db.commit()
    response = client.post(
        "/api/auth/login", json={"email": cashier.email, "password": CASHIER_PASSWORD}
    )
    assert response.status_code == 401


def test_session_cookie_is_httponly(client: TestClient, owner) -> None:
    """The session cookie is httpOnly and SameSite=lax (NFR-01)."""
    from tests.conftest import OWNER_PASSWORD

    response = client.post(
        "/api/auth/login", json={"email": owner.email, "password": OWNER_PASSWORD}
    )
    assert response.status_code == 200
    set_cookie = response.headers["set-cookie"].lower()
    assert "httponly" in set_cookie
    assert "samesite=lax" in set_cookie


def test_password_hash_is_never_returned(owner_client: TestClient) -> None:
    """No user endpoint leaks the password hash."""
    body = owner_client.get("/api/users").json()
    assert body
    for row in body:
        assert "password_hash" not in row
        assert "password" not in row


def test_cashier_cannot_void_a_sale(cashier_client: TestClient, db, cashier) -> None:
    """Voiding is owner-only (FR-16), even for the cashier who made the sale."""
    product = make_product(db, sku="VOID-1", stock=5)
    created = cashier_client.post(
        "/api/sales",
        json={"items": [{"product_id": product.id, "qty": 1}], "payment_method": "cash"},
    )
    assert created.status_code == 201, created.text
    sale_id = created.json()["id"]

    response = cashier_client.post(f"/api/sales/{sale_id}/void", json={"reason": "salah input"})
    assert response.status_code == 403
