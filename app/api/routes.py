"""FastAPI route handlers."""
from dataclasses import asdict
from typing import Any, Dict, List

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates

from config import BASE_DIR, ERUPTION_THRESHOLD
from app.data import AIRPORTS, ROUTES, VOLCANOES
from app.geo import haversine_km, interpolate_route_points
from app.models import (
    AnalyzeRouteRequest,
    CustomRouteRequest,
    CustomVolcano,
    LiveRouteRequest,
    Route,
    Volcano,
    SensorRiskRequest,
)
from app.ml.loader import SENSOR_MODEL
from app.services import (
    active_volcanoes,
    first_risk_encounter,
    make_volcano_from_custom,
    ranked_alternate_airports,
    safe_alternate_airport,
    volcanoes_near_route,
)

router = APIRouter()
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))


def _volcano_dict(v: Volcano) -> Dict[str, Any]:
    return {
        "id": v.id,
        "name": v.name,
        "country": v.country,
        "type": v.vtype,
        "latitude": v.latitude,
        "longitude": v.longitude,
        "probability": v.probability,
        "ash_radius_km": v.ash_radius_km,
    }


@router.get("/", response_class=HTMLResponse)
async def index(request: Request) -> HTMLResponse:
    return templates.TemplateResponse("index.html", {"request": request})


@router.get("/api/config")
async def api_config() -> Dict[str, Any]:
    return {
        "eruption_threshold": ERUPTION_THRESHOLD,
        "volcanoes": [_volcano_dict(v) for v in VOLCANOES.values()],
        "airports": [asdict(a) for a in AIRPORTS.values()],
        "routes": [asdict(r) for r in ROUTES.values()],
    }


@router.post("/api/predict_volcano")
async def api_predict_volcano(payload: CustomVolcano) -> Dict[str, Any]:
    v = make_volcano_from_custom(payload)
    return {
        **_volcano_dict(v),
        "is_hazardous": v.probability >= ERUPTION_THRESHOLD,
    }


@router.post("/api/predict_sensor_risk")
async def api_predict_sensor_risk(payload: SensorRiskRequest) -> Dict[str, Any]:
    import numpy as np
    
    # Fallback if no model loaded
    if SENSOR_MODEL is None:
        risk_score = (payload.eq * 10) + (payload.so2 * 0.1) + (payload.thermal * 0.1) + (payload.uplift * 2)
        if risk_score > 150:
            state = "danger"
        elif risk_score > 80:
            state = "warning"
        else:
            state = "safe"
    else:
        # Use ML Model
        X = np.array([[payload.eq, payload.so2, payload.thermal, payload.uplift]], dtype=float)
        state = str(SENSOR_MODEL.predict(X)[0])
    
    return {"risk_state": state}



@router.post("/api/analyze_route")
async def api_analyze_route(payload: AnalyzeRouteRequest) -> Dict[str, Any]:
    route_id = payload.route_id

    if not route_id or route_id not in ROUTES:
        return {"error": "Unknown route_id"}

    route = ROUTES[route_id]
    origin = AIRPORTS[route.origin]
    destination = AIRPORTS[route.destination]

    points = interpolate_route_points(
        origin.latitude,
        origin.longitude,
        destination.latitude,
        destination.longitude,
        samples=40,
    )

    all_volcanoes: List[Volcano] = list(VOLCANOES.values())
    route_volcanoes = volcanoes_near_route(points, all_volcanoes)
    encounter = first_risk_encounter(points, volcanoes=route_volcanoes)
    is_risky = encounter is not None

    response: Dict[str, Any] = {
        "route": asdict(route),
        "origin": asdict(origin),
        "destination": asdict(destination),
        "points": points,
        "is_risky": is_risky,
        "volcanoes_used": [_volcano_dict(v) for v in route_volcanoes],
    }

    if not is_risky:
        return response

    volcano: Volcano = encounter["volcano"]
    intersection_point = encounter["point"]
    alt = safe_alternate_airport(intersection_point)

    reroute_info = None
    if alt is not None:
        reroute_points = interpolate_route_points(
            origin.latitude,
            origin.longitude,
            alt.latitude,
            alt.longitude,
            samples=30,
        )
        reroute_points.extend(interpolate_route_points(
            alt.latitude,
            alt.longitude,
            destination.latitude,
            destination.longitude,
            samples=30,
        )[1:])
        reroute_info = {
            "alternate_airport": asdict(alt),
            "points": reroute_points,
        }

    response["risk_details"] = {
        "intersection_point": intersection_point,
        "intersection_index": encounter["index"],
        "volcano": _volcano_dict(volcano),
    }
    response["reroute"] = reroute_info
    return response


@router.post("/api/custom_route")
async def api_custom_route(payload: CustomRouteRequest) -> Dict[str, Any]:
    if payload.origin_code not in AIRPORTS or payload.destination_code not in AIRPORTS:
        return {"error": "Unknown origin or destination"}

    origin = AIRPORTS[payload.origin_code]
    destination = AIRPORTS[payload.destination_code]
    route = Route(
        id=f"{origin.code}-{destination.code}",
        origin=origin.code,
        destination=destination.code,
        label=f"{origin.city} → {destination.city}",
    )

    base_volcanoes: List[Volcano] = list(VOLCANOES.values())
    custom_list: List[Volcano] = []
    if payload.custom_volcano is not None:
        custom_list.append(make_volcano_from_custom(payload.custom_volcano))
    all_volcanoes = base_volcanoes + custom_list

    points = interpolate_route_points(
        origin.latitude,
        origin.longitude,
        destination.latitude,
        destination.longitude,
        samples=40,
    )
    route_volcanoes = volcanoes_near_route(points, all_volcanoes)
    encounter = first_risk_encounter(points, volcanoes=route_volcanoes)
    is_risky = encounter is not None

    response: Dict[str, Any] = {
        "route": asdict(route),
        "origin": asdict(origin),
        "destination": asdict(destination),
        "points": points,
        "is_risky": is_risky,
        "volcanoes_used": [_volcano_dict(v) for v in route_volcanoes],
    }

    if not is_risky:
        return response

    volcano = encounter["volcano"]
    intersection_point = encounter["point"]
    ranked = ranked_alternate_airports(intersection_point, volcanoes=all_volcanoes)

    reroute_info = None
    reroute_options: List[Dict[str, Any]] = []
    for entry in ranked:
        alt = entry["airport"]
        dist = entry["distance_km"]
        reroute_points = interpolate_route_points(
            origin.latitude,
            origin.longitude,
            alt.latitude,
            alt.longitude,
            samples=30,
        )
        reroute_points.extend(interpolate_route_points(
            alt.latitude,
            alt.longitude,
            destination.latitude,
            destination.longitude,
            samples=30,
        )[1:])
        reroute_options.append(
            {
                "alternate_airport": asdict(alt),
                "points": reroute_points,
                "distance_km": dist,
            }
        )

    if reroute_options:
        # First option is the primary suggested reroute
        reroute_info = reroute_options[0]

    response["risk_details"] = {
        "intersection_point": intersection_point,
        "intersection_index": encounter["index"],
        "volcano": _volcano_dict(volcano),
    }
    response["reroute"] = reroute_info
    response["reroute_options"] = reroute_options
    return response


@router.post("/api/live_route")
async def api_live_route(payload: LiveRouteRequest) -> Dict[str, Any]:
    """Analyze risk and rerouting for a predefined route with live aircraft position."""
    if payload.route_id not in ROUTES:
        return {"error": "Unknown route_id"}

    route = ROUTES[payload.route_id]
    origin = AIRPORTS[route.origin]
    destination = AIRPORTS[route.destination]

    base_points = interpolate_route_points(
        origin.latitude,
        origin.longitude,
        destination.latitude,
        destination.longitude,
        samples=40,
    )

    t = max(0.0, min(payload.journey_pct / 100.0, 1.0))
    live_point = {
        "lat": origin.latitude + (destination.latitude - origin.latitude) * t,
        "lon": origin.longitude + (destination.longitude - origin.longitude) * t,
    }

    best_idx = 0
    best_d = float("inf")
    for idx, pt in enumerate(base_points):
        d = haversine_km(live_point["lat"], live_point["lon"], pt["lat"], pt["lon"])
        if d < best_d:
            best_d = d
            best_idx = idx

    points: List[Dict[str, float]] = []
    for i, pt in enumerate(base_points):
        if i == best_idx:
            points.append(live_point)
        points.append(pt)

    all_volcanoes: List[Volcano] = list(VOLCANOES.values())
    if payload.custom_volcano is not None:
        all_volcanoes.append(make_volcano_from_custom(payload.custom_volcano))
    route_volcanoes = volcanoes_near_route(points, all_volcanoes)
    encounter = first_risk_encounter(points, volcanoes=route_volcanoes, start_index=best_idx)
    is_risky = encounter is not None

    live_threats: List[Dict[str, Any]] = []
    for v in active_volcanoes(all_volcanoes):
        d_live = haversine_km(live_point["lat"], live_point["lon"], v.latitude, v.longitude)
        if d_live <= v.ash_radius_km:
            live_threats.append({
                **_volcano_dict(v),
                "distance_km": d_live,
            })

    response: Dict[str, Any] = {
        "route": asdict(route),
        "origin": asdict(origin),
        "destination": asdict(destination),
        "points": points,
        "is_risky": is_risky,
        "live_point": live_point,
        "buffer_degrees": 1.0,
        "volcanoes_used": [_volcano_dict(v) for v in route_volcanoes],
        "live_threats": live_threats,
    }

    if not is_risky:
        return response

    volcano = encounter["volcano"]
    intersection_point = encounter["point"]
    buffer_deg = 1.0
    ranked = ranked_alternate_airports(
        intersection_point,
        volcanoes=all_volcanoes,
        live_point=live_point,
        buffer_degrees=buffer_deg,
    )

    reroute_info = None
    reroute_options: List[Dict[str, Any]] = []
    for entry in ranked:
        alt = entry["airport"]
        dist = entry["distance_km"]
        reroute_points = interpolate_route_points(
            live_point["lat"],
            live_point["lon"],
            alt.latitude,
            alt.longitude,
            samples=30,
        )
        reroute_points.extend(interpolate_route_points(
            alt.latitude,
            alt.longitude,
            destination.latitude,
            destination.longitude,
            samples=30,
        )[1:])
        reroute_options.append(
            {
                "alternate_airport": asdict(alt),
                "points": reroute_points,
                "distance_km": dist,
            }
        )

    if reroute_options:
        reroute_info = reroute_options[0]

    response["risk_details"] = {
        "intersection_point": intersection_point,
        "intersection_index": encounter["index"],
        "volcano": _volcano_dict(volcano),
    }
    response["reroute"] = reroute_info
    response["reroute_options"] = reroute_options
    return response
