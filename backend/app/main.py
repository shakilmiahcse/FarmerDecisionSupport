"""AgriPulse DSS — FastAPI Application Entrypoint."""

from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import (
    auth,
    decisions,
    farm_plots,
    hydroponics,
    location,
    market_and_meta,
    notifications,
    profile,
    soil_sensors,
    weather,
)
from app.db.database import init_db
from app.ml.inference import ml_engine
from app.services.notification_hub import notification_hub


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Initialize SQLite database (with demo farmer profiles) & preload local ML models
    notification_hub.bind_loop(asyncio.get_running_loop())
    init_db()
    ml_engine.ensure_loaded()
    yield


app = FastAPI(
    title="AgriPulse DSS API",
    description=(
        "Precision Agriculture Decision Support System combining Local Machine Learning "
        "(Crop Suitability, Yield with Confidence Intervals, Cobweb Market Crash Forecasting), "
        "Live Open-Meteo Hyper-Local Weather & Pre-Rain Irrigation Hold Intelligence, "
        "and Organic vs Chemical Labor-Adjusted ROI Simulation."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(location.router)
app.include_router(profile.router)
app.include_router(farm_plots.router)
app.include_router(weather.router)
app.include_router(soil_sensors.management_router)
app.include_router(soil_sensors.iot_router)
app.include_router(hydroponics.router)
app.include_router(hydroponics.iot_router)
app.include_router(notifications.router)
app.include_router(decisions.router)
app.include_router(market_and_meta.router)


@app.get("/health", tags=["System"])
def health_check():
    ml_engine.ensure_loaded()
    return {
        "status": "healthy",
        "service": "AgriPulse DSS",
        "ml_models_loaded": True,
        "model_version": ml_engine.model_card.get("version", "1.0.0"),
    }
