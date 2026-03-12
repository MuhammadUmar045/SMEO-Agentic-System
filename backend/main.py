"""Uvicorn entrypoint.

This file exists so you can run:

    uvicorn main:app --reload

from the backend/ directory.

The actual FastAPI application is defined in app/main.py.
"""

from app.main import app  # noqa: F401
