from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from app.database import businesses_collection
from app.models.business_schema import BusinessRegisterSchema
from app.routes.auth_routes import get_current_user

router = APIRouter(prefix="/business", tags=["Business"])


def _require_mongo():
    if businesses_collection is None:
        raise HTTPException(status_code=503, detail="MongoDB is not available")


@router.post("/register")
def register_business(payload: BusinessRegisterSchema, current_user: dict = Depends(get_current_user)):
    _require_mongo()
    owner_uuid = current_user.get("sub")
    if not owner_uuid:
        raise HTTPException(status_code=401, detail="Invalid token")

    existing = businesses_collection.find_one({"owner_uuid": owner_uuid})
    if existing:
        raise HTTPException(status_code=400, detail="Business already registered")

    doc = {
        "owner_uuid": owner_uuid,
        "name": payload.name,
        "industry": payload.industry,
        "country": payload.country,
        "created_at": datetime.utcnow(),
    }

    businesses_collection.insert_one(doc)

    return {
        "message": "Business registered successfully",
        "business": {
            "name": doc["name"],
            "industry": doc.get("industry"),
            "country": doc.get("country"),
        },
    }


@router.get("/me")
def get_my_business(current_user: dict = Depends(get_current_user)):
    _require_mongo()
    owner_uuid = current_user.get("sub")
    if not owner_uuid:
        raise HTTPException(status_code=401, detail="Invalid token")

    doc = businesses_collection.find_one({"owner_uuid": owner_uuid}, {"_id": 0})
    if not doc:
        return {"business": None}

    return {"business": doc}
