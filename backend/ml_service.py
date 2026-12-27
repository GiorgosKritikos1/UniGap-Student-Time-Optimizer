"""Inference on the read-only HW3 catalogues and fitted scikit-learn models."""

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

from ml.evaluate import build_knn_feature_frame

from .schemas import (
    CrowdFeatures,
    CrowdPrediction,
    Persona,
    Place,
    PlacesResponse,
    Profile,
    Recommendation,
    RecommendationRequest,
    Timing,
    University,
)

ROOT = Path(__file__).resolve().parents[1]
CROWD_LEVELS = ("low", "medium", "high")


class MLService:
    def __init__(self, root: Path = ROOT):
        data = root / "data"
        artifacts = root / "ml" / "artifacts"
        self.catalogue = PlacesResponse.model_validate_json((data / "places.json").read_bytes())
        self.places = {p.place_id: p for p in self.catalogue.places}
        self.plans = json.loads((data / "plans.json").read_bytes())["plans"]
        if not self.plans or not self.places:
            raise ValueError("Empty UniGap catalogue")
        for plan in self.plans:
            if not plan["stops"] or any(
                self.places[s["place_id"]].university != plan["university"] for s in plan["stops"]
            ):
                raise ValueError(f"Invalid route in {plan['plan_id']}")

        # Only load trusted files shipped with the repository, never a request path.
        self.cart = joblib.load(artifacts / "crowd_cart.joblib")
        self.knn = joblib.load(artifacts / "recommender_knn.joblib")
        self.kmeans = joblib.load(artifacts / "persona_kmeans.joblib")
        self.knn["knn_model"].set_params(n_jobs=1)  # small batches, concurrent API requests

    def get_places(self, university: University | None) -> PlacesResponse:
        if university is None:
            return self.catalogue
        return PlacesResponse(
            source=self.catalogue.source,
            universities={university: self.catalogue.universities[university]},
            places=[p for p in self.places.values() if p.university == university],
        )

    def predict_crowds(self, places: list[Place | CrowdFeatures], when: Timing) -> list[CrowdPrediction]:
        """One CART batch per request, including when several plans share a stop."""
        rows = [
            {
                "university": p.university,
                "place_type": p.place_type,
                "walk_from_campus_min": p.walk_from_campus_min,
                "day_of_week": when.day_of_week,
                "hour_of_day": when.hour_of_day,
                "is_exam_period": when.is_exam_period,
            }
            for p in places
        ]
        features = pd.DataFrame(rows, columns=self.cart["feature_cols"])
        encoded = self.cart["preprocessor"].transform(features)
        levels = self.cart["crowd_classifier"].predict(encoded)
        waits = self.cart["wait_regressor"].predict(encoded)
        return [
            CrowdPrediction(
                place_id=getattr(place, "place_id", None),
                crowd_level=level,
                wait_minutes=int(np.clip(round(wait), 0, 18)),
            )
            for place, level, wait in zip(places, levels, waits, strict=True)
        ]

    def persona(self, profile: Profile) -> Persona:
        bundle = self.kmeans
        frame = pd.DataFrame([profile.model_dump()], columns=bundle["feature_cols"], dtype=float)
        features = bundle["scaler"].transform(frame)
        distances = bundle["kmeans_model"].transform(features)[0]
        first, second = np.argsort(distances)[:2]
        ratio = float(distances[second] / max(distances[first], 1e-9))
        return Persona(
            **bundle["personas"][int(first)],
            second_name_el=bundle["personas"][int(second)]["name_el"],
            is_borderline=ratio < bundle["border_ratio_threshold"],
            distance_ratio=round(ratio, 4),
        )

    def _candidate(self, plan: dict, request: RecommendationRequest, crowds: dict) -> dict | None:
        if (
            plan["plan_id"] in request.skipped_plan_ids
            or plan["plan_cost_eur"] > request.session_budget_eur
            or plan["plan_walk_min"] > request.max_walk_min
            or (plan["requires_food_from_home"] and not request.has_food_from_home)
            or (request.category_only and plan["plan_category"] != request.mood)
            or (
                request.quiet_only
                and any(self.places[s["place_id"]].place_type != "library" for s in plan["stops"])
            )
        ):
            return None

        # Same aggregation as ml/generate_data.py. The catalogue already includes the return.
        unique = {s["place_id"]: crowds[s["place_id"]] for s in plan["stops"]}
        level = max(CROWD_LEVELS.index(p.crowd_level) for p in unique.values())
        wait = sum(p.wait_minutes for p in unique.values())
        duration = plan["plan_duration_min"] + wait
        if duration > request.gap_duration_min or (request.avoid_crowds and level > 0):
            return None

        stops = []
        for stop in plan["stops"]:
            pid = stop["place_id"]
            forecast = unique[pid]
            stops.append(
                dict(
                    stop,
                    name=self.places[pid].name,
                    crowd_level=forecast.crowd_level,
                    wait_minutes=forecast.wait_minutes,
                )
            )
        return dict(
            plan,
            stops=stops,
            crowd_level=CROWD_LEVELS[level],
            plan_crowd_level=level,
            base_duration_min=plan["plan_duration_min"],
            wait_minutes=wait,
            plan_duration_min=duration,
            buffer_min=request.gap_duration_min - duration,
        )

    def recommend(self, request: RecommendationRequest) -> list[Recommendation]:
        places = self.get_places(request.university).places
        crowds = {c.place_id: c for c in self.predict_crowds(places, request)}
        candidates = []
        for plan in self.plans:
            if plan["university"] == request.university:
                candidate = self._candidate(plan, request, crowds)
                if candidate is not None:
                    candidates.append(candidate)
        if not candidates:
            return []

        # Reuse the training feature builder. IDs and display fields never enter the distance.
        context = request.model_dump()
        rows = pd.DataFrame([context | c for c in candidates])
        features = build_knn_feature_frame(rows)
        encoded = self.knn["preprocessor"].transform(features)
        model = self.knn["knn_model"]
        positive = list(model.classes_).index(1)
        scores = model.predict_proba(encoded)[:, positive]
        for c, score in zip(candidates, scores, strict=True):
            c["match_score"] = round(float(score) * 100, 2)
            c["explanation"] = (
                f"Σταθμισμένη αποδοχή {c['match_score']:g}% από τις {model.n_neighbors} "
                f"πιο παρόμοιες περιπτώσεις. Η προβλεπόμενη αναμονή είναι "
                f"{c['wait_minutes']}′ και μετά την επιστροφή περισσεύουν {c['buffer_min']}′."
            )
        candidates.sort(
            key=lambda c: (-c["match_score"], c["total_walk_min"], c["plan_cost_eur"], c["plan_id"])
        )
        return [Recommendation.model_validate(c) for c in candidates[: request.top_n]]
