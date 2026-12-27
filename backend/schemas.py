"""API contracts. Input names follow the HW3 training data."""

from datetime import datetime
from typing import Annotated, Literal
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, Field

University = Literal["aueb", "unipi", "ekpa_law", "panteion"]
Mood = Literal["study", "coffee", "food", "relax"]
PlaceType = Literal["cafe", "food", "library", "park", "study_cafe"]
Crowd = Literal["low", "medium", "high"]
Rating = Annotated[int, Field(ge=1, le=5)]
Flag = Literal[0, 1]
ATHENS = ZoneInfo("Europe/Athens")


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True, allow_inf_nan=False)


class Profile(Input):
    # A row from students.csv may carry these fields. Never expose or use them in inference.
    student_id: str | None = Field(None, max_length=80, exclude=True)
    username: str | None = Field(None, max_length=80, exclude=True)
    university: University = "aueb"
    study_year: Rating = 2
    typical_budget_eur: Literal[0, 4, 8, 15] = 8
    max_walk_min: int = Field(15, ge=5, le=20)
    prefers_quiet: Rating = 3
    crowd_tolerance: Rating = 3
    social_pref: Literal["solo", "group", "any"] = "any"
    brings_food_often: Flag = 0
    needs_wifi_power: Flag = 0
    pref_study: Rating = 3
    pref_coffee: Rating = 3
    pref_food: Rating = 3
    pref_relax: Rating = 3


class Timing(Input):
    day_of_week: int = Field(
        default_factory=lambda: datetime.now(ATHENS).weekday(),
        ge=0,
        le=6,
        description="Monday = 0, Sunday = 6",
    )
    hour_of_day: int = Field(
        default_factory=lambda: min(21, max(8, datetime.now(ATHENS).hour)),
        ge=8,
        le=21,
        description="Athens hour, default limited to training hours 08–21",
    )
    is_exam_period: Flag = 0


class PlaceQuery(Timing):
    place_id: str = Field(min_length=1, max_length=80)


class CrowdFeatures(Timing):
    university: University
    place_type: PlaceType
    walk_from_campus_min: int = Field(ge=1, le=20)


class RecommendationRequest(Timing, Profile):
    gap_duration_min: int = Field(90, ge=30, le=180)
    session_budget_eur: float = Field(default_factory=lambda data: data["typical_budget_eur"], ge=0, le=15)
    mood: Mood = "study"
    energy_level: int = Field(2, ge=1, le=3)
    has_food_from_home: Flag = Field(default_factory=lambda data: data["brings_food_often"])
    avoid_crowds: bool = Field(False, description="Only plans with low predicted crowding")
    quiet_only: bool = False
    category_only: bool = Field(False, description="Only return plans matching mood")
    skipped_plan_ids: list[str] = Field(default_factory=list, max_length=100)
    top_n: int = Field(3, ge=1, le=20)


class ChatRequest(RecommendationRequest):
    message: str = Field(min_length=1, max_length=500, examples=["Έχω 45 λεπτά και 4€ για καφέ"])


class Campus(BaseModel):
    name: str
    lat: float
    lon: float
    osm_url: str


class Place(Campus):
    place_id: str
    university: University
    place_type: PlaceType
    osm_type: str
    walk_from_campus_min: int = Field(ge=1, le=20)
    straight_distance_m: int
    address: str | None
    opening_hours: str | None
    internet_access: str | None
    cuisine: str | None
    maps_url: str


class PlacesResponse(BaseModel):
    source: dict[str, str]
    universities: dict[University, Campus]
    places: list[Place]


class CrowdPrediction(BaseModel):
    place_id: str | None
    crowd_level: Crowd
    wait_minutes: int = Field(ge=0, le=18)


class Stop(CrowdPrediction):
    place_id: str
    name: str
    stay_min: int
    cost_eur: int


class Recommendation(BaseModel):
    plan_id: str
    university: University
    title: str
    plan_category: Mood
    plan_cost_eur: int
    plan_walk_min: int
    total_walk_min: int
    walk_legs_min: list[int]
    requires_food_from_home: bool
    plan_is_quiet: Flag
    plan_has_wifi: Flag
    stops: list[Stop]
    crowd_level: Crowd
    wait_minutes: int
    base_duration_min: int
    plan_duration_min: int = Field(description="Stay, round trip and predicted waits in minutes")
    buffer_min: int
    match_score: float = Field(ge=0, le=100, description="Distance-weighted k-NN acceptance (%)")
    explanation: str


class RecommendationResponse(BaseModel):
    context: RecommendationRequest
    recommendations: list[Recommendation]


class Persona(BaseModel):
    cluster_id: int
    key: str
    name_el: str
    tagline_el: str
    tip_el: str
    distance_ratio: float
    is_borderline: bool
    second_name_el: str


class Action(BaseModel):
    action: Literal["open_plan", "show_map"]
    label: str
    plan_id: str


class ChatResponse(RecommendationResponse):
    answer: str
    chips: list[str]
    quick_questions: list[str]
    actions: list[Action]
