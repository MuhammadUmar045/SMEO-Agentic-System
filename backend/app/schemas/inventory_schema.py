from pydantic import BaseModel


class InventoryCreateSchema(BaseModel):
    name: str
    category: str
    price: float
    cost_price: float
    quantity: int
    barcode: str | None = None
    supplier: str | None = None


class InventoryUpdateSchema(BaseModel):
    name: str | None = None
    category: str | None = None
    price: float | None = None
    cost_price: float | None = None
    quantity: int | None = None
    barcode: str | None = None
    supplier: str | None = None