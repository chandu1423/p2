"""Application factory: creates and configures the FastAPI app."""
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from config import BASE_DIR
from app.api import router


def create_app() -> FastAPI:
    app = FastAPI(title="Volcanic Eruption–Aware Aviation Routing API")
    app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")
    app.include_router(router)
    return app


app = create_app()
