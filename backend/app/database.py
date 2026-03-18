from pymongo import MongoClient
from app.config import MONGO_URL, MONGO_DB_NAME


client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000)

try:
    client.admin.command("ping")
except Exception as exc:
    raise RuntimeError(f"Failed to connect to MongoDB: {exc}") from exc

db = client[MONGO_DB_NAME]

users_collection = db["users"]
businesses_collection = db["businesses"]
inventory_collection = db["inventory"]
approvals_collection = db["approvals"]
audit_collection = db["audit"]
comms_drafts_collection = db["comms_drafts"]
