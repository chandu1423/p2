"""Domain model dataclasses."""
from __future__ import annotations

from dataclasses import dataclass
from typing import List


@dataclass
class Volcano:
    id: str
    name: str
    country: str
    vtype: str
    latitude: float
    longitude: float
    features: List[float]
    probability: float = 0.0
    ash_radius_km: float = 0.0


@dataclass
class Airport:
    code: str
    name: str
    city: str
    country: str
    latitude: float
    longitude: float


@dataclass
class Route:
    id: str
    origin: str
    destination: str
    label: str
