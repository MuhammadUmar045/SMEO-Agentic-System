import uuid
from datetime import datetime


def create_inventory_dict(business_uuid: str, payload) -> dict:
    if hasattr(payload, "model_dump"):
        payload_data = payload.model_dump()
    else:
        payload_data = payload.dict()

    return {
        "uuid": str(uuid.uuid4()),
        "business_uuid": business_uuid,
        **payload_data,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }