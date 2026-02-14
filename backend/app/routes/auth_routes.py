from fastapi import APIRouter, HTTPException
from app.database import users_collection
from app.models.user_schema import RegisterSchema, LoginSchema
from app.models.user_model import create_user_dict
from app.auth.password_handler import hash_password, verify_password
from app.auth.jwt_handler import create_access_token, verify_token
from app.auth.email_handler import generate_verification_token, send_verification_email
from fastapi import Request, Depends
from fastapi.responses import RedirectResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import os
from app.auth.google_oauth import oauth
import uuid
from datetime import datetime


router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/register")
def register(user: RegisterSchema):

    if users_collection.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already exists")

    token = generate_verification_token()
    hashed = hash_password(user.password)

    new_user = create_user_dict(user.name, user.email, hashed, token)
    users_collection.insert_one(new_user)

    send_verification_email(user.email, token)

    jwt_token = create_access_token({
        "sub": new_user["uuid"],
        "email": new_user["email"],
        "jwt_version": new_user["jwt_version"],
    })

    return {
        "message": "Registered successfully. Check your email to verify your account.",
        "access_token": jwt_token,
    }


@router.get("/verify")
def verify_email(token: str):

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
        "jwt_version": user["jwt_version"]
    })

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    redirect_to = f"{FRONTEND_URL}/auth/success#access_token={jwt_token}"
    return RedirectResponse(redirect_to, status_code=302)


@router.post("/login")
def login(data: LoginSchema):

    user = users_collection.find_one({"email": data.email})

    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({
        "sub": user["uuid"],
        "email": user["email"],
        "jwt_version": user["jwt_version"]
    })

    return {"access_token": token}


@router.get("/google/login")
async def google_login(request: Request):
    redirect_uri = request.url_for("google_callback")
    return await oauth.google.authorize_redirect(request, redirect_uri)


@router.get("/google/callback")
async def google_callback(request: Request):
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
            "password": None,
            "auth_provider": "google",
            "is_verified": True,
            "jwt_version": jwt_version,
            "created_at": datetime.utcnow(),
        })

    jwt_token = create_access_token({
        "sub": user_uuid,
        "email": email,
        "jwt_version": jwt_version,
    })

    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    redirect_to = f"{FRONTEND_URL}/dashboard#access_token={jwt_token}"
    return RedirectResponse(redirect_to, status_code=302)


security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = verify_token(token)
    return payload


@router.get("/me")
def get_user_info(current_user: dict = Depends(get_current_user)):
    user = users_collection.find_one({"uuid": current_user.get("sub")})
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "uuid": user["uuid"],
        "name": user["name"],
        "email": user["email"],
        "is_verified": user.get("is_verified", False),
        "auth_provider": user.get("auth_provider", "local"),
    }
