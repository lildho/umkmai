"""Shared pytest fixtures.

Tests run against a real PostgreSQL database rather than SQLite, because the
rules under test depend on Postgres behaviour: SELECT FOR UPDATE row locks,
pg_advisory_xact_lock for invoice numbering, and check constraints. SQLite
would silently pass tests that the real database would fail.

The test database is separate from the development one and its tables are
dropped and recreated once per session, so a test run never touches seed data.
"""

from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.db import Base, get_db
from app.core.security import hash_password
from app.main import create_app
from app.models import Category, Product, User, UserRole

TEST_DB_SUFFIX = "_test"


def _test_database_url() -> URL:
    """Derive the test database URL from the configured one."""
    url = make_url(get_settings().database_url)
    return url.set(database=f"{url.database}{TEST_DB_SUFFIX}")


def _ensure_test_database(url: URL) -> None:
    """Create the test database if it does not exist.

    CREATE DATABASE cannot run inside a transaction, so this connects to the
    default maintenance database with autocommit.
    """
    admin_url = url.set(database="postgres")
    admin_engine = create_engine(admin_url, isolation_level="AUTOCOMMIT")
    with admin_engine.connect() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM pg_database WHERE datname = :name"), {"name": url.database}
        ).scalar()
        if not exists:
            # The database name comes from our own settings, not from a request,
            # and CREATE DATABASE does not accept a bound parameter here.
            conn.execute(text(f'CREATE DATABASE "{url.database}"'))
    admin_engine.dispose()


@pytest.fixture(scope="session")
def engine():
    """A SQLAlchemy engine bound to a freshly built test database."""
    url = _test_database_url()
    _ensure_test_database(url)
    test_engine = create_engine(url, pool_pre_ping=True, future=True)
    Base.metadata.drop_all(test_engine)
    Base.metadata.create_all(test_engine)
    yield test_engine
    test_engine.dispose()


@pytest.fixture
def db(engine) -> Generator[Session, None, None]:
    """A clean database session. Every table is emptied before each test."""
    factory = sessionmaker(bind=engine, autocommit=False, autoflush=False, future=True)
    with factory() as session:
        # Truncate rather than drop, so each test starts from a known empty
        # state without paying to rebuild the schema.
        tables = reversed(Base.metadata.sorted_tables)
        table_names = ", ".join(f'"{table.name}"' for table in tables)
        session.execute(text(f"TRUNCATE {table_names} RESTART IDENTITY CASCADE"))
        session.commit()
        yield session


@pytest.fixture
def client(db: Session) -> Generator[TestClient, None, None]:
    """A TestClient whose requests use the test database session."""
    app = create_app()

    def _override_get_db() -> Generator[Session, None, None]:
        yield db

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


# --- Data builders -----------------------------------------------------------

OWNER_PASSWORD = "owner-password-123"
CASHIER_PASSWORD = "cashier-password-123"


@pytest.fixture
def owner(db: Session) -> User:
    """An active owner account."""
    user = User(
        name="Pemilik Uji",
        email="owner@example.com",
        password_hash=hash_password(OWNER_PASSWORD),
        role=UserRole.OWNER,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def cashier(db: Session) -> User:
    """An active cashier account."""
    user = User(
        name="Kasir Uji",
        email="cashier@example.com",
        password_hash=hash_password(CASHIER_PASSWORD),
        role=UserRole.CASHIER,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture
def category(db: Session) -> Category:
    """A product category."""
    row = Category(name="Minuman")
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def make_product(
    db: Session,
    *,
    sku: str = "TEST-01",
    name: str = "Es Kopi Susu",
    price: int = 18000,
    cost: int = 7500,
    stock: int = 10,
    min_stock: int = 5,
    unit: str = "cup",
    is_active: bool = True,
    category_id: int | None = None,
) -> Product:
    """Insert a product directly, bypassing the stock-in flow."""
    product = Product(
        sku=sku,
        name=name,
        category_id=category_id,
        price=price,
        cost=cost,
        unit=unit,
        stock=stock,
        min_stock=min_stock,
        is_active=is_active,
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@pytest.fixture
def product(db: Session) -> Product:
    """A product with 10 units in stock."""
    return make_product(db)


def login(client: TestClient, email: str, password: str) -> None:
    """Sign in, leaving the session cookie on the client."""
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text


@pytest.fixture
def owner_client(client: TestClient, owner: User) -> TestClient:
    """A client signed in as the owner."""
    login(client, owner.email, OWNER_PASSWORD)
    return client


@pytest.fixture
def cashier_client(client: TestClient, cashier: User) -> TestClient:
    """A client signed in as the cashier."""
    login(client, cashier.email, CASHIER_PASSWORD)
    return client
