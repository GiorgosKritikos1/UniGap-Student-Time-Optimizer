import json

import numpy as np
import pandas as pd
import pytest

from backend.ml_service import CROWD_LEVELS, ROOT
from backend.schemas import Profile
from ml import evaluate
from ml.generate_data import validate_datasets


@pytest.fixture(scope="module")
def datasets():
    return [
        pd.read_csv(ROOT / "data" / f"{name}.csv")
        for name in ("students", "crowd_observations", "interactions")
    ]


def test_dataset_sizes_ids_and_foreign_keys(datasets, models):
    students, crowd, interactions = datasets
    validate_datasets(students, crowd, interactions)
    assert (len(students), len(crowd), len(interactions)) == (480, 5000, 10000)
    assert interactions.interaction_id.is_unique
    campuses = students.set_index("student_id").university
    assert (interactions.student_id.map(campuses) == interactions.university).all()
    plan_campuses = {p["plan_id"]: p["university"] for p in models.plans}
    assert (interactions.plan_id.map(plan_campuses) == interactions.university).all()
    train, test = evaluate.split_interactions_by_student(interactions)
    assert set(train.student_id).isdisjoint(test.student_id)
    features = evaluate.build_knn_feature_frame(train.head())
    assert set(features.columns).isdisjoint(evaluate.INTERACTION_ID_COLS)


def test_saved_metrics_reproduce_on_held_out_data(datasets, models):
    expected = json.loads((ROOT / "ml/artifacts/metrics.json").read_bytes())
    students, crowd, interactions = datasets
    cart = evaluate.evaluate_cart_bundle(models.cart, crowd)
    knn = evaluate.evaluate_knn_bundle(models.knn, interactions)
    personas = evaluate.evaluate_kmeans_bundle(models.kmeans, students)
    for name, result, keys in [
        ("cart", cart, ("crowd_accuracy", "wait_mae_min", "test_weighted_leaf_gini")),
        ("knn", knn, ("roc_auc", "precision_at_3", "ndcg_at_3")),
        ("kmeans", personas, ("silhouette_score", "uncertain_border_pct")),
    ]:
        for key in keys:
            assert result[key] == pytest.approx(expected[name][key], abs=0.0001)

    md_path = ROOT / "ml/artifacts/METRICS.md"
    assert md_path.exists()
    assert md_path.read_text(encoding="utf-8") == evaluate.render_metrics_markdown(expected)


def test_served_scores_include_real_cart_wait_once(client, models):
    request = {
        "university": "unipi",
        "day_of_week": 3,
        "hour_of_day": 13,
        "top_n": 20,
        "max_walk_min": 20,
        "gap_duration_min": 180,
        "session_budget_eur": 15,
    }
    data = client.post("/api/recommend", json=request).json()
    plans = data["recommendations"]
    assert any(p["wait_minutes"] and len(p["stops"]) == 2 for p in plans)
    rows = []
    for plan in plans:
        original = next(p for p in models.plans if p["plan_id"] == plan["plan_id"])
        features = [
            models.places[s["place_id"]].model_dump() | request | {"is_exam_period": 0}
            for s in original["stops"]
        ]
        cart = models.cart
        encoded = cart["preprocessor"].transform(pd.DataFrame(features)[cart["feature_cols"]])
        wait = sum(map(round, cart["wait_regressor"].predict(encoded)))
        level = max(CROWD_LEVELS.index(v) for v in cart["crowd_classifier"].predict(encoded))
        assert plan["crowd_level"] == CROWD_LEVELS[level]
        assert plan["plan_duration_min"] == original["plan_duration_min"] + wait
        rows.append(
            data["context"]
            | original
            | {"plan_crowd_level": level, "plan_duration_min": original["plan_duration_min"] + wait}
        )
    frame = evaluate.build_knn_feature_frame(pd.DataFrame(rows))
    encoded = models.knn["preprocessor"].transform(frame)
    expected = models.knn["knn_model"].predict_proba(encoded)[:, 1] * 100
    assert np.allclose([p["match_score"] for p in plans], expected, atol=0.0051)


def test_personas_include_clear_and_borderline_profiles(datasets, client, models):
    students = datasets[0]
    bundle = models.kmeans
    encoded = bundle["scaler"].transform(students[bundle["feature_cols"]].astype(float))
    distances = bundle["kmeans_model"].transform(encoded)
    sorted_dist = np.sort(distances, axis=1)
    ratios = sorted_dist[:, 1] / np.maximum(sorted_dist[:, 0], 1e-9)
    for index, borderline in [(ratios.argmin(), True), (ratios.argmax(), False)]:
        profile = students[list(Profile.model_fields)].iloc[index].to_dict()
        persona = client.post("/api/persona", json=profile).json()
        cluster = int(distances[index].argmin())
        assert persona["name_el"] == bundle["personas"][cluster]["name_el"]
        assert persona["cluster_id"] == cluster and persona["is_borderline"] is borderline
        assert persona["distance_ratio"] == pytest.approx(ratios[index], abs=0.0001)
