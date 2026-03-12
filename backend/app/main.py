from dotenv import load_dotenv
import os
load_dotenv()

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.sessions import SessionMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from app.config import SECRET_KEY
from app.routes.auth_routes import router
from app.routes.business_routes import router as business_router
from app.routes.planner_routes import router as planner_router
from app.routes.approvals_routes import router as approvals_router
from app.routes.finance_routes import router as finance_router
from app.routes.inventory_routes import router as inventory_router
from app.routes.comms_routes import router as comms_router
from app.routes.admin_routes import router as admin_router

limiter = Limiter(key_func=get_remote_address)

app = FastAPI()
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Enable CORS — explicit methods and headers only
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_URL", "http://localhost:3000")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-CSRF-Token"],
)

app.add_middleware(
    SessionMiddleware,
    secret_key=SECRET_KEY,
    same_site="lax",
)

app.include_router(router)
app.include_router(business_router)
app.include_router(planner_router)
app.include_router(approvals_router)
app.include_router(finance_router)
app.include_router(inventory_router)
app.include_router(comms_router)
app.include_router(admin_router)

@app.get("/")
def home():
    return {"message": "App running successfully."}
