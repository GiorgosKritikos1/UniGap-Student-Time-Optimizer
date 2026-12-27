"""UniGap HW3, βήμα 1. Εκτέλεση με Python 3.10+ χωρίς πρόσθετες βιβλιοθήκες.

    python ml/fetch_osm_places.py
    python ml/fetch_osm_places.py --input overpass.json

Η δεύτερη μορφή επεξεργάζεται αποθηκευμένη απάντηση Overpass (out center).
Η εφαρμογή μπορεί να διαβάζει τα δύο JSON χωρίς νέο αίτημα στο Overpass.
"""

import argparse
import json
import math
import sys
import unicodedata
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

DATA = Path(__file__).resolve().parents[1] / "data"
# Σημεία αναφοράς OSM των κεντρικών κτιρίων, όχι των περιφερειακών τμημάτων.
CAMPUSES = {
    "aueb": ("Οικονομικό Πανεπιστήμιο Αθηνών", 37.9941806, 23.7324618, "way/316766910"),
    "unipi": ("Πανεπιστήμιο Πειραιώς", 37.9416329, 23.6528590, "relation/3613257"),
    "ekpa_law": ("Νομική ΕΚΠΑ", 37.9808895, 23.7359529, "node/2327652794"),
    "panteion": ("Πάντειο Πανεπιστήμιο", 37.9597367, 23.7190031, "relation/19058283"),
}
ENDPOINTS = ("https://overpass.private.coffee/api/interpreter",
             "https://overpass-api.de/api/interpreter")
OSM = "https://www.openstreetmap.org/"
RADIUS_M = 1300
MAX_WALK_MIN = 20
DETOUR = 1.30
METRES_PER_MIN = 75
# Όρια ανά σχολή, ώστε τα εκατοντάδες καφέ να μην εκτοπίζουν τους άλλους χώρους.
LIMITS = {"library": 2, "study_cafe": 2, "cafe": 3, "bakery": 1, "fast_food": 3, "park": 3}


def query():
    # Ένα αίτημα για όλες τις σχολές. Τα ways και relations χρειάζονται center.
    filters = ('["amenity"~"^(cafe|fast_food|library)$"]', '["shop"="bakery"]',
               '["leisure"="park"]')
    parts = [f'nwr(around:{RADIUS_M},{lat},{lon}){tag}["name"];'
             for _, lat, lon, _ in CAMPUSES.values() for tag in filters]
    return "[out:json][timeout:55];\n(\n" + "\n".join(parts) + "\n);\nout center;"


def check_response(payload):
    if not isinstance(payload, dict) or not payload.get("elements"):
        raise ValueError("Missing or empty Overpass result")
    if payload.get("remark"):
        raise ValueError(f"Incomplete Overpass response: {payload['remark'][:180]}")
    if not isinstance(payload["elements"], list) or not payload.get("osm3s", {}).get("timestamp_osm_base"):
        raise ValueError("Expected Overpass JSON with elements and OSM timestamp")
    return payload


def fetch():
    headers = {
        "User-Agent": "UniGap-HW3/1.0 (academic project; https://github.com/GiorgosKritikos1/UniGap-Student-Time-Optimizer)",
        "Accept": "application/json",
    }
    for endpoint in ENDPOINTS:
        try:
            request = Request(endpoint + "?" + urlencode({"data": query()}), headers=headers)
            with urlopen(request, timeout=75) as response:
                return check_response(json.load(response))
        except (OSError, ValueError) as error:
            print(f"{endpoint}: {error}", file=sys.stderr)
    raise RuntimeError("Overpass unavailable. Retry later or use --input overpass.json")


def distance(a, b):
    """Ευθύγραμμη απόσταση σε μέτρα μεταξύ δύο ζευγών (lat, lon)."""
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    h = (math.sin((lat2 - lat1) / 2) ** 2
         + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2)
    return 2 * 6371000 * math.asin(math.sqrt(min(1, h)))


def walk(metres):
    return max(1, math.ceil(metres * DETOUR / METRES_PER_MIN))


def clean(value):
    return " ".join(value.split()) if isinstance(value, str) else ""


def name_key(name):
    return "".join(c for c in unicodedata.normalize("NFD", name.casefold()) if c.isalnum())


def classify(tags):
    if tags.get("access") in {"no", "private", "restricted", "members", "permit"}:
        return None
    if any(tags.get(k) == "yes" for k in ("disused", "abandoned", "demolished", "construction")):
        return None
    if tags.get("fixme") or tags.get("opening_hours") in {"closed", "off"}:
        return None
    amenity = tags.get("amenity")
    if amenity == "library" or tags.get("leisure") == "park":
        if tags.get("fee") == "yes" or tags.get("access") == "customers":
            return None
        return "library" if amenity == "library" else "park"
    if tags.get("shop") == "bakery":
        return "bakery"
    if amenity == "fast_food" and tags.get("cuisine") not in {"ice_cream", "juice", "coffee_shop"}:
        return "fast_food"
    if amenity == "cafe" and tags.get("takeaway") != "only":
        # Υποψήφιο καφέ για διάβασμα με καταγεγραμμένο Wi-Fi. Δεν τεκμαίρεται ησυχία.
        if tags.get("internet_access") == "wlan" and tags.get("indoor_seating") != "no":
            return "study_cafe"
        return "cafe"
    return None


def candidate(element):
    tags = element.get("tags", {})
    name = clean(tags.get("name:el")) or clean(tags.get("name"))
    kind = classify(tags)
    if kind == "park" and name_key(name).startswith("νησιδα"):
        return None  # Νησίδες κυκλοφορίας δεν είναι κατάλληλες για διάλειμμα.
    if not kind or len(name_key(name)) < 2 or name_key(name) in {
        "cafe", "καφε", "καφετερια", "bakery", "park", "παρκο", "unnamed", "test"
    }:
        return None
    if element.get("type") not in ("node", "way", "relation") or not isinstance(element.get("id"), int):
        return None
    point = element if element["type"] == "node" else element.get("center", {})
    lat, lon = point.get("lat"), point.get("lon")
    if not all(isinstance(x, (int, float)) and math.isfinite(x) for x in (lat, lon)):
        return None
    if not (-90 <= lat <= 90 and -180 <= lon <= 180):
        return None
    # Στις επικαλύψεις του ΟΠΑ και της Νομικής αποδίδουμε το σημείο μόνο στην κοντινότερη σχολή.
    metres, uni = min((distance(info[1:3], (lat, lon)), code) for code, info in CAMPUSES.items())
    if metres > RADIUS_M or walk(metres) > MAX_WALK_MIN:
        return None
    street = clean(tags.get("addr:street"))
    address = clean(street + " " + clean(tags.get("addr:housenumber"))) if street else None
    osm_ref = f"{element['type']}/{element['id']}"
    return {
        "place_id": osm_ref.replace("/", "-"), "university": uni,
        "name": name, "place_type": "food" if kind in {"fast_food", "bakery"} else kind,
        "osm_type": "cafe" if kind == "study_cafe" else kind,
        "lat": lat, "lon": lon, "address": address,
        "opening_hours": clean(tags.get("opening_hours")) or None,
        "cuisine": clean(tags.get("cuisine")) or None,
        "internet_access": clean(tags.get("internet_access")) or None,
        "straight_distance_m": round(metres), "walk_from_campus_min": walk(metres),
        "osm_url": OSM + osm_ref,
        "maps_url": f"https://www.google.com/maps/search/?api=1&query={lat},{lon}",
    }


def select_places(elements):
    pools = {(u, k): [] for u in CAMPUSES for k in LIMITS}
    for element in elements:
        place = candidate(element)
        if place:
            kind = place["osm_type"] if place["place_type"] == "food" else place["place_type"]
            pools[place["university"], kind].append(place)

    # Προτεραιότητα σε κοντινά σημεία με διεύθυνση ή καταχωρισμένο ωράριο.
    def priority(p):
        penalty = 90 * (not p["address"]) + 55 * (not p["opening_hours"])
        return p["straight_distance_m"] + penalty, p["place_id"]

    selected = []
    seen = set()
    for (uni, kind), pool in pools.items():
        count = 0
        for p in sorted(pool, key=priority):
            key = (uni, name_key(p["name"]))
            if key in seen or (p["address"] and (uni, kind, p["address"]) in seen):
                continue
            seen.add(key)
            seen.add((uni, kind, p["address"]))
            selected.append(p)
            count += 1
            if count == LIMITS[kind]:
                break
    return selected


def activity(place):
    """Κατηγορία, τίτλος, χρόνος παραμονής και ενδεικτικά ευρώ ανά άτομο."""
    kind = place["place_type"]
    if kind == "library":
        return "study", "Διάβασμα στη βιβλιοθήκη", 45, 0
    if kind == "study_cafe":
        return "study", "Μελέτη με καφέ και Wi-Fi", 40, 4
    if kind == "cafe":
        return "coffee", "Διάλειμμα για καφέ", 20, 3
    if kind == "park":
        return "relax", "Βόλτα και χαλάρωση", 15, 0
    if place["osm_type"] == "bakery":
        return "food", "Στάση στον φούρνο", 10, 3
    if place["cuisine"] in ("pizza", "sushi"):
        return "food", "Γεύμα", 35, 12
    return "food", "Γρήγορο γεύμα", 20, 6


def make_plan(uni, category, label, visits, *, from_home=False):
    """Μία διαδρομή σχολή → στάσεις → σχολή, χωρίς την πρόβλεψη αναμονής του CART."""
    campus = CAMPUSES[uni][1:3]
    route = [campus] + [(p["lat"], p["lon"]) for p, _, _ in visits] + [campus]
    legs = [walk(distance(a, b)) for a, b in zip(route, route[1:])]
    stops = [{"place_id": p["place_id"], "stay_min": stay, "cost_eur": cost}
             for p, stay, cost in visits]
    primary = visits[0][0]
    suffix = "-".join(s["place_id"] for s in stops)
    return {
        "plan_id": f"{uni}-{category}-{suffix}",
        "university": uni,
        "title": label + " · " + " → ".join(p["name"] for p, _, _ in visits),
        "plan_category": category,
        "stops": stops,
        "walk_legs_min": legs,
        "plan_cost_eur": sum(s["cost_eur"] for s in stops),
        # Το μέγιστο περπάτημα του προφίλ αφορά τη μία κατεύθυνση, όπως στη V2.
        "plan_walk_min": max(p["walk_from_campus_min"] for p, _, _ in visits),
        "total_walk_min": sum(legs),
        "plan_duration_min": sum(legs) + sum(s["stay_min"] for s in stops),
        "plan_is_quiet": int(primary["place_type"] == "library"),
        "plan_has_wifi": int(primary["internet_access"] == "wlan"),
        "requires_food_from_home": from_home,
    }


def build_plans(places):
    plans = []
    for uni in CAMPUSES:
        nearby = [p for p in places if p["university"] == uni]
        types = {p["place_type"] for p in nearby}
        missing = {"library", "study_cafe", "cafe", "food", "park"} - types
        if missing:
            raise ValueError(f"{uni}: missing place types {sorted(missing)}")
        for p in nearby:
            category, title, minutes, cost = activity(p)
            plans.append(make_plan(uni, category, title, [(p, minutes, cost)]))

        # Δωρεάν γεύμα μόνο για φοιτητή που έχει ήδη φαγητό μαζί του.
        park = min((p for p in nearby if p["place_type"] == "park"),
                   key=lambda p: p["straight_distance_m"])
        plans.append(make_plan(uni, "food", "Κολατσιό από το σπίτι",
                               [(park, 15, 0)], from_home=True))

        # Επιλογή ζεύγους με το μικρότερο συνολικό περπάτημα για κάθε συνδυασμό.
        pairs = [
            ("library", "cafe", "study", "Διάβασμα και καφές", 35, 15),
            ("cafe", "park", "coffee", "Καφές και βόλτα", 15, 20),
            ("bakery", "park", "food", "Σνακ και βόλτα", 10, 15),
        ]
        for first, second, category, title, stay1, stay2 in pairs:
            options = []
            for a in nearby:
                if a["osm_type"] != first or a["place_type"] == "study_cafe":
                    continue
                for b in nearby:
                    if b["place_type"] != second:
                        continue
                    visits = [(a, stay1, activity(a)[3]), (b, stay2, activity(b)[3])]
                    plan = make_plan(uni, category, title, visits)
                    if max(plan["walk_legs_min"]) <= MAX_WALK_MIN:
                        options.append(plan)
            if options:
                plans.append(min(options, key=lambda x: (x["total_walk_min"], x["plan_id"])))
    return plans


def validate(places, plans):
    by_id = {p["place_id"]: p for p in places}
    if len(by_id) != len(places) or len({p["plan_id"] for p in plans}) != len(plans):
        raise ValueError("Duplicate place or plan ID")
    for plan in plans:
        stops = plan["stops"]
        if not stops or any(by_id[s["place_id"]]["university"] != plan["university"] for s in stops):
            raise ValueError(f"Invalid route: {plan['plan_id']}")
        if not (0 <= plan["plan_cost_eur"] <= 15 and 0 < plan["plan_duration_min"] <= 180):
            raise ValueError(f"Plan outside time/budget limits: {plan['plan_id']}")
    for uni in CAMPUSES:
        local = [p for p in plans if p["university"] == uni]
        if {p["plan_category"] for p in local} != {"study", "food", "coffee", "relax"}:
            raise ValueError(f"{uni}: missing plan category")
        if not any(p["plan_duration_min"] <= 30 and p["plan_cost_eur"] == 0
                   and not p["requires_food_from_home"] for p in local):
            raise ValueError(f"{uni}: missing free plan for a short break")


def main():
    parser = argparse.ArgumentParser(description="Build the UniGap campus catalogues from OpenStreetMap")
    parser.add_argument("--input", type=Path, help="Reuse a raw Overpass JSON response without network access")
    args = parser.parse_args()
    payload = check_response(json.loads(args.input.read_bytes())) if args.input else fetch()
    places = select_places(payload["elements"])
    plans = build_plans(places)
    validate(places, plans)

    source = {
        "attribution": "© OpenStreetMap contributors",
        "license": "ODbL 1.0", "url": OSM + "copyright",
        "osm_base_utc": payload["osm3s"]["timestamp_osm_base"],
    }
    campuses = {u: {"name": name, "lat": lat, "lon": lon, "osm_url": OSM + ref}
                for u, (name, lat, lon, ref) in CAMPUSES.items()}
    catalogue = {
        "source": source, "universities": campuses,
        "walking_estimate": {"detour_factor": DETOUR, "metres_per_min": METRES_PER_MIN,
                             "max_one_way_min": MAX_WALK_MIN},
        "places": places,
    }
    suggestions = {
        "source": source,
        "assumptions": {
            "cost": "Estimated EUR per person for planning only.",
            "time": "Estimated stay plus all walking legs including return. Add predicted waiting separately.",
            "quiet": "Library as primary stop. No live noise measurement.",
            "wifi": "1 only for explicit internet_access=wlan at the primary stop. 0 includes unknown.",
            "availability": "No live check. Consult opening_hours and access rules before visiting.",
        },
        "plans": plans,
    }

    # Γράφουμε μόνο αφού περάσουν και οι τέσσερις σχολές όλους τους ελέγχους.
    DATA.mkdir(parents=True, exist_ok=True)
    for name, content in (("places", catalogue), ("plans", suggestions)):
        path = DATA / f"{name}.json"
        tmp = path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(content, ensure_ascii=False, indent=2, allow_nan=False) + "\n",
                       encoding="utf-8", newline="\n")
        tmp.replace(path)
    for uni in CAMPUSES:
        print(uni, sum(p["university"] == uni for p in places), "places,",
              sum(p["university"] == uni for p in plans), "plans")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError) as exc:
        sys.exit(f"Error: {exc}")
