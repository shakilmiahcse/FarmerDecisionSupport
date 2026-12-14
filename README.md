# AgriPulse DSS — Precision Agriculture & Hydroponics Decision Support System

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white)
![Pydantic](https://img.shields.io/badge/Pydantic-v2-E92063?style=flat-square&logo=pydantic&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-WAL%20%2B%20Migrations-003B57?style=flat-square&logo=sqlite&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML%20Pipeline-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker&logoColor=white)

**Full-stack, bilingual (English/Bengali) precision-agriculture and controlled-environment hydroponics decision-support platform built with FastAPI, React 19, TypeScript, scikit-learn, IoT telemetry ingestion, and versioned SQLite WAL persistence.**

AgriPulse DSS unifies **open-field soil farming** and **soilless hydroponic operations (NFT, DWC, Substrate)** in one production-method-aware architecture. It integrates 72-hour live weather forecasts, calibrated IoT sensor pipelines, multi-plot land & regional unit modeling, market-oversupply risk analysis, labor-adjusted ROI simulation, and unit-level hydroponic profitability analytics.

> **Scientific Transparency Notice:** Local ML benchmarks are evaluated on reproducible synthetic holdout datasets rather than independent agronomic field trials. Catalog market prices, regional planting pressure, and FX conversions represent modeling scenarios rather than live commodity feeds. Outputs are designed as decision support and should be verified against local field conditions and extension guidance.

---

## Executive Highlights (For Engineering Reviewers)

- **Production-Method-Aware Domain Architecture:** Clean separation between open-field soil agriculture and soilless hydroponics (10 dedicated hydroponic tables covering grow zones, bays/channels, reservoirs, versioned nutrient recipes, water-quality telemetry, dosing/refill events, graded harvests, alerts, and cost ledgers) — hydroponic water telemetry is never forced into soil NPK/moisture schemas.
- **Database Integrity & Transactional Migrations:** Versioned, idempotent SQLite migration engine (`v1`–`v4`) with `WAL` journaling, `busy_timeout`, `PRAGMA foreign_keys = ON`, database-level **same-user and same-plot ownership triggers**, normalized task persistence (`active_crop_tasks`), UTC ISO-8601 timestamp validation, composite query indexes, and pagination.
- **Secure Multi-Sensor IoT Telemetry:** API-key-authenticated (`X-Sensor-Key`, stored hashed with one-time reveal) HTTPS ingestion for both **soil moisture probes** (dry/field-capacity calibration, 30-min freshness window) and **hydroponic water sensors** (pH, EC, Dissolved Oxygen, water/root-zone temperature, calibration metadata, quality status, and automated threshold alerts).
- **Regional Agronomic Unit Precision:** Explicit regional *Bigha* standards (`bd_standard_33_decimal = 1335.46 m²`, legacy `bd_33_06_decimal = 1337.80 m²`, `bd_50_decimal`, `west_bengal_20_katha`, `assam`, or custom `m²`) alongside `decimal`, `acre`, `hectare`, and `m²`, with automatic terrain & soil inheritance from configured field sections.
- **Modern Bilingual UX & Accessibility:** Responsive React 19 + TypeScript + Tailwind CSS v4 interface supporting English & Bengali, strict Light/Dark mode cohesion, 6-chapter visual **Farmer Story** onboarding page, full-viewport portal modals with reference-counted scroll lock, SweetAlert2 notifications, Recharts data visualizations, and 1-click live demo accounts.
- **Automated Verification:** 24 end-to-end backend `pytest` tests (API workflows, schema migration idempotency, ownership trigger enforcement, IoT calibration, hydroponic alerts & profitability) and strict TypeScript (`tsc -b`) + Vite production builds.

---

## System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend SPA (React 19 · TypeScript · Tailwind v4)"]
        PUB["Public Overview & Visual Farmer Story"]
        SOIL_UI["Soil Workspace (Plots · Crops · Irrigation · ML)"]
        HYDRO_UI["Hydroponics Lab (NFT/DWC · pH/EC/DO · Unit Profit)"]
    end

    subgraph IoT["Field & Greenhouse IoT"]
        SOIL_PROBE["Soil Moisture Probes"]
        HYDRO_PROBE["Hydro Water Sensors (pH/EC/DO/Temp)"]
    end

    subgraph Backend["FastAPI + Pydantic v2 Service Layer"]
        AUTH["PBKDF2 Auth · Bearer Tokens · X-Sensor-Key"]
        API["Versioned REST & IoT API (/api/v1/*)"]
        SVC["Domain Services\nIrrigation · ML Advisor · Cobweb · Economics · Hydro Alerts & ROI"]
        ML["Local ML Engine\nscikit-learn · Joblib Artifacts"]
    end

    subgraph Storage["Data & External APIs"]
        DB["SQLite (WAL Mode)\nVersioned Migrations v1–v4\nFKs + Ownership Triggers"]
        WX["Open-Meteo API\n72h Forecast + Geo Caching"]
    end

    Client <--> API
    SOIL_PROBE -->|"HTTPS + X-Sensor-Key"| API
    HYDRO_PROBE -->|"HTTPS + X-Sensor-Key"| API
    API --> AUTH
    API --> SVC
    SVC <--> DB
    SVC --> ML
    SVC --> WX
```

---

## Core Product Capabilities

| Module | Engineering & User Capabilities |
| --- | --- |
| **Public Site & Visual Farmer Story** | Live location-aware weather/telemetry preview, traditional animated Bengali agricultural banner, natural agricultural photo gallery, 6-chapter alternating visual **Farmer Story** (`#farmer-story`), and 1-click evaluator demos (`Bogura, BD` & `Iowa, USA`). |
| **Land & Plot Section Manager** | Multi-plot management (`GET/POST /api/v1/plots`, `PUT /api/v1/plots/{id}/sections`) with regional Bigha presets, capacity enforcement, named field sections, terrain (`high`, `plain`, `low`, `haor`), and soil types—automatically inherited when allocating crops. |
| **Smart Weather & `>80%` Irrigation** | 72-hour Open-Meteo integration with coordinate-aware caching, climatology fallback, strict `>80%` rain-hold policy, spray-window guidance, pest-weather risk, and calibrated sensor fusion. |
| **Soil IoT Sensor Pipeline** | Crop-section-scoped HTTPS moisture probes with one-time API key reveal, per-probe dry/wet calibration to a 0–100 index, source/unit/quality metadata, 30-min freshness window, and Travel Mode isolation. |
| **Hydroponics Operations Lab** | Dedicated workflow for `NFT`, `DWC`, `substrate`, `ebb_and_flow`, `aeroponic`, and `aquaponic` bays: reservoirs, versioned nutrient recipes, dosing/refill logs, pH/EC/DO/temperature telemetry with auto-alerts, harvest grading (`A`/`B`/`reject`), and **net profit per plant, per channel/bed, per m², and per cycle**. |
| **ML Crop Advisor & Cobweb Radar** | Ranks 104+ crops using soil chemistry, season, budget, and local wage rates; pairs Random Forest yield spread with Cobweb harvest-price oversupply stress scenarios. |
| **Cost & Profit Lab** | Compares chemical, organic, and integrated fertilizer strategies with break-even price, ROI, labor sensitivity, and downside price stress charts. |
| **Active Crop Follow-Up & Logs** | Independent stage-by-stage care checklists stored in normalized `active_crop_tasks`, allocation editing, harvest/archive lifecycle, and paginated searchable farm decision logs. |

---

## Database Engineering & Data Integrity

AgriPulse DSS treats SQLite as a strict relational store rather than an unstructured prototype file:

- **Versioned Transactional Migrations (`backend/app/db/migrations.py`):** Tracked in `schema_migrations` (`v1`–`v4`), idempotent on re-run, and safe for existing datasets.
- **Concurrency & Durability:** Configured with `PRAGMA journal_mode = WAL`, `PRAGMA synchronous = NORMAL`, `PRAGMA busy_timeout = 5000`, and `PRAGMA foreign_keys = ON` on every connection.
- **Database-Level Ownership Enforcement:** Composite foreign keys plus `BEFORE INSERT` / `BEFORE UPDATE` SQLite triggers guarantee cross-tenant isolation and prevent linking plots, sections, active crops, or sensors across different owners or mismatched plots.
- **Normalized Task Storage:** Legacy `completed_tasks_json` blobs migrated losslessly into `active_crop_tasks(active_crop_id, task_id, stage_key, completed, completed_at)` with uniqueness and cascade integrity.
- **Consistent UTC Timestamps & Indexing:** All API timestamps validated as timezone-aware ISO-8601 UTC; composite indexes optimize user/time decision history, active crop lookups, and sensor telemetry time-range queries.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Backend** | Python 3.12, FastAPI 0.115, Pydantic v2, Uvicorn, HTTPX, PBKDF2-HMAC-SHA256 |
| **Database** | SQLite 3 (WAL mode, Foreign Keys, Triggers, Versioned Migrations `v1`–`v4`, Online Backup API) |
| **Machine Learning** | scikit-learn, NumPy, Pandas, Joblib (seeded deterministic training & local inference) |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, Font Awesome 6, Recharts, SweetAlert2 |
| **External Data** | Open-Meteo Forecast API (with location-keyed cache & offline climatology fallback) |
| **Testing & DevOps** | Pytest (24 automated tests), FastAPI TestClient, Docker & Docker Compose, Nginx |

---

## API Surface Overview

Interactive OpenAPI documentation is served at `http://127.0.0.1:8000/docs`.

### Public, Auth, Profile & Land Management
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` · `/api/v1/public/overview` · `/api/v1/meta/catalog` | Service health, public telemetry preview, crop/region/unit catalog |
| `GET` | `/api/v1/location/search` · `/api/v1/location/reverse` · `/api/v1/location/season` | Geocoding & automatic hemisphere/regional season detection |
| `POST` | `/api/v1/auth/register` · `/api/v1/auth/login` | Account registration & Bearer token authentication |
| `GET` · `PUT` | `/api/v1/auth/me` · `/api/v1/profile/dashboard` · `/api/v1/profile/farm` | Authenticated user state, personalized dashboard, farm profile & Bigha standard |
| `GET` · `POST` | `/api/v1/plots` | List or create farm plots with named terrain/soil sections |
| `PUT` | `/api/v1/plots/{plot_id}/default` · `/api/v1/plots/{plot_id}/sections` | Switch default plot or atomically update plot sections |
| `POST` · `PUT` · `DELETE` | `/api/v1/profile/active-crop/start` · `/{id}/allocation` · `/{id}` | Start, edit, or archive active soil crop allocations |
| `POST` · `GET` | `/api/v1/profile/active-crop/task` · `/api/v1/profile/decisions/paged` | Toggle normalized care tasks; query paginated/filtered decision history |

### Soil IoT Sensors, Weather, ML & Economics
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` · `POST` | `/api/v1/sensors` · `/api/v1/sensors/{sensor_id}/readings` | Register crop-scoped soil probes; query paginated calibrated readings |
| `PUT` · `DELETE` | `/api/v1/sensors/{sensor_id}/calibration` · `/api/v1/sensors/{sensor_id}` | Save dry/field-capacity calibration or deactivate probe |
| `POST` | `/api/v1/iot/soil-sensors/{device_uid}/readings` | Device HTTPS ingestion (`X-Sensor-Key` header + quality/calibration metadata) |
| `GET` · `POST` | `/api/v1/weather/advisory` · `/api/v1/decisions/crop-advisor` | 72h irrigation/spray/pest advice & ML 104-crop suitability ranking |
| `GET` · `POST` | `/api/v1/market/oversupply` · `/api/v1/decisions/economics` · `/api/v1/ml/model-card` | Cobweb market risk radar, ROI simulator & transparent ML model card |

### Hydroponics Operations & IoT (`/api/v1/hydroponics/*`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` · `POST` | `/systems` · `/reservoirs` · `/recipes` | Manage hydroponic bays (NFT/DWC/substrate), tanks, target ranges & versioned recipes |
| `GET` · `POST` · `PATCH` | `/cycles` · `/cycles/{cycle_id}` · `/cycles/{cycle_id}/profitability` | Crop cycles, growth stages, and profit per plant / channel / m² / cycle |
| `GET` · `POST` · `PUT` | `/sensors` · `/sensors/{sensor_id}/calibration` · `/readings` | Water-quality sensors, calibration, paginated readings & auto-threshold alerts |
| `POST` | `/api/v1/iot/hydro-sensors/{device_uid}/readings` | Authenticated IoT water-sensor ingestion (`pH`, `EC`, `DO`, `water_temp_c`, `root_zone_temp_c`) |
| `GET` · `POST` · `PATCH` | `/reservoir-events` · `/harvests` · `/alerts` · `/costs` | Dosing/refill logs, graded harvest batches, pump/leak/disease alerts & cost ledger |

---

## ML Model Evaluation Snapshot (Synthetic Holdout)

All models are trained locally with fixed random seeds and exposed transparently via `/api/v1/ml/model-card`:

| Model | Task | Synthetic Holdout Benchmark |
| --- | --- | --- |
| **Crop Suitability Classifier** | 104-class multi-crop classification | Top-1 **11.68%** · Top-3 **21.11%** · Macro-F1 **0.1008** · 3-fold CV Macro-F1 **0.0974** |
| **Agronomic Yield Forecaster** | Continuous yield regression (`kg/ha`) | R² **0.9393** · MAE **654.1 kg/ha** · MAPE **11.3%** |
| **Cobweb Harvest-Price Model** | Harvest-to-baseline price ratio | R² **0.9143** · MAE **0.0392 ratio** |

*Note: Yield ranges represent the 15th–85th percentile ensemble tree spread rather than calibrated prediction intervals. The 104-class classifier reflects synthetic catalog overlap and requires real multi-season field-trial datasets before operational agronomic deployment.*

---

## Quick Start

### Prerequisites
- **Python 3.12+**
- **Node.js 22+** and **npm**
- **Docker & Docker Compose** (optional for containerized launch)

### 1. Run Backend (FastAPI + SQLite + Local ML)

```bash
cd backend
python -m venv .venv
```

Activate virtual environment:

```powershell
# Windows PowerShell
.\.venv\Scripts\Activate.ps1
```

```bash
# macOS / Linux
source .venv/bin/activate
```

Install dependencies, train local ML artifacts, and start Uvicorn:

```bash
python -m pip install -r requirements.txt
python -m app.ml.train_models
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Health check: `http://127.0.0.1:8000/health`
- Interactive Swagger UI: `http://127.0.0.1:8000/docs`

### 2. Run Frontend (React 19 + Vite)

```bash
cd frontend
npm ci
npm run dev
```

- Open `http://127.0.0.1:5173` (Vite proxies `/api` requests to `http://127.0.0.1:8000`).
- **1-Click Evaluator Demo Accounts** (password: `demo1234`):
  - `rahim@farm.bd` — Bogura, Bangladesh (3 Bigha soil plot + bilingual BN/EN workflow)
  - `alex@agripulse.io` — Iowa, USA (10 Acre row-crop preset)

### 3. Run with Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API Docs: `http://localhost:8000/docs`

---

## Testing & Quality Checks

Run the full backend test suite (runs against an isolated temporary SQLite database — never touches local demo data):

```bash
cd backend
python -m pytest -v
```

Run strict TypeScript type-checking and Vite production bundle:

```bash
cd frontend
npm run build
```

---

## Repository Structure

```text
FarmerDecisionSupport/
├── backend/
│   ├── app/
│   │   ├── api/routes/         # Auth, Profile, Farm Plots, Soil Sensors, Hydroponics, Weather, ML, Market
│   │   ├── db/                 # SQLite connection (WAL + FKs), versioned migrations v1–v4, repositories
│   │   ├── ml/                 # Synthetic dataset generator, deterministic training, inference & model card
│   │   ├── schemas/            # Strict Pydantic v2 request/response contracts (extra="forbid")
│   │   └── services/           # Irrigation, Crop Advisor, Cobweb Economics, Units, Hydroponics Alerts & ROI
│   ├── tests/                  # 24 automated Pytest suites (API, migrations, triggers, IoT, hydroponics)
│   └── requirements.txt
├── frontend/
│   ├── public/images/          # Curated natural agricultural photography for Public Home & Farmer Story
│   └── src/
│       ├── components/         # Public Home, Farmer Story, Land Manager, Crop Allocation, Hydroponics Lab, IoT
│       ├── hooks/              # Reference-counted modal scroll lock
│       ├── i18n/               # Bilingual (BN/EN) copy, currency formatting, unit labels
│       ├── services/           # Typed REST & IoT API client
│       ├── types/              # Shared TypeScript API contracts
│       └── utils/              # Theme-aware SweetAlert2 alert & confirmation helpers
└── docker-compose.yml
```

---

## Known Limitations & Validation Roadmap

- **Field Validation:** Replace synthetic crop suitability/yield training data with multi-season, geo-split field-trial observations before production agronomic advice.
- **Live Market & FX Feeds:** Connect regional agricultural market price APIs and live FX rates to supersede illustrative catalog scenarios.
- **Hardware Deployment:** IoT device ingestion requires an HTTPS-reachable endpoint in production; sensor alerts provide advisory guidance only and do not actuate pumps or dosing valves automatically.
- **Scale Migration Path:** SQLite WAL handles local and single-node deployments cleanly; horizontal multi-region scaling would migrate cleanly to PostgreSQL using the same repository boundaries and versioned migration discipline.
