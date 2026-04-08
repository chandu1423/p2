"""Load the trained eruption prediction model."""
import joblib

from config import MODEL_PATH, SENSOR_MODEL_PATH


def load_model():
    if not MODEL_PATH.exists():
        return None
    try:
        return joblib.load(MODEL_PATH)
    except Exception:
        return None


def load_sensor_model():
    if not SENSOR_MODEL_PATH.exists():
        return None
    try:
        return joblib.load(SENSOR_MODEL_PATH)
    except Exception:
        return None


MODEL = load_model()
SENSOR_MODEL = load_sensor_model()
