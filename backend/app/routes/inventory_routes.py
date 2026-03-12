from datetime import datetime

from fastapi import APIRouter, Depends

from app.routes.auth_routes import get_current_user


router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("/alerts")
def inventory_alerts(current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    now = datetime.utcnow().isoformat() + "Z"

    alerts = [
        {
            "sku": "SKU-101",
            "name": "Widget A",
            "on_hand": 12,
            "reorder_point": 30,
            "recommended_reorder": 50,
            "severity": "high",
            "note": "High demand last 14 days; risk of stockout within 5 days.",
        },
        {
            "sku": "SKU-204",
            "name": "Widget B",
            "on_hand": 22,
            "reorder_point": 25,
            "recommended_reorder": 30,
            "severity": "medium",
            "note": "Below reorder point; reorder suggested.",
        },
    ]

    return {
        "owner_uuid": owner_uuid,
        "as_of": now,
        "alerts": alerts,
        "summary": "2 items need attention; prioritize SKU-101 to prevent stockout.",
    }
