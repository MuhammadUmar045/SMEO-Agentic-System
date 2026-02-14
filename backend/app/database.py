from pymongo import MongoClient
from app.config import MONGO_URL, MONGO_DB_NAME

client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=5000)
client.admin.command("ping")

print("✅ MongoDB Connected")

db = client[MONGO_DB_NAME]
users_collection = db["users"]
businesses_collection = db["businesses"]
