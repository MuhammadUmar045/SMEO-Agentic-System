from pymongo import MongoClient
from app.config import MONGO_URL, MONGO_DB_NAME


client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000)

try:
	client.admin.command("ping")
	_mongo_connected = True
	print("✅ MongoDB Connected")
except Exception as exc:
	_mongo_connected = False
	print(f"⚠️ MongoDB not connected: {exc}")


db = client[MONGO_DB_NAME] if _mongo_connected else None

users_collection = db["users"] if db is not None else None
businesses_collection = db["businesses"] if db is not None else None

# Agentic system collections (v1 prototype)
approvals_collection = db["approvals"] if db is not None else None
audit_collection = db["audit"] if db is not None else None
comms_drafts_collection = db["comms_drafts"] if db is not None else None
