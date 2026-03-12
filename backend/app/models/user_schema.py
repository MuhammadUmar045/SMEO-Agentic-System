from pydantic import BaseModel, EmailStr
from typing import Any, Optional

class RegisterSchema(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginSchema(BaseModel):
    email: EmailStr
    password: str


class UpdateProfileSchema(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    preferences: Optional[dict[str, Any]] = None


class ChangePasswordSchema(BaseModel):
    current_password: Optional[str] = None
    new_password: str
