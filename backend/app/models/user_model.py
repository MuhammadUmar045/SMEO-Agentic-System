import uuid
from datetime import datetime

def create_user_dict(name: str, email: str, hashed_password: str, verification_token: str) -> dict:
    return {
        "uuid": str(uuid.uuid4()),
        "name": name,
        "email": email,
        "password": hashed_password,
        "auth_provider": "local",
        "is_verified": False,
        "verification_token": verification_token,
        "jwt_version": 1,
        "created_at": datetime.utcnow()
    }
