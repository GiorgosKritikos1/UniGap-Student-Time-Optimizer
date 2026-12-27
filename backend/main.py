"""Run from the repository root with python -m uvicorn backend.main:app --reload."""

import logging
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from pydantic import ValidationError

from .chat_parser import asks_for_plan, chat_response, parse_message
from .ml_service import MLService
from .schemas import (
    ChatRequest,
    ChatResponse,
    CrowdFeatures,
    CrowdPrediction,
    Persona,
    PlaceQuery,
    PlacesResponse,
    Profile,
    RecommendationRequest,
    RecommendationResponse,
    University,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load once per process. Report unavailability instead of returning demo predictions.
    try:
        app.state.service = MLService()
    except Exception:
        logging.getLogger(__name__).exception("Could not load UniGap data or trained models")
        app.state.service = None
    yield
    app.state.service = None


app = FastAPI(title="UniGap", version="3.0", lifespan=lifespan)


def service(request: Request) -> MLService:
    models = getattr(request.app.state, "service", None)
    if models is None:
        raise HTTPException(503, "UniGap data or models are unavailable. Check the server logs.")
    return models


Models = Annotated[MLService, Depends(service)]


@app.get("/api/health")
def health(models: Models) -> dict:
    return {
        "status": "ok",
        "places": len(models.places),
        "plans": len(models.plans),
        "models": ["cart", "knn", "kmeans"],
    }


@app.get("/api/places")
def places(models: Models, university: University | None = None) -> PlacesResponse:
    """Return OSM places and campus coordinates, optionally filtered by university."""
    return models.get_places(university)


@app.post("/api/predict-crowd")
def predict_crowd(body: PlaceQuery | CrowdFeatures, models: Models) -> CrowdPrediction:
    """Predict crowding and wait for a known place ID or a complete set of CART features."""
    if isinstance(body, PlaceQuery):
        place = models.places.get(body.place_id)
        if place is None:
            raise HTTPException(404, "Unknown place_id")
    else:
        place = body
    return models.predict_crowds([place], body)[0]


@app.post("/api/recommend")
def recommend(body: RecommendationRequest, models: Models) -> RecommendationResponse:
    """Rank feasible plans by k-NN score after including CART waiting times."""
    return RecommendationResponse(context=body, recommendations=models.recommend(body))


@app.post("/api/persona")
def persona(body: Profile, models: Models) -> Persona:
    """Return the nearest persona and flag ambiguous assignments using the fitted threshold."""
    return models.persona(body)


@app.post("/api/chat")
def chat(body: ChatRequest, models: Models) -> ChatResponse:
    """Use explicit chat preferences for this request only, preserving the other UI filters."""
    base = body.model_dump(exclude={"message"})
    changes = parse_message(body.message)
    if not changes and not asks_for_plan(body.message):
        return chat_response(
            RecommendationRequest(**base),
            [],
            "Πες μου πόσο χρόνο έχεις, το budget σου ή τι θέλεις να κάνεις.",
        )
    try:
        context = RecommendationRequest.model_validate(base | changes)
    except ValidationError:
        return chat_response(
            RecommendationRequest(**base),
            [],
            "Δώσε κενό 30–180 λεπτών, ποσό 0–15 € και ώρα από 08:00 έως 21:59.",
        )
    return chat_response(context, models.recommend(context))
