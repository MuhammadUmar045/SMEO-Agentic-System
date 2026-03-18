import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import RedirectResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.auth.email_handler import generate_verification_token, send_verification_email
from app.auth.google_oauth import oauth
from app.auth.jwt_handler import create_access_token, verify_token
from app.auth.password_handler import hash_password, verify_password
from app.config import FRONTEND_URL
from app.database import users_collection
from app.models.user_model import create_user_dict
from app.schemas.user_schema import LoginSchema, RegisterSchema

router = APIRouter(prefix="/auth", tags=["Auth"])
security = HTTPBearer()


@router.post("/register")
def register(user: RegisterSchema):
    if users_collection.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already registered")

    verification_token = generate_verification_token()
    hashed_password = hash_password(user.password)

    user_doc = create_user_dict(user.name, user.email, hashed_password, verification_token)
    users_collection.insert_one(user_doc)

    send_verification_email(user.email, verification_token)

    access_token = create_access_token(
        {
            "sub": user_doc["uuid"],
            "email": user_doc["email"],
            "jwt_version": user_doc["jwt_version"],
        }
    )

    return {
        "message": "Registered successfully. Check your email to verify your account.",
        "access_token": access_token,
    }


@router.get("/verify")
def verify_email(token: str):
    user = users_collection.find_one({"verification_token": token})
    if not user:
        raise HTTPException(status_code=400, detail="Invalid token")

    users_collection.update_one(
        {"_id": user["_id"]},
        {"$set": {"is_verified": True}, "$unset": {"verification_token": ""}},
    )

    access_token = create_access_token(
        {
            "sub": user["uuid"],
            "email": user["email"],
            "jwt_version": user.get("jwt_version", 1),
        }
    )
    redirect_url = f"{FRONTEND_URL}/auth/success#access_token={access_token}"
    return RedirectResponse(redirect_url, status_code=302)


@router.post("/login")
def login(data: LoginSchema):
    user = users_collection.find_one({"email": data.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    stored_password = user.get("password")
    if not stored_password or not verify_password(data.password, stored_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    access_token = create_access_token(
        {
            "sub": user["uuid"],
            "email": user["email"],
            "jwt_version": user.get("jwt_version", 1),
        }
    )
    return {"access_token": access_token}


@router.get("/google/login")
async def google_login(request: Request):
    redirect_uri = request.url_for("google_callback")
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(request: Request):
    token = await oauth.google.authorize_access_token(request)

    user_info = token.get("userinfo")
    if not user_info:
        try:
            response = await oauth.google.get("userinfo", token=token)
            user_info = response.json()
        except Exception:
            user_info = None

    if not user_info:
        try:
            user_info = await oauth.google.parse_id_token(request, token)
        except Exception:
            raise HTTPException(status_code=400, detail="Failed to obtain user info from Google")

    email = user_info.get("email")
    google_sub = user_info.get("sub") or user_info.get("id")
    name = user_info.get("name") or user_info.get("given_name") or "Google User"

    if not email or not google_sub:
        raise HTTPException(status_code=400, detail="Incomplete user info from Google")

    user = users_collection.find_one(
        {
            "$or": [
                {"google_sub": google_sub},
                {"uuid": google_sub},
                {"email": email},
            ]
        }
    )

    if user:
        user_uuid = user["uuid"]
        jwt_version = user.get("jwt_version", 1)
        update_data = {
            "is_verified": True,
            "jwt_version": jwt_version,
        }
        if user.get("google_sub") != google_sub:
            update_data["google_sub"] = google_sub
        users_collection.update_one({"_id": user["_id"]}, {"$set": update_data})
    else:
        user_uuid = str(uuid.uuid4())
        jwt_version = 1
        users_collection.insert_one(
            {
                "uuid": user_uuid,
                "google_sub": google_sub,
                "name": name,
                "email": email,
                "password": None,
                "auth_provider": "google",
                "is_verified": True,
                "jwt_version": 1,
                "created_at": datetime.utcnow(),
            }
        )

    access_token = create_access_token(
        {
            "sub": user_uuid,
            "email": email,
            "jwt_version": jwt_version,
        }
    )
    redirect_url = f"{FRONTEND_URL}/dashboard#access_token={access_token}"
    return RedirectResponse(redirect_url, status_code=302)


def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_token(token)
    return payload


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    user_uuid = current_user.get("sub")
    user = users_collection.find_one({"uuid": user_uuid})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return {
        "uuid": user["uuid"],
        "name": user.get("name"),
        "email": user.get("email"),
        "is_verified": user.get("is_verified", False),
        "auth_provider": user.get("auth_provider", "local"),
    }
