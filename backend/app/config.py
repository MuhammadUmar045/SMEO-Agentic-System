import os
from pathlib import Path

from dotenv import load_dotenv

ENV_PATH = Path(__file__).resolve().parents[1] / ".env"  # backend/.env
load_dotenv(dotenv_path=ENV_PATH)

MONGO_URL = os.getenv("MONGO_URL") or "mongodb://localhost:27017"
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME") or "myapp"
SECRET_KEY = os.getenv("SECRET_KEY") or "your-secret-key-change-this-in-production"
ALGORITHM = os.getenv("ALGORITHM") or "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES") or "30")

_INSECURE_DEFAULTS = (
	"your-secret-key-change-this-in-production",
	"secret",
	"changeme",
	"password",
)
if SECRET_KEY.lower() in _INSECURE_DEFAULTS or len(SECRET_KEY) < 32:
	raise RuntimeError(
		"SECRET_KEY is insecure or too short (min 32 chars). "
		"Set a strong SECRET_KEY in backend/.env before starting the server."
	)

EMAIL_USER = os.getenv("EMAIL_USER") or ""
EMAIL_PASS = os.getenv("EMAIL_PASS") or ""

if not MONGO_URL:
	raise RuntimeError("MONGO_URL is not set. Add it to backend/.env")

# Common Atlas mistake: leaving the placeholder in the connection string.
if "<db_password>" in MONGO_URL or "<password>" in MONGO_URL:
	raise RuntimeError(
		"MONGO_URL contains a password placeholder (<db_password>/<password>). "
		"Replace it with your real MongoDB Atlas database user password (URL-encode special characters)."
	)
