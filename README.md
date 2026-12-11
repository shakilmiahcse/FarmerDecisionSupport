# AgriPulse DSS

**A bilingual precision-agriculture decision-support prototype for smallholder farmers.**

AgriPulse brings plot context, weather forecasts, crop suitability, market-risk scenarios, and cost modelling into one farmer workspace. It combines a React/TypeScript frontend, a FastAPI service, local scikit-learn models, SQLite persistence, and Open-Meteo forecast data.

> **Prototype and data notice:** Model scores are measured on synthetic holdout data, not independent field trials. Market prices, regional planting pressure, and currency conversion are catalog assumptions—not live market feeds. Treat recommendations as decision support, verify local conditions, and consult an agronomist where appropriate.

## Product capabilities

| Area | What it does |
| --- | --- |
| Public field overview | Shows location-aware forecast signals, season context, and market-model scenarios before sign-in. |
| Farm workspace | Saves a farm profile, soil inputs, area, labor wage, budget, and selected crop in SQLite. |
| Crop advisor | Ranks a 104-crop catalog using agronomic fit, yield estimates, modeled market risk, and risk-adjusted economics. |
| Weather and irrigation | Uses a 72-hour Open-Meteo forecast for rain, wind, ET₀, and a generic 3–9 cm soil-moisture index; includes irrigation, spray-window, and pest-weather guidance. Offline and demo scenarios are labeled separately from API forecasts. |
| Soil sensors | Registers multiple HTTPS-connected soil probes to saved plots and named zones, displays incoming readings, supports per-probe dry/field-capacity calibration, and uses fresh calibrated readings for the selected plot's irrigation advice. |
| Market radar | Explores catalog-based harvest-price and oversupply scenarios. The inputs are illustrative and are not current quotations or measured acreage. |
| Cost and profit lab | Compares chemical, organic, and integrated strategies; estimates cost breakdowns, break-even price, ROI, and a downside-price scenario. |
| Crop follow-up | Tracks crop stages, care tasks, decision logs, and estimated savings. |
| Location and language | Supports Bengali/English, location search, GPS-aware location context, travel mode, and ten regional presets. |
| Model transparency | Exposes model metadata and synthetic evaluation metrics through an interactive model card and FastAPI OpenAPI docs. |

## Engineering highlights

- Typed React components and TypeScript API contracts.
- FastAPI endpoints with Pydantic request/response schemas.
- Reproducible local model training with fixed random seeds and persisted Joblib artifacts.
- A forecast client with location-aware caching and an explicit climatology fallback.
- API-key-authenticated IoT ingestion for multiple farm-zone soil sensors, with one-time secret display and bounded reading retention.
- Separated service modules for weather decisions, crop advice, market scenarios, economics, and crop follow-up.
- Bilingual UI and domain copy for farmer-facing workflows.
- Backend tests covering API workflows, weather parsing, cache precision, and irrigation thresholds.

## Architecture

```mermaid
flowchart LR
    UI["React 19 · TypeScript · Tailwind CSS · Recharts"]
    API["FastAPI · Pydantic"]
    DB["SQLite<br/>Farm profiles · Decisions · Logs"]
    ML["scikit-learn · Joblib<br/>Suitability · Yield · Cobweb scenarios"]
    WX["Open-Meteo<br/>72-hour forecast"]
    ENG["Domain services<br/>Weather · Economics · Follow-up"]

    SENSOR["HTTPS sensor / gateway"]
    UI <--> API
    SENSOR -->|"X-Sensor-Key · moisture_pct"| API
    API <--> DB
    API --> ML
    API --> WX
    API --> ENG
```

## Model evaluation snapshot

These are reproducible **synthetic-data benchmarks**, not evidence of field accuracy. In particular, the 104-class crop classifier has low Top-3 accuracy and should not be treated as a validated recommendation model.

| Model | Evaluation | Current benchmark |
| --- | --- | --- |
| Crop Suitability Classifier | Synthetic holdout; 104 crop classes | Top-1 accuracy **11.68%** · Top-3 accuracy **21.11%** · Macro-F1 **0.1008** · 3-fold CV Macro-F1 **0.0974** |
| Agronomic Yield Forecaster | Synthetic holdout; kg/ha regression | R² **0.9393** · MAE **654.1 kg/ha** · MAPE **11.3%** |
| Cobweb Harvest-Price Model | Synthetic holdout; harvest-to-baseline price ratio | R² **0.9143** · MAE **0.0392 ratio** |

The yield intervals are the 15th–85th percentile of tree predictions (ensemble spread), not calibrated confidence intervals. The market model is trained on generated scenarios; its evaluation does not establish accuracy on real market prices.

## Run locally

### Prerequisites

- Python 3.12
- Node.js 22 and npm
- Git

### 1. Start the API

```bash
cd backend
python -m venv .venv
```

Activate the environment:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Install dependencies, train the local models, then run the API:

```bash
python -m pip install -r requirements.txt
python -m app.ml.train_models
uvicorn app.main:app --reload --port 8000
```

- API health: `http://127.0.0.1:8000/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://127.0.0.1:8000` during development. The public page includes a demo entry point.

### Docker

From the repository root:

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- API docs: `http://localhost:8000/docs`

The backend image trains the local ML artifacts during its build.

## API surface

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/public/overview` | Public location-aware overview and benchmark metrics |
| `GET` | `/api/v1/meta/catalog` | Crop, region, soil-default, and currency metadata |
| `GET` | `/api/v1/location/search` | Location search |
| `GET` | `/api/v1/location/season` | Season estimate for coordinates |
| `POST` | `/api/v1/auth/register` · `/api/v1/auth/login` | Account registration and sign-in |
| `GET` · `PUT` | `/api/v1/profile/dashboard` · `/api/v1/profile/farm` | Personalized dashboard and saved farm profile |
| `GET` · `POST` | `/api/v1/plots` | List a farmer's saved plots or register a new plot |
| `PUT` | `/api/v1/plots/{plot_id}/default` | Choose which saved plot drives farm-location irrigation advice |
| `GET` · `POST` | `/api/v1/sensors` | List or register the signed-in farmer's soil sensors |
| `PUT` · `DELETE` | `/api/v1/sensors/{sensor_id}/calibration` · `/api/v1/sensors/{sensor_id}` | Calibrate or deactivate a farmer-owned sensor |
| `POST` | `/api/v1/iot/soil-sensors/{device_uid}/readings` | Ingest a device reading using its `X-Sensor-Key` |
| `GET` | `/api/v1/weather/advisory` | Forecast-driven irrigation, spray, and pest-weather guidance |
| `POST` | `/api/v1/decisions/crop-advisor` | Crop ranking and plot-level yield/economic estimates |
| `GET` | `/api/v1/market/oversupply` | Catalog-based market scenario radar |
| `POST` | `/api/v1/decisions/economics` | Cost, profit, ROI, and price-stress simulation |
| `GET` | `/api/v1/ml/model-card` | Model metadata and evaluation metrics |

### Soil sensor setup

1. In the signed-in farm workspace, save a plot under **Soil Sensors** if it is not already listed. Add each sensor from the sensor modal by searching for and selecting its plot, then entering the sensor's installation zone. Existing sensors and zones are shown before registration. Completed farm profiles are migrated to a default plot, and legacy sensors are assigned to it.
2. Save the API key shown after registration. The key is displayed once and stored only as a hash.
3. Connect a sensor or gateway to the displayed HTTPS endpoint. Send JSON such as `{"moisture_pct": 28.4}` with `X-Sensor-Key: <device-key>`. A sample request is provided in the UI.
4. Configure each probe with measured raw readings for dry soil and field capacity. The app maps that device-specific range to a 0–100 calibrated moisture index; do not use air or water readings as soil calibration.
5. The UI polls readings every 15 seconds. A reading older than 30 minutes is stale. Only fresh, calibrated readings on the plot selected for irrigation advice affect the saved home-farm decision; the driest calibrated reading on that plot is used. Home sensors are deliberately excluded in Travel Mode so they cannot influence advice for another location.

Use an HTTPS-reachable deployment for real devices; a `localhost` endpoint is only reachable from the machine running the app. Follow the probe manufacturer's installation guidance and verify the field before acting on irrigation advice. This feature provides decision support and does not switch pumps or valves.

## Tests and build

Backend tests:

```bash
cd backend
python -m pytest -v
```

Frontend type-check and production build:

```bash
cd frontend
npm run build
```

## Repository layout

```text
backend/
  app/api/routes/       FastAPI endpoints
  app/ml/               Dataset generation, training, inference, model metadata
  app/services/         Agriculture and economics domain services
  app/db/               SQLite persistence
  tests/                Backend API and domain tests
frontend/
  src/components/       Public site and farmer-workspace UI
  src/services/         Typed API client
  src/i18n/             Bengali/English text and currency formatting
```

## Data limitations and next validation steps

- The agronomic catalog and training labels are generated from configured crop profiles; local field-trial data is not included.
- Market prices, storage fill, and regional area changes are illustrative catalog inputs. No live commodity-price source is connected.
- Currency conversions are fixed indicative values, not live exchange rates.
- Open-Meteo provides forecasts, not farm-gate observations. Without a fresh calibrated sensor, soil moisture remains a generic 3–9 cm modeled index. Sensor calibration depends on the probe and soil; it does not replace agronomic field checks.
- Validate the models on time- and location-separated real observations before using them for operational decisions.
