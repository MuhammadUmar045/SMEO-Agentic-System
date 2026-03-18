import uuid
from datetime import datetime


def create_business_dict(owner_uuid: str, payload) -> dict:
    if hasattr(payload, "model_dump"):
        payload_data = payload.model_dump()
    else:
        payload_data = payload.dict()

    return {
        "uuid": str(uuid.uuid4()),
        "owner_uuid": owner_uuid,
        **payload_data,
        "created_at": datetime.utcnow(),
    }