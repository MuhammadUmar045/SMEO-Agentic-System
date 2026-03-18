import os
from pathlib import Path

from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"  # backend/.env
load_dotenv(dotenv_path=ENV_PATH)

MONGO_URL = os.getenv("MONGO_URL") or "mongodb://localhost:27017"
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME") or "myapp"
SECRET_KEY = os.getenv("SECRET_KEY")
ALGORITHM = os.getenv("ALGORITHM") or "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES") or "30")

EMAIL_USER = os.getenv("EMAIL_USER") or ""
EMAIL_PASS = os.getenv("EMAIL_PASS") or ""
FRONTEND_URL = os.getenv("FRONTEND_URL") or "http://localhost:3000"
BACKEND_URL = os.getenv("BACKEND_URL") or "http://localhost:8001"
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID") or ""
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET") or ""

if not SECRET_KEY:
	raise RuntimeError("SECRET_KEY is required. Set it in backend/.env")

if not MONGO_URL:
	raise RuntimeError("MONGO_URL is not set. Add it to backend/.env")

# Common Atlas mistake: leaving the placeholder in the connection string.
if "<db_password>" in MONGO_URL or "<password>" in MONGO_URL:
	raise RuntimeError(
		"MONGO_URL contains a placeholder password (for example <db_password>). "
		"Replace it with a real password in backend/.env."
	)
