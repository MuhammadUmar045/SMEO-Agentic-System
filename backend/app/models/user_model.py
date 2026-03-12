import uuid
from datetime import datetime

def create_user_dict(name, email, hashed_password, verification_token):
    return {
        "uuid": str(uuid.uuid4()),
        "name": name,
        "email": email,
        "role": "owner",
        "password": hashed_password,
        "auth_provider": "local",
        "is_verified": False,
        "verification_token": verification_token,
        "jwt_version": 1,
        "created_at": datetime.utcnow()
    }
