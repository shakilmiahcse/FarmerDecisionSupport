# AgriPulse DSS — Precision Agriculture & Hydroponics Platform

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)
![Pydantic](https://img.shields.io/badge/Pydantic-v2-E92063?style=flat-square&logo=pydantic&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-WAL%20%2B%20Migrations-003B57?style=flat-square&logo=sqlite&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

**Full-stack, bilingual (EN/BN) decision-support platform unifying open-field soil farming and controlled-environment hydroponics (NFT, DWC, Substrate) with live weather forecasts, IoT telemetry, local ML, and versioned SQLite WAL persistence.**

> **Data Notice:** Local ML benchmarks are evaluated on synthetic holdout datasets (not field trials), and market/FX values are catalog scenarios. Use outputs as decision support alongside local verification.

---

## Key Highlights

- **Soil + Hydroponics Architecture:** Separate production-method-aware schemas—10 dedicated hydroponic tables (bays, reservoirs, pH/EC/DO/temp sensors, versioned nutrient recipes, dosing logs, graded harvests, alerts, and profit per plant/channel/m²/cycle).
- **Database Integrity:** Versioned SQLite migrations (`v1`–`v4`), `WAL` mode, `PRAGMA foreign_keys = ON`, DB-level same-user/same-plot ownership triggers, normalized `active_crop_tasks`, UTC ISO-8601 timestamps, and pagination.
- **Authenticated IoT Pipelines:** Hashed `X-Sensor-Key` HTTPS ingestion for calibrated soil probes and hydroponic water sensors with freshness tracking and auto-threshold alerts.
- **Regional Agronomic Precision:** Explicit regional *Bigha* presets (`33 decimal = 1335.46 m²` default, `33.06`, `50 decimal`, `custom m²`) plus `decimal`, `acre`, `hectare`, `m²`, and automatic terrain/soil inheritance per field section.
- **Farmer-First Bilingual UI:** React 19 + TypeScript + Tailwind v4 + Font Awesome 6 + Recharts + SweetAlert2 with Light/Dark theme cohesion, mobile bottom nav, visual **Farmer Story**, and dedicated **Docs**.

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 · TypeScript · Tailwind v4"] <--> API["FastAPI · Pydantic v2 (/api/v1/*)"]
    IOT["Soil & Hydro IoT Probes"] -->|"HTTPS + X-Sensor-Key"| API
    API <--> DB["SQLite WAL · Migrations v1–v4 · Ownership Triggers"]
    API --> ML["scikit-learn · Joblib (Suitability · Yield · Cobweb)"]
    API --> WX["Open-Meteo 72h Forecast + Cache"]
```

---

## Core Modules & API Surface

Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`

| Module | Key Endpoints |
| --- | --- |
| **Public, Auth & Profile** | `GET /api/v1/public/overview`, `POST /api/v1/auth/{register,login}`, `GET/PUT /api/v1/profile/{dashboard,farm}` |
| **Plots & Field Sections** | `GET/POST /api/v1/plots`, `PUT /api/v1/plots/{id}/{default,sections}`, `POST /api/v1/profile/active-crop/start` |
| **Smart Irrigation & Soil IoT** | `GET /api/v1/weather/advisory` (`>80%` rain-hold), `GET/POST /api/v1/sensors`, `POST /api/v1/iot/soil-sensors/{uid}/readings` |
| **Hydroponics Lab & IoT** | `/api/v1/hydroponics/{systems,reservoirs,recipes,cycles,sensors,readings,harvests,alerts,costs}`, `POST /api/v1/iot/hydro-sensors/{uid}/readings` |
| **ML Advisor, Market & ROI** | `POST /api/v1/decisions/{crop-advisor,economics}`, `GET /api/v1/market/oversupply`, `GET /api/v1/ml/model-card` |

---

## ML Benchmarks (Synthetic Holdout)

| Model | Task | Benchmark |
| --- | --- | --- |
| **Crop Suitability Classifier** | 104-crop multi-class | Top-1 **11.68%** · Top-3 **21.11%** · Macro-F1 **0.1008** |
| **Agronomic Yield Forecaster** | Yield regression (`kg/ha`) | R² **0.9393** · MAE **654.1 kg/ha** · MAPE **11.3%** |
| **Cobweb Harvest-Price Model** | Price-ratio regression | R² **0.9143** · MAE **0.0392** |

---

## Quick Start

### 1. Backend (Python 3.12+)
```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1  |  macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python -m app.ml.train_models
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (Node.js 22+)
```bash
cd frontend
npm ci
npm run dev
```
Open `http://127.0.0.1:5173` (1-click demos: `rahim@farm.bd` / `alex@agripulse.io`, password `demo1234`).

### 3. Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000` · Swagger API: `http://localhost:8000/docs`

---

## Tests & Build

```bash
# Backend (24 automated Pytest tests on isolated temp SQLite DB)
cd backend && python -m pytest -v

# Frontend (strict TypeScript + Vite production build)
cd frontend && npm run build
```

---

## Project Layout

```text
backend/app/    api/routes · db (WAL + migrations v1–v4) · ml · schemas · services
backend/tests/  24 Pytest suites (API, migrations, triggers, IoT, hydroponics)
frontend/src/   components · hooks · i18n · services · types · utils
```
