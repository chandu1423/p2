"""Flight route data."""
from typing import Dict

from app.models import Route


def init_routes() -> Dict[str, Route]:
    routes = [
        Route("DEL-CGK", "DEL", "CGK", "Delhi → Jakarta"),
        Route("BOM-NRT", "BOM", "NRT", "Mumbai → Tokyo (Narita)"),
        Route("BLR-KIX", "BLR", "KIX", "Bengaluru → Osaka (Kansai)"),
        Route("DEL-SIN", "DEL", "SIN", "Delhi → Singapore"),
        Route("BOM-DPS", "BOM", "DPS", "Mumbai → Bali"),
        Route("HYD-BKK", "HYD", "BKK", "Hyderabad → Bangkok"),
    ]
    return {r.id: r for r in routes}
