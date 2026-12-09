"""ML Crop Advisor & Cost/ROI Economics routes."""

from __future__ import annotations

from fastapi import APIRouter

from app.schemas.models import (
    CropAdvisorRequest,
    CropAdvisorResponse,
    EconomicsRequest,
    EconomicsResponse,
)
from app.services.advisory_engine import generate_crop_recommendations
from app.services.economics_engine import simulate_crop_economics

router = APIRouter(prefix="/api/v1/decisions", tags=["Crop & Economics Decisions"])


@router.post("/crop-advisor", response_model=CropAdvisorResponse)
def recommend_crops(payload: CropAdvisorRequest) -> CropAdvisorResponse:
    return generate_crop_recommendations(payload)


@router.post("/economics", response_model=EconomicsResponse)
def simulate_economics(payload: EconomicsRequest) -> EconomicsResponse:
    return simulate_crop_economics(payload)
