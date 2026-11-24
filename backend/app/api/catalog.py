"""Category and product endpoints (FR-04 to FR-06).

Reading the catalogue is open to both roles, because a cashier needs to see
products and stock. Every write requires the owner role (PRD section 3).
"""

from fastapi import APIRouter, Query, status

from app.core.deps import CurrentUser, DbSession, OwnerUser
from app.models import Product
from app.schemas.catalog import (
    CategoryCreate,
    CategoryOut,
    ProductCreate,
    ProductOut,
    ProductUpdate,
)
from app.services import catalog as catalog_service

router = APIRouter(tags=["catalog"])


def _to_product_out(product: Product) -> ProductOut:
    """Add the derived fields the frontend needs to the stored columns."""
    data = ProductOut.model_validate(product)
    data.category_name = product.category.name if product.category else None
    data.is_low_stock = catalog_service.is_low_stock(product)
    return data


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(db: DbSession, _: CurrentUser) -> list[CategoryOut]:
    """List categories. Readable by both roles."""
    return [CategoryOut.model_validate(row) for row in catalog_service.list_categories(db)]


@router.post("/categories", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(payload: CategoryCreate, db: DbSession, _: OwnerUser) -> CategoryOut:
    """Create a category (FR-05). Owner only."""
    category = catalog_service.create_category(db, payload.name)
    db.commit()
    return CategoryOut.model_validate(category)


@router.put("/categories/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int, payload: CategoryCreate, db: DbSession, _: OwnerUser
) -> CategoryOut:
    """Rename a category (FR-05). Owner only."""
    category = catalog_service.update_category(db, category_id, payload.name)
    db.commit()
    return CategoryOut.model_validate(category)


@router.delete("/categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(category_id: int, db: DbSession, _: OwnerUser) -> None:
    """Delete an unused category (FR-05). Owner only."""
    catalog_service.delete_category(db, category_id)
    db.commit()


@router.get("/products", response_model=list[ProductOut])
def list_products(
    db: DbSession,
    _: CurrentUser,
    search: str | None = Query(default=None, description="Cari pada nama atau SKU"),
    category_id: int | None = Query(default=None),
    stock_status: str = Query(default="all", description="all, safe, low, atau empty"),
    include_inactive: bool = Query(default=True),
) -> list[ProductOut]:
    """Search and filter products (FR-06). Readable by both roles."""
    products = catalog_service.list_products(
        db,
        search=search,
        category_id=category_id,
        stock_status=stock_status,
        include_inactive=include_inactive,
    )
    return [_to_product_out(product) for product in products]


@router.get("/products/{product_id}", response_model=ProductOut)
def get_product(product_id: int, db: DbSession, _: CurrentUser) -> ProductOut:
    """Fetch one product. Readable by both roles."""
    return _to_product_out(catalog_service.get_product(db, product_id))


@router.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(payload: ProductCreate, db: DbSession, _: OwnerUser) -> ProductOut:
    """Create a product (FR-04). Owner only. Starts at zero stock."""
    product = catalog_service.create_product(db, payload)
    db.commit()
    return _to_product_out(product)


@router.put("/products/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int, payload: ProductUpdate, db: DbSession, _: OwnerUser
) -> ProductOut:
    """Change or deactivate a product (FR-04). Owner only."""
    product = catalog_service.update_product(db, product_id, payload)
    db.commit()
    return _to_product_out(product)
