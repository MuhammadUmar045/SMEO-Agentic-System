import argparse
from datetime import datetime
from pathlib import Path
import uuid

from dotenv import load_dotenv
from pymongo import MongoClient


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed demo business and inventory for a user UUID")
    parser.add_argument("--owner-uuid", required=True, help="User UUID from /auth/me")
    args = parser.parse_args()

    env_path = Path(__file__).resolve().parents[1] / "backend" / ".env"
    load_dotenv(env_path)

    import os

    mongo_url = os.getenv("MONGO_URL", "mongodb://localhost:27017")
    db_name = os.getenv("MONGO_DB_NAME", "myapp")

    client = MongoClient(mongo_url, serverSelectionTimeoutMS=5000)
    client.admin.command("ping")
    db = client[db_name]

    businesses = db["businesses"]
    inventory = db["inventory"]

    business = businesses.find_one({"owner_uuid": args.owner_uuid})
    if not business:
        business = {
            "uuid": str(uuid.uuid4()),
            "owner_uuid": args.owner_uuid,
            "business_name": "Demo Mart",
            "business_type": "Retail",
            "business_address": "12 King Street",
            "city": "Lagos",
            "phone_number": "+2348000000000",
            "email": "demo@mart.com",
            "inventory_type": "General",
            "industry": "FMCG",
            "country": "Nigeria",
            "number_of_employees": 8,
            "created_at": datetime.utcnow(),
        }
        businesses.insert_one(business)

    business_uuid = business["uuid"]

    dummy_items = [
        {
            "name": "Coca Cola 50cl",
            "category": "Beverages",
            "price": 250.0,
            "cost_price": 180.0,
            "quantity": 120,
            "barcode": "INV-CC-001",
            "supplier": "Main Drinks Ltd",
        },
        {
            "name": "Indomie Chicken",
            "category": "Groceries",
            "price": 400.0,
            "cost_price": 290.0,
            "quantity": 200,
            "barcode": "INV-IN-002",
            "supplier": "Noodle Hub",
        },
        {
            "name": "Peak Milk 170g",
            "category": "Dairy",
            "price": 550.0,
            "cost_price": 430.0,
            "quantity": 7,
            "barcode": "INV-PM-003",
            "supplier": "Milk House",
        },
        {
            "name": "Golden Penny Spaghetti",
            "category": "Groceries",
            "price": 780.0,
            "cost_price": 620.0,
            "quantity": 9,
            "barcode": "INV-GP-004",
            "supplier": "Pasta Depot",
        },
    ]

    inserted = 0
    for item in dummy_items:
        exists = inventory.find_one({"business_uuid": business_uuid, "barcode": item["barcode"]})
        if exists:
            continue

        now = datetime.utcnow()
        doc = {
            "uuid": str(uuid.uuid4()),
            "business_uuid": business_uuid,
            **item,
            "created_at": now,
            "updated_at": now,
        }
        inventory.insert_one(doc)
        inserted += 1

    print(f"Business UUID: {business_uuid}")
    print(f"Inserted {inserted} new inventory items")


if __name__ == "__main__":
    main()
