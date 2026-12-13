"""Public home overview & authenticated personalized farmer profile, crop follow-up & travel mode routes."""

from __future__ import annotations

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query

from app.config import CROP_CATALOG, REGIONS, get_country_currency
from app.db.database import (
    add_decision_log,
    archive_active_crop,
    count_decision_logs,
    get_active_crop,
    get_fresh_soil_sensor_moisture,
    get_farm_profile,
    list_active_crops,
    list_decision_logs,
    list_farm_plots,
    replace_farm_plot_sections,
    start_active_crop,
    toggle_active_crop_task,
    update_active_crop_allocation,
    upsert_farm_profile,
)
from app.ml.inference import ml_engine
from app.schemas.auth_profile import (
    ActiveCropFollowUp,
    AdvanceCropDaysRequest,
    AutoSeasonInfo,
    CropAllocationUpdateRequest,
    DecisionLogCreate,
    DecisionLogItem,
    DecisionLogPage,
    FarmProfileData,
    FarmProfileResponse,
    PersonalizedDashboardResponse,
    PersonalizedInsight,
    PublicOverviewResponse,
    StartActiveCropRequest,
    ToggleCareTaskRequest,
    TravelLocationContext,
    UserPublic,
)
from app.schemas.models import BilingualText, CropAdvisorRequest, EconomicsRequest
from app.services.advisory_engine import generate_crop_recommendations
from app.services.auth_service import get_current_user
from app.services.crop_followup_engine import build_active_crop_followup
from app.services.economics_engine import simulate_crop_economics
from app.services.irrigation_engine import build_weather_advisory
from app.services.location_service import (
    detect_current_season,
    haversine_km,
    nearest_region_id,
    reverse_geocode,
)
from app.services.market_cobweb import build_market_radar
from app.services.weather_service import fetch_72h_forecast

router = APIRouter(prefix="/api/v1", tags=["Public Overview & Personalized Farmer DSS"])


async def _build_crop_followup(
    active: dict, user_id: int, farm: dict
) -> ActiveCropFollowUp:
    live_ok, source, hourly = await fetch_72h_forecast(
        region_id=farm["region_id"],
        simulate_rain=False,
        lat=farm["home_lat"],
        lon=farm["home_lon"],
    )
    sensor = get_fresh_soil_sensor_moisture(user_id, int(active["id"]))
    weather = build_weather_advisory(
        region_id=farm["region_id"],
        crop_id=active["crop_id"],
        land_area=float(active.get("allocated_area") or farm["land_area"]),
        area_unit=active.get("area_unit") or farm["area_unit"],
        live_connected=live_ok,
        data_source=source,
        hourly=hourly,
        sensor_moisture_pct=sensor["moisture_pct"] if sensor else None,
        sensor_readings_used=sensor["reading_count"] if sensor else 0,
        sensor_latest_reading_at=sensor["latest_reading_at"] if sensor else None,
        bigha_standard=farm.get("bigha_standard"),
        custom_bigha_sqm=farm.get("custom_bigha_sqm"),
    )
    return ActiveCropFollowUp(
        **build_active_crop_followup(active, weather, active["completed_tasks"])
    )


@router.get("/public/overview", response_model=PublicOverviewResponse)
async def get_public_overview(
    region_id: str = Query("bogura"),
    lat: Optional[float] = Query(None),
    lon: Optional[float] = Query(None),
) -> PublicOverviewResponse:
    """Common public overview shown on the Home Page before login."""
    if lat is not None and lon is not None:
        resolved_region_id = nearest_region_id(lat, lon)
        eff_lat, eff_lon = lat, lon
        reversed_location = await reverse_geocode(lat, lon)
        country = str(reversed_location.get("country") or REGIONS[resolved_region_id].country)
    else:
        reg = REGIONS.get(region_id, REGIONS["bogura"])
        resolved_region_id = reg.id
        eff_lat, eff_lon = reg.lat, reg.lon
        country = reg.country

    currency = get_country_currency(country)

    region = REGIONS.get(resolved_region_id, REGIONS["bogura"])
    season_info = detect_current_season(eff_lat, eff_lon)
    auto_season = AutoSeasonInfo(**season_info)

    live_ok, source, hourly = await fetch_72h_forecast(
        region_id=region.id, simulate_rain=False, lat=eff_lat, lon=eff_lon
    )
    weather = build_weather_advisory(
        region_id=region.id,
        crop_id="tomato",
        land_area=1.0,
        area_unit="bigha",
        live_connected=live_ok,
        data_source=source,
        hourly=hourly,
    )
    market = build_market_radar(region_id=region.id, season=auto_season.season)

    riskiest = market.signals[0] if market.signals else None
    safest = market.signals[-1] if market.signals else None

    ml_engine.ensure_loaded()
    yield_r2 = 0.0
    market_r2 = 0.0
    crop_top3_accuracy = 0.0
    for m in ml_engine.model_card.get("models", []):
        if "Yield" in m.get("model_name", ""):
            yield_r2 = float(m["metrics"].get("r2_score", 0.0))
        elif "Crop Suitability" in m.get("model_name", ""):
            crop_top3_accuracy = float(m["metrics"].get("top3_accuracy", 0.0))
        elif "Cobweb" in m.get("model_name", ""):
            market_r2 = float(m["metrics"].get("r2_score", 0.0))

    return PublicOverviewResponse(
        featured_region_id=region.id,
        featured_region_name=BilingualText(en=region.name_en, bn=region.name_bn),
        auto_season=auto_season,
        live_temp_c=weather.current_temp_c,
        live_humidity_pct=weather.current_humidity_pct,
        live_soil_moisture_pct=weather.current_soil_moisture_pct,
        live_api_connected=weather.live_api_connected,
        weather_data_source=weather.data_source,
        public_weather_tip=weather.irrigation.headline,
        high_risk_crop_count=market.high_risk_count,
        safe_opportunity_count=market.opportunity_count,
        top_market_warning=BilingualText(
            en=(
                f"Catalog scenario: {riskiest.name.en} regional area pressure is modeled at "
                f"+{riskiest.regional_area_change_pct:.0f}%; estimated harvest price change "
                f"{riskiest.expected_price_change_pct:.0f}% (not live market data)."
                if riskiest
                else "Monitor regional sowing trends before planting."
            ),
            bn=(
                f"ক্যাটালগ দৃশ্যপট: {riskiest.name.bn} ফসলের আঞ্চলিক আবাদ বৃদ্ধির চাপ "
                f"+{riskiest.regional_area_change_pct:.0f}% ধরে হার্ভেস্টে দামের পরিবর্তন "
                f"{riskiest.expected_price_change_pct:.0f}% অনুমান করা হয়েছে (লাইভ বাজারতথ্য নয়)।"
                if riskiest
                else "ফসল লাগানোর আগে এলাকার বাজার ঝুঁকি দেখে নিন।"
            ),
        ),
        top_safe_crop_teaser=BilingualText(
            en=(
                f"Catalog scenario: {safest.name.en} has a lower modeled supply-pressure score "
                f"(~{currency['symbol']}{safest.forecast_harvest_price_bdt_kg * float(currency['per_bdt']):.0f}/kg harvest estimate; verify locally)."
                if safest
                else "Sign in for your personalized plot recommendation."
            ),
            bn=(
                f"ক্যাটালগ দৃশ্যপটে {safest.name.bn} ফসলের মডেল করা সরবরাহ-চাপ তুলনামূলক কম "
                f"(হার্ভেস্ট মূল্য অনুমান ~{currency['symbol']}{safest.forecast_harvest_price_bdt_kg * float(currency['per_bdt']):.0f}/কেজি; স্থানীয়ভাবে যাচাই করুন)।"
                if safest
                else "আপনার জমির ব্যক্তিগত পরামর্শ পেতে লগইন করুন।"
            ),
        ),
        crops_supported=len(CROP_CATALOG),
        regions_supported=len(REGIONS),
        yield_model_r2=yield_r2,
        market_model_r2=market_r2,
        crop_model_top3_accuracy=crop_top3_accuracy,
        country=country,
        currency_code=str(currency["code"]),
        currency_symbol=str(currency["symbol"]),
    )


@router.get("/profile/farm", response_model=FarmProfileResponse)
def get_my_farm_profile(current_user: dict = Depends(get_current_user)) -> FarmProfileResponse:
    farm = get_farm_profile(current_user["id"])
    return FarmProfileResponse(**farm)


@router.put("/profile/farm", response_model=FarmProfileResponse)
def update_my_farm_profile(
    payload: FarmProfileData,
    current_user: dict = Depends(get_current_user),
) -> FarmProfileResponse:
    data = payload.model_dump()
    # Always auto-detect current season from live agro-calendar API using farm GPS coordinates!
    season_info = detect_current_season(data["home_lat"], data["home_lon"])
    data["season"] = season_info["season"]
    if data["region_id"] not in REGIONS:
        data["region_id"] = nearest_region_id(data["home_lat"], data["home_lon"])

    updated = upsert_farm_profile(current_user["id"], data)
    plot_sections = data.get("plot_sections") or []
    if plot_sections:
        plots = list_farm_plots(current_user["id"])
        default_plot = next((plot for plot in plots if plot["is_default"]), None)
        if default_plot:
            try:
                replace_farm_plot_sections(
                    current_user["id"],
                    int(default_plot["id"]),
                    plot_sections,
                )
            except ValueError as exc:
                raise HTTPException(status_code=409, detail=str(exc)) from exc

    # Log farm profile registration/update automatically
    add_decision_log(
        user_id=current_user["id"],
        decision_type="profile",
        crop_id=data["current_crop_id"],
        title_en=f"Updated My Farm profile: {data['farm_name']} ({data['location_name']})",
        title_bn=f"আমার খামার প্রোফাইল আপডেট হয়েছে: {data['farm_name']} ({data['location_name']})",
        notes=f"{data['land_area']} {data['area_unit']} · Wage ৳{data['labor_wage_bdt']:.0f}/day · Budget ৳{data['budget_bdt']:,.0f}",
        estimated_impact_bdt=0.0,
    )

    existing_crops = list_active_crops(current_user["id"])
    should_track_selected_crop = data.get("start_tracking_crop") and not any(
        crop["crop_id"] == data["current_crop_id"] for crop in existing_crops
    )
    if not existing_crops or should_track_selected_crop:
        crop = CROP_CATALOG.get(data["current_crop_id"], CROP_CATALOG["tomato"])
        plots = list_farm_plots(current_user["id"])
        default_plot = next((plot for plot in plots if plot["is_default"]), None)
        if default_plot and default_plot["remaining_area"] > 0:
            start_active_crop(
                user_id=current_user["id"],
                crop_id=crop.id,
                plot_id=default_plot["id"],
                section_name="Main field",
                allocated_area=default_plot["remaining_area"],
                area_unit=default_plot["area_unit"],
                terrain_type="plain",
                notes="Initialized from My Farm setup",
            )

    return FarmProfileResponse(**updated)


@router.post("/profile/active-crop/start", response_model=ActiveCropFollowUp)
async def start_growing_crop(
    payload: StartActiveCropRequest,
    current_user: dict = Depends(get_current_user),
) -> ActiveCropFollowUp:
    """Commit to growing a recommended crop — starts stage-by-stage follow-up care & logs activity."""
    if payload.crop_id not in CROP_CATALOG:
        raise HTTPException(status_code=400, detail="Unsupported crop_id")

    crop = CROP_CATALOG[payload.crop_id]
    try:
        active = start_active_crop(
            user_id=current_user["id"],
            crop_id=crop.id,
            plot_id=payload.plot_id,
            section_id=payload.section_id,
            section_name=payload.section_name,
            allocated_area=payload.allocated_area,
            area_unit=payload.area_unit,
            terrain_type=payload.terrain_type,
            sowing_date=payload.sowing_date,
            notes=payload.notes or "Started from AgriPulse crop allocation",
            flooded_start_month=payload.flooded_start_month,
            flooded_end_month=payload.flooded_end_month,
        )
    except ValueError as exc:
        detail = str(exc)
        status_code = 404 if detail.startswith("Farm plot not found") else 409
        raise HTTPException(status_code=status_code, detail=detail) from exc

    add_decision_log(
        user_id=current_user["id"],
        decision_type="crop_started",
        crop_id=crop.id,
        title_en=f"Started growing {crop.name_en} — Follow-up care tracker activated",
        title_bn=f"{crop.name_bn} চাষ শুরু করা হয়েছে — ধাপে ধাপে পরিচর্যা ফলো-আপ চালু",
        notes=payload.notes or f"Duration: {crop.duration_days} days",
        estimated_impact_bdt=0.0,
    )

    return await _build_crop_followup(active, current_user["id"], get_farm_profile(current_user["id"]))


@router.put(
    "/profile/active-crop/{active_crop_id}/allocation",
    response_model=ActiveCropFollowUp,
)
async def edit_crop_allocation(
    active_crop_id: int,
    payload: CropAllocationUpdateRequest,
    current_user: dict = Depends(get_current_user),
) -> ActiveCropFollowUp:
    try:
        active = update_active_crop_allocation(
            user_id=current_user["id"],
            active_crop_id=active_crop_id,
            allocated_area=payload.allocated_area,
            area_unit=payload.area_unit,
            section_id=payload.section_id,
            section_name=payload.section_name,
            terrain_type=payload.terrain_type,
            flooded_start_month=payload.flooded_start_month,
            flooded_end_month=payload.flooded_end_month,
        )
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    if active is None:
        raise HTTPException(status_code=404, detail="Active crop allocation not found.")
    return await _build_crop_followup(active, current_user["id"], get_farm_profile(current_user["id"]))


@router.delete("/profile/active-crop/{active_crop_id}")
def finish_active_crop(
    active_crop_id: int,
    current_user: dict = Depends(get_current_user),
) -> dict:
    if not archive_active_crop(current_user["id"], active_crop_id):
        raise HTTPException(status_code=404, detail="Active crop allocation not found.")
    return {"archived": True}


@router.post("/profile/active-crop/task", response_model=ActiveCropFollowUp)
async def complete_care_task(
    payload: ToggleCareTaskRequest,
    current_user: dict = Depends(get_current_user),
) -> ActiveCropFollowUp:
    active = toggle_active_crop_task(
        current_user["id"], payload.active_crop_id, payload.task_id, payload.completed
    )
    if not active:
        raise HTTPException(status_code=404, detail="No active crop found")

    if payload.completed:
        add_decision_log(
            user_id=current_user["id"],
            decision_type="care_task",
            crop_id=active["crop_id"],
            title_en=payload.title_en or f"Completed care task ({payload.task_id})",
            title_bn=payload.title_bn or f"ফসলের পরিচর্যা সম্পন্ন হয়েছে ({payload.task_id})",
            notes="Logged from Active Crop Follow-Up",
            estimated_impact_bdt=0.0,
        )

    return await _build_crop_followup(active, current_user["id"], get_farm_profile(current_user["id"]))


@router.post("/profile/active-crop/advance-days", response_model=ActiveCropFollowUp)
async def advance_crop_stage_preview(
    payload: AdvanceCropDaysRequest,
    current_user: dict = Depends(get_current_user),
) -> ActiveCropFollowUp:
    """Preview upcoming stage suggestions without changing the recorded crop age."""
    active = get_active_crop(current_user["id"], payload.active_crop_id)
    if not active:
        raise HTTPException(status_code=404, detail="No active crop found")
    active["simulated_day_offset"] = min(
        140, int(active.get("simulated_day_offset", 0)) + payload.add_days
    )

    return await _build_crop_followup(active, current_user["id"], get_farm_profile(current_user["id"]))


@router.get("/profile/decisions", response_model=List[DecisionLogItem])
def get_my_decision_logs(
    limit: int = Query(25, ge=1, le=200),
    offset: int = Query(0, ge=0),
    decision_type: Optional[str] = Query(None),
    from_ts: Optional[str] = Query(None),
    to_ts: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
) -> List[DecisionLogItem]:
    try:
        logs = list_decision_logs(
            current_user["id"],
            limit=limit,
            offset=offset,
            decision_type=decision_type,
            from_ts=from_ts,
            to_ts=to_ts,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return [DecisionLogItem(**l) for l in logs]


@router.get("/profile/decisions/paged", response_model=DecisionLogPage)
def get_my_decision_logs_paged(
    limit: int = Query(25, ge=1, le=200),
    offset: int = Query(0, ge=0),
    decision_type: Optional[str] = Query(None),
    from_ts: Optional[str] = Query(None),
    to_ts: Optional[str] = Query(None),
    current_user: dict = Depends(get_current_user),
) -> DecisionLogPage:
    try:
        total = count_decision_logs(
            current_user["id"],
            decision_type=decision_type,
            from_ts=from_ts,
            to_ts=to_ts,
        )
        logs = list_decision_logs(
            current_user["id"],
            limit=limit,
            offset=offset,
            decision_type=decision_type,
            from_ts=from_ts,
            to_ts=to_ts,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return DecisionLogPage(
        total=total,
        limit=limit,
        offset=offset,
        items=[DecisionLogItem(**l) for l in logs],
    )


@router.post("/profile/decisions", response_model=DecisionLogItem)
def save_my_decision_log(
    payload: DecisionLogCreate,
    current_user: dict = Depends(get_current_user),
) -> DecisionLogItem:
    saved = add_decision_log(
        user_id=current_user["id"],
        decision_type=payload.decision_type,
        crop_id=payload.crop_id,
        title_en=payload.title_en,
        title_bn=payload.title_bn,
        notes=payload.notes,
        estimated_impact_bdt=payload.estimated_impact_bdt,
    )
    return DecisionLogItem(**saved)


@router.get("/profile/dashboard", response_model=PersonalizedDashboardResponse)
async def get_personalized_dashboard(
    simulate_rain: bool = Query(False),
    override_lat: Optional[float] = Query(None, description="Temporary travel/away GPS latitude"),
    override_lon: Optional[float] = Query(None, description="Temporary travel/away GPS longitude"),
    override_location_name: Optional[str] = Query(None),
    override_soil_type: Optional[str] = Query(None),
    override_land_area: Optional[float] = Query(None),
    override_labor_wage: Optional[float] = Query(None),
    current_user: dict = Depends(get_current_user),
) -> PersonalizedDashboardResponse:
    """Compute personalized farm decisions using saved profile OR temporary travel-location inputs."""
    farm = get_farm_profile(current_user["id"])

    home_lat = float(farm["home_lat"])
    home_lon = float(farm["home_lon"])
    is_travel = override_lat is not None and override_lon is not None
    eff_lat = float(override_lat) if is_travel else home_lat
    eff_lon = float(override_lon) if is_travel else home_lon
    dist_km = haversine_km(home_lat, home_lon, eff_lat, eff_lon) if is_travel else 0.0
    is_travel = is_travel and dist_km >= 2.0

    eff_region_id = nearest_region_id(eff_lat, eff_lon) if is_travel else farm["region_id"]
    eff_location_name = (
        override_location_name or f"Away Location ({eff_lat:.2f}, {eff_lon:.2f})"
        if is_travel
        else farm["location_name"]
    )
    eff_soil = override_soil_type if (is_travel and override_soil_type) else farm["soil_type"]
    eff_area = float(override_land_area) if (is_travel and override_land_area) else float(farm["land_area"])
    eff_wage = float(override_labor_wage) if (is_travel and override_labor_wage) else float(farm["labor_wage_bdt"])

    # Auto-detect season dynamically via Agro-Calendar API — never asks user!
    season_info = detect_current_season(eff_lat, eff_lon)
    auto_season = AutoSeasonInfo(**season_info)

    active_crop_rows = list_active_crops(current_user["id"])
    active_crop_row = active_crop_rows[0] if active_crop_rows else None
    eff_crop_id = active_crop_row["crop_id"] if active_crop_row else farm["current_crop_id"]

    live_ok, source, hourly = await fetch_72h_forecast(
        region_id=eff_region_id,
        simulate_rain=simulate_rain,
        lat=eff_lat,
        lon=eff_lon,
    )
    weather_area = (
        float(active_crop_row.get("allocated_area") or farm["land_area"])
        if active_crop_row and not is_travel
        else eff_area
    )
    weather_area_unit = (
        active_crop_row.get("area_unit") or farm["area_unit"]
        if active_crop_row and not is_travel
        else farm["area_unit"]
    )
    sensor_moisture = (
        None
        if is_travel or not active_crop_row
        else get_fresh_soil_sensor_moisture(current_user["id"], int(active_crop_row["id"]))
    )
    weather = build_weather_advisory(
        region_id=eff_region_id,
        crop_id=eff_crop_id,
        land_area=weather_area,
        area_unit=weather_area_unit,
        live_connected=live_ok,
        data_source=source,
        hourly=hourly,
        sensor_moisture_pct=sensor_moisture["moisture_pct"] if sensor_moisture else None,
        sensor_readings_used=sensor_moisture["reading_count"] if sensor_moisture else 0,
        sensor_latest_reading_at=sensor_moisture["latest_reading_at"] if sensor_moisture else None,
        bigha_standard=farm.get("bigha_standard"),
        custom_bigha_sqm=farm.get("custom_bigha_sqm"),
    )

    advisor = generate_crop_recommendations(
        CropAdvisorRequest(
            region_id=eff_region_id,
            season=auto_season.season,
            soil_type=eff_soil,
            soil_n=farm["soil_n"],
            soil_p=farm["soil_p"],
            soil_k=farm["soil_k"],
            soil_ph=farm["soil_ph"],
            land_area=eff_area,
            area_unit=farm["area_unit"],
            bigha_standard=farm.get("bigha_standard") or "bd_standard_33_decimal",
            custom_bigha_sqm=farm.get("custom_bigha_sqm"),
            labor_wage_bdt=eff_wage,
            fertilizer_strategy=farm["fertilizer_strategy"],
        )
    )

    market = build_market_radar(region_id=eff_region_id, season=auto_season.season)

    economics = simulate_crop_economics(
        EconomicsRequest(
            crop_id=eff_crop_id,
            region_id=eff_region_id,
            soil_type=eff_soil,
            soil_n=farm["soil_n"],
            soil_p=farm["soil_p"],
            soil_k=farm["soil_k"],
            soil_ph=farm["soil_ph"],
            land_area=eff_area,
            area_unit=farm["area_unit"],
            bigha_standard=farm.get("bigha_standard") or "bd_standard_33_decimal",
            custom_bigha_sqm=farm.get("custom_bigha_sqm"),
            labor_wage_bdt=eff_wage,
            irrigations_saved_by_weather=1,
        )
    )

    active_followups = []
    for crop_row in active_crop_rows:
        crop_sensor = (
            None
            if is_travel
            else get_fresh_soil_sensor_moisture(current_user["id"], int(crop_row["id"]))
        )
        crop_weather = build_weather_advisory(
            region_id=eff_region_id,
            crop_id=crop_row["crop_id"],
            land_area=float(crop_row.get("allocated_area") or farm["land_area"]),
            area_unit=crop_row.get("area_unit") or farm["area_unit"],
            live_connected=live_ok,
            data_source=source,
            hourly=hourly,
            sensor_moisture_pct=crop_sensor["moisture_pct"] if crop_sensor else None,
            sensor_readings_used=crop_sensor["reading_count"] if crop_sensor else 0,
            sensor_latest_reading_at=crop_sensor["latest_reading_at"] if crop_sensor else None,
            bigha_standard=farm.get("bigha_standard"),
            custom_bigha_sqm=farm.get("custom_bigha_sqm"),
        )
        active_followups.append(
            ActiveCropFollowUp(
                **build_active_crop_followup(
                    crop_row, crop_weather, crop_row.get("completed_tasks", [])
                )
            )
        )
    active_followup = active_followups[0] if active_followups else None

    recommended_econ = next((s for s in economics.strategies if s.recommended), economics.strategies[0])
    budget = float(farm["budget_bdt"])
    needed_cost = float(recommended_econ.cost_breakdown.total_cost_bdt)
    within_budget = needed_cost <= budget

    if within_budget:
        surplus = budget - needed_cost
        budget_msg = BilingualText(
            en=f"Within your ৳{budget:,.0f} seasonal budget (est. cost ৳{needed_cost:,.0f}, reserve ৳{surplus:,.0f}).",
            bn=f"আপনার ৳{budget:,.0f} বাজেটের মধ্যেই আছে (সম্ভাব্য খরচ ৳{needed_cost:,.0f}, হাতে থাকবে ৳{surplus:,.0f})।",
        )
    else:
        shortfall = needed_cost - budget
        budget_msg = BilingualText(
            en=f"৳{shortfall:,.0f} over your ৳{budget:,.0f} budget. Switching to {advisor.top_recommendation.name.en} (৳{advisor.top_recommendation.total_cost_bdt:,.0f}) avoids debt.",
            bn=f"বাজেটের চেয়ে ৳{shortfall:,.0f} বেশি লাগবে। {advisor.top_recommendation.name.bn} (খরচ ৳{advisor.top_recommendation.total_cost_bdt:,.0f}) বেছে নিলে ঋণ এড়ানো যাবে।",
        )

    if farm["has_cold_storage"]:
        storage_adv = BilingualText(
            en="Cold-storage access ready — hold harvest 4–8 weeks if mandi prices dip.",
            bn="কোল্ড স্টোরেজ সুবিধা আছে — বাজারদর কম থাকলে ৪–৮ সপ্তাহ সংরক্ষণ করে বিক্রি করুন।",
        )
    else:
        storage_adv = BilingualText(
            en=f"No cold storage — prioritize low-perishability safe picks like {advisor.top_recommendation.name.en}.",
            bn=f"কোল্ড স্টোরেজ নেই — কম পচনশীল নিরাপদ ফসল যেমন {advisor.top_recommendation.name.bn} অগ্রাধিকার দিন।",
        )

    top_crop = advisor.top_recommendation
    insight = PersonalizedInsight(
        budget_status="WITHIN_BUDGET" if within_budget else "OVER_BUDGET",
        budget_message=budget_msg,
        storage_advice=storage_adv,
        personalized_headline=BilingualText(
            en=(
                f"{eff_location_name}: {top_crop.name.en} leads risk-adjusted profit (৳{top_crop.expected_net_profit_bdt:,.0f})"
                if is_travel
                else f"{farm['farm_name']}: {top_crop.name.en} is your #1 safest pick (Est. Profit ৳{top_crop.expected_net_profit_bdt:,.0f})"
            ),
            bn=(
                f"{eff_location_name} (ভ্রমণ লোকেশন): সবচেয়ে নিরাপদ ও লাভজনক ফসল {top_crop.name.bn} (লাভ ৳{top_crop.expected_net_profit_bdt:,.0f})"
                if is_travel
                else f"{farm['farm_name']}: আপনার জমির জন্য সেরা নিরাপদ ফসল {top_crop.name.bn} (সম্ভাব্য লাভ ৳{top_crop.expected_net_profit_bdt:,.0f})"
            ),
        ),
    )

    logs = list_decision_logs(current_user["id"])
    total_saved = round(sum(float(l["estimated_impact_bdt"]) for l in logs), 0)

    return PersonalizedDashboardResponse(
        user=UserPublic(
            id=current_user["id"],
            full_name=current_user["full_name"],
            identifier=current_user["identifier"],
            preferred_lang=current_user["preferred_lang"],
            created_at=current_user["created_at"],
        ),
        farm_profile=FarmProfileResponse(**farm),
        auto_season=auto_season,
        location_context=TravelLocationContext(
            is_travel_mode=is_travel,
            active_location_name=eff_location_name,
            active_lat=eff_lat,
            active_lon=eff_lon,
            distance_from_home_km=dist_km,
            home_location_name=farm["location_name"],
        ),
        active_crop_followup=active_followup,
        active_crop_followups=active_followups,
        insight=insight,
        weather=weather,
        crop_advisor=advisor,
        market_radar=market,
        economics=economics,
        decision_logs=[DecisionLogItem(**l) for l in logs],
        total_estimated_savings_bdt=total_saved,
    )
