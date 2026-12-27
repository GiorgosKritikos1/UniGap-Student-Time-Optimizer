import pytest
from starlette.datastructures import State

from backend.chat_parser import QUICK_QUESTIONS

TIME = {"day_of_week": 2, "hour_of_day": 12, "is_exam_period": 0}


def test_health_and_complete_catalogue(client):
    health = client.get("/api/health").json()
    assert health["status"] == "ok"
    assert (health["places"], health["plans"]) == (55, 71)
    catalogue = client.get("/api/places").json()
    assert len({p["place_id"] for p in catalogue["places"]}) == 55
    assert "OpenStreetMap" in catalogue["source"]["attribution"]


def test_unavailable_models_are_not_demo_predictions(client, monkeypatch):
    monkeypatch.setattr(client.app, "state", State({"service": None}))
    assert client.get("/api/health").status_code == 503
    assert client.post("/api/recommend", json={}).status_code == 503


@pytest.mark.parametrize("campus", ["aueb", "unipi", "ekpa_law", "panteion"])
def test_campus_filters_and_round_trip(client, campus):
    data = client.get("/api/places", params={"university": campus}).json()
    assert set(data["universities"]) == {campus}
    assert {p["university"] for p in data["places"]} == {campus}
    ids = {p["place_id"] for p in data["places"]}
    body = dict(
        TIME,
        university=campus,
        max_walk_min=20,
        session_budget_eur=15,
        has_food_from_home=1,
        top_n=20,
        gap_duration_min=180,
    )
    results = client.post("/api/recommend", json=body).json()["recommendations"]
    assert len(results) == (17 if campus == "aueb" else 18)
    scores = [p["match_score"] for p in results]
    assert scores == sorted(scores, reverse=True)
    assert all(0 <= score <= 100 for score in scores)
    for plan in results:
        stops = plan["stops"]
        assert plan["university"] == campus and {s["place_id"] for s in stops} <= ids
        assert plan["wait_minutes"] == sum(s["wait_minutes"] for s in stops)
        assert plan["total_walk_min"] == sum(plan["walk_legs_min"])
        assert len(plan["walk_legs_min"]) == len(stops) + 1
        assert plan["base_duration_min"] == plan["total_walk_min"] + sum(s["stay_min"] for s in stops)
        assert plan["plan_duration_min"] == plan["base_duration_min"] + plan["wait_minutes"]
        assert plan["buffer_min"] == 180 - plan["plan_duration_min"]
        assert plan["explanation"]
    # A zero budget still leaves a feasible break without buying anything or bringing food.
    short = dict(body, gap_duration_min=30, session_budget_eur=0, has_food_from_home=0)
    free = client.post("/api/recommend", json=short).json()["recommendations"]
    assert free and all(
        p["plan_duration_min"] <= 30 and p["plan_cost_eur"] == 0 and not p["requires_food_from_home"]
        for p in free
    )


def test_crowd_by_id_matches_raw_features_and_recommendation(client):
    body = dict(TIME, university="aueb", mood="coffee", category_only=True, top_n=1)
    results = client.post("/api/recommend", json=body).json()["recommendations"]
    assert len(results) == 1
    stop = results[0]["stops"][0]
    places = client.get("/api/places").json()["places"]
    place = next(p for p in places if p["place_id"] == stop["place_id"])
    by_id = client.post("/api/predict-crowd", json=dict(TIME, place_id=stop["place_id"])).json()
    features = {k: place[k] for k in ("university", "place_type", "walk_from_campus_min")}
    by_features = client.post("/api/predict-crowd", json=TIME | features).json()
    for field in ("crowd_level", "wait_minutes"):
        assert by_id[field] == by_features[field] == stop[field]
    assert by_id["crowd_level"] in {"low", "medium", "high"}
    assert 0 <= by_id["wait_minutes"] <= 18


def test_profile_defaults_skips_and_explicit_session_override(client):
    body = dict(TIME, typical_budget_eur=0, brings_food_often=1, mood="food", category_only=True)
    result = client.post("/api/recommend", json=body).json()
    assert result["context"]["session_budget_eur"] == 0
    (plan,) = result["recommendations"]
    assert plan["requires_food_from_home"]
    for change in ({"has_food_from_home": 0}, {"skipped_plan_ids": [plan["plan_id"]]}):
        assert client.post("/api/recommend", json=body | change).json()["recommendations"] == []


def test_tighter_walk_and_budget_are_hard_limits(client):
    body = dict(TIME, max_walk_min=5, session_budget_eur=3, top_n=20)
    plans = client.post("/api/recommend", json=body).json()["recommendations"]
    assert plans and all(p["plan_walk_min"] <= 5 and p["plan_cost_eur"] <= 3 for p in plans)


@pytest.mark.parametrize(
    "path,body",
    [
        ("predict-crowd", {"place_id": "missing", "hour_of_day": 25}),
        ("predict-crowd", {"university": "unipi", "place_type": "gym"}),
        ("predict-crowd", {"place_id": "x", "day_of_week": 7}),
        ("recommend", {"gap_duration_min": 29}),
        ("recommend", {"session_budget_eur": -1}),
        ("recommend", {"typical_budget_eur": 6}),
        ("recommend", {"max_walk_min": 21}),
        ("recommend", {"top_n": 0}),
        ("recommend", {"energy_level": 4}),
        ("persona", {"pref_coffee": 6}),
        ("persona", {"unknown": 2}),
        ("chat", {"message": "    "}),
        ("chat", {"message": "a" * 501}),
    ],
)
def test_input_validation(client, path, body):
    assert client.post(f"/api/{path}", json=body).status_code == 422


def test_unknown_place_or_campus(client):
    assert client.post("/api/predict-crowd", json={"place_id": "unknown"}).status_code == 404
    assert client.get("/api/places?university=unknown").status_code == 422


@pytest.mark.parametrize("message", QUICK_QUESTIONS)
def test_v2_chips_use_the_same_pipeline(client, message):
    body = dict(TIME, university="unipi", message=message)
    chat = client.post("/api/chat", json=body).json()
    assert chat["quick_questions"] == QUICK_QUESTIONS
    assert chat["context"]["university"] == "unipi"
    if message == QUICK_QUESTIONS[1]:
        assert chat["context"]["avoid_crowds"]
        assert all(p["crowd_level"] == "low" for p in chat["recommendations"])
    if message == QUICK_QUESTIONS[2]:
        assert chat["context"]["energy_level"] == 1
    assert (
        chat["recommendations"]
        == client.post("/api/recommend", json=chat["context"]).json()["recommendations"]
    )
    first = chat["recommendations"][0]
    assert first["title"] in chat["answer"]
    assert {a["action"] for a in chat["actions"]} == {"open_plan", "show_map"}
    assert {a["plan_id"] for a in chat["actions"]} == {first["plan_id"]}


def test_greeklish_overrides_only_explicit_filters(client):
    body = dict(
        TIME,
        message="exw 45 lepta kai 4 euro gia kafe",
        university="panteion",
        mood="food",
        session_budget_eur=8,
        max_walk_min=10,
    )
    data = client.post("/api/chat", json=body).json()
    assert data["context"]["max_walk_min"] == 10
    assert data["chips"] == ["45′", "Έως 4 €", "Καφές"]
    assert data["recommendations"]
    for plan in data["recommendations"]:
        assert plan["university"] == "panteion" and plan["plan_category"] == "coffee"
        assert plan["plan_cost_eur"] <= 4 and plan["plan_duration_min"] <= 45


@pytest.mark.parametrize("message", ["Θέλω καφέ με 0€", "μόνο 10 λεπτά", "500 ευρώ", "xyz;"])
def test_impossible_or_unknown_message_has_no_fake_actions(client, message):
    result = client.post("/api/chat", json=dict(TIME, message=message)).json()
    assert result["answer"] and result["recommendations"] == [] and result["actions"] == []


def test_identity_is_not_exposed_and_does_not_change_scores(client):
    ordinary = client.post("/api/recommend", json=TIME).json()
    with_metadata = client.post("/api/recommend", json=dict(TIME, student_id="ST999", username="xyz")).json()
    assert ordinary == with_metadata
    assert "student_id" not in ordinary["context"] and "username" not in ordinary["context"]


def test_quiet_request_keeps_all_stops_quiet(client):
    body = dict(
        TIME, message="Θέλω ησυχία για διάβασμα", max_walk_min=20, gap_duration_min=150, university="ekpa_law"
    )
    data = client.post("/api/chat", json=body).json()
    assert data["context"]["quiet_only"]
    assert data["recommendations"]
    assert all(p["plan_is_quiet"] and len(p["stops"]) == 1 for p in data["recommendations"])


def test_wait_can_make_an_otherwise_affordable_plan_too_long(client):
    body = dict(TIME, university="aueb", mood="coffee", category_only=True, top_n=20)
    options = client.post("/api/recommend", json=body).json()["recommendations"]
    candidate = next(p for p in options if p["base_duration_min"] <= 30 < p["plan_duration_min"])
    short = client.post("/api/recommend", json=dict(body, gap_duration_min=30)).json()
    assert candidate["plan_id"] not in {p["plan_id"] for p in short["recommendations"]}
