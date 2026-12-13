"""Active Crop Lifecycle & Stage-by-Stage Follow-Up Care Engine.

Once a farmer records a crop, this engine tracks days since sowing and shows
stage-based field checks. It avoids prescribing fertilizer or pesticides without
crop-specific, locally validated recommendations.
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

    return [
        {
            "key": "establishment",
            "day_start": 0,
            "day_end": d1,
            "name": BilingualText(en="Seedling & Establishment", bn="চারা গজানো ও শিকড় স্থাপন"),
            "goal": BilingualText(
                en="Check crop establishment and keep the seedbed suitable without waterlogging.",
                bn="চারা/বীজের স্থাপনা যাচাই করুন এবং জলাবদ্ধতা ছাড়া উপযুক্ত রস বজায় রাখুন।",
            ),
            "tasks": [
                {
                    "id": "basal_moisture",
                    "title": BilingualText(
                        en="Check seedling stand and root-zone moisture",
                        bn="চারার অবস্থা ও শিকড়ের এলাকার আর্দ্রতা যাচাই করুন",
                    ),
                    "detail": BilingualText(
                        en=f"Follow the seed supplier's depth and moisture guidance for {crop.name_en}; avoid standing water unless locally recommended.",
                        bn=f"{crop.name_bn} ফসলের বীজ/চারার গভীরতা ও আর্দ্রতার জন্য সরবরাহকারী বা স্থানীয় কৃষি নির্দেশনা অনুসরণ করুন; পরামর্শ ছাড়া পানি জমতে দেবেন না।",
                    ),
                },
                {
                    "id": "gap_filling",
                    "title": BilingualText(
                        en="Check plant stand and remove competing weeds when appropriate",
                        bn="গাছের সংখ্যা যাচাই করুন এবং উপযুক্ত সময়ে প্রতিযোগী আগাছা দমন করুন",
                    ),
                    "detail": BilingualText(
                        en="Record gaps and follow the crop's recommended replanting and weed-control timing.",
                        bn="ফাঁকা স্থান নথিভুক্ত করে ফসলভিত্তিক পুনরায় রোপণ ও আগাছা দমনের সময় অনুসরণ করুন।",
                    ),
                },
            ],
        },
        {
            "key": "vegetative",
            "day_start": d1 + 1,
            "day_end": d2,
            "name": BilingualText(en="Vegetative Growth & Canopy Build", bn="গাছের বৃদ্ধি ও শাখা-প্রশাখা বিস্তার"),
            "goal": BilingualText(
                en="Check crop-specific nutrient timing, weeds, and plant structure.",
                bn="ফসলভিত্তিক পুষ্টি প্রয়োগের সময়, আগাছা ও গাছের গঠন যাচাই করুন।",
            ),
            "tasks": [
                {
                    "id": "first_topdress",
                    "title": BilingualText(
                        en="Check whether crop-specific fertilizer is due",
                        bn="ফসলভিত্তিক সার প্রয়োগের সময় হয়েছে কি না যাচাই করুন",
                    ),
                    "detail": BilingualText(
                        en="Use soil-test results or local extension guidance; do not apply a generic dose or schedule.",
                        bn="মাটি পরীক্ষার ফল বা স্থানীয় কৃষি সম্প্রসারণের নির্দেশনা অনুসরণ করুন; সাধারণ মাত্রা বা সময়সূচি ধরে সার দেবেন না।",
                    ),
                },
                {
                    "id": "structural_care",
                    "title": BilingualText(
                        en=(
                            "Check whether this crop needs support or selective pruning"
                            if is_vegetable
                            else "Check ridge and earthing-up condition for tubers"
                            if is_tuber
                            else "Inspect crop rows, weeds, and plant health"
                        ),
                        bn=(
                            "এই ফসলে খুঁটি বা বাছাই করা ছাঁটাই প্রয়োজন কি না যাচাই করুন"
                            if is_vegetable
                            else "কন্দজাত ফসলে সারি ও গোড়ায় মাটি দেওয়ার অবস্থা যাচাই করুন"
                            if is_tuber
                            else "সারি, আগাছা ও গাছের স্বাস্থ্য পর্যবেক্ষণ করুন"
                        ),
                    ),
                    "detail": BilingualText(
                        en="Carry out only operations recommended for this crop and growth stage.",
                        bn="এই ফসল ও বৃদ্ধির ধাপের জন্য সুপারিশকৃত কাজই কেবল করুন।",
                    ),
                },
            ],
        },
        {
            "key": "flowering",
            "day_start": d2 + 1,
            "day_end": d3,
            "name": BilingualText(en="Flowering, Fruit/Grain Set (Critical)", bn="ফুল ও ফল/দানা ধারণ (সবচেয়ে গুরুত্বপূর্ণ ধাপ)"),
            "goal": BilingualText(
                en="Observe crop-specific flowering, grain, pod, or tuber development.",
                bn="ফসল অনুযায়ী ফুল, দানা, শুঁটি বা কন্দের বিকাশ পর্যবেক্ষণ করুন।",
            ),
            "tasks": [
                {
                    "id": "potash_boron",
                    "title": BilingualText(
                        en="Verify nutrient needs before applying anything",
                        bn="কোনো পুষ্টি উপাদান প্রয়োগের আগে প্রয়োজন যাচাই করুন",
                    ),
                    "detail": BilingualText(
                        en="Use a soil test or crop-specific local recommendation; no universal foliar dose is assumed.",
                        bn="মাটি পরীক্ষা বা স্থানীয় ফসলভিত্তিক সুপারিশ অনুসরণ করুন; সবার জন্য এক মাত্রার পাতায়-স্প্রে ধরে নেওয়া হয়নি।",
                    ),
                },
                {
                    "id": "blight_defense",
                    "title": BilingualText(
                        en="Scout for pests and disease; confirm symptoms before treatment",
                        bn="পোকা ও রোগ পর্যবেক্ষণ করুন; ব্যবস্থা নেওয়ার আগে লক্ষণ নিশ্চিত করুন",
                    ),
                    "detail": BilingualText(
                        en="Use integrated pest management and follow the registered product label and pre-harvest interval.",
                        bn="সমন্বিত বালাই ব্যবস্থাপনা অনুসরণ করুন; নিবন্ধিত পণ্যের লেবেল ও ফসল তোলার আগের বিরতি মেনে চলুন।",
                    ),
                },
            ],
        },
        {
            "key": "maturation",
            "day_start": d3 + 1,
            "day_end": d4,
            "name": BilingualText(en="Maturation & Quality Enhancement", bn="ফসল পরিপক্কতা ও গুণমান বৃদ্ধি"),
            "goal": BilingualText(
                en="Base late-season water and crop-protection decisions on the crop and actual field conditions.",
                bn="মৌসুমের শেষভাগে পানি ও বালাই ব্যবস্থাপনা ফসল ও মাঠের বাস্তব অবস্থা অনুযায়ী করুন।",
            ),
            "tasks": [
                {
                    "id": "stop_spray",
                    "title": BilingualText(
                        en="Check the pre-harvest interval for any product used",
                        bn="ব্যবহৃত প্রতিটি বালাইনাশকের ফসল তোলার আগের বিরতি যাচাই করুন",
                    ),
                    "detail": BilingualText(
                        en="There is no universal waiting period; follow the product label and local regulations.",
                        bn="সব পণ্যের জন্য এক অপেক্ষার সময় নেই; পণ্যের লেবেল ও স্থানীয় বিধি অনুসরণ করুন।",
                    ),
                },
                {
                    "id": "taper_irrigation",
                    "title": BilingualText(
                        en="Check soil moisture and crop-stage water needs before irrigation",
                        bn="সেচের আগে মাটির আর্দ্রতা ও ফসলের ধাপভিত্তিক পানির প্রয়োজন যাচাই করুন",
                    ),
                    "detail": BilingualText(
                        en="Do not reduce or increase water on a fixed schedule without checking field conditions.",
                        bn="মাঠের অবস্থা না দেখে নির্দিষ্ট সময়সূচিতে সেচ কমাবেন বা বাড়াবেন না।",
                    ),
                },
            ],
        },
        {
            "key": "harvest",
            "day_start": d4 + 1,
            "day_end": duration + 30,
            "name": BilingualText(en="Harvest, Grading & Smart Market Selling", bn="ফসল সংগ্রহ, গ্রেডিং ও লাভজনক বিক্রি"),
            "goal": BilingualText(
                en="Confirm crop-specific maturity and record actual harvest and sale information.",
                bn="ফসলভিত্তিক পরিপক্বতা নিশ্চিত করুন এবং প্রকৃত ফলন ও বিক্রির তথ্য লিখে রাখুন।",
            ),
            "tasks": [
                {
                    "id": "grade_sorting",
                    "title": BilingualText(
                        en="Harvest and handle produce using crop-appropriate maturity and handling guidance",
                        bn="ফসলভিত্তিক পরিপক্বতা ও সংগ্রহোত্তর নির্দেশনা মেনে ফসল তুলুন ও সংরক্ষণ করুন",
                    ),
                    "detail": BilingualText(
                        en="Record harvested quantity, grade if relevant, and any damaged produce.",
                        bn="সংগৃহীত পরিমাণ, প্রযোজ্য হলে গ্রেড এবং নষ্ট ফসলের পরিমাণ লিখুন।",
                    ),
                },
                {
                    "id": "smart_sell",
                    "title": BilingualText(
                        en="Record actual sale price and compare it with a verified local market quote",
                        bn="প্রকৃত বিক্রয়মূল্য লিখে যাচাইকৃত স্থানীয় বাজারদরের সঙ্গে তুলনা করুন",
                    ),
                    "detail": BilingualText(
                        en="Treat catalog prices and modelled market-risk estimates as scenarios, not live prices.",
                        bn="ক্যাটালগ মূল্য ও মডেল করা বাজারঝুঁকিকে সম্ভাব্য দৃশ্যপট হিসেবে নিন, লাইভ দাম হিসেবে নয়।",
                    ),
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

    flood_start = active_crop.get("flooded_start_month")
    flood_end = active_crop.get("flooded_end_month")
    current_month = datetime.now(timezone.utc).month
    flood_period_active = False
    if active_crop.get("terrain_type") == "haor" and flood_start and flood_end:
        flood_period_active = (
            int(flood_start) <= current_month <= int(flood_end)
            if int(flood_start) <= int(flood_end)
            else current_month >= int(flood_start) or current_month <= int(flood_end)
        )
    if flood_period_active:
        weather_followup = BilingualText(
            en=(
                f"{weather_followup.en} Seasonal haor flooding is recorded for this field; "
                "verify actual water depth and crop suitability locally. Irrigation is not automatically blocked."
            ),
            bn=(
                f"{weather_followup.bn} এই হাওর জমির জন্য প্লাবনকাল নথিভুক্ত আছে; "
                "বাস্তব পানির গভীরতা ও ফসলের উপযোগিতা স্থানীয়ভাবে যাচাই করুন। সেচ স্বয়ংক্রিয়ভাবে বন্ধ করা হয়নি।"
            ),
        )
    elif active_crop.get("terrain_type") == "high":
        weather_followup = BilingualText(
            en=f"{weather_followup.en} Higher ground may drain faster; verify root-zone moisture before acting.",
            bn=f"{weather_followup.bn} উঁচু জমিতে পানি দ্রুত নেমে যেতে পারে; সিদ্ধান্তের আগে শিকড়ের এলাকার আর্দ্রতা যাচাই করুন।",
        )
    elif active_crop.get("terrain_type") == "low":
        weather_followup = BilingualText(
            en=f"{weather_followup.en} Lower ground may retain water longer; check standing water and drainage.",
            bn=f"{weather_followup.bn} নিচু জমিতে পানি বেশি সময় থাকতে পারে; সেচের আগে জমে থাকা পানি ও নিষ্কাশন যাচাই করুন।",
        )

    tasks_out = []
    for t in current_stage["tasks"]:
        full_id = f"{current_stage['key']}:{t['id']}"
        tasks_out.append(
            {
                "task_id": full_id,
                "title": t["title"],
                "detail": t["detail"],
                "impact_bdt": 0.0,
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
        "plot_id": active_crop.get("plot_id"),
        "plot_name": active_crop.get("plot_name"),
        "section_id": active_crop.get("section_id"),
        "plot_area": float(active_crop.get("plot_area") or 0),
        "plot_area_unit": active_crop.get("plot_area_unit") or "bigha",
        "plot_used_area": float(active_crop.get("plot_used_area") or 0),
        "plot_remaining_area": float(active_crop.get("plot_remaining_area") or 0),
        "section_name": active_crop.get("section_name") or "Main field",
        "allocated_area": float(active_crop.get("allocated_area") or 0),
        "area_unit": active_crop.get("area_unit") or "bigha",
        "terrain_type": active_crop.get("terrain_type") or "plain",
        "flooded_start_month": flood_start,
        "flooded_end_month": flood_end,
        "flood_period_active": flood_period_active,
        "irrigation": weather.irrigation,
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
