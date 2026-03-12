from fastapi import Depends, HTTPException

from app.routes.auth_routes import get_current_user


def require_role(*allowed_roles: str):
    """Dependency factory to enforce a user role.

    Roles are carried in the verified JWT payload as `role`.
    """

    allowed = set(allowed_roles)

    def _dep(user: dict = Depends(get_current_user)):
        role = (user or {}).get("role") or "owner"
        if role not in allowed:
            raise HTTPException(status_code=403, detail="Forbidden")
        return user

    return _dep
