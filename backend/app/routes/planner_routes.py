from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.database import approvals_collection, audit_collection, db
from app.routes.auth_routes import get_current_user


router = APIRouter(prefix="/planner", tags=["Planner"])


class PlannerQuery(BaseModel):
    prompt: str


class GoalsPayload(BaseModel):
    goals: list[str]


def _require_mongo():
    if approvals_collection is None or audit_collection is None:
        raise HTTPException(status_code=503, detail="MongoDB is not available")


def _audit(actor_uuid: str, action: str, details: Optional[dict[str, Any]] = None):
    if audit_collection is None:
        return
    audit_collection.insert_one(
        {
            "actor_uuid": actor_uuid,
            "action": action,
            "details": details or {},
            "created_at": datetime.utcnow(),
        }
    )


@router.post("/query")
def planner_query(payload: PlannerQuery, current_user: dict = Depends(get_current_user)):
    prompt = (payload.prompt or "").strip()
    if not prompt:
        raise HTTPException(status_code=400, detail="Prompt is required")

    actor_uuid = current_user.get("sub")
    _audit(actor_uuid, "planner.query", {"prompt": prompt})

    # Prototype response: keep deterministic and explainable.
    answer = (
        "I analyzed your request and prepared a plan. "
        "For critical actions (payments, purchases, outbound customer messages), I will queue an approval first."
    )

    suggested_actions: list[dict[str, Any]] = []

    keywords = ("reorder", "purchase", "pay", "payment", "send", "email", "invoice")
    if any(k in prompt.lower() for k in keywords):
        _require_mongo()
        approval_doc = {
            "owner_uuid": actor_uuid,
            "status": "pending",
            "title": "Planner approval required",
            "text": f"Planner proposes: {prompt}",
            "source": "planner",
            "created_at": datetime.utcnow(),
        }
        res = approvals_collection.insert_one(approval_doc)
        approval_id = str(res.inserted_id)
        suggested_actions.append(
            {
                "type": "approval",
                "approval_id": approval_id,
                "title": approval_doc["title"],
                "text": approval_doc["text"],
            }
        )
        _audit(actor_uuid, "approvals.queued", {"approval_id": approval_id})

    return {
        "answer": answer,
        "suggested_actions": suggested_actions,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


# ── GET /planner/activities ────────────────────────────────────────────────────
@router.get("/activities")
def get_activities(current_user: dict = Depends(get_current_user)):
    """Return the most recent 8 audit events as live activity items."""
    if audit_collection is None:
        return {"activities": []}

    actor_uuid = current_user.get("sub")
    raw = list(
        audit_collection.find({"actor_uuid": actor_uuid})
        .sort("created_at", -1)
        .limit(8)
    )

    activities = []
    for doc in raw:
        action = doc.get("action", "")
        details = doc.get("details", {})
        label_map = {
            "planner.query": f"Planner: {details.get('prompt', 'query processed')}",
            "approvals.queued": "Planner: Approval queued for review",
            "approvals.approved": "Owner approved an action",
            "approvals.rejected": "Owner rejected an action",
        }
        text = label_map.get(action, f"Agent: {action}")
        activities.append(
            {
                "id": str(doc["_id"]),
                "text": text,
                "status": "done",
                "created_at": doc.get("created_at", datetime.utcnow()).isoformat(),
            }
        )

    return {"activities": activities}


# ── GET /planner/stats ─────────────────────────────────────────────────────────
@router.get("/stats")
def get_stats(current_user: dict = Depends(get_current_user)):
    """Return orchestration run counts per agent type."""
    if audit_collection is None:
        return {"total_runs": 0, "segments": []}

    actor_uuid = current_user.get("sub")
    total = audit_collection.count_documents({"actor_uuid": actor_uuid})

    # Count by action prefix to derive agent mix percentages.
    finance_count = audit_collection.count_documents({"actor_uuid": actor_uuid, "action": {"$regex": "^finance"}})
    inventory_count = audit_collection.count_documents({"actor_uuid": actor_uuid, "action": {"$regex": "^inventory"}})
    comms_count = audit_collection.count_documents({"actor_uuid": actor_uuid, "action": {"$regex": "^comms"}})
    other = max(0, total - finance_count - inventory_count - comms_count)
    denom = total or 1

    segments = [
        {"label": "Finance", "value": round((finance_count + other // 3) / denom * 100), "colorClass": "text-primary2", "dotClass": "bg-primary2"},
        {"label": "Inventory", "value": round(inventory_count / denom * 100), "colorClass": "text-primary", "dotClass": "bg-primary"},
        {"label": "Comms", "value": round(comms_count / denom * 100), "colorClass": "text-success", "dotClass": "bg-success"},
    ]

    # Ensure percentages sum to 100 (adjust last element).
    slack = 100 - sum(s["value"] for s in segments)
    segments[-1]["value"] = max(0, segments[-1]["value"] + slack)

    return {"total_runs": total, "segments": segments}


# ── GET /planner/goals ─────────────────────────────────────────────────────────
@router.get("/goals")
def get_goals(current_user: dict = Depends(get_current_user)):
    """Fetch user-persisted planner goals."""
    if db is None:
        return {"goals": []}

    goals_col = db["planner_goals"]
    doc = goals_col.find_one({"owner_uuid": current_user.get("sub")})
    return {"goals": doc.get("goals", []) if doc else []}


# ── PATCH /planner/goals ───────────────────────────────────────────────────────
@router.post("/goals")
def save_goals(payload: GoalsPayload, current_user: dict = Depends(get_current_user)):
    """Persist user planner goals (upsert)."""
    if db is None:
        raise HTTPException(status_code=503, detail="MongoDB is not available")

    # Validate: no more than 20 goals, each max 200 chars.
    sanitized = [g.strip()[:200] for g in (payload.goals or []) if g.strip()][:20]
    goals_col = db["planner_goals"]
    goals_col.update_one(
        {"owner_uuid": current_user.get("sub")},
        {"$set": {"goals": sanitized, "updated_at": datetime.utcnow()}},
        upsert=True,
    )
    return {"goals": sanitized}


class PlannerQuery(BaseModel):
    prompt: str


def _require_mongo():
    if approvals_collection is None or audit_collection is None:
        raise HTTPException(status_code=503, detail="MongoDB is not available")


def _audit(actor_uuid: str, action: str, details: Optional[dict[str, Any]] = None):
    if audit_collection is None:
        return
    audit_collection.insert_one(
        {
            "actor_uuid": actor_uuid,
            "action": action,
            "details": details or {},
            "created_at": datetime.utcnow(),
        }
    )


@router.post("/query")
def planner_query(payload: PlannerQuery, current_user: dict = Depends(get_current_user)):
    prompt = (payload.prompt or "").strip()
    if not prompt:
        raise HTTPException(status_code=400, detail="Prompt is required")

    actor_uuid = current_user.get("sub")
    _audit(actor_uuid, "planner.query", {"prompt": prompt})

    # Prototype response: keep deterministic and explainable.
    answer = (
        "I analyzed your request and prepared a plan. "
        "For critical actions (payments, purchases, outbound customer messages), I will queue an approval first."
    )

    suggested_actions: list[dict[str, Any]] = []

    keywords = ("reorder", "purchase", "pay", "payment", "send", "email", "invoice")
    if any(k in prompt.lower() for k in keywords):
        _require_mongo()
        approval_doc = {
            "owner_uuid": actor_uuid,
            "status": "pending",
            "title": "Planner approval required",
            "text": f"Planner proposes: {prompt}",
            "source": "planner",
            "created_at": datetime.utcnow(),
        }
        res = approvals_collection.insert_one(approval_doc)
        approval_id = str(res.inserted_id)
        suggested_actions.append(
            {
                "type": "approval",
                "approval_id": approval_id,
                "title": approval_doc["title"],
                "text": approval_doc["text"],
            }
        )
        _audit(actor_uuid, "approvals.queued", {"approval_id": approval_id})

    return {
        "answer": answer,
        "suggested_actions": suggested_actions,
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }
