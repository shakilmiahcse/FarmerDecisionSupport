"""Active Crop Lifecycle & Stage-by-Stage Follow-Up Care Engine.

Once a farmer starts growing a recommended crop (e.g., Tomato, Mustard, Potato),
this engine tracks days since sowing, computes the current phenological growth stage,
and generates tailored profit-maximizing care, fertilizer split, irrigation, pest,
and harvest-timing follow-up actions.
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List

from app.config import CROP_CATALOG
from app.schemas.models import BilingualText, WeatherAdvisoryResponse


def _build_stage_plan(crop_id: str, duration: int) -> List[Dict]:
    """Build 5 agronomic growth stages tailored to crop category & duration."""
    crop = CROP_CATALOG.get(crop_id, CROP_CATALOG["tomato"])
    d1 = max(12, int(duration * 0.16))
    d2 = max(28, int(duration * 0.42))
    d3 = max(50, int(duration * 0.68))
    d4 = max(70, int(duration * 0.88))

    is_vegetable = crop.category in ("vegetable", "spice")
    is_tuber = crop.category == "tuber"
    is_pulse_oil = crop.category in ("pulse", "oilseed")

    return [
        {
            "key": "establishment",
            "day_start": 0,
            "day_end": d1,
            "name": BilingualText(en="Seedling & Establishment", bn="চারা গজানো ও শিকড় স্থাপন"),
            "goal": BilingualText(
                en="Uniform germination, basal organic compost moisture, and cutworm protection.",
                bn="সুষম চারা গজানো, গোড়ার রস ধরে রাখা এবং কাটুই পোকা প্রতিরোধ।",
            ),
            "tasks": [
                {
                    "id": "basal_moisture",
                    "title": BilingualText(
                        en="Verify light root-zone moisture (avoid waterlogging seedlings)",
                        bn="চারার গোড়ায় হালকা রস রাখুন (জলাবদ্ধতা এড়িয়ে চলুন)",
                    ),
                    "detail": BilingualText(
                        en=f"Keep top 5 cm moist for {crop.name_en} germination; apply light mulch to save 25% water.",
                        bn=f"{crop.name_bn} চারা সুস্থ রাখতে হালকা মাল্চিং দিন—এতে ২৫% সেচ খরচ বাঁচবে।",
                    ),
                    "impact_bdt": 1200,
                },
                {
                    "id": "gap_filling",
                    "title": BilingualText(
                        en="Gap-filling & early weeding at Day 10–14",
                        bn="১০–১৪ দিনে ফাঁকা জায়গায় চারা পূরণ ও প্রথম আগাছা দমন",
                    ),
                    "detail": BilingualText(
                        en="Early weeding prevents 18% yield loss from nutrient competition.",
                        bn="শুরুতেই আগাছা পরিষ্কার করলে সারের অপচয় ও ১৮% ফলন ঘাটতি রোধ হয়।",
                    ),
                    "impact_bdt": 2400,
                },
            ],
        },
        {
            "key": "vegetative",
            "day_start": d1 + 1,
            "day_end": d2,
            "name": BilingualText(en="Vegetative Growth & Canopy Build", bn="গাছের বৃদ্ধি ও শাখা-প্রশাখা বিস্তার"),
            "goal": BilingualText(
                en="First split nitrogen top-dressing, earthing-up/staking, and sucking-pest scouting.",
                bn="প্রথম কিস্তি উপরি সার প্রয়োগ, গোড়ায় মাটি দেওয়া এবং শোষক পোকা দমন।",
            ),
            "tasks": [
                {
                    "id": "first_topdress",
                    "title": BilingualText(
                        en="Apply 1st Split Nitrogen + Vermicompost Side-Dress",
                        bn="প্রথম কিস্তি ইউরিয়া + ভার্মিকম্পোস্ট উপরি প্রয়োগ করুন",
                    ),
                    "detail": BilingualText(
                        en="Apply only when 24h rain forecast is <5mm so fertilizer is absorbed, not washed out.",
                        bn="২৪ ঘণ্টায় ভারী বৃষ্টি না থাকলে উপরি সার দিন—নাহলে ৩৫% সার ধুয়ে নষ্ট হয়।",
                    ),
                    "impact_bdt": 2800,
                },
                {
                    "id": "structural_care",
                    "title": BilingualText(
                        en=(
                            "Install bamboo staking & prune lower sucker shoots"
                            if is_vegetable
                            else "Earth-up ridges to protect developing tubers"
                            if is_tuber
                            else "Install yellow sticky traps & scout leaf health"
                        ),
                        bn=(
                            "গাছে খুঁটি (বাঁশের মাচা) দিন ও নিচের অপ্রয়োজনীয় ডাল ছাঁটাই করুন"
                            if is_vegetable
                            else "সারির গোড়ায় মাটি তুলে দিন যাতে আলু রোদে সবুজ না হয়"
                            if is_tuber
                            else "হলুদ আঠালো ফাঁদ বসান ও পাতার সুস্থতা পর্যবেক্ষণ করুন"
                        ),
                    ),
                    "detail": BilingualText(
                        en="Boosts marketable Grade-A produce share by 15–22% at farmgate.",
                        bn="এ-গ্রেড মানের ফসল ১৫–২২% বাড়ে, ফলে বাজারে বেশি দাম পাওয়া যায়।",
                    ),
                    "impact_bdt": 4500,
                },
            ],
        },
        {
            "key": "flowering",
            "day_start": d2 + 1,
            "day_end": d3,
            "name": BilingualText(en="Flowering, Fruit/Grain Set (Critical)", bn="ফুল ও ফল/দানা ধারণ (সবচেয়ে গুরুত্বপূর্ণ ধাপ)"),
            "goal": BilingualText(
                en="Prevent flower drop with Boron/Potash foliar spray & guard against fungal blight.",
                bn="বোরন ও পটাশ দিয়ে ফুল ঝরা রোধ এবং ছত্রাক/মড়ক থেকে ফসল সুরক্ষা।",
            ),
            "tasks": [
                {
                    "id": "potash_boron",
                    "title": BilingualText(
                        en="Apply 2nd Split Potash + Foliar Boron (Stops Flower Drop)",
                        bn="দ্বিতীয় কিস্তি পটাশ ও বোরন স্প্রে (ফুল ঝরা বন্ধ ও ফল বড় করা)",
                    ),
                    "detail": BilingualText(
                        en=(
                            "Avoid spraying midday or before rain; boosts fruit/pod weight and shine."
                            if not is_pulse_oil
                            else "Boosts oil/pod filling density significantly with minimal input cost."
                        ),
                        bn="বিকেলে বা শান্ত আবহাওয়ায় স্প্রে করুন—ফলের ওজন ও বাজারমান বাড়বে।",
                    ),
                    "impact_bdt": 5200,
                },
                {
                    "id": "blight_defense",
                    "title": BilingualText(
                        en="Preventive Fungal & Borer Scouting (High-Humidity Alert)",
                        bn="ছত্রাক/লেট ব্লাইট ও ফল ছিদ্রকারী পোকার প্রতিরোধমূলক ব্যবস্থা",
                    ),
                    "detail": BilingualText(
                        en="Check underside of lower leaves every 3 days; use pheromone trap + bio-fungicide first.",
                        bn="৩ দিন পরপর পাতার নিচ পরীক্ষা করুন; সেক্স ফেরোমন ফাঁদ ও জৈব ছত্রাকনাশক আগে ব্যবহার করুন।",
                    ),
                    "impact_bdt": 6500,
                },
            ],
        },
        {
            "key": "maturation",
            "day_start": d3 + 1,
            "day_end": d4,
            "name": BilingualText(en="Maturation & Quality Enhancement", bn="ফসল পরিপক্কতা ও গুণমান বৃদ্ধি"),
            "goal": BilingualText(
                en="Taper irrigation to concentrate flavor/shelf-life and stop chemical sprays before harvest.",
                bn="সেচ কমিয়ে ফসলের সংরক্ষণ ক্ষমতা বাড়ান এবং নিরাপদ ফসলের জন্য রাসায়নিক স্প্রে বন্ধ রাখুন।",
            ),
            "tasks": [
                {
                    "id": "stop_spray",
                    "title": BilingualText(
                        en="Observe Pre-Harvest Interval (Zero Chemical Spray 14 Days Prior)",
                        bn="হার্ভেস্টের ১৪ দিন আগে থেকে সব রাসায়নিক স্প্রে বন্ধ রাখুন",
                    ),
                    "detail": BilingualText(
                        en="Qualifies produce for safe/organic buyer premium (+12–18% price).",
                        bn="নিরাপদ ফসল হিসেবে বিক্রি করলে বাজারে ১২–১৮% বেশি দাম পাওয়া যায়।",
                    ),
                    "impact_bdt": 4800,
                },
                {
                    "id": "taper_irrigation",
                    "title": BilingualText(
                        en="Reduce irrigation frequency to prevent fruit cracking / rot",
                        bn="অতিরিক্ত সেচ কমিয়ে দিন যাতে ফল ফাটা বা পচন না ধরে",
                    ),
                    "detail": BilingualText(
                        en="Dry soil finish extends post-harvest transport durability by 4–6 days.",
                        bn="মাটি সামান্য শুষ্ক রাখলে ফসল পরিবহনে পচবে না এবং ৪–৬ দিন বেশি টিকবে।",
                    ),
                    "impact_bdt": 3200,
                },
            ],
        },
        {
            "key": "harvest",
            "day_start": d4 + 1,
            "day_end": duration + 30,
            "name": BilingualText(en="Harvest, Grading & Smart Market Selling", bn="ফসল সংগ্রহ, গ্রেডিং ও লাভজনক বিক্রি"),
            "goal": BilingualText(
                en="Harvest during cool morning hours, sort Grade-A vs Grade-B, and time market sale to dodge gluts.",
                bn="ভোরের ঠান্ডায় ফসল তুলুন, গ্রেডিং করুন এবং বাজারদর বুঝে বিক্রি/সংরক্ষণ করুন।",
            ),
            "tasks": [
                {
                    "id": "grade_sorting",
                    "title": BilingualText(
                        en="Sort into Grade-A & Grade-B before wholesale transport",
                        bn="আড়তে নেওয়ার আগেই এ-গ্রেড ও বি-গ্রেড আলাদা করে বাছাই করুন",
                    ),
                    "detail": BilingualText(
                        en="Mixed lots lose 15% wholesale price; graded crates command top mandi bids.",
                        bn="মিশ্রিত ফসলে দাম ১৫% কমে যায়; আলাদা বাছাই করলে আড়তে সর্বোচ্চ দাম পাওয়া যায়।",
                    ),
                    "impact_bdt": 7500,
                },
                {
                    "id": "smart_sell",
                    "title": BilingualText(
                        en="Stagger sales or book storage if local arrivals spike",
                        bn="বাজারে জোগান বেশি থাকলে ধাপে ধাপে বিক্রি বা সংরক্ষণ করুন",
                    ),
                    "detail": BilingualText(
                        en="Avoid peak-glut morning distress sales; monitor regional Cobweb price radar.",
                        bn="ভরা মৌসুমের একদম শুরুতে কম দামে সব বিক্রি না করে বাজারদর দেখে সিদ্ধান্ত নিন।",
                    ),
                    "impact_bdt": 8000,
                },
            ],
        },
    ]


def build_active_crop_followup(
    active_crop: Dict,
    weather: WeatherAdvisoryResponse,
    completed_task_ids: List[str],
) -> Dict:
    """Build dynamic stage-aware follow-up plan for the farmer's active crop."""
    crop_id = active_crop["crop_id"]
    crop = CROP_CATALOG.get(crop_id, CROP_CATALOG["tomato"])
    sowing_dt = datetime.fromisoformat(active_crop["sowing_date"])
    if sowing_dt.tzinfo is None:
        sowing_dt = sowing_dt.replace(tzinfo=timezone.utc)
    now = datetime.now(timezone.utc)
    days_elapsed = max(0, (now - sowing_dt).days + int(active_crop.get("simulated_day_offset", 0)))
    progress_pct = round(min(100.0, (days_elapsed / max(crop.duration_days, 1)) * 100.0), 1)

    stages = _build_stage_plan(crop_id, crop.duration_days)
    current_stage = stages[-1]
    stage_index = len(stages) - 1
    for idx, st in enumerate(stages):
        if st["day_start"] <= days_elapsed <= st["day_end"]:
            current_stage = st
            stage_index = idx
            break

    # Inject live weather-aware follow-up alert tailored to today's conditions!
    if weather.irrigation.status == "HOLD_RAIN_COMING":
        weather_followup = BilingualText(
            en=f"Weather Follow-Up: Rain expected in {weather.irrigation.next_rain_hours}h — pause top-dress fertilizer & irrigation for {crop.name_en}.",
            bn=f"আবহাওয়া ফলো-আপ: আগামী {weather.irrigation.next_rain_hours} ঘণ্টায় বৃষ্টির সম্ভাবনা — {crop.name_bn} জমিতে সেচ ও উপরি সার স্থগিত রাখুন।",
        )
    elif weather.pest_risk.risk_level == "HIGH":
        weather_followup = BilingualText(
            en=f"Disease Follow-Up: High fungal risk today for {crop.name_en} ({weather.pest_risk.trigger_metrics}). Scout leaves immediately.",
            bn=f"রোগ ফলো-আপ: আজকের আবহাওয়ায় {crop.name_bn} ফসলে ছত্রাকের ঝুঁকি বেশি। এখনই পাতা পরীক্ষা করুন।",
        )
    else:
        weather_followup = BilingualText(
            en=f"Weather Follow-Up: Good field window for {crop.name_en} care tasks ({weather.current_temp_c}°C, soil moisture {weather.current_soil_moisture_pct}%).",
            bn=f"আবহাওয়া ফলো-আপ: আজ {crop.name_bn} ফসলের পরিচর্যার জন্য অনুকূল আবহাওয়া ({weather.current_temp_c}°C, মাটির রস {weather.current_soil_moisture_pct}%)।",
        )

    tasks_out = []
    for t in current_stage["tasks"]:
        full_id = f"{current_stage['key']}:{t['id']}"
        tasks_out.append(
            {
                "task_id": full_id,
                "title": t["title"],
                "detail": t["detail"],
                "impact_bdt": t["impact_bdt"],
                "completed": full_id in completed_task_ids,
            }
        )

    timeline = [
        {
            "key": st["key"],
            "name": st["name"],
            "day_range": f"Day {st['day_start']}–{min(st['day_end'], crop.duration_days)}",
            "status": "completed" if i < stage_index else ("current" if i == stage_index else "upcoming"),
        }
        for i, st in enumerate(stages)
    ]

    return {
        "id": active_crop["id"],
        "crop_id": crop.id,
        "crop_name": BilingualText(en=crop.name_en, bn=crop.name_bn),
        "sowing_date": active_crop["sowing_date"][:10],
        "days_elapsed": days_elapsed,
        "total_duration_days": crop.duration_days,
        "progress_pct": progress_pct,
        "current_stage_key": current_stage["key"],
        "current_stage_name": current_stage["name"],
        "stage_goal": current_stage["goal"],
        "weather_followup": weather_followup,
        "tasks": tasks_out,
        "timeline": timeline,
    }
