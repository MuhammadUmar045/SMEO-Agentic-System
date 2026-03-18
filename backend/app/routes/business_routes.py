from fastapi import APIRouter, Depends, HTTPException

from app.database import businesses_collection
from app.models.business_model import create_business_dict
from app.routes.auth_routes import get_current_user
from app.schemas.business_schema import BusinessRegisterSchema, BusinessUpdateSchema

router = APIRouter(prefix="/business", tags=["Business"])


@router.post("/register")
def register_business(payload: BusinessRegisterSchema, current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    if not owner_uuid:
        raise HTTPException(status_code=401, detail="Invalid token")

    if businesses_collection.find_one({"owner_uuid": owner_uuid}):
        raise HTTPException(status_code=400, detail="Business already exists")

    business_doc = create_business_dict(owner_uuid, payload)
    businesses_collection.insert_one(business_doc)

    response_business = dict(business_doc)
    response_business.pop("_id", None)
    response_business.pop("uuid", None)

    return {
        "message": "Business registered successfully",
        "business": response_business,
    }


@router.get("/me")
def get_my_business(current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    if not owner_uuid:
        raise HTTPException(status_code=401, detail="Invalid token")

    business = businesses_collection.find_one({"owner_uuid": owner_uuid}, {"_id": 0, "uuid": 0})
    if not business:
        return {"business": None}

    return {"business": business}


@router.put("/update")
def update_business(payload: BusinessUpdateSchema, current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    if not owner_uuid:
        raise HTTPException(status_code=401, detail="Invalid token")

    existing = businesses_collection.find_one({"owner_uuid": owner_uuid})
    if not existing:
        raise HTTPException(status_code=404, detail="Business not found")

    if hasattr(payload, "model_dump"):
        update_data = payload.model_dump(exclude_none=True)
    else:
        update_data = payload.dict(exclude_none=True)

    if not update_data:
        raise HTTPException(status_code=400, detail="No fields provided for update")

    businesses_collection.update_one({"owner_uuid": owner_uuid}, {"$set": update_data})

    updated = businesses_collection.find_one({"owner_uuid": owner_uuid}, {"_id": 0, "uuid": 0})
    return {
        "message": "Business updated",
        "business": updated,
    }


@router.delete("/delete")
def delete_business(current_user: dict = Depends(get_current_user)):
    owner_uuid = current_user.get("sub")
    if not owner_uuid:
        raise HTTPException(status_code=401, detail="Invalid token")

    result = businesses_collection.delete_one({"owner_uuid": owner_uuid})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Business not found")

    return {"message": "Business deleted successfully"}