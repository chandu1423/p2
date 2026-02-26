"""Eruption probability and ash radius prediction."""
from typing import List

import numpy as np

from app.ml.loader import MODEL


def heuristic_probability(features: List[float]) -> float:
    """
    Simple fallback score in [0, 1] combining activity indicators
    if the ML model is unavailable or incompatible.
    """
    if not features:
        return 0.1

    quakes, q_growth, so2, so2_growth, uplift, uplift_growth, thermal = features
    score = 0.0

    # Earthquake activity
    score += min(quakes / 400.0, 1.0) * 0.3
    score += max(min(q_growth / 50.0, 1.0), -1.0) * 0.1

    # Gas emissions
    score += min(so2 / 15.0, 1.0) * 0.25
    score += max(min(so2_growth / 5.0, 1.0), -1.0) * 0.1

    # Deformation
    score += min(uplift / 20.0, 1.0) * 0.15
    score += max(min(uplift_growth / 5.0, 1.0), -1.0) * 0.05

    # Thermal anomaly
    score += min(thermal, 1.0) * 0.2

    return max(0.0, min(score, 1.0))


def predict_eruption_probability(features: List[float]) -> float:
    """
    Use the trained ML model if available; otherwise fall back
    to a deterministic heuristic so the app always works.
    """
    if MODEL is None:
        return heuristic_probability(features)

    try:
        X = np.array(features, dtype=float).reshape(1, -1)
        if hasattr(MODEL, "predict_proba"):
            proba = MODEL.predict_proba(X)[0]
            p = float(proba[-1])
        else:
            p = float(MODEL.predict(X)[0])
    except Exception:
        return heuristic_probability(features)

    return max(0.0, min(p, 1.0))


def ash_radius_for(volcano_type: str, probability: float) -> float:
    """
    Compute ash spread radius (km) based on volcano type and probability.
    Values are illustrative and can be tuned.
    """
    base = {
        "Stratovolcano": 350.0,
        "Caldera": 400.0,
        "Shield": 250.0,
    }.get(volcano_type, 300.0)

    factor = 0.4 + 0.8 * probability
    return base * factor
