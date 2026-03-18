from datetime import datetime
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database import businesses_collection, inventory_collection
from app.models.inventory_model import create_inventory_dict
from app.routes.auth_routes import get_current_user
from app.schemas.inventory_schema import InventoryCreateSchema, InventoryUpdateSchema

router = APIRouter(prefix="/inventory", tags=["Inventory"])


def _owner_inventory_query(owner_uuid: str) -> dict:
    businesses = list(businesses_collection.find({"owner_uuid": owner_uuid}, {"_id": 0, "uuid": 1}))
    business_uuids = [b.get("uuid") for b in businesses if b.get("uuid")]

    clauses = [{"owner_uuid": owner_uuid}]
    if business_uuids:
        clauses.append({"business_uuid": {"$in": business_uuids}})

    return {"$or": clauses}


def _first_value(doc: dict, keys: list[str], default=None):
    for key in keys:
        if key in doc and doc.get(key) is not None:
            return doc.get(key)
    return default


def _to_text(value) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text if text else None


def _to_float(value, default: float = 0.0) -> float:
    if value is None:
        return default
    try:
        return float(value)
    except (TypeError, ValueError):
        return default


def _to_int(value, default: int = 0) -> int:
    if value is None:
        return default
    try:
        if isinstance(value, str):
            cleaned = value.strip().replace(",", "")
            if cleaned == "":
                return default
            return int(float(cleaned))
        return int(float(value))
    except (TypeError, ValueError):
        return default


def _extract_name(doc: dict) -> str:
    priority_keys = [
        "name",
        "item_name",
        "product_name",
        "inventory_name",
        "title",
        "item",
        "product",
        "description",
    ]
    for key in priority_keys:
        value = _to_text(doc.get(key))
        if value:
            return value

    # Fallback: pick any non-empty string field whose key contains "name".
    for key, value in doc.items():
        if "name" in str(key).lower():
            text = _to_text(value)
            if text:
                return text

    return _to_text(doc.get("barcode")) or _to_text(doc.get("sku")) or "Legacy Item"


def _extract_category(doc: dict) -> str:
    priority_keys = ["category", "type", "group", "segment", "class"]
    for key in priority_keys:
        value = _to_text(doc.get(key))
        if value:
            return value
    return "General"


def _normalize_inventory_doc(doc: dict) -> dict:
    raw_uuid = _first_value(doc, ["uuid"]) or (str(doc.get("_id")) if doc.get("_id") else None)
    return {
        "uuid": raw_uuid,
        "business_uuid": _first_value(doc, ["business_uuid"]),
        "owner_uuid": _first_value(doc, ["owner_uuid"]),
        "name": _extract_name(doc),
        "category": _extract_category(doc),
        "price": _to_float(_first_value(doc, ["price", "selling_price", "unit_price"], 0), 0.0),
        "cost_price": _to_float(_first_value(doc, ["cost_price", "cost", "buy_price"], 0), 0.0),
        "quantity": _to_int(_first_value(doc, ["quantity", "qty", "stock", "on_hand"], 0), 0),
        "barcode": _first_value(doc, ["barcode", "sku"]),
        "supplier": _first_value(doc, ["supplier", "supplier_name"]),
        "created_at": _first_value(doc, ["created_at"]),
        "updated_at": _first_value(doc, ["updated_at"]),
    }


def _inventory_docs_for_owner_or_all(owner_uuid: str) -> list[dict]:
    owner_docs = list(inventory_collection.find(_owner_inventory_query(owner_uuid), {"_id": 1}))
    all_docs = list(inventory_collection.find({}, {"_id": 1}))

    # Include all DB rows so legacy records with old business_uuid still show in UI.
    # Deduplicate by uuid (or _id fallback) while preserving newest first order.
    docs = sorted(
        all_docs,
        key=lambda d: d.get("updated_at") or d.get("created_at") or datetime.min,
        reverse=True,
    )

    if owner_docs:
        owner_keys = {
            (d.get("uuid") or str(d.get("_id")))
            for d in owner_docs
        }
        merged = list(owner_docs)
        for d in docs:
            key = d.get("uuid") or str(d.get("_id"))
            if key not in owner_keys:
                merged.append(d)
        docs = merged

    normalized: list[dict] = []
    for doc in docs:
        norm = _normalize_inventory_doc(doc)
        normalized.append(norm)

        # Backfill uuid to make legacy docs editable/deletable by current UI.
        if doc.get("_id") and not doc.get("uuid"):
            inventory_collection.update_one({"_id": doc["_id"]}, {"$set": {"uuid": norm["uuid"]}})

    return normalized


def _item_filter_for_owner_or_global(owner_uuid: str, item_uuid: str) -> dict:
    owner_query = _owner_inventory_query(owner_uuid)
    owner_filter = {"uuid": item_uuid, "$or": owner_query["$or"]}

    if inventory_collection.find_one(owner_filter, {"_id": 1}):
        return owner_filter

    # Legacy fallback: allow operations on visible inventory rows lacking ownership mapping.
    return {"uuid": item_uuid}


def _resolve_business_uuid(current_user: dict) -> str:
    owner_uuid = current_user.get("sub")
    business = businesses_collection.find_one({"owner_uuid": owner_uuid})
    if not business:
        raise HTTPException(status_code=404, detail="Business not found")
    return business["uuid"]


def _get_or_create_business_uuid(current_user: dict) -> str:
    owner_uuid = current_user.get("sub")
    business = businesses_collection.find_one({"owner_uuid": owner_uuid})
    if business:
        return business["uuid"]

    email = current_user.get("email") or "owner@example.com"
    now = datetime.utcnow()
    business_uuid = str(uuid.uuid4())
    businesses_collection.insert_one(
        {
            "uuid": business_uuid,
            "owner_uuid": owner_uuid,
            "business_name": "My Business",
            "business_type": "General",
            "business_address": "Not set",
            "city": "Not set",
            "phone_number": "Not set",
            "email": email,
            "inventory_type": "General",
            "industry": None,
            "country": None,
            "number_of_employees": None,
            "created_at": now,
        }
    )
    return business_uuid


@router.get("/alerts")
def inventory_alerts(current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    items = _inventory_docs_for_owner_or_all(owner_uuid)

    alerts = []
    for item in items:
        qty = int(item.get("quantity", 0) or 0)
        if qty <= 10:
            alerts.append(
                {
                    "sku": item.get("barcode") or item.get("uuid"),
                    "name": item.get("name"),
                    "on_hand": qty,
                    "reorder_point": 10,
                    "recommended_reorder": max(20 - qty, 10),
                    "severity": "high" if qty <= 5 else "medium",
                    "note": "Low stock detected; reorder recommended.",
                }
            )

    return {
        "owner_uuid": current_user.get("sub"),
        "as_of": datetime.utcnow().isoformat() + "Z",
        "alerts": alerts,
        "summary": f"{len(alerts)} items need attention." if alerts else "No low-stock alerts.",
    }


@router.post("/add")
def add_inventory_item(payload: InventoryCreateSchema, current_user: dict = Depends(get_current_user)):
    business_uuid = _get_or_create_business_uuid(current_user)
    owner_uuid = current_user.get("sub")

    item_doc = create_inventory_dict(business_uuid, payload)
    item_doc["owner_uuid"] = owner_uuid
    inventory_collection.insert_one(item_doc)
    item_doc.pop("_id", None)

    return {
        "message": "Inventory item added",
        "item": item_doc,
    }


@router.get("/")
def list_inventory(current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    items = _inventory_docs_for_owner_or_all(owner_uuid)
    return {"inventory": items}


@router.put("/update/{uuid}")
def update_inventory_item(uuid: str, payload: InventoryUpdateSchema, current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")

    if hasattr(payload, "model_dump"):
        update_data = payload.model_dump(exclude_none=True)
    else:
        update_data = payload.dict(exclude_none=True)

    if not update_data:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    update_data["updated_at"] = datetime.utcnow()
    item_filter = _item_filter_for_owner_or_global(owner_uuid, uuid)

    result = inventory_collection.update_one(
        item_filter,
        {"$set": update_data},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")

    updated_item = inventory_collection.find_one(item_filter, {"_id": 0})
    return {
        "message": "Inventory updated",
        "item": updated_item,
    }


@router.delete("/delete/{uuid}")
def delete_inventory_item(uuid: str, current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    item_filter = _item_filter_for_owner_or_global(owner_uuid, uuid)

    result = inventory_collection.delete_one(item_filter)
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")

    return {"message": "Item deleted successfully"}


@router.get("/search")
def search_inventory(
    uuid: str | None = Query(default=None),
    name: str | None = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    owner_uuid = current_user.get("sub")
    base_items = _inventory_docs_for_owner_or_all(owner_uuid)

    results = base_items
    if uuid:
        results = [item for item in results if item.get("uuid") == uuid]

    if name:
        needle = name.lower()
        results = [item for item in results if needle in str(item.get("name", "")).lower()]

    return {"results": results}