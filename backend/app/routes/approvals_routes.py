from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId

from app.database import approvals_collection, audit_collection
from app.auth.rbac import require_role
from app.routes.auth_routes import get_current_user


router = APIRouter(prefix="/approvals", tags=["Approvals"])


def _require_mongo():
    if approvals_collection is None:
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
    if approvals_collection is None:
        return
    if approvals_collection.count_documents({"owner_uuid": owner_uuid}) > 0:
        return

    approvals_collection.insert_one(
        {
            "owner_uuid": owner_uuid,
            "status": "pending",
            "title": "Pending Human Approval",
            "text": "Inventory Agent recommends reordering 50 units of SKU-101. Est Cost: $500.",
            "source": "inventory",
            "created_at": datetime.utcnow(),
        }
    )


@router.get("")
def list_approvals(current_user: dict = Depends(get_current_user)):
    _require_mongo()
    owner_uuid = current_user.get("sub")
    _seed(owner_uuid)

    docs = list(
        approvals_collection.find({"owner_uuid": owner_uuid}).sort("created_at", -1).limit(50)
    )

    def _shape(d):
        return {
            "id": str(d.get("_id")),
            "status": d.get("status", "pending"),
            "title": d.get("title"),
            "text": d.get("text"),
            "source": d.get("source"),
            "created_at": (d.get("created_at") or datetime.utcnow()).isoformat() + "Z",
        }

    return {"approvals": [_shape(d) for d in docs]}


@router.post("/{approval_id}/approve")
def approve(approval_id: str, current_user: dict = Depends(require_role("owner", "admin"))):
    _require_mongo()
    owner_uuid = current_user.get("sub")

    try:
        oid = ObjectId(approval_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid approval id")

    doc = approvals_collection.find_one({"_id": oid, "owner_uuid": owner_uuid})
    if not doc:
        raise HTTPException(status_code=404, detail="Approval not found")

    approvals_collection.update_one(
        {"_id": oid},
        {"$set": {"status": "approved", "decided_at": datetime.utcnow()}},
    )

    _audit(owner_uuid, "approvals.approved", {"approval_id": approval_id})
    return {"message": "Approved"}


@router.post("/{approval_id}/reject")
def reject(approval_id: str, current_user: dict = Depends(require_role("owner", "admin"))):
    _require_mongo()
    owner_uuid = current_user.get("sub")

    try:
        oid = ObjectId(approval_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid approval id")

    doc = approvals_collection.find_one({"_id": oid, "owner_uuid": owner_uuid})
    if not doc:
        raise HTTPException(status_code=404, detail="Approval not found")

    approvals_collection.update_one(
        {"_id": oid},
        {"$set": {"status": "rejected", "decided_at": datetime.utcnow()}},
    )

    _audit(owner_uuid, "approvals.rejected", {"approval_id": approval_id})
    return {"message": "Rejected"}
