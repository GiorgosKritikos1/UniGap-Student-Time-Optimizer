"""UniGap HW3 — Βήμα 2 (Step 1 εκφώνησης): Παραγωγή Συνθετικών Datasets.

Παράγει με σταθερό random seed (42) τρία αρχεία CSV στον φάκελο data/:
  1. data/students.csv           (480 συνθετικά προφίλ φοιτητών στις 4 σχολές)
  2. data/crowd_observations.csv (5.000 παρατηρήσεις συνωστισμού & αναμονής)
  3. data/interactions.csv       (10.000 αλληλεπιδράσεις φοιτητή–κενού–πλάνου)

Εκτέλεση:
    python ml/generate_data.py
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
import pandas as pd

try:
    from tqdm import tqdm
except ImportError:  # Fallback αν τρέξει χωρίς tqdm
    def tqdm(iterable, **kwargs):
        return iterable


if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_DIR = ROOT / "data"
SEED = 42

UNIVERSITIES = ("aueb", "unipi", "ekpa_law", "panteion")
MOODS = ("study", "coffee", "food", "relax")
CROWD_TO_INT = {"low": 0, "medium": 1, "high": 2}

FIRST_NAMES = (
    "alexis", "maria", "giannis", "eleni", "giorgos", "katerina",
    "dimitris", "sofia", "nikos", "anna", "kostas", "danai",
    "panagiotis", "christina", "vasilis", "eirini", "spyros", "nefeli",
    "michalis", "ioanna", "thanasis", "aggeliki", "christos", "stella",
)
SURNAME_INITIALS = tuple("kpmlstndvgfrchz")

# Πέντε υποκείμενα αρχέτυπα φοιτητών (δεν αποθηκεύονται στο CSV — το K-Means
# καλείται να ανακαλύψει τις ομάδες χωρίς επίβλεψη).
ARCHETYPES = (
    {
        # 1. Εστιασμένος μελετητής βιβλιοθήκης
        "weight": 0.22,
        "year_probs": (0.10, 0.15, 0.25, 0.28, 0.22),
        "budgets": (0, 4, 8, 15),
        "budget_probs": (0.82, 0.18, 0.00, 0.00),
        "walk_mean": 17.2,
        "walk_sd": 1.7,
        "quiet_mean": 4.8,
        "crowd_tol_mean": 1.3,
        "social_probs": (0.80, 0.04, 0.16),  # solo, group, any
        "brings_food_p": 0.50,
        "wifi_p": 0.90,
        "prefs_mean": (4.9, 1.6, 1.7, 2.2),  # study, coffee, food, relax
    },
    {
        # 2. Κοινωνικός λάτρης του καφέ κοντά στη σχολή
        "weight": 0.22,
        "year_probs": (0.30, 0.28, 0.22, 0.12, 0.08),
        "budgets": (0, 4, 8, 15),
        "budget_probs": (0.04, 0.78, 0.18, 0.00),
        "walk_mean": 6.6,
        "walk_sd": 1.5,
        "quiet_mean": 1.4,
        "crowd_tol_mean": 4.7,
        "social_probs": (0.04, 0.80, 0.16),
        "brings_food_p": 0.08,
        "wifi_p": 0.15,
        "prefs_mean": (1.6, 4.9, 2.2, 2.6),
    },
    {
        # 3. Οικονομικός φοιτητής με φαγητό από το σπίτι & χαλάρωση σε πάρκο
        "weight": 0.20,
        "year_probs": (0.20, 0.22, 0.22, 0.20, 0.16),
        "budgets": (0, 4, 8, 15),
        "budget_probs": (0.85, 0.15, 0.00, 0.00),
        "walk_mean": 13.8,
        "walk_sd": 1.8,
        "quiet_mean": 4.3,
        "crowd_tol_mean": 1.9,
        "social_probs": (0.32, 0.14, 0.54),
        "brings_food_p": 0.92,
        "wifi_p": 0.12,
        "prefs_mean": (1.8, 1.7, 3.5, 4.9),
    },
    {
        # 4. Καλοφαγάς διαλείμματος (γρήγορο ή κανονικό γεύμα με παρέα)
        "weight": 0.18,
        "year_probs": (0.16, 0.22, 0.24, 0.22, 0.16),
        "budgets": (0, 4, 8, 15),
        "budget_probs": (0.00, 0.02, 0.30, 0.68),
        "walk_mean": 11.2,
        "walk_sd": 1.8,
        "quiet_mean": 1.8,
        "crowd_tol_mean": 4.1,
        "social_probs": (0.06, 0.64, 0.30),
        "brings_food_p": 0.04,
        "wifi_p": 0.16,
        "prefs_mean": (1.5, 2.3, 4.9, 2.1),
    },
    {
        # 5. Ψηφιακός μελετητής σε study cafe (λάπτοπ, Wi-Fi & καφές)
        "weight": 0.18,
        "year_probs": (0.08, 0.16, 0.26, 0.28, 0.22),
        "budgets": (0, 4, 8, 15),
        "budget_probs": (0.00, 0.42, 0.52, 0.06),
        "walk_mean": 10.5,
        "walk_sd": 1.7,
        "quiet_mean": 2.9,
        "crowd_tol_mean": 3.2,
        "social_probs": (0.30, 0.15, 0.55),
        "brings_food_p": 0.14,
        "wifi_p": 0.95,
        "prefs_mean": (4.6, 4.6, 1.9, 1.7),
    },
)


def load_catalogues(data_dir: Path) -> tuple[list[dict], list[dict]]:
    places_payload = json.loads((data_dir / "places.json").read_text(encoding="utf-8"))
    plans_payload = json.loads((data_dir / "plans.json").read_text(encoding="utf-8"))
    return places_payload["places"], plans_payload["plans"]


def _clip_int(value: float, low: int, high: int) -> int:
    return int(min(high, max(low, round(value))))


def generate_students(rng: np.random.Generator, n_students: int = 480) -> pd.DataFrame:
    """Δημιουργεί συνθετικά προφίλ φοιτητών ισοκατανεμημένα στις 4 σχολές."""
    weights = np.array([a["weight"] for a in ARCHETYPES], dtype=float)
    weights /= weights.sum()
    social_labels = ("solo", "group", "any")

    rows: list[dict] = []
    per_uni = n_students // len(UNIVERSITIES)
    remainder = n_students % len(UNIVERSITIES)
    uni_list = []
    for idx, uni in enumerate(UNIVERSITIES):
        uni_list.extend([uni] * (per_uni + (1 if idx < remainder else 0)))

    for idx, uni in enumerate(
        tqdm(uni_list, desc="1/3 Παραγωγή φοιτητών (students.csv)", ncols=88),
        start=1,
    ):
        arch = ARCHETYPES[int(rng.choice(len(ARCHETYPES), p=weights))]
        # ~10% των φοιτητών έχουν λίγο μεγαλύτερη διασπορά (οριακές περιπτώσεις μεταξύ ομάδων)
        spread = 1.25 if rng.random() < 0.10 else 0.72

        fname = FIRST_NAMES[(idx - 1) % len(FIRST_NAMES)]
        sinit = SURNAME_INITIALS[((idx - 1) // len(FIRST_NAMES)) % len(SURNAME_INITIALS)]
        username = f"{fname}_{sinit}{idx:03d}"

        study_year = int(rng.choice([1, 2, 3, 4, 5], p=arch["year_probs"]))
        budget = int(rng.choice(arch["budgets"], p=arch["budget_probs"]))
        max_walk = _clip_int(rng.normal(arch["walk_mean"], arch["walk_sd"] * spread), 5, 20)
        prefers_quiet = _clip_int(rng.normal(arch["quiet_mean"], 0.65 * spread), 1, 5)
        crowd_tol = _clip_int(rng.normal(arch["crowd_tol_mean"], 0.65 * spread), 1, 5)
        social_pref = str(rng.choice(social_labels, p=arch["social_probs"]))
        brings_food = int(rng.random() < arch["brings_food_p"])
        needs_wifi = int(rng.random() < arch["wifi_p"])

        p_study, p_coffee, p_food, p_relax = (
            _clip_int(rng.normal(mu, 0.62 * spread), 1, 5) for mu in arch["prefs_mean"]
        )

        rows.append(
            {
                "student_id": f"S{idx:04d}",
                "username": username,
                "university": uni,
                "study_year": study_year,
                "typical_budget_eur": budget,
                "max_walk_min": max_walk,
                "prefers_quiet": prefers_quiet,
                "crowd_tolerance": crowd_tol,
                "social_pref": social_pref,
                "brings_food_often": brings_food,
                "needs_wifi_power": needs_wifi,
                "pref_study": p_study,
                "pref_coffee": p_coffee,
                "pref_food": p_food,
                "pref_relax": p_relax,
            }
        )

    return pd.DataFrame(rows)


def expected_crowd_pressure(
    university: str,
    place_type: str,
    walk_from_campus_min: int,
    day_of_week: int,
    hour_of_day: int,
    is_exam_period: int,
) -> float:
    """Ντετερμινιστικός πυρήνας πίεσης συνωστισμού (0.0 έως ~2.4)."""
    is_weekend = day_of_week >= 5

    if is_weekend:
        if place_type == "library":
            base = 0.55 if (is_exam_period == 1 and day_of_week == 5 and 10 <= hour_of_day <= 17) else 0.15
        elif place_type == "study_cafe":
            base = 1.05 if 11 <= hour_of_day <= 20 else 0.40
            if is_exam_period == 1 and 10 <= hour_of_day <= 20:
                base += 0.55
        elif place_type == "cafe":
            base = 1.05 if 11 <= hour_of_day <= 19 else 0.45
        elif place_type == "food":
            base = 1.15 if (13 <= hour_of_day <= 16 or 19 <= hour_of_day <= 21) else 0.40
        else:  # park
            base = 0.90 if 11 <= hour_of_day <= 18 else 0.20
    else:
        if place_type == "cafe":
            if 10 <= hour_of_day <= 14:
                base = 1.82
            elif hour_of_day in (8, 9, 15, 16, 17):
                base = 1.08
            else:
                base = 0.42
            base += 0.34 if walk_from_campus_min <= 2 else (0.14 if walk_from_campus_min <= 5 else -0.22)
        elif place_type == "food":
            if 12 <= hour_of_day <= 15:
                base = 1.92
            elif hour_of_day in (11, 16, 17):
                base = 1.08
            elif 8 <= hour_of_day <= 10:
                base = 0.48
            else:
                base = 0.65
            base += 0.32 if walk_from_campus_min <= 3 else (0.12 if walk_from_campus_min <= 6 else -0.24)
        elif place_type == "library":
            if is_exam_period == 1:
                if 10 <= hour_of_day <= 18:
                    base = 1.95
                elif hour_of_day in (8, 9, 19, 20):
                    base = 1.18
                else:
                    base = 0.45
            else:
                if 11 <= hour_of_day <= 16:
                    base = 1.12
                elif hour_of_day in (9, 10, 17, 18):
                    base = 0.62
                else:
                    base = 0.22
            base += 0.20 if walk_from_campus_min <= 6 else (-0.18 if walk_from_campus_min >= 14 else 0.0)
        elif place_type == "study_cafe":
            if 11 <= hour_of_day <= 18:
                base = 1.22 + (0.65 if is_exam_period == 1 else 0.0)
            elif hour_of_day in (9, 10, 19, 20):
                base = 0.82 + (0.42 if is_exam_period == 1 else 0.0)
            else:
                base = 0.35
            base += 0.16 if walk_from_campus_min <= 7 else -0.12
        else:  # park
            base = 0.72 if 13 <= hour_of_day <= 17 else 0.20

    if university in ("aueb", "ekpa_law") and place_type != "park":
        base += 0.10
    return max(0.0, base)


def pressure_to_crowd_and_wait(
    place_type: str,
    pressure: float,
    rng: np.random.Generator | None = None,
) -> tuple[str, int]:
    """Μετατρέπει την πίεση συνωστισμού σε (crowd_level, wait_minutes)."""
    noisy = pressure + (float(rng.normal(0.0, 0.20)) if rng is not None else 0.0)
    if noisy < 0.80:
        level = "low"
    elif noisy < 1.52:
        level = "medium"
    else:
        level = "high"

    jitter = float(rng.normal(0.0, 0.9)) if rng is not None else 0.0
    if place_type == "park":
        wait = 0
    elif place_type == "library":
        wait = 0 if level != "high" else _clip_int(1.5 + (noisy - 1.52) * 2.0 + jitter * 0.5, 0, 4)
    elif place_type == "study_cafe":
        base_wait = {"low": 1.0, "medium": 4.5, "high": 9.5}[level]
        wait = _clip_int(base_wait + (noisy - 1.0) * 1.4 + jitter, 0, 14)
    elif place_type == "cafe":
        base_wait = {"low": 1.0, "medium": 5.0, "high": 10.5}[level]
        wait = _clip_int(base_wait + (noisy - 1.0) * 1.6 + jitter, 0, 16)
    else:  # food
        base_wait = {"low": 1.5, "medium": 6.5, "high": 13.0}[level]
        wait = _clip_int(base_wait + (noisy - 1.0) * 2.0 + jitter, 0, 18)

    return level, wait


def generate_crowd_observations(
    rng: np.random.Generator,
    places: list[dict],
    n_observations: int = 5000,
) -> pd.DataFrame:
    """Δημιουργεί μοναδικές παρατηρήσεις συνωστισμού/αναμονής πάνω στους χώρους του OSM."""
    unique_place_keys = sorted(
        {(p["university"], p["place_type"], int(p["walk_from_campus_min"])) for p in places}
    )
    # Εμπλουτισμός με μερικές επιπλέον αποστάσεις (1..20') ώστε το δέντρο να καλύπτει όλο το εύρος
    extra_keys = set(unique_place_keys)
    for uni in UNIVERSITIES:
        for ptype in ("library", "study_cafe", "cafe", "food", "park"):
            for w in (2, 5, 9, 13, 18):
                extra_keys.add((uni, ptype, w))

    grid = [
        (uni, ptype, walk, day, hour, exam)
        for (uni, ptype, walk) in sorted(extra_keys)
        for day in range(7)
        for hour in range(8, 22)
        for exam in (0, 1)
    ]
    if n_observations > len(grid):
        raise ValueError(f"Requested {n_observations} unique crowd rows, grid has {len(grid)}")

    # Δίνουμε μεγαλύτερη πιθανότητα δειγματοληψίας σε καθημερινές & πραγματικούς χώρους
    real_set = set(unique_place_keys)
    sample_weights = np.array(
        [
            (3.0 if (u, pt, w) in real_set else 0.8)
            * (2.2 if day <= 4 else 0.7)
            * (1.0 if exam == 0 else 0.65)
            for (u, pt, w, day, _hour, exam) in grid
        ],
        dtype=float,
    )
    sample_weights /= sample_weights.sum()
    chosen_indices = rng.choice(len(grid), size=n_observations, replace=False, p=sample_weights)

    rows: list[dict] = []
    for idx in tqdm(
        chosen_indices,
        desc="2/3 Παραγωγή συνωστισμού (crowd_observations.csv)",
        ncols=88,
    ):
        uni, ptype, walk, day, hour, exam = grid[int(idx)]
        pressure = expected_crowd_pressure(uni, ptype, walk, day, hour, exam)
        crowd_level, wait_minutes = pressure_to_crowd_and_wait(ptype, pressure, rng=rng)
        rows.append(
            {
                "university": uni,
                "place_type": ptype,
                "walk_from_campus_min": walk,
                "day_of_week": day,
                "hour_of_day": hour,
                "is_exam_period": exam,
                "crowd_level": crowd_level,
                "wait_minutes": wait_minutes,
            }
        )

    return pd.DataFrame(rows)


def _evaluate_plan_crowd_and_wait(
    plan: dict,
    places_by_id: dict[str, dict],
    day_of_week: int,
    hour_of_day: int,
    is_exam_period: int,
    rng: np.random.Generator,
) -> tuple[int, int]:
    """Υπολογίζει μέγιστο συνωστισμό (0..2) και συνολική αναμονή μοναδικών στάσεων."""
    unique_stop_ids = list(dict.fromkeys(stop["place_id"] for stop in plan["stops"]))
    max_crowd_int = 0
    total_wait = 0
    for pid in unique_stop_ids:
        place = places_by_id[pid]
        pressure = expected_crowd_pressure(
            place["university"],
            place["place_type"],
            int(place["walk_from_campus_min"]),
            day_of_week,
            hour_of_day,
            is_exam_period,
        )
        level, wait = pressure_to_crowd_and_wait(place["place_type"], pressure, rng=rng)
        max_crowd_int = max(max_crowd_int, CROWD_TO_INT[level])
        total_wait += wait
    return max_crowd_int, total_wait


def _interaction_utility(student: dict, context: dict, plan: dict, effective_duration: int, crowd_int: int) -> float:
    """Λανθάνουσα συνάρτηση χρησιμότητας φοιτητή για υποψήφιο πλάνο."""
    u = -0.15

    # 1. Σκληροί περιορισμοί εφικτότητας (φαγητό από σπίτι, χρόνος, budget, περπάτημα)
    if plan["requires_food_from_home"] and context["has_food_from_home"] == 0:
        u -= 5.2
    elif plan["requires_food_from_home"] and context["has_food_from_home"] == 1 and context["mood"] == "food":
        u += 1.55

    buffer_min = context["gap_duration_min"] - effective_duration
    if buffer_min < 0:
        u -= 3.4 + 0.12 * abs(buffer_min)
    elif buffer_min < 10:
        u -= 0.25
    else:
        u += 0.85

    budget_diff = context["session_budget_eur"] - plan["plan_cost_eur"]
    if budget_diff < 0:
        u -= 2.9 + 0.38 * abs(budget_diff)
    else:
        u += 0.55 + (0.30 if plan["plan_cost_eur"] == 0 and context["session_budget_eur"] <= 4 else 0.0)

    walk_diff = student["max_walk_min"] - plan["plan_walk_min"]
    if walk_diff < 0:
        u -= 2.1 + 0.28 * abs(walk_diff)
    else:
        u += 0.40

    # 2. Ταίριασμα διάθεσης & προσωπικής προτίμησης κατηγορίας
    cat = plan["plan_category"]
    if cat == context["mood"]:
        u += 1.90
    else:
        u -= 1.50

    pref_map = {
        "study": student["pref_study"],
        "coffee": student["pref_coffee"],
        "food": student["pref_food"],
        "relax": student["pref_relax"],
    }
    u += 0.55 * (pref_map[cat] - 3.0)

    # 3. Συνωστισμός, ησυχία, Wi-Fi, ενέργεια & κοινωνικότητα
    if crowd_int == 2:
        u -= 0.42 * (6 - student["crowd_tolerance"])
    elif crowd_int == 1:
        u -= 0.14 * max(0, 4 - student["crowd_tolerance"])
    else:
        u += 0.28

    if context["mood"] in ("study", "relax"):
        if plan["plan_is_quiet"] == 1:
            u += 0.35 * (student["prefers_quiet"] - 2.0)
        elif student["prefers_quiet"] >= 4:
            u -= 0.70

    if student["needs_wifi_power"] == 1 and cat == "study":
        u += 0.85 if plan["plan_has_wifi"] == 1 else -0.85

    if context["energy_level"] == 1:
        u += 0.35 if plan["plan_walk_min"] <= 6 else (-0.85 if plan["plan_walk_min"] > 10 else -0.15)
    elif context["energy_level"] == 3 and plan["plan_walk_min"] >= 8:
        u += 0.20

    if student["social_pref"] == "solo" and plan["plan_is_quiet"] == 1:
        u += 0.30
    elif student["social_pref"] == "group" and cat in ("coffee", "food") and plan["plan_is_quiet"] == 0:
        u += 0.30

    return u


def generate_interactions(
    rng: np.random.Generator,
    students_df: pd.DataFrame,
    places: list[dict],
    plans: list[dict],
    n_interactions: int = 10000,
) -> pd.DataFrame:
    """Δημιουργεί 10.000 συνθετικές αλληλεπιδράσεις (πρόταση πλάνου σε κενό φοιτητή)."""
    places_by_id = {p["place_id"]: p for p in places}
    plans_by_uni: dict[str, list[dict]] = {u: [] for u in UNIVERSITIES}
    for plan in plans:
        plans_by_uni[plan["university"]].append(plan)

    students = students_df.to_dict(orient="records")
    gap_choices = (30, 45, 60, 75, 90, 105, 120, 150, 180)
    gap_probs = (0.07, 0.12, 0.20, 0.15, 0.20, 0.09, 0.09, 0.05, 0.03)
    day_probs = (0.19, 0.19, 0.19, 0.19, 0.18, 0.04, 0.02)
    hour_choices = tuple(range(8, 22))
    hour_probs = np.array([0.04, 0.07, 0.10, 0.12, 0.14, 0.14, 0.11, 0.09, 0.07, 0.05, 0.03, 0.02, 0.01, 0.01])
    hour_probs /= hour_probs.sum()

    seen_keys: set[tuple] = set()
    rows: list[dict] = []

    pbar = tqdm(total=n_interactions, desc="3/3 Παραγωγή αλληλεπιδράσεων (interactions.csv)", ncols=88)
    while len(rows) < n_interactions:
        student = students[int(rng.integers(0, len(students)))]
        uni_plans = plans_by_uni[student["university"]]

        day = int(rng.choice(7, p=day_probs))
        hour = int(rng.choice(hour_choices, p=hour_probs))
        gap_min = int(rng.choice(gap_choices, p=gap_probs))
        is_exam = int(rng.random() < 0.22)

        # Πιθανότητες διάθεσης επηρεασμένες από τις προτιμήσεις του φοιτητή και την ώρα
        mood_weights = np.array(
            [
                student["pref_study"] * (1.35 if is_exam else 1.0),
                student["pref_coffee"] * (1.25 if 9 <= hour <= 13 else 0.9),
                student["pref_food"] * (1.55 if 12 <= hour <= 15 else 0.75),
                student["pref_relax"] * (1.25 if hour >= 14 else 0.85),
            ],
            dtype=float,
        )
        mood_weights /= mood_weights.sum()
        mood = str(rng.choice(MOODS, p=mood_weights))

        # Session budget γύρω από το τυπικό budget του φοιτητή
        budget_pool = [0, 3, 4, 6, 8, 12, 15]
        base_b = student["typical_budget_eur"]
        b_weights = np.array([1.0 / (1.0 + 0.45 * abs(b - base_b)) for b in budget_pool], dtype=float)
        b_weights /= b_weights.sum()
        session_budget = int(rng.choice(budget_pool, p=b_weights))

        energy_level = int(rng.choice([1, 2, 3], p=(0.24, 0.52, 0.24)))
        has_food = int(rng.random() < (0.76 if student["brings_food_often"] == 1 else 0.10))

        # Επιλέγουμε είτε πλάνο της ίδιας διάθεσης (65%) είτε τυχαίο πλάνο της σχολής (35%)
        same_mood_plans = [p for p in uni_plans if p["plan_category"] == mood]
        if same_mood_plans and rng.random() < 0.65:
            plan = same_mood_plans[int(rng.integers(0, len(same_mood_plans)))]
        else:
            plan = uni_plans[int(rng.integers(0, len(uni_plans)))]

        dedup_key = (
            student["student_id"],
            day,
            hour,
            gap_min,
            mood,
            session_budget,
            energy_level,
            has_food,
            plan["plan_id"],
        )
        if dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)

        crowd_int, wait_min = _evaluate_plan_crowd_and_wait(
            plan, places_by_id, day, hour, is_exam, rng=rng
        )
        effective_duration = int(plan["plan_duration_min"]) + wait_min

        context = {
            "day_of_week": day,
            "hour_of_day": hour,
            "gap_duration_min": gap_min,
            "mood": mood,
            "session_budget_eur": session_budget,
            "energy_level": energy_level,
            "has_food_from_home": has_food,
        }
        utility = _interaction_utility(student, context, plan, effective_duration, crowd_int)
        prob_accept = 1.0 / (1.0 + math.exp(-utility / 0.65))
        accepted = int(rng.random() < prob_accept)

        interaction_idx = len(rows) + 1
        rows.append(
            {
                "interaction_id": f"INT{interaction_idx:05d}",
                "student_id": student["student_id"],
                "username": student["username"],
                "plan_id": plan["plan_id"],
                "university": student["university"],
                "study_year": student["study_year"],
                "typical_budget_eur": student["typical_budget_eur"],
                "max_walk_min": student["max_walk_min"],
                "prefers_quiet": student["prefers_quiet"],
                "crowd_tolerance": student["crowd_tolerance"],
                "social_pref": student["social_pref"],
                "brings_food_often": student["brings_food_often"],
                "needs_wifi_power": student["needs_wifi_power"],
                "pref_study": student["pref_study"],
                "pref_coffee": student["pref_coffee"],
                "pref_food": student["pref_food"],
                "pref_relax": student["pref_relax"],
                "day_of_week": day,
                "hour_of_day": hour,
                "gap_duration_min": gap_min,
                "mood": mood,
                "session_budget_eur": session_budget,
                "energy_level": energy_level,
                "has_food_from_home": has_food,
                "plan_category": plan["plan_category"],
                "plan_cost_eur": int(plan["plan_cost_eur"]),
                "plan_walk_min": int(plan["plan_walk_min"]),
                "plan_duration_min": effective_duration,
                "plan_is_quiet": int(plan["plan_is_quiet"]),
                "plan_has_wifi": int(plan["plan_has_wifi"]),
                "plan_crowd_level": crowd_int,
                "accepted": accepted,
            }
        )
        pbar.update(1)
    pbar.close()

    return pd.DataFrame(rows)


def validate_datasets(
    students_df: pd.DataFrame,
    crowd_df: pd.DataFrame,
    interactions_df: pd.DataFrame,
) -> None:
    """Αυστηροί έλεγχοι ακεραιότητας, απουσίας NaN/διπλοτύπων και ορίων τιμών."""
    for name, df in (
        ("students.csv", students_df),
        ("crowd_observations.csv", crowd_df),
        ("interactions.csv", interactions_df),
    ):
        if df.isna().any().any():
            raise ValueError(f"{name}: βρέθηκαν κενές τιμές (NaN)")
        if df.duplicated().any():
            raise ValueError(f"{name}: βρέθηκαν διπλότυπες γραμμές")

    if students_df["student_id"].nunique() != len(students_df):
        raise ValueError("students.csv: διπλότυπο student_id")
    if set(students_df["university"]) != set(UNIVERSITIES):
        raise ValueError("students.csv: δεν καλύπτονται όλες οι 4 σχολές")

    if set(crowd_df["crowd_level"]) != {"low", "medium", "high"}:
        raise ValueError("crowd_observations.csv: λείπει επίπεδο crowd_level")
    if not crowd_df["wait_minutes"].between(0, 18).all():
        raise ValueError("crowd_observations.csv: wait_minutes εκτός ορίων 0..18")

    accept_rate = float(interactions_df["accepted"].mean())
    if not (0.25 <= accept_rate <= 0.65):
        raise ValueError(f"interactions.csv: μη ισορροπημένο ποσοστό αποδοχής ({accept_rate:.2%})")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate synthetic datasets for UniGap HW3")
    parser.add_argument("--seed", type=int, default=SEED, help="Random seed (default: 42)")
    parser.add_argument("--n-students", type=int, default=480, help="Number of synthetic students")
    parser.add_argument("--n-crowd", type=int, default=5000, help="Number of crowd observations")
    parser.add_argument("--n-interactions", type=int, default=10000, help="Number of plan interactions")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR, help="Target data directory")
    args = parser.parse_args()

    rng = np.random.default_rng(args.seed)
    places, plans = load_catalogues(args.data_dir)

    print(f"=== UniGap HW3 · Παραγωγή Συνθετικών Δεδομένων (seed={args.seed}) ===")
    students_df = generate_students(rng, n_students=args.n_students)
    crowd_df = generate_crowd_observations(rng, places, n_observations=args.n_crowd)
    interactions_df = generate_interactions(
        rng, students_df, places, plans, n_interactions=args.n_interactions
    )

    validate_datasets(students_df, crowd_df, interactions_df)

    args.data_dir.mkdir(parents=True, exist_ok=True)
    students_df.to_csv(args.data_dir / "students.csv", index=False, encoding="utf-8", lineterminator="\n")
    crowd_df.to_csv(args.data_dir / "crowd_observations.csv", index=False, encoding="utf-8", lineterminator="\n")
    interactions_df.to_csv(args.data_dir / "interactions.csv", index=False, encoding="utf-8", lineterminator="\n")

    print("\n--- Σύνοψη Datasets ---")
    print(f"• students.csv           : {len(students_df):>6} γραμμές | Σχολές: {dict(students_df['university'].value_counts())}")
    crowd_dist = (crowd_df["crowd_level"].value_counts(normalize=True) * 100).round(1).to_dict()
    print(f"• crowd_observations.csv : {len(crowd_df):>6} γραμμές | Κατανομή crowd (%): {crowd_dist}")
    acc_pct = interactions_df["accepted"].mean() * 100
    print(f"• interactions.csv       : {len(interactions_df):>6} γραμμές | Ποσοστό αποδοχής: {acc_pct:.1f}%")
    print("Όλοι οι έλεγχοι εγκυρότητας (0 NaN, 0 διπλότυπα) πέρασαν επιτυχώς.")


if __name__ == "__main__":
    main()
