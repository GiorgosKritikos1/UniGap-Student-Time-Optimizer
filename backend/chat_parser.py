"""Small, offline Greek/Greeklish parser. Only explicit preferences override the UI."""

import re
import unicodedata
from decimal import Decimal

from .schemas import ChatResponse, Recommendation, RecommendationRequest

QUICK_QUESTIONS = [
    "Τι χωράει στο κενό μου;",
    "Θέλω κάπου χωρίς πολύ κόσμο.",
    "Νιώθω κουρασμένος από τα μαθήματα.",
]
MOODS = {
    "study": r"dia[vb]as|melet|[vb]i[vb]liothik|studi|librari",
    "coffee": r"kafe|cafe|coffee|espresso|freddo|frape|kapoutsin",
    "food": r"fagi|fai\b|fao\b|pein|pina|geim|snak|snack|food|kolats",
    "relax": r"xalar|chalar|ksekour|3ekour|volta|bolta|park|relax",
}
MOOD_LABELS = {"study": "Διάβασμα", "coffee": "Καφές", "food": "Φαγητό", "relax": "Χαλάρωση"}
LETTERS = str.maketrans("αβγδεζηικλμνοπρστυφχω", "avgdeziiklmnoprstyfxo")
LETTERS.update(str.maketrans({"θ": "th", "ξ": "ks", "ψ": "ps"}))


def normalize(text: str) -> str:
    decomposed = unicodedata.normalize("NFD", text.casefold())
    text = "".join(c for c in decomposed if not unicodedata.combining(c)).translate(LETTERS)
    text = re.sub(r"(?<=[a-z])8(?=[a-z])", "th", text)
    text = re.sub(r"(?<=\d)h\b", " ora", text)
    text = re.sub("(?<![tc])h", "i", text.replace("w", "o"))
    return " ".join(text.replace("oy", "ou").replace("y", "i").split())


def parse_message(message: str) -> dict:
    text = normalize(message)
    changes = {}

    def find(pattern):
        return re.search(pattern, text)

    # Read duration, clock time and price independently so 12:30 is never a 30' gap.
    clock = find(r"\b(\d{1,2}):[0-5]\d\b|\bstis\s+(\d{1,2})\b")
    if clock:
        changes["hour_of_day"] = int(clock[1] or clock[2])
        text = text[: clock.start()] + " " + text[clock.end() :]
    if find(r"\b(?:eksetastik|exetastik)"):
        changes["is_exam_period"] = 1

    minutes = find(r"\b(\d+)\s*(?:lept\w*|min\w*|l\b|['′’])")
    hours = find(r"\b(\d+(?:[.,]\d+)?|mia|ena|dio|treis)\s*or(?:a|es)\b")
    if hours:
        words = {"mia": "1", "ena": "1", "dio": "2", "treis": "3"}
        value = Decimal(words.get(hours[1], hours[1].replace(",", ".")))
        extra = 30 if find(r"\b(?:kai|ki|k) misi\b") else 0
        changes["gap_duration_min"] = round(value * 60) + (int(minutes[1]) if minutes else extra)
    elif find(r"\bmia\s*misi\b"):
        changes["gap_duration_min"] = 90
    elif find(r"\b(?:misi\s*ora|imioro)\b"):
        changes["gap_duration_min"] = 30
    elif minutes:
        changes["gap_duration_min"] = int(minutes[1])

    price = find(
        r"(-?\d+(?:[.,]\d+)?)\s*(?:€|e(?:ur|vr|ir)o?\b|e\b)"
        r"|(?:€|budget)\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)"
    )
    if find(
        r"\b(?:dorean|tzampa|free|miden eiro|xoris (?:lefta|xrimata|kostos|eksoda|exoda)"
        r"|den exo (?:lefta|xrimata)|na min (?:pliroso|ksodepso))\b"
    ):
        changes["session_budget_eur"] = 0
    elif price:
        changes["session_budget_eur"] = float((price[1] or price[2]).replace(",", "."))

    # Mentioning food from home is a constraint, not necessarily a request for a meal.
    home = find(
        r"\b(?:(?:den |dn )?(?:exo|exoume|efera) (?:mazi mou )?|xoris )?"
        r"(?:(?:fagito|fai|kolatsio|snak) (?:apo (?:to )?spiti|mazi(?: mou)?)"
        r"|taper|diko mou (?:fagito|fai))\b"
    )
    if home:
        changes["has_food_from_home"] = int(not home[0].startswith(("den ", "dn ", "xoris ")))
        text = text[: home.start()] + " " + text[home.end() :]

    for mood, pattern in MOODS.items():
        match = find(r"\b(?:" + pattern + ")")
        if match and not re.search(r"(?:den thelo|oxi|xoris)\s*$", text[: match.start()]):
            changes["mood"] = mood
            changes["category_only"] = True
            break
    if find(r"\b(?:isix|isich|irem|xoris thori[vb]|quiet)") and not find(r"den thelo (?:isix|isich)"):
        changes.update(prefers_quiet=5, quiet_only=True)
    if find(
        r"\b(?:(?:xoris|choris|oxi|ligo|apof\w*|makria apo|den thelo) (?:ton |to |poll?[iu] |arketo )?"
        r"(?:kosmo|sinos|sunost|polikosm)|na min exei (?:poli )?kosmo|avoid crowds)"
    ):
        changes.update(avoid_crowds=True, crowd_tolerance=1)
    if find(r"\b(?:kouras|ptoma|eksantl|exantl|xamili energ|den exo energ|tired)") and not find(
        r"den eimai kouras"
    ):
        changes["energy_level"] = 1
    elif find(r"\b(?:(?:gemat\w*|poll?i|ipsili|full) energ|energitik)"):
        changes["energy_level"] = 3
    return changes


def asks_for_plan(message: str) -> bool:
    return bool(
        re.search(r"\b(?:keno|protine|proteine|protasi|plano|xoraei|xorai|ti na kano)\b", normalize(message))
    )


def chat_response(
    context: RecommendationRequest, plans: list[Recommendation], clarification: str = ""
) -> ChatResponse:
    chips = [f"{context.gap_duration_min}′", f"Έως {context.session_budget_eur:g} €"]
    if context.category_only:
        chips.append(MOOD_LABELS[context.mood])
    if context.avoid_crowds:
        chips.append("Λίγος κόσμος")
    if context.quiet_only:
        chips.append("Ησυχία")
    if context.has_food_from_home:
        chips.append("Φαγητό από το σπίτι")
    if context.energy_level != 2:
        chips.append("Χαμηλή ενέργεια" if context.energy_level == 1 else "Υψηλή ενέργεια")

    actions = []
    if clarification:
        answer = clarification
        chips = []
    elif not plans:
        answer = "Δεν βρήκα πλάνο που να χωράει με αυτά τα φίλτρα. Δοκίμασε μεγαλύτερο κενό ή λιγότερους περιορισμούς."
    else:
        best = plans[0]
        answer = (
            f"Σου προτείνω «{best.title}». Υπολόγισε {best.plan_duration_min}′ μαζί με "
            f"αναμονή και επιστροφή στη σχολή, με κόστος περίπου {best.plan_cost_eur} €. "
            f"Σου μένουν {best.buffer_min}′ πριν από το μάθημα."
        )
        actions = [
            {"action": "open_plan", "label": "Άνοιξε το πλάνο", "plan_id": best.plan_id},
            {"action": "show_map", "label": "Δείξε στον Χάρτη", "plan_id": best.plan_id},
        ]
    return ChatResponse(
        context=context,
        recommendations=plans,
        answer=answer,
        chips=chips,
        quick_questions=QUICK_QUESTIONS,
        actions=actions,
    )
