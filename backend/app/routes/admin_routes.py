from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from app.auth.rbac import require_role
from app.database import audit_collection, db


router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/health")
def health(current_user: dict = Depends(require_role("admin"))):
    return {
        "status": "ok",
        "as_of": datetime.utcnow().isoformat() + "Z",
        "mongo_connected": db is not None,
    }


@router.get("/audit")
def audit(current_user: dict = Depends(require_role("admin"))):
    if audit_collection is None:
        raise HTTPException(status_code=503, detail="MongoDB is not available")

    docs = list(audit_collection.find({}).sort("created_at", -1).limit(50))

    def _shape(d):
        return {
            "id": str(d.get("_id")),
            "actor_uuid": d.get("actor_uuid"),
            "action": d.get("action"),
            "details": d.get("details") or {},
            "created_at": (d.get("created_at") or datetime.utcnow()).isoformat() + "Z",
        }

    return {"events": [_shape(d) for d in docs]}
