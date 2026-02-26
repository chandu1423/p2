"""Route risk analysis and alternate airport selection."""
from __future__ import annotations

from typing import Any, Dict, List, Optional

from config import ERUPTION_THRESHOLD

from app.data import AIRPORTS, VOLCANOES
from app.geo import haversine_km, interpolate_route_points
from app.ml.predict import ash_radius_for, predict_eruption_probability
from app.models import Airport, CustomVolcano, Volcano


def active_volcanoes(volcanoes: Optional[List[Volcano]] = None) -> List[Volcano]:
    source = volcanoes if volcanoes is not None else list(VOLCANOES.values())
    return [v for v in source if v.probability >= ERUPTION_THRESHOLD]


def first_risk_encounter(
    points: List[Dict[str, float]],
    volcanoes: Optional[List[Volcano]] = None,
    start_index: int = 0,
) -> Optional[Dict[str, Any]]:
    """
    Return details of the first point along the route that enters
    an active volcano ash radius, if any.
    """
    dangerous = active_volcanoes(volcanoes)
    if not dangerous:
        return None

    if start_index < 0:
        start_index = 0

    for idx in range(start_index, len(points)):
        pt = points[idx]
        lat, lon = pt["lat"], pt["lon"]
        for v in dangerous:
            d = haversine_km(lat, lon, v.latitude, v.longitude)
            if d <= v.ash_radius_km:
                return {
                    "index": idx,
                    "point": pt,
                    "volcano": v,
                    "distance_km": d,
                }
    return None


def safe_alternate_airport(
    intersection_point: Dict[str, float],
    volcanoes: Optional[List[Volcano]] = None,
    live_point: Optional[Dict[str, float]] = None,
    buffer_degrees: float = 0.0,
) -> Optional[Airport]:
    """Choose the nearest airport that is outside all active ash zones."""
    lat = intersection_point["lat"]
    lon = intersection_point["lon"]
    dangerous = active_volcanoes(volcanoes)

    best_airport: Optional[Airport] = None
    best_dist = float("inf")

    for airport in AIRPORTS.values():
        inside = False
        for v in dangerous:
            d = haversine_km(airport.latitude, airport.longitude, v.latitude, v.longitude)
            if d <= v.ash_radius_km:
                inside = True
                break
        if inside:
            continue

        if live_point is not None and buffer_degrees > 0.0:
            dlat_live = abs(airport.latitude - live_point["lat"])
            dlon_live = abs(airport.longitude - live_point["lon"])
            if dlat_live <= buffer_degrees and dlon_live <= buffer_degrees:
                continue

        d_route = haversine_km(lat, lon, airport.latitude, airport.longitude)
        if d_route < best_dist:
            best_dist = d_route
            best_airport = airport

    return best_airport


def get_alternate_airports(
    intersection_point: Dict[str, float],
    volcanoes: Optional[List[Volcano]] = None,
    live_point: Optional[Dict[str, float]] = None,
    buffer_degrees: float = 0.0,
    count: int = 2,
) -> List[Dict[str, Any]]:
    """
    Return multiple alternate airports (up to 'count') that are outside all active ash zones,
    sorted by distance from the intersection point.
    """
    lat = intersection_point["lat"]
    lon = intersection_point["lon"]
    dangerous = active_volcanoes(volcanoes)

    safe_airports: List[Dict[str, Any]] = []

    for airport in AIRPORTS.values():
        inside = False
        for v in dangerous:
            d = haversine_km(airport.latitude, airport.longitude, v.latitude, v.longitude)
            if d <= v.ash_radius_km:
                inside = True
                break
        if inside:
            continue

        if live_point is not None and buffer_degrees > 0.0:
            dlat_live = abs(airport.latitude - live_point["lat"])
            dlon_live = abs(airport.longitude - live_point["lon"])
            if dlat_live <= buffer_degrees and dlon_live <= buffer_degrees:
                continue

        d_route = haversine_km(lat, lon, airport.latitude, airport.longitude)
        safe_airports.append({
            "airport": airport,
            "distance_km": d_route,
        })

    # Sort by distance and return top 'count' airports
    safe_airports.sort(key=lambda x: x["distance_km"])
    return safe_airports[:count]


def volcanoes_near_route(
    points: List[Dict[str, float]],
    volcanoes: List[Volcano],
    distance_padding_km: float = 150.0,
) -> List[Volcano]:
    """
    Return volcanoes relevant for a given route: at least one point on the route
    lies within (ash_radius + padding) km.
    """
    relevant: List[Volcano] = []
    for v in volcanoes:
        max_radius = v.ash_radius_km + distance_padding_km
        for pt in points:
            d = haversine_km(pt["lat"], pt["lon"], v.latitude, v.longitude)
            if d <= max_radius:
                relevant.append(v)
                break
    return relevant


def make_volcano_from_custom(data: CustomVolcano) -> Volcano:
    features = [
        data.earthquakes_24h,
        data.eq_growth_rate,
        data.so2_ppm,
        data.so2_growth_rate,
        data.ground_uplift_mm,
        data.uplift_growth_rate,
        data.thermal_index,
    ]
    volcano = Volcano(
        id=f"CUSTOM_{data.name.upper()}",
        name=data.name,
        country=data.country,
        vtype=data.vtype,
        latitude=data.latitude,
        longitude=data.longitude,
        features=features,
    )
    p = predict_eruption_probability(features)
    r = ash_radius_for(volcano.vtype, p)
    volcano.probability = p
    volcano.ash_radius_km = r
    return volcano
