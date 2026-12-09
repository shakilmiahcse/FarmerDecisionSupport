"""Authentication routes: register, login, and current authenticated user profile."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.db.database import (
    create_user_with_default_farm,
    get_farm_profile,
    get_user_by_identifier,
    list_decision_logs,
    verify_password,
)
from app.schemas.auth_profile import (
    AuthResponse,
    DecisionLogItem,
    FarmProfileResponse,
    LoginRequest,
    MeResponse,
    RegisterRequest,
    UserPublic,
)
from app.services.auth_service import create_access_token, get_current_user

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


def _to_user_public(u: dict) -> UserPublic:
    return UserPublic(
        id=u["id"],
        full_name=u["full_name"],
        identifier=u["identifier"],
        preferred_lang=u["preferred_lang"],
        created_at=u["created_at"],
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_farmer(payload: RegisterRequest) -> AuthResponse:
    if get_user_by_identifier(payload.identifier):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email or phone number already exists.",
        )

    user = create_user_with_default_farm(
        full_name=payload.full_name,
        identifier=payload.identifier,
        password=payload.password,
        preferred_lang=payload.preferred_lang,
    )
    farm = get_farm_profile(user["id"])
    token = create_access_token(user["id"], user["identifier"])
    return AuthResponse(
        access_token=token,
        user=_to_user_public(user),
        farm_profile=FarmProfileResponse(**farm),
    )


@router.post("/login", response_model=AuthResponse)
def login_farmer(payload: LoginRequest) -> AuthResponse:
    user = get_user_by_identifier(payload.identifier)
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/phone or password.",
        )

    farm = get_farm_profile(user["id"])
    token = create_access_token(user["id"], user["identifier"])
    return AuthResponse(
        access_token=token,
        user=_to_user_public(user),
        farm_profile=FarmProfileResponse(**farm),
    )


@router.get("/me", response_model=MeResponse)
def get_me(current_user: dict = Depends(get_current_user)) -> MeResponse:
    farm = get_farm_profile(current_user["id"])
    logs = list_decision_logs(current_user["id"])
    total_saved = round(sum(float(l["estimated_impact_bdt"]) for l in logs), 0)
    return MeResponse(
        user=_to_user_public(current_user),
        farm_profile=FarmProfileResponse(**farm),
        decision_logs=[DecisionLogItem(**l) for l in logs],
        total_estimated_savings_bdt=total_saved,
    )
