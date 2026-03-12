from fastapi import APIRouter, HTTPException
from app.database import users_collection
from app.models.user_schema import RegisterSchema, LoginSchema, UpdateProfileSchema, ChangePasswordSchema
from app.models.user_model import create_user_dict
from app.auth.password_handler import hash_password, verify_password
from app.auth.jwt_handler import create_access_token, verify_token
from app.auth.email_handler import generate_verification_token, send_verification_email
from fastapi import Request, Depends
from fastapi.responses import RedirectResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from slowapi import Limiter
from slowapi.util import get_remote_address
import os
from app.auth.google_oauth import oauth
import uuid
from datetime import datetime

limiter = Limiter(key_func=get_remote_address)


def _parse_admin_emails() -> set[str]:
    raw = os.getenv("ADMIN_EMAILS", "")
    emails = [e.strip().lower() for e in raw.split(",") if e.strip()]
    return set(emails)


def _role_for_email(email: str) -> str:
    if (email or "").strip().lower() in _parse_admin_emails():
        return "admin"
    return "owner"


router = APIRouter(prefix="/auth", tags=["Auth"])


def _require_mongo():
    if users_collection is None:
        raise HTTPException(status_code=503, detail="MongoDB is not available")

@router.post("/register")
@limiter.limit("3/minute")
def register(request: Request, user: RegisterSchema):

    _require_mongo()

    if users_collection.find_one({"email": user.email}):
        # Generic message to prevent user enumeration
        raise HTTPException(status_code=400, detail="Registration failed. Please check your details and try again.")

    token = generate_verification_token()
    hashed = hash_password(user.password)

    new_user = create_user_dict(user.name, user.email, hashed, token)
    new_user["role"] = _role_for_email(user.email)
    users_collection.insert_one(new_user)

    send_verification_email(user.email, token)

    jwt_token = create_access_token({
        "sub": new_user["uuid"],
        "email": new_user["email"],
        "role": new_user.get("role", "owner"),
        "jwt_version": new_user["jwt_version"],
    })

    return {
        "message": "Registered successfully. Check your email to verify your account.",
        "access_token": jwt_token,
    }


@router.get("/verify")
def verify_email(token: str):

    _require_mongo()

    user = users_collection.find_one({"verification_token": token})

    if not user:
        raise HTTPException(status_code=400, detail="Invalid token")

    users_collection.update_one(
        {"_id": user["_id"]},
        {"$set": {"is_verified": True}, "$unset": {"verification_token": ""}}
    )

    jwt_token = create_access_token({
        "sub": user["uuid"],
        "email": user["email"],
        "role": user.get("role", "owner"),
        "jwt_version": user["jwt_version"]
    })

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    redirect_to = f"{FRONTEND_URL}/auth/success#access_token={jwt_token}"
    return RedirectResponse(redirect_to, status_code=302)


@router.post("/login")
@limiter.limit("5/minute")
def login(request: Request, data: LoginSchema):

    _require_mongo()

    user = users_collection.find_one({"email": data.email})

    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({
        "sub": user["uuid"],
        "email": user["email"],
        "role": user.get("role") or _role_for_email(user.get("email")),
        "jwt_version": user["jwt_version"]
    })

    return {"access_token": token}


@router.get("/google/login")
async def google_login(request: Request):
    redirect_uri = request.url_for("google_callback")
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(request: Request):

    _require_mongo()
    token = await oauth.google.authorize_access_token(request)

    user_info = token.get("userinfo")
    # try fetching userinfo if not present in token
    if not user_info:
        try:
            resp = await oauth.google.get("userinfo", token=token)
            user_info = resp.json()
        except Exception:
            try:
                user_info = await oauth.google.parse_id_token(request, token)
            except Exception:
                raise HTTPException(status_code=400, detail="Failed to obtain user info from Google")

    email = user_info.get("email")
    name = user_info.get("name") or user_info.get("given_name")
    google_sub = user_info.get("sub") or user_info.get("id")

    if not email or not google_sub:
        raise HTTPException(status_code=400, detail="Incomplete user info from Google")

    # Link strategy:
    # - Prefer existing account by google_sub (new field) or legacy uuid==google_sub
    # - Fallback to existing account by email (local users who later sign in with Google)
    user = users_collection.find_one({
        "$or": [
            {"google_sub": google_sub},
            {"uuid": google_sub},
            {"email": email},
        ]
    })

    if user:
        user_uuid = user.get("uuid")
        jwt_version = user.get("jwt_version", 1)
        updates = {}

        if user.get("google_sub") != google_sub:
            updates["google_sub"] = google_sub

        if not user.get("is_verified", False):
            updates["is_verified"] = True

        # Ensure a role exists for legacy users.
        if not user.get("role"):
            updates["role"] = _role_for_email(email)

        # If this is a local account, keep its uuid stable; just link Google.
        if updates:
            users_collection.update_one({"_id": user["_id"]}, {"$set": updates})
    else:
        user_uuid = str(uuid.uuid4())
        jwt_version = 1
        users_collection.insert_one({
            "uuid": user_uuid,
            "google_sub": google_sub,
            "name": name,
            "email": email,
            "role": _role_for_email(email),
            "password": None,
            "auth_provider": "google",
            "is_verified": True,
            "jwt_version": jwt_version,
            "created_at": datetime.utcnow(),
        })

    # Fetch role from DB if possible (existing users), otherwise derive from email.
    role = None
    try:
        role = (users_collection.find_one({"uuid": user_uuid}) or {}).get("role")
    except Exception:
        role = None

    jwt_token = create_access_token({
        "sub": user_uuid,
        "email": email,
        "role": role or _role_for_email(email),
        "jwt_version": jwt_version,
    })

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    redirect_to = f"{FRONTEND_URL}/dashboard#access_token={jwt_token}"
    return RedirectResponse(redirect_to, status_code=302)


security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_token(token)

    # Backfill role for legacy tokens that did not include it.
    if not payload.get("role") and users_collection is not None:
        try:
            user = users_collection.find_one({"uuid": payload.get("sub")})
            if user and user.get("role"):
                payload["role"] = user.get("role")
        except Exception:
            pass

    return payload


@router.get("/me")
def get_user_info(current_user: dict = Depends(get_current_user)):

    _require_mongo()
    user = users_collection.find_one({"uuid": current_user.get("sub")})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "uuid": user["uuid"],
        "name": user["name"],
        "email": user["email"],
        "is_verified": user.get("is_verified", False),
        "auth_provider": user.get("auth_provider", "local"),
        "role": user.get("role", "owner"),
    }


@router.patch("/me")
def update_me(payload: UpdateProfileSchema, current_user: dict = Depends(get_current_user)):

    _require_mongo()
    user = users_collection.find_one({"uuid": current_user.get("sub")})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    updates = {}

    if payload.name is not None:
        name = payload.name.strip()
        if not name:
            raise HTTPException(status_code=400, detail="Name cannot be empty")
        updates["name"] = name

    if payload.email is not None:
        # For simplicity/safety: only allow email change for local accounts.
        if user.get("auth_provider", "local") != "local":
            raise HTTPException(status_code=400, detail="Email cannot be changed for this account")

        email = payload.email.lower().strip()
        existing = users_collection.find_one({"email": email, "uuid": {"$ne": user["uuid"]}})
        if existing:
            raise HTTPException(status_code=400, detail="Email already exists")
        updates["email"] = email

    if not updates:
        return {
            "message": "No changes",
            "user": {
                "uuid": user["uuid"],
                "name": user.get("name"),
                "email": user.get("email"),
                "is_verified": user.get("is_verified", False),
                "auth_provider": user.get("auth_provider", "local"),
                "role": user.get("role", "owner"),
            },
        }

    users_collection.update_one({"_id": user["_id"]}, {"$set": updates})
    user = users_collection.find_one({"_id": user["_id"]})

    return {
        "message": "Profile updated",
        "user": {
            "uuid": user["uuid"],
            "name": user.get("name"),
            "email": user.get("email"),
            "is_verified": user.get("is_verified", False),
            "auth_provider": user.get("auth_provider", "local"),
            "role": user.get("role", "owner"),
        },
    }


@router.post("/change-password")
@limiter.limit("3/minute")
def change_password(request: Request, payload: ChangePasswordSchema, current_user: dict = Depends(get_current_user)):

    _require_mongo()
    user = users_collection.find_one({"uuid": current_user.get("sub")})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    new_pw = (payload.new_password or "").strip()
    if len(new_pw) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters")

    existing_hash = user.get("password")
    if existing_hash:
        if not payload.current_password:
            raise HTTPException(status_code=400, detail="Current password is required")
        if not verify_password(payload.current_password, existing_hash):
            raise HTTPException(status_code=401, detail="Current password is incorrect")

    # If the account has no password (e.g., Google), allow setting one while authenticated.
    hashed = hash_password(new_pw)
    users_collection.update_one({"_id": user["_id"]}, {"$set": {"password": hashed, "auth_provider": user.get("auth_provider", "local")}})

    return {"message": "Password updated successfully"}
