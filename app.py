"""
Thin entry point for backward compatibility.
Use: uvicorn app:app
Or run: python main.py
"""
from app.main import app

__all__ = ["app"]
