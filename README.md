## Volcanic Eruption–Aware Aviation Route Monitoring and Rerouting System

This project implements a **FastAPI-based decision support system** that combines a volcanic eruption prediction model, geospatial analysis, and an interactive web map to evaluate and reroute international flight paths exposed to volcanic ash.

### Features

- **Machine learning–driven volcano risk**  
  Uses a pre-trained eruption prediction model (`eruption_prediction_model.pkl`) when available, with a deterministic fallback heuristic so the app always runs.

- **Dynamic ash hazard zones**  
  Each volcano is given an eruption probability and an ash spread radius (km) based on its type (Stratovolcano, Caldera, etc.) and predicted probability.

- **Predefined international routes**  
  Includes realistic routes (e.g., Delhi → Jakarta, Mumbai → Tokyo, Bengaluru → Osaka, Delhi → Singapore) between Indian airports and airports in the Pacific Ring of Fire.

- **Segment-by-segment flight sampling**  
  Each route is discretized into multiple intermediate latitude–longitude points. Every point is checked against active ash zones using the Haversine distance formula.

- **Risk detection and intelligent rerouting**  
  If a route intersects an active ash zone, the system:
  - Flags the route as **high-risk**
  - Finds a nearby **safe alternate airport** outside all ash zones
  - Generates a new diversion path from origin to the alternate airport

- **Interactive Leaflet.js web map**  
  - Volcano markers and ash-radius circles
  - Original route (blue if safe, red if risky)
  - Rerouted diversion (green dashed line)
  - Auto-zoom to the current route and reroute

### Project Structure

- **Entry points**
  - `main.py` – Run with `python main.py` or `uvicorn app.main:app --reload`
  - `app.py` – Thin shim for `uvicorn app:app` (backward compatible)
- **Application package (`app/`)**
  - `app/main.py` – Creates FastAPI app, mounts static files, includes router
  - `app/models/` – Domain dataclasses (`Volcano`, `Airport`, `Route`) and Pydantic API schemas
  - `app/ml/` – Model loading (`loader.py`) and prediction/heuristic (`predict.py`)
  - `app/geo/` – Haversine distance and route interpolation
  - `app/data/` – Static data: airports, routes, volcanoes (with ML-derived risk)
  - `app/services/` – Route risk logic: active volcanoes, first encounter, alternate airport, custom volcano
  - `app/api/` – FastAPI router and route handlers (config, predict, analyze, custom, live)
- **Project root**
  - `config.py` – `BASE_DIR`, `MODEL_PATH`, `ERUPTION_THRESHOLD`
  - `templates/index.html` – Main UI (map + sidebar)
  - `static/js/main.js`, `static/css/style.css` – Frontend assets
  - `eruption_prediction_model.pkl` – Pre-trained classifier (optional)
  - `requirements.txt` – Python dependencies

### How to Run

1. Create and activate a virtual environment (recommended).
2. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

3. Ensure `eruption_prediction_model.pkl` is in the same folder as `app.py`.  
   If the model cannot be loaded, the app will automatically fall back to a heuristic probability calculation.

4. Start the FastAPI server (with Uvicorn):

   ```bash
   uvicorn app:app --reload --host 127.0.0.1 --port 8000
   ```

5. Open a browser and navigate to:

   ```text
   http://127.0.0.1:8000
   ```

6. Choose a predefined route from the dropdown and observe:
   - Volcanic activity snapshot in the sidebar
   - Route risk classification
   - Any rerouting to alternate airports on the live map

This system can be used as a **mini aviation safety lab**, a **college project**, or a **demo for combining ML, GIS, and web visualization** in disaster-aware transportation planning.

