import pytest

from backend.chat_parser import parse_message


@pytest.mark.parametrize(
    "message, expected",
    [
        (
            "Έχω 45 λεπτά και 4 ευρώ για καφέ",
            {"gap_duration_min": 45, "session_budget_eur": 4, "mood": "coffee"},
        ),
        (
            "EXW 45 LEPTA KAI 4 EURO GIA KAFE",
            {"gap_duration_min": 45, "session_budget_eur": 4, "mood": "coffee"},
        ),
        (
            "μία ώρα και μισή, δωρεάν διάβασμα",
            {"gap_duration_min": 90, "session_budget_eur": 0, "mood": "study"},
        ),
        ("Misi wra, 3,50€", {"gap_duration_min": 30, "session_budget_eur": 3.5}),
        ("1,5 ωρες, 8 ευρω, βιβλιοθηκη", {"gap_duration_min": 90, "mood": "study", "session_budget_eur": 8}),
        ("δυο ωρες και 10 λεπτα", {"gap_duration_min": 130}),
        ("16:30, 30′ για βόλτα", {"hour_of_day": 16, "gap_duration_min": 30, "mood": "relax"}),
        ("12:30 στην εξεταστική", {"hour_of_day": 12, "is_exam_period": 1}),
        ("exw 60' gia diavasma kai thelw isyxia", {"mood": "study", "quiet_only": True, "prefers_quiet": 5}),
        ("χωρις πολυ κοσμο", {"avoid_crowds": True, "crowd_tolerance": 1}),
        ("xwris poly kosmo, eimai kourasmenos", {"avoid_crowds": True, "energy_level": 1}),
        ("χωρίς συνωστισμό, πεινάω", {"avoid_crowds": True, "mood": "food"}),
        ("Έχω πολλή ενέργεια", {"energy_level": 3}),
        ("Έχω φαγητό από το σπίτι και θέλω χαλάρωση", {"has_food_from_home": 1, "mood": "relax"}),
        ("den exw fagito apo to spiti", {"has_food_from_home": 0}),
        ("Δεν έχω τάπερ", {"has_food_from_home": 0}),
        ("Δεν θέλω καφέ, θέλω φαγητό", {"mood": "food"}),
        ("δεν έχω χρήματα", {"session_budget_eur": 0}),
    ],
)
def test_greek_and_greeklish(message, expected):
    assert expected.items() <= parse_message(message).items()


def test_clock_time_does_not_change_duration_or_budget():
    assert parse_message("Στις 12:30") == {"hour_of_day": 12}


def test_no_guesses_on_unrelated_text():
    assert parse_message("Γεια σου!") == {}
