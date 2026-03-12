from datetime import datetime

from fastapi import APIRouter, Depends

from app.routes.auth_routes import get_current_user


router = APIRouter(prefix="/finance", tags=["Finance"])


@router.get("/summary")
def finance_summary(current_user: dict = Depends(get_current_user)):
    # Prototype: returns stable, explainable numbers.
    owner_uuid = current_user.get("sub")
    now = datetime.utcnow().isoformat() + "Z"

    return {
        "owner_uuid": owner_uuid,
        "as_of": now,
        "profit_loss": {
            "revenue": 125000,
            "expenses": 98750,
            "net_profit": 26250,
            "net_margin": 0.21,
        },
        "cashflow": {
            "cash_in": 84000,
            "cash_out": 79500,
            "net_cashflow": 4500,
        },
        "forecast": {
            "next_month_revenue": 131500,
            "next_month_expenses": 102000,
            "risk": "medium",
        },
        "summary": (
            "Profit is positive with a healthy margin. "
            "Forecast indicates moderate risk due to rising expenses; consider vendor renegotiation and tighter budgeting."
        ),
    }
