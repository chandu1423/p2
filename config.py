"""Application configuration and constants."""
from pathlib import Path

BASE_DIR = Path(__file__).parent
MODEL_PATH = BASE_DIR / "eruption_prediction_model.pkl"
SENSOR_MODEL_PATH = BASE_DIR / "sensor_model.pkl"

ERUPTION_THRESHOLD = 0.5
