from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.config import FRONTEND_URL, SECRET_KEY
from app.routes.auth_routes import router as auth_router
from app.routes.business_routes import router as business_router
from app.routes.inventory_routes import router as inventory_router
from app.routes.finance_routes import router as finance_router
from app.routes.planner_routes import router as planner_router
from app.routes.approvals_routes import router as approvals_router
from app.routes.comms_routes import router as comms_router

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(
    SessionMiddleware,
    secret_key=SECRET_KEY,
    same_site="lax",
)

app.include_router(auth_router)
app.include_router(business_router)
app.include_router(inventory_router)
app.include_router(finance_router)
app.include_router(planner_router)
app.include_router(approvals_router)
app.include_router(comms_router)

@app.get("/")
def health():
    return {"message": "App running successfully."}
