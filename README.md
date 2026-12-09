# AgriPulse DSS — Precision Farmer Decision Support System (কৃষি-সহায়ক)

[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-Local%20ML-F7931E?logo=scikitlearn)](https://scikit-learn.org/)
[![React](https://img.shields.io/badge/React-19%20%2B%20TypeScript-61DAFB?logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC?logo=tailwindcss)](https://tailwindcss.com/)
[![Bilingual](https://img.shields.io/badge/UI-বাংলা%20%2F%20English-16A34A)](#)

**AgriPulse DSS** is a full-stack, local-ML-powered **Precision Agriculture Decision Support System** engineered to eliminate the most costly mistakes smallholder and commercial farmers face:

1. **Pre-Rain Irrigation & Spray Loss Prevention** — Integrates live **Open-Meteo** 72-hour hourly precipitation, FAO-56 evapotranspiration (`ET0`), wind speed, and root-zone soil moisture (`0–9 cm`) to issue actionable `HOLD IRRIGATION` alerts before incoming rain (saving fuel, labor, and fertilizer leaching).
2. **Anti-Herd Market Crash ("Cobweb Trap") Radar** — Uses a locally trained Gradient Boosting model grounded in the **Cobweb Theorem** to detect when farmers are rushing into high-spot-price crops (e.g., Potato, Tomato, Onion), predict harvest-time price drops, and recommend safer under-planted alternatives.
3. **Soil + Weather ML Crop Suitability & Yield Forecasting** — Combines a `RandomForestClassifier` (12 crops) and `RandomForestRegressor` with **15th–85th percentile per-tree prediction intervals** and explainable agronomic factor drivers.
4. **Labor Wage & Organic vs. Chemical ROI Simulator** — Interactive financial modeling with local daily labor wages (*লেবার মজুরি*), land-unit conversion (*Bigha / Acre / Hectare*), Organic vs. Chemical vs. Integrated Hybrid (INM) comparison, break-even price per kg, and **price-crash stress testing**.
5. **Bilingual Farmer-First UX (বাংলা / English)** — Simple traffic-light recommendations for farmers alongside an interactive **ML Model Card & OpenAPI Swagger** interface for AgriTech engineering teams.

---

## System Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript + Tailwind v4<br/>(Bilingual বাংলা / EN · Recharts)"]
    API["FastAPI Backend (Pydantic v2)<br/>/api/v1/weather · /decisions · /market · /ml"]
    ML["Local ML Inference Engine (Joblib)<br/>1. Crop Suitability RF<br/>2. Yield RF + Quantile CI<br/>3. Cobweb Market HistGBDT"]
    METEO["Open-Meteo Live API<br/>(72h Rain, Soil Moisture, ET0, Wind)"]
    ECON["Agronomic & Economics Engines<br/>FAO-56 Water Balance · INM Cost/ROI · Cobweb"]

    UI <--> API
    API --> ML
    API --> METEO
    API --> ECON
```

---

## Local Machine Learning Benchmarks

All three models are trained locally via `python -m app.ml.train_models` with reproducible seeds and cross-validation, exposed live at `GET /api/v1/ml/model-card`:

| Model | Algorithm | Samples | Key Validation Metrics | Top Predictive Drivers |
| --- | --- | ---: | --- | --- |
| **Crop Suitability Classifier** | `RandomForestClassifier` (160 trees) | 9,600 | **Top-3 Acc: 90.4%** · Macro-F1: 0.68 (5-fold CV: 0.67) | Soil N, Season, Seasonal Rain, Soil K |
| **Agronomic Yield Forecaster** | `RandomForestRegressor` (120 trees + Quantile CI) | 10,800 | **R²: 0.9826** · MAPE: 7.44% | Crop Species, Soil K, Season, Soil pH |
| **Cobweb Market-Crash Predictor** | `HistGradientBoostingRegressor` (200 rounds) | 7,200 | **R²: 0.9268** · MAE Ratio: 0.0398 | Regional Area Surge (67%), Price Elasticity (16%) |

---

## Quick Start (Local Development)

### 1. Backend (FastAPI + Local ML)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python -m app.ml.train_models
pytest -v
uvicorn app.main:app --reload --port 8000
```
Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (React + Vite + TypeScript)
```bash
cd frontend
npm install
npm run dev
```
Open: `http://localhost:5173`

### 3. One-Command Docker Deployment
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8000/docs`

---

## Key API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/public/overview` | Common public weather & Cobweb market bulletin for the unauthenticated Home Page |
| `POST` | `/api/v1/auth/register` & `/login` | PBKDF2-salted registration & HMAC-SHA256 Bearer token login (seeded demo accounts included) |
| `PUT` | `/api/v1/profile/farm` | Persist farmer's personalized plot, soil NPK/pH, labor wage, budget & cold-storage profile (SQLite) |
| `GET` | `/api/v1/profile/dashboard` | Personalized ML crop, weather, budget check, storage advice & saved decision history |
| `POST` | `/api/v1/profile/decisions` | Save farm decisions & track cumulative savings in SQLite |
| `GET` | `/api/v1/weather/advisory` | Live 72h Open-Meteo telemetry, Pre-Rain Irrigation Hold, Spray Window & Pest Watch |
| `POST` | `/api/v1/decisions/crop-advisor` | Ranked ML crop suitability, yield confidence intervals, herd-trap warnings & risk-adjusted profit |
| `GET` | `/api/v1/market/oversupply` | Regional Cobweb oversupply radar (Spot vs. Harvest Forecast + safer alternatives) |
| `POST` | `/api/v1/decisions/economics` | Organic vs. Chemical vs. Hybrid cost breakdown, labor wage sensitivity, ROI & break-even |
| `GET` | `/api/v1/ml/model-card` | Live ML evaluation metrics, feature importances & framework metadata |
