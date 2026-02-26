"""Static data: airports, routes, and volcanoes."""
from app.data.airports import init_airports
from app.data.routes import init_routes
from app.data.volcanoes import init_volcanoes

AIRPORTS = init_airports()
ROUTES = init_routes()
VOLCANOES = init_volcanoes()

__all__ = ["AIRPORTS", "ROUTES", "VOLCANOES", "init_airports", "init_routes", "init_volcanoes"]
