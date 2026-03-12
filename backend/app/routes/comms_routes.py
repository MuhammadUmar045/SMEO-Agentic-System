from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.auth.rbac import require_role
from app.database import comms_drafts_collection, audit_collection
from app.routes.auth_routes import get_current_user


router = APIRouter(prefix="/comms", tags=["Comms"])


def _require_mongo():
    if comms_drafts_collection is None:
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


def _seed(owner_uuid: str):
    if comms_drafts_collection is None:
        return
    if comms_drafts_collection.count_documents({"owner_uuid": owner_uuid}) > 0:
        return

    comms_drafts_collection.insert_one(
        {
            "owner_uuid": owner_uuid,
            "status": "draft",
            "channel": "email",
            "to": "customer@example.com",
            "subject": "Following up on your last order",
            "body": "Hello, just checking in to ensure everything is going well with your purchase. Reply if you need any help.",
            "created_at": datetime.utcnow(),
        }
    )


@router.get("/drafts")
def list_drafts(current_user: dict = Depends(get_current_user)):
    _require_mongo()
    owner_uuid = current_user.get("sub")
    _seed(owner_uuid)

    docs = list(
        comms_drafts_collection.find({"owner_uuid": owner_uuid}).sort("created_at", -1).limit(50)
    )

    def _shape(d):
        return {
            "id": str(d.get("_id")),
            "status": d.get("status", "draft"),
            "channel": d.get("channel"),
            "to": d.get("to"),
            "subject": d.get("subject"),
            "body": d.get("body"),
            "created_at": (d.get("created_at") or datetime.utcnow()).isoformat() + "Z",
        }

    return {"drafts": [_shape(d) for d in docs]}


@router.post("/drafts/{draft_id}/approve")
def approve_draft(draft_id: str, current_user: dict = Depends(require_role("owner", "admin"))):
    _require_mongo()
    owner_uuid = current_user.get("sub")

    try:
        oid = ObjectId(draft_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid draft id")

    doc = comms_drafts_collection.find_one({"_id": oid, "owner_uuid": owner_uuid})
    if not doc:
        raise HTTPException(status_code=404, detail="Draft not found")

    comms_drafts_collection.update_one(
        {"_id": oid},
        {"$set": {"status": "approved", "approved_at": datetime.utcnow()}},
    )

    _audit(owner_uuid, "comms.draft_approved", {"draft_id": draft_id})
    return {"message": "Approved"}
