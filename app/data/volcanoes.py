"""Volcano data with ML-derived probability and ash radius."""
from typing import Dict

from app.ml.predict import ash_radius_for, predict_eruption_probability
from app.models import Volcano


def init_volcanoes() -> Dict[str, Volcano]:
    """
    Representative sample of volcanoes around the Pacific Ring of Fire and Asia.
    Feature values are loosely based on the enhanced dataset.
    """
    volcanoes = [
        Volcano(
            id="SAKURAJIMA",
            name="Sakurajima",
            country="Japan",
            vtype="Stratovolcano",
            latitude=31.5850,
            longitude=130.6570,
            features=[414, 15, 14.62, 1.51, 18.29, -0.45, 1.0],
        ),
        Volcano(
            id="FUJI",
            name="Mount Fuji",
            country="Japan",
            vtype="Stratovolcano",
            latitude=35.3606,
            longitude=138.7274,
            features=[68, 21, 4.59, 0.17, 3.65, 0.94, 0.31],
        ),
        Volcano(
            id="MERAPI",
            name="Mount Merapi",
            country="Indonesia",
            vtype="Stratovolcano",
            latitude=-7.5407,
            longitude=110.4461,
            features=[260, 25, 10.5, 0.9, 9.2, 0.8, 0.85],
        ),
        Volcano(
            id="SINABUNG",
            name="Mount Sinabung",
            country="Indonesia",
            vtype="Stratovolcano",
            latitude=3.1700,
            longitude=98.3920,
            features=[220, 18, 9.0, 0.7, 7.8, 0.6, 0.8],
        ),
        Volcano(
            id="TAAL",
            name="Taal Volcano",
            country="Philippines",
            vtype="Caldera",
            latitude=14.0020,
            longitude=120.9930,
            features=[150, 12, 8.2, 0.9, 5.5, 0.7, 0.75],
        ),
        Volcano(
            id="MAYON",
            name="Mayon",
            country="Philippines",
            vtype="Stratovolcano",
            latitude=13.2570,
            longitude=123.6850,
            features=[180, 15, 7.5, 0.8, 6.3, 0.8, 0.7],
        ),
        Volcano(
            id="AGUNG",
            name="Agung",
            country="Indonesia",
            vtype="Stratovolcano",
            latitude=-8.3430,
            longitude=115.5080,
            features=[200, 20, 9.8, 1.1, 8.1, 0.9, 0.9],
        ),
    ]

    result: Dict[str, Volcano] = {}
    for v in volcanoes:
        p = predict_eruption_probability(v.features)
        r = ash_radius_for(v.vtype, p)
        v.probability = p
        v.ash_radius_km = r
        result[v.id] = v
    return result
