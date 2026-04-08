"""Pydantic request/response schemas for the API."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


class AnalyzeRouteRequest(BaseModel):
    route_id: str


class CustomVolcano(BaseModel):
    name: str
    country: str = "Custom"
    vtype: str
    latitude: float
    longitude: float
    earthquakes_24h: float
    eq_growth_rate: float
    so2_ppm: float
    so2_growth_rate: float
    ground_uplift_mm: float
    uplift_growth_rate: float
    thermal_index: float


class CustomRouteRequest(BaseModel):
    origin_code: str
    destination_code: str
    custom_volcano: Optional[CustomVolcano] = None


class LiveRouteRequest(BaseModel):
    route_id: str
    journey_pct: float  # 0–100 % of route completed
    custom_volcano: Optional[CustomVolcano] = None


class SensorRiskRequest(BaseModel):
    eq: float
    so2: float
    thermal: float
    uplift: float
