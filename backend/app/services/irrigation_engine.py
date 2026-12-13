"""Smart Irrigation, Spray Window, and Weather-Driven Pest Decision Engine.

Directly prevents costly farmer mistakes such as irrigating right before rain
or spraying pesticides before rainfall / high winds.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from app.config import CROP_CATALOG, REGIONS
from app.schemas.models import (
    AreaUnit,
    BilingualText,
    DailyDecisionCard,
    HourlyForecastPoint,
    IrrigationDecision,
    PestWeatherRisk,
    SprayWindowDecision,
    WeatherAdvisoryResponse,
)
from app.services.units import area_to_hectares as _units_area_to_hectares


def area_to_hectares(
    land_area: float,
    unit: AreaUnit,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> float:
    return _units_area_to_hectares(
        land_area,
        unit,
        bigha_standard=bigha_standard,
        custom_bigha_sqm=custom_bigha_sqm,
    )


def build_weather_advisory(
    region_id: str,
    crop_id: str,
    land_area: float,
    area_unit: AreaUnit,
    live_connected: bool,
    data_source: str,
    hourly: List[HourlyForecastPoint],
    sensor_moisture_pct: Optional[float] = None,
    sensor_readings_used: int = 0,
    sensor_latest_reading_at: Optional[str] = None,
    bigha_standard: Optional[str] = None,
    custom_bigha_sqm: Optional[float] = None,
) -> WeatherAdvisoryResponse:
    region = REGIONS.get(region_id, REGIONS["bogura"])
    crop = CROP_CATALOG.get(crop_id, CROP_CATALOG["potato"])
    area_ha = area_to_hectares(land_area, area_unit, bigha_standard, custom_bigha_sqm)

    now_pt = hourly[0]
    if sensor_moisture_pct is not None:
        now_pt = now_pt.model_copy(update={"soil_moisture_pct": sensor_moisture_pct})
        hourly = [now_pt, *hourly[1:]]
    next_24 = hourly[:24]
    next_48 = hourly[:48]
    next_72 = hourly[:72]

    rain_24h = round(sum(p.rain_mm for p in next_24), 1)
    rain_48h = round(sum(p.rain_mm for p in next_48), 1)
    rain_72h = round(sum(p.rain_mm for p in next_72), 1)
    max_prob_48h = round(max((p.rain_prob_pct for p in next_48), default=0.0), 0)
    et0_48h = round(sum(p.et0_mm for p in next_48), 1)

    # Identify earliest high-confidence rain hour (>80% probability) and any rain hour
    next_high_conf_rain_hr: Optional[int] = None
    next_rain_hr: Optional[int] = None
    for p in next_48:
        if next_rain_hr is None and (p.rain_mm >= 0.8 or p.rain_prob_pct >= 55.0):
            next_rain_hr = p.hour_offset
        if next_high_conf_rain_hr is None and p.rain_prob_pct > 80.0 and p.rain_mm >= 0.5:
            next_high_conf_rain_hr = p.hour_offset

    single_irrigation_cost_bdt = round(crop.irrigation_cost_per_event_bdt_ha * area_ha, 0)
    soil_m = now_pt.soil_moisture_pct
    soil_source_en = (
        "the calibrated sensor moisture index"
        if sensor_moisture_pct is not None
        else "the estimated soil-moisture index"
    )
    soil_source_bn = (
        "ক্যালিব্রেটেড সেন্সর আর্দ্রতা সূচক"
        if sensor_moisture_pct is not None
        else "মডেলভিত্তিক মাটির রস সূচক"
    )
    soil_quality_note_en = (
        "Sensor normalization depends on the configured dry and field-capacity references; verify the field before irrigating."
        if sensor_moisture_pct is not None
        else "This generic index is not a soil-specific measurement."
    )
    soil_quality_note_bn = (
        "সেন্সরের ক্যালিব্রেশন নির্ধারিত শুকনো ও field-capacity রেফারেন্সের ওপর নির্ভরশীল; সেচের আগে জমি যাচাই করুন।"
        if sensor_moisture_pct is not None
        else "এটি মাটি-নির্দিষ্ট পরিমাপ নয়।"
    )

    # --- 1. Smart Irrigation Decision (Strict >80% Rain Probability Hold Policy) ---
    # Only prohibit irrigation when rain confidence exceeds 80%; otherwise never block needed water.
    if max_prob_48h > 80.0 and rain_48h >= 2.0 and (next_high_conf_rain_hr is not None or next_rain_hr is not None):
        eta_hr = max(1, next_high_conf_rain_hr if next_high_conf_rain_hr is not None else (next_rain_hr or 1))
        irrigation = IrrigationDecision(
            status="HOLD_RAIN_COMING",
            severity="warning",
            headline=BilingualText(
                en=f"DO NOT IRRIGATE — {max_prob_48h:.0f}% rain confidence in ~{eta_hr}h ({rain_48h:.1f} mm)",
                bn=f"এখন সেচ দেবেন না — আগামী ~{eta_hr} ঘণ্টায় বৃষ্টির সম্ভাবনা {max_prob_48h:.0f}% ({rain_48h:.1f} মিমি)",
            ),
            explanation=BilingualText(
                en=(
                    f"Rain probability exceeds our 80% hold threshold ({max_prob_48h:.0f}% within 48h). Holding irrigation "
                    f"prevents waterlogging, fertilizer leaching, and saves ~৳{single_irrigation_cost_bdt:,.0f} in pump fuel & labor."
                ),
                bn=(
                    f"আগামী ৪৮ ঘণ্টায় বৃষ্টির সম্ভাবনা ৮০%-এর বেশি ({max_prob_48h:.0f}%)। তাই এখন সেচ বন্ধ রাখলে জলাবদ্ধতা ও সার "
                    f"ধুয়ে যাওয়া এড়ানো যাবে এবং পাম্প ও লেবার খরচ বাবদ আনুমানিক ৳{single_irrigation_cost_bdt:,.0f} সাশ্রয় হবে।"
                ),
            ),
            action_steps=[
                BilingualText(
                    en="Postpone pump operation for 48 hours and clear field drainage channels.",
                    bn="৪৮ ঘণ্টা সেচ বন্ধ রাখুন এবং জমির পানি নিষ্কাশনের নালা পরিষ্কার রাখুন।",
                ),
                BilingualText(
                    en="Re-check soil moisture 12 hours after rainfall before applying top-dress urea.",
                    bn="বৃষ্টির ১২ ঘণ্টা পর মাটির আর্দ্রতা দেখে উপরি সার (ইউরিয়া) প্রয়োগ করুন।",
                ),
            ],
            next_rain_hours=eta_hr,
            expected_rain_48h_mm=rain_48h,
            max_rain_prob_48h_pct=max_prob_48h,
            current_soil_moisture_pct=soil_m,
            estimated_savings_bdt=single_irrigation_cost_bdt,
            recommended_water_mm=0.0,
        )
    elif soil_m < 44.0 or (et0_48h > 9.0 and soil_m < 54.0):
        moderate_rain_note = max_prob_48h >= 50.0
        water_mm = round(
            max(12.0, min(42.0, crop.water_need_mm_day * (3.2 if moderate_rain_note else 5.0) - rain_48h * 0.4)),
            1,
        )
        is_hot = max(p.temp_c for p in next_24) >= 34.0
        irrigation = IrrigationDecision(
            status="HEAT_STRESS_SPLIT" if is_hot else "IRRIGATE_NOW",
            severity="danger" if soil_m < 32.0 else "info",
            headline=BilingualText(
                en=(
                    f"LIGHT IRRIGATION OK — Apply ~{water_mm:.0f} mm (Rain prob {max_prob_48h:.0f}% is under 80%)"
                    if moderate_rain_note
                    else f"IRRIGATE TODAY — Apply {water_mm:.0f} mm (Low rain probability)"
                ),
                bn=(
                    f"হালকা সেচ দিতে পারেন — আনুমানিক {water_mm:.0f} মিমি (বৃষ্টির সম্ভাবনা {max_prob_48h:.0f}%, ৮০%-এর নিচে)"
                    if moderate_rain_note
                    else f"আজ সেচ দিন — আনুমানিক {water_mm:.0f} মিমি পানি (বৃষ্টির সম্ভাবনা কম)"
                ),
            ),
            explanation=BilingualText(
                en=(
                    f"{soil_source_en.capitalize()} is {soil_m:.0f}%. Since rain confidence ({max_prob_48h:.0f}%) is below 80%, "
                    f"do not skip irrigation completely—apply measured light water early morning or late afternoon."
                    if moderate_rain_note
                    else f"{soil_source_en.capitalize()} is {soil_m:.0f}% with {et0_48h:.1f} mm evapotranspiration forecast. "
                    f"Irrigate early morning (5:30–8:30 AM) or late afternoon to cut evaporation loss by 22%."
                ),
                bn=(
                    f"{soil_source_bn} কমে {soil_m:.0f}% হয়েছে। বৃষ্টির সম্ভাবনা ({max_prob_48h:.0f}%) ৮০%-এর নিচে থাকায় "
                    f"পুরোপুরি সেচ বন্ধ না রেখে সকালে বা বিকেলে হালকা সেচ দিন।"
                    if moderate_rain_note
                    else f"{soil_source_bn} কমে {soil_m:.0f}% হয়েছে এবং আগামী ৪৮ ঘণ্টায় বৃষ্টির সম্ভাবনা কম। "
                    f"খুব সকালে (৫:৩০–৮:৩০) বা বিকেলে সেচ দিলে বাষ্পীভবন ২২% কমবে।"
                ),
            ),
            action_steps=[
                BilingualText(
                    en=f"Apply ~{water_mm:.0f} mm shallow irrigation tailored for {crop.name_en}.",
                    bn=f"{crop.name_bn} ফসলের জন্য আনুমানিক {water_mm:.0f} মিমি হালকা সেচ দিন।",
                ),
                BilingualText(
                    en="Avoid midday pumping to reduce fuel waste and thermal shock.",
                    bn="দুপুরের রোদে সেচ দেবেন না — এতে পানি ও জ্বালানি অপচয় হয়।",
                ),
            ],
            next_rain_hours=next_rain_hr,
            expected_rain_48h_mm=rain_48h,
            max_rain_prob_48h_pct=max_prob_48h,
            current_soil_moisture_pct=soil_m,
            estimated_savings_bdt=round(single_irrigation_cost_bdt * 0.18, 0),
            recommended_water_mm=water_mm,
        )
    else:
        irrigation = IrrigationDecision(
            status="OPTIMAL_MOISTURE",
            severity="success",
            headline=BilingualText(
                en=f"MOISTURE INDEX ABOVE THRESHOLD ({soil_m:.0f}%) — No irrigation indicated today",
                bn=f"মাটির রস সূচক সীমার ওপরে ({soil_m:.0f}%) — আজ সেচের পরামর্শ নেই",
            ),
            explanation=BilingualText(
                en=(
                    f"{soil_source_en.capitalize()} is {soil_m:.0f}%, above this advisory's threshold. "
                    f"{soil_quality_note_en} Skipping one irrigation is estimated to save "
                    f"৳{single_irrigation_cost_bdt:,.0f}."
                ),
                bn=(
                    f"{soil_source_bn} {soil_m:.0f}%, যা এই পরামর্শের সীমার ওপরে। "
                    f"{soil_quality_note_bn} আজ একবার সেচ না দিলে আনুমানিক ৳{single_irrigation_cost_bdt:,.0f} সাশ্রয় হতে পারে।"
                ),
            ),
            action_steps=[
                BilingualText(
                    en="Monitor soil moisture again in 48 hours.",
                    bn="৪৮ ঘণ্টা পর পুনরায় জমির আর্দ্রতা যাচাই করুন।",
                ),
            ],
            next_rain_hours=next_rain_hr,
            expected_rain_48h_mm=rain_48h,
            max_rain_prob_48h_pct=max_prob_48h,
            current_soil_moisture_pct=soil_m,
            estimated_savings_bdt=single_irrigation_cost_bdt,
            recommended_water_mm=0.0,
        )

    # --- 2. Pesticide / Foliar Spray Window ---
    rain_next_16h = sum(p.rain_mm for p in hourly[:16])
    max_wind_12h = max((p.wind_kmh for p in hourly[:12]), default=0.0)
    if rain_next_16h >= 1.5 or (next_rain_hr is not None and next_rain_hr <= 16):
        spray = SprayWindowDecision(
            is_safe_now=False,
            status="DO_NOT_SPRAY",
            headline=BilingualText(
                en="DO NOT SPRAY — Rain will wash away chemicals within 16h",
                bn="এখন স্প্রে করবেন না — বৃষ্টিতে ওষুধ ধুয়ে নষ্ট হবে",
            ),
            detail=BilingualText(
                en=f"Forecast shows {rain_next_16h:.1f} mm rainfall in the next 16 hours. Wait until foliage dries after rain.",
                bn=f"আগামী ১৬ ঘণ্টায় {rain_next_16h:.1f} মিমি বৃষ্টির সম্ভাবনা আছে। বৃষ্টি থেমে পাতা শুকানোর পর স্প্রে করুন।",
            ),
            best_window_hours="Wait 24-36h (post-rain dry spell)",
        )
    elif max_wind_12h > 16.0:
        spray = SprayWindowDecision(
            is_safe_now=False,
            status="WAIT_WIND_OR_RAIN",
            headline=BilingualText(
                en=f"HIGH WIND ({max_wind_12h:.0f} km/h) — Delay spray until calm morning",
                bn=f"দমকা বাতাস ({max_wind_12h:.0f} কিমি/ঘণ্টা) — বাতাস কমলে স্প্রে করুন",
            ),
            detail=BilingualText(
                en="Wind above 15 km/h causes chemical drift and uneven crop coverage.",
                bn="ঘণ্টায় ১৫ কিমির বেশি বাতাসে স্প্রে করলে ওষুধ উড়ে যায় ও অপচয় হয়।",
            ),
            best_window_hours="Tomorrow 6:00 AM – 8:30 AM",
        )
    else:
        spray = SprayWindowDecision(
            is_safe_now=True,
            status="SAFE_TO_SPRAY",
            headline=BilingualText(
                en="SAFE SPRAY WINDOW — Low wind & dry 12h rain-free stretch",
                bn="স্প্রে করার উপযুক্ত সময় — বাতাস কম ও ১২ ঘণ্টা বৃষ্টির ঝুঁকি নেই",
            ),
            detail=BilingualText(
                en=f"Wind is calm ({now_pt.wind_kmh:.1f} km/h) with dry canopy conditions for optimal absorption.",
                bn=f"বাতাসের গতি কম ({now_pt.wind_kmh:.1f} কিমি/ঘণ্টা) ও আকাশ শুষ্ক থাকায় স্প্রে কার্যকর হবে।",
            ),
            best_window_hours="Today 4:00 PM – 6:00 PM or Tomorrow 6:00 AM – 9:00 AM",
        )

    # --- 3. Fungal & Pest Weather Risk ---
    avg_hum_24 = sum(p.humidity_pct for p in next_24) / len(next_24)
    avg_temp_24 = sum(p.temp_c for p in next_24) / len(next_24)
    if avg_hum_24 >= 82.0 and 14.0 <= avg_temp_24 <= 26.0:
        pest = PestWeatherRisk(
            risk_level="HIGH",
            disease_watch=BilingualText(
                en="Late Blight / Leaf Blast High Alert",
                bn="লেট ব্লাইট (মড়ক) / ব্লাস্ট রোগের উচ্চ ঝুঁকি",
            ),
            advice=BilingualText(
                en="Prolonged high humidity + cool nights accelerate fungal spores. Scout lower leaves and prepare preventive bio-fungicide.",
                bn="অতিরিক্ত আর্দ্রতা ও ঠান্ডা আবহাওয়ায় ছত্রাকজনিত মড়ক দ্রুত ছড়ায়। নিচের পাতা পরীক্ষা করুন ও প্রতিরোধমূলক ব্যবস্থা নিন।",
            ),
            trigger_metrics=f"24h Avg Humidity {avg_hum_24:.0f}% | Temp {avg_temp_24:.1f}°C",
        )
    elif avg_temp_24 >= 31.0 and avg_hum_24 < 65.0:
        pest = PestWeatherRisk(
            risk_level="MODERATE",
            disease_watch=BilingualText(
                en="Thrips / Mite & Aphid Pressure Watch",
                bn="থ্রিপস / মাকড় ও জাবপোকার ঝুঁকি",
            ),
            advice=BilingualText(
                en="Warm, dry air favors sucking pests. Install yellow sticky traps or use neem-based bio-spray.",
                bn="শুষ্ক ও গরম আবহাওয়ায় শোষক পোকা বাড়ে। হলুদ আঠালো ফাঁদ বা নিম তেল স্প্রে ব্যবহার করুন।",
            ),
            trigger_metrics=f"24h Avg Temp {avg_temp_24:.1f}°C | Humidity {avg_hum_24:.0f}%",
        )
    else:
        pest = PestWeatherRisk(
            risk_level="LOW",
            disease_watch=BilingualText(
                en="Low Fungal & Insect Outbreak Pressure",
                bn="রোগ ও পোকামাকড়ের ঝুঁকি কম",
            ),
            advice=BilingualText(
                en="Weather conditions are unfavorable for rapid disease spread. Continue routine 3-day field scouting.",
                bn="আবহাওয়া অনুকূল থাকায় বড় রোগের আশঙ্কা কম। নিয়মিত ৩ দিন পরপর জমি পর্যবেক্ষণ করুন।",
            ),
            trigger_metrics=f"24h Avg Temp {avg_temp_24:.1f}°C | Humidity {avg_hum_24:.0f}%",
        )

    # --- 4. Unified Daily Decisions Feed ---
    cards: List[DailyDecisionCard] = [
        DailyDecisionCard(
            id="irrigation-primary",
            category="irrigation",
            priority="URGENT" if irrigation.status in ("HOLD_RAIN_COMING", "IRRIGATE_NOW", "HEAT_STRESS_SPLIT") else "GOOD",
            title=irrigation.headline,
            summary=irrigation.explanation,
            impact_bdt=irrigation.estimated_savings_bdt if irrigation.estimated_savings_bdt > 0 else None,
        ),
        DailyDecisionCard(
            id="spray-window",
            category="spray",
            priority="HIGH" if not spray.is_safe_now else "GOOD",
            title=spray.headline,
            summary=spray.detail,
            impact_bdt=round(crop.pest_protection_bdt_ha * area_ha * 0.25, 0) if not spray.is_safe_now else None,
        ),
        DailyDecisionCard(
            id="pest-watch",
            category="pest",
            priority="HIGH" if pest.risk_level == "HIGH" else ("MEDIUM" if pest.risk_level == "MODERATE" else "GOOD"),
            title=pest.disease_watch,
            summary=pest.advice,
        ),
        DailyDecisionCard(
            id="fertilizer-timing",
            category="fertilizer",
            priority="HIGH" if rain_24h >= 6.0 else "MEDIUM",
            title=BilingualText(
                en="Hold Top-Dress Urea Before Heavy Rain" if rain_24h >= 6.0 else "Split Nitrogen Application Recommended",
                bn="বৃষ্টির আগে ইউরিয়া উপরি প্রয়োগ বন্ধ রাখুন" if rain_24h >= 6.0 else "ইউরিয়া সার ২-৩ কিস্তিতে প্রয়োগ করুন",
            ),
            summary=BilingualText(
                en=(
                    "Heavy rain within 24h can leach 35% of surface-applied nitrogen. Wait until field water recedes."
                    if rain_24h >= 6.0
                    else "Splitting chemical urea with vermicompost boosts nutrient efficiency by 18% and cuts input cost."
                ),
                bn=(
                    "আগামী ২৪ ঘণ্টায় ভারী বৃষ্টিতে উপরি ইউরিয়ার ৩৫% ধুয়ে যেতে পারে। বৃষ্টি থামার পর সার দিন।"
                    if rain_24h >= 6.0
                    else "জৈব সারের সাথে ইউরিয়া ২-৩ কিস্তিতে দিলে সারের কার্যকারিতা ১৮% বাড়ে ও খরচ কমে।"
                ),
            ),
            impact_bdt=round(crop.chemical_fert_bdt_ha * area_ha * 0.14, 0),
        ),
    ]

    return WeatherAdvisoryResponse(
        region_id=region.id,
        region_name=BilingualText(en=region.name_en, bn=region.name_bn),
        data_source=data_source,
        fetched_at=datetime.now(timezone.utc).isoformat(),
        live_api_connected=live_connected,
        current_temp_c=now_pt.temp_c,
        current_humidity_pct=now_pt.humidity_pct,
        current_wind_kmh=now_pt.wind_kmh,
        current_soil_moisture_pct=now_pt.soil_moisture_pct,
        soil_moisture_source="sensor" if sensor_moisture_pct is not None else "weather_model",
        soil_sensor_readings_used=sensor_readings_used if sensor_moisture_pct is not None else 0,
        soil_sensor_latest_reading_at=sensor_latest_reading_at if sensor_moisture_pct is not None else None,
        rain_next_24h_mm=rain_24h,
        rain_next_72h_mm=rain_72h,
        irrigation=irrigation,
        spray_window=spray,
        pest_risk=pest,
        daily_decisions=cards,
        hourly_forecast=hourly,
    )
