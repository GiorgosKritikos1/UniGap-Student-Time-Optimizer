# HW3 Implementation Plan — UniGap (V2 → V3 ML-Powered)

**Στόχος:** Μετάβαση του UniGap από interactive mockup (V2) σε πλήρως λειτουργική full-stack εφαρμογή με πραγματικά μοντέλα Μηχανικής Μάθησης (**k-NN Recommender**, **CART Decision Tree**, **K-Means Clustering**) εκπαιδευμένα σε συνθετικά δεδομένα, συνδεδεμένα μέσω **FastAPI backend** με **React + Leaflet** frontend.

---

## 1. Πίνακας Αποφάσεων & Αρχιτεκτονικής HW3

| Κομμάτι εργασίας | Ζήτημα | Τελική Απόφαση | Τεχνική Υλοποίηση / Παραδοτέο |
|---|---|---|---|
| **1. Πανεπιστήμια, Χώροι & Χάρτης** | Πραγματικοί χώροι σε αστικά campuses χωρίς επί πληρωμή API keys και αντικατάσταση του SVG χάρτη. | **4 αστικά πανεπιστήμια Αθήνας:**<br>1. **ΟΠΑ** (Πατησίων 76)<br>2. **ΠΑΠΕΙ** (Πειραιάς)<br>3. **Νομική ΕΚΠΑ** (Σόλωνος, Κέντρο)<br>4. **Πάντειο** (Συγγρού, Καλλιθέα) | • Script άντλησης 1 φορά από **OpenStreetMap (Overpass API)** → `data/places.json` & `data/plans.json`.<br>• Διαδραστικός χάρτης **Leaflet + OSM** με markers, διαδρομή επιλεγμένου πλάνου και ακριβές link Google Maps. |
| **2. Συνθετικά Datasets (Step 1)** | Παραγωγή ρεαλιστικών δεδομένων συμπεριφοράς & συνωστισμού με `random_seed = 42` και χωρίς IDs στα features. | **Δύο συνθετικά datasets:**<br>1. Φοιτητές & 10.000 αλληλεπιδράσεις (`accept/skip`)<br>2. ~5.000 παρατηρήσεις συνωστισμού/αναμονής | • `ml/generate_data.py` → `data/students.csv`, `data/interactions.csv` (10.000 γραμμές), `data/crowd_observations.csv` (~5.000 γραμμές).<br>• Τυποποίηση (`StandardScaler`) πριν από κάθε υπολογισμό απόστασης. |
| **3. Μοντέλα ML (Step 2)** | Ενσωμάτωση όλων των βασικών τεχνικών του μαθήματος με καθαρή αξιολόγηση. | **Τρία μοντέλα σε αλυσίδα:**<br>• **CART Decision Tree** (Predictor)<br>• **k-NN Recommender** (Recommender)<br>• **K-Means** (Clustering / Personas) | • **CART:** Προβλέπει `crowd_level` (`low/medium/high`) & `wait_minutes` ανά ώρα/ημέρα/χώρο.<br>• **k-NN:** Υπολογίζει Match Score (%) & Top-N κατάταξη πλάνων (επιλογή βέλτιστου $K$ μέσω validation).<br>• **K-Means:** Ομαδοποιεί φοιτητές σε personas (Silhouette score + ένδειξη οριακής περίπτωσης).<br>• Αποθήκευση εκπαιδευμένων artifacts σε `ml/artifacts/*.joblib`. |
| **4. Σύνδεση App–Model (Step 3)** | Καθαρός διαχωρισμός αρμοδιοτήτων και εύκολη εκτέλεση από τον διδάσκοντα. | **Επιλογή Α:** Python **FastAPI** backend + React/Vite frontend. | • Endpoints: `GET /api/health`, `GET /api/places`, `POST /api/predict-crowd`, `POST /api/recommend`, `POST /api/persona`, `POST /api/chat`.<br>• Vite proxy (`/api` → `http://127.0.0.1:8000`).<br>• Banner ειδοποίησης στο UI αν το backend δεν τρέχει. |
| **5. Ώρα & Νέα Στοιχεία UI (Step 3)** | Ρεαλιστική live λειτουργία αλλά και εύκολος έλεγχος ωρών αιχμής από τον καθηγητή. | **Ζωντανή ώρα (Live)** ως προεπιλογή + διακριτική πτυσσόμενη **«Προσομοίωση ώρας»**. | • Επιλογέας Πανεπιστημίου στην Αρχική.<br>• Προσομοίωση ώρας: *Τώρα (Live)*, *Αιχμή 12:30*, *Απόγευμα 16:30*, *Εξεταστική*.<br>• Εμπλουτισμένο Προφίλ Φοιτητή + εμφάνιση K-Means Persona.<br>• ML-driven εξήγηση στο «Γιατί σου ταιριάζει;». |
| **6. UniGap Chat (Step 3)** | Ελεύθερη πληκτρολόγηση χωρίς εξωτερικό LLM API key. | **Τοπικός NLP Parser** στο FastAPI (`POST /api/chat`) συνδεδεμένος με το ML pipeline. | • Αναγνωρίζει χρόνο, budget, διάθεση, ησυχία, συνωστισμό, ενέργεια, φαγητό από σπίτι (Ελληνικά με/χωρίς τόνους & Greeklish).<br>• Καλεί CART + k-NN και επιστρέφει φυσική απάντηση + chips + κουμπιά («Άνοιξε το πλάνο», «Δείξε στον Χάρτη»).<br>• Διατηρεί τις 3 έτοιμες ερωτήσεις της V2 ως quick chips. |
| **7. Testing, Έλεγχος & Docs (Steps 4–5)** | Πλήρης επαλήθευση δεδομένων, ML, API και UI + τεκμηρίωση τυχόν άλυτων θεμάτων. | **Πλήρες Testing** (`pytest` + `vitest` + `npm run build` + E2E) & ενημερωμένο `README.md`. | • `pytest`: έλεγχος datasets, μετρικών ML, API endpoints & chat parser.<br>• `vitest`: ενημέρωση frontend tests.<br>• `README.md`: οδηγίες 2 βημάτων, περιγραφή ML/μετρικών, σημείωση για OSM αντί Google Popular Times & ενότητα *Known Issues & Fixes Attempted*. |

---

## 2. Μορφή Γραμμών των Datasets & Πεδία Προφίλ Φοιτητή

> **Κανόνας προεπεξεργασίας:** Τα πεδία ταυτότητας (`*_id`, `username`) χρησιμοποιούνται **μόνο** ως metadata/σύνδεση και **εξαιρούνται** από τον υπολογισμό αποστάσεων και την εκπαίδευση. Όλα τα αριθμητικά πεδία τυποποιούνται με `StandardScaler` ($z$-score).

### 2.1. Προφίλ Φοιτητή (UI Προφίλ & `data/students.csv`)

| Πεδίο | Τύπος / Τιμές | Χρήση στα Μοντέλα |
|---|---|---|
| `student_id`, `username` | String (ID) | Metadata μόνο (εκτός ML) |
| `university` | `aueb` / `unipi` / `ekpa_law` / `panteion` | Φίλτρο χώρων & context |
| `study_year` | Ακέραιος `1–5` | k-NN & K-Means |
| `typical_budget_eur` | `0` / `4` / `8` / `15` | k-NN & K-Means |
| `max_walk_min` | `5–20` λεπτά | Φίλτρο απόστασης, k-NN & K-Means |
| `prefers_quiet` | Κλίμακα `1–5` | k-NN & K-Means |
| `crowd_tolerance` | Κλίμακα `1–5` | k-NN & K-Means |
| `social_pref` | `solo` / `group` / `any` | k-NN & K-Means |
| `brings_food_often` | `0 / 1` | k-NN & προεπιλογή φαγητού |
| `needs_wifi_power` | `0 / 1` | k-NN (ιδίως σε διάβασμα) |
| `pref_study`, `pref_coffee`, `pref_food`, `pref_relax` | Κλίμακα `1–5` το καθένα | Πυρήνας ομοιότητας k-NN & K-Means |

### 2.2. Αλληλεπιδράσεις (`data/interactions.csv` — 10.000 γραμμές, k-NN Recommender)

Κάθε γραμμή αντιστοιχεί σε **μία πρόταση πλάνου προς έναν φοιτητή** σε συγκεκριμένο κενό:

* **Metadata:** `interaction_id`, `student_id`, `username`, `plan_id`
* **Προφίλ Φοιτητή:** όλα τα πεδία του Πίνακα 2.1
* **Context Κενού:** `day_of_week` (`0–6`), `hour_of_day` (`8–21`), `gap_duration_min` (`30–180`), `mood` (`study`/`coffee`/`food`/`relax`), `session_budget_eur` (`0–15`), `energy_level` (`1–3`), `has_food_from_home` (`0/1`)
* **Χαρακτηριστικά Πλάνου:** `plan_category`, `plan_cost_eur`, `plan_walk_min`, `plan_duration_min`, `plan_is_quiet` (`0/1`), `plan_has_wifi` (`0/1`), `plan_crowd_level` (`0=low, 1=medium, 2=high`)
* **Target:** `accepted` (`1` = Αποδοχή, `0` = Παράβλεψη)

### 2.3. Συνωστισμός & Αναμονή (`data/crowd_observations.csv` — ~5.000 γραμμές, CART Decision Tree)

* **Features:** `university`, `place_type` (`cafe`/`food`/`library`/`park`/`study_cafe`), `walk_from_campus_min` (`1–20`), `day_of_week` (`0–6`), `hour_of_day` (`8–21`), `is_exam_period` (`0/1`)
* **Targets:** `crowd_level` (`low`/`medium`/`high`), `wait_minutes` (`0–18`)

---

## 3. Δομή Repository (V3)

```text
UniGap/
├── README.md                  # Ενημερωμένες οδηγίες V3, ML metrics & Known Issues
├── V2_report.md               # Αναφορά HW2 (παραμένει ανέπαφη)
├── hw3_implementation_plan.md # Το παρόν σχέδιο υλοποίησης & ημερολόγιο προόδου
├── data/
│   ├── places.json            # Πραγματικοί χώροι 4 πανεπιστημίων (από OSM Overpass)
│   ├── plans.json             # Πλάνα ανά πανεπιστήμιο
│   ├── students.csv           # Συνθετικά προφίλ φοιτητών
│   ├── interactions.csv       # 10.000 συνθετικές αλληλεπιδράσεις (k-NN)
│   └── crowd_observations.csv # ~5.000 συνθετικές παρατηρήσεις συνωστισμού (CART)
├── ml/
│   ├── fetch_osm_places.py    # Άντληση χώρων από Overpass API (τρέχει 1 φορά)
│   ├── generate_data.py       # Παραγωγή συνθετικών datasets (seed=42)
│   ├── train.py               # Εκπαίδευση & αξιολόγηση CART, k-NN, K-Means
│   ├── evaluate.py            # Μετρικές (Accuracy, Precision@K, Gini, Silhouette)
│   └── artifacts/             # Αποθηκευμένα μοντέλα & scalers (.joblib / metrics.json)
├── backend/
│   ├── requirements.txt       # FastAPI, uvicorn, scikit-learn, pandas, numpy, pytest
│   ├── main.py                # FastAPI app & routes
│   ├── schemas.py             # Pydantic models εισόδου/εξόδου
│   ├── ml_service.py          # Φόρτωση .joblib & εκτέλεση inference
│   ├── chat_parser.py         # Τοπικός Greek/Greeklish NLP parser για το Chat
│   └── tests/                 # pytest για datasets, ML, API & chat parser
├── src/                       # React + Vite + Tailwind + Leaflet frontend
├── tests/                     # Vitest frontend tests
└── docs/
    └── V2_CHANGELOG.md
```

---

## 4. Προτεινόμενη Αλληλουχία Εκτέλεσης Βημάτων (Checklist)

Εκτελέστε τα βήματα με αυτήν ακριβώς τη σειρά, κάνοντας **`git commit` μετά από κάθε ολοκληρωμένο στάδιο** (σε νέο branch `hw3-ml` ώστε η V2 στο `main` να μένει ασφαλής):

- [x] **Προετοιμασία Branch (`git checkout -b hw3-ml`):** Ανέβασμα του `hw3_implementation_plan.md` και δημιουργία βασικής δομής φακέλων (`data/`, `ml/`, `backend/`).
- [x] **Βήμα 1 — Πραγματικοί Χώροι (OSM):** Γράψιμο & εκτέλεση του `ml/fetch_osm_places.py` για τα 4 πανεπιστήμια (**ΟΠΑ, ΠΑΠΕΙ, Νομική ΕΚΠΑ, Πάντειο**) → έλεγχος ότι το `data/places.json` και το `data/plans.json` έχουν καθαρούς, ρεαλιστικούς χώρους. *(`git commit`)*
- [x] **Βήμα 2 — Συνθετικά Datasets (Step 1 του HW3):** Υλοποίηση του `ml/generate_data.py` (`seed=42`) → παραγωγή `students.csv`, `interactions.csv` (10.000 γραμμές) και `crowd_observations.csv` (~5.000 γραμμές) → έλεγχος κατανομών και απουσίας NaN/διπλοτύπων. *(`git commit`)*
- [x] **Βήμα 3 — Εκπαίδευση & Αξιολόγηση Μοντέλων (Step 2 του HW3):** Υλοποίηση `ml/train.py` & `ml/evaluate.py` (CART, k-NN με επιλογή βέλτιστου $K$, K-Means με Silhouette) → αποθήκευση artifacts στο `ml/artifacts/` και καταγραφή μετρικών. *(`git commit`)*
- [x] **Βήμα 4 — FastAPI Backend & Chat Parser:** Υλοποίηση `backend/` (`/health`, `/places`, `/predict-crowd`, `/recommend`, `/persona`, `/chat`) + `pytest` suite για API, ML και NLP parser. *(`git commit`)*
- [x] **Βήμα 5 — Σύνδεση Frontend με Backend (Step 3 του HW3):**
  - [x] Ρύθμιση Vite proxy (`/api`) και API client στο `src/`.
  - [x] Προσθήκη επιλογέα Πανεπιστημίου, Live ρολογιού + πτυσσόμενης «Προσομοίωσης ώρας» στην Αρχική.
  - [x] Εμπλουτισμός Προφίλ Φοιτητή + εμφάνιση K-Means Persona.
  - [x] Σύνδεση καρτέλας Πλάνα με live προβλέψεις k-NN & CART (και ML εξηγήσεις). *(`git commit`)*
- [x] **Βήμα 6 — Διαδραστικός Χάρτης Leaflet & Free-Text Chat:**
  - [x] Αντικατάσταση SVG χάρτη με **Leaflet + OpenStreetMap** (markers, διαδρομή, πραγματικά Google Maps links).
  - [x] Αναβάθμιση `ChatbotDemo.jsx` σε free-text Chat συνδεδεμένο με `POST /api/chat`. *(`git commit`)*
- [x] **Βήμα 7 — Πλήρες Testing, Διορθώσεις & Τελικό `README.md` (Steps 4–5 του HW3):**
  - [x] Εκτέλεση `pytest`, `vitest`, `npm run build` και Playwright E2E, καθώς και χειροκίνητος έλεγχος σε mobile/desktop & light/dark mode.
  - [x] Ενημέρωση `README.md` (οδηγίες εκτέλεσης backend + frontend, τεκμηρίωση datasets/μοντέλων/μετρικών, *Known Issues & Fixes Attempted*).
  - [x] Merge στο `main` και τελικό `git push`.

---

## 5. Ημερολόγιο Προόδου & Μετρικών (Progress Log)

| Στάδιο | Κατάσταση | Commits | Παραδοτέα, Μετρικές & Σημειώσεις |
|---|---|---|---|
| **0. Προετοιμασία Branch & Δομής** | ✅ Ολοκληρώθηκε | `939beed` – `0fad2b3` | Δημιουργία branch `hw3-ml`, οδηγού υλοποίησης και σκελετού αρχείων σε `data/`, `ml/`, `backend/`. |
| **1. Πραγματικοί Χώροι & Πλάνα (OSM)** | ✅ Ολοκληρώθηκε | `b36a010`, `a752833` | `ml/fetch_osm_places.py` (Overpass API + αυστηρό `validate()`). Παρήχθησαν **55 χώροι** στο `data/places.json` (13 ΟΠΑ, 14 ΠΑΠΕΙ, 14 Νομική ΕΚΠΑ, 14 Πάντειο) και **71 πλάνα** στο `data/plans.json` (17 ΟΠΑ, 18×3 στις υπόλοιπες σχολές). |
| **2. Συνθετικά Datasets (HW3 Step 1)** | ✅ Ολοκληρώθηκε | `6f3be56` | `ml/generate_data.py` (`seed=42`, 0 NaN, 0 διπλότυπα) → `students.csv` (**480** φοιτητές, 120/σχολή), `crowd_observations.csv` (**5.000** γραμμές: 41.3% low / 34.3% medium / 24.4% high), `interactions.csv` (**10.000** γραμμές: 56.2% αποδοχή). |
| **3. Εκπαίδευση & Αξιολόγηση ML (HW3 Step 2)** | ✅ Ολοκληρώθηκε | `6f3be56` | `ml/train.py` & `ml/evaluate.py` → αποθηκεύτηκαν τα `crowd_cart.joblib`, `recommender_knn.joblib`, `persona_kmeans.joblib` & `metrics.json` στο `ml/artifacts/`.<br>• **CART:** `depth=10`, `244` φύλλα, Gini `0.6523 → 0.1945` (test `0.1760`), Crowd Acc **79.50%** (`F1=0.7989`), Wait **MAE = 1.09′** (`R²=0.8515`).<br>• **k-NN:** **K = 13**, **ROC-AUC = 0.9581**, Acc **89.52%**, **Top-1 Hit Rate = 97.92%**, `P@3 = 98.61%`, `NDCG@3 = 0.9847` (σε 96 unseen φοιτητές).<br>• **K-Means:** **K = 5** personas, **Silhouette = 0.5424**, `SSE = 593.6` (`98.8%` σαφείς / `1.2%` οριακοί). |
| **4. FastAPI Backend & Chat Parser** | ✅ Ολοκληρώθηκε | `53da21c`, `241404c`, `8dc5743` | 6 endpoints στο `/api` για `health`, `places`, `predict-crowd`, `recommend`, `persona` και `chat`. Το chat κατανοεί ελληνικά και Greeklish με τοπικούς κανόνες και χρησιμοποιεί την ίδια κατάταξη CART και k-NN με το `/api/recommend`. Το `/api/persona` επιστρέφει την ομάδα K-Means και ένδειξη οριακής ανάθεσης.<br>Από τη ρίζα του repo με Python 3.12 σε εικονικό περιβάλλον, εκτελούμε `python -m pip install -r backend/requirements.txt` και `python -m uvicorn backend.main:app --reload`. Δοκιμή στο [Swagger UI](http://127.0.0.1:8000/docs). Με `python -m pytest -q backend/tests` πέρασαν **58 έλεγχοι** για datasets, ML, API και chat. |
| **5. Σύνδεση Frontend με Backend (HW3 Step 3)** | ✅ Ολοκληρώθηκε | `eee1872`, `6a163db`, `5a8ea50` | Vite proxy (`/api` → `127.0.0.1:8000`) & `src/api.js`, φιλικό μήνυμα offline με κουμπί επανασύνδεσης, επιλογέας 4 σχολών, άμεσα ορατά σενάρια ώρας (*Τώρα*, *Μεσημέρι 12:30*, *Απόγευμα 16:30*, *Εξεταστική*) + επιλογή άλλης μέρας/ώρας, δυναμική μπάρα ενέργειας (`0–100%`, πράσινο → κόκκινο), διαδραστικό εβδομαδιαίο πρόγραμμα μαθημάτων με κάρτες, αυτόματο υπολογισμό κενών & εισαγωγή/εξαγωγή `.ics`/`.csv`, πλήρες Προφίλ 13 χαρακτηριστικών + κάρτα τύπου φοιτητή (K-Means) και ανθρώπινες εξηγήσεις στα Πλάνα χωρίς έκθεση τεχνικής ορολογίας ML στο UI. |
| **6. Χάρτης Leaflet & Free-Text Chat** | ✅ Ολοκληρώθηκε | [Ιστορικό](https://github.com/GiorgosKritikos1/UniGap-Student-Time-Optimizer/commits/hw3-ml/) | Leaflet, OpenStreetMap, τοπικό υπόβαθρο και Google Maps. Ελεύθερη πληκτρολόγηση στα ελληνικά και σε Greeklish με άνοιγμα της ακριβούς πρότασης του API. |
| **7. Testing, Fixes & `README.md` (HW3 Steps 4–5)** | ✅ Ολοκληρώθηκε | [Ιστορικό](https://github.com/GiorgosKritikos1/UniGap-Student-Time-Optimizer/commits/hw3-ml/) | 58 pytest, 42 Vitest, 12 E2E σε Chromium, production build και οπτικός έλεγχος mobile/desktop σε light/dark. [Οδηγίες και περιορισμοί](README.md). |

### Σημειώσεις Τεχνικών Λεπτομερειών & Παραδοχών (για τελικό `README.md`)
* **Δεδομένα Χώρων & Συνωστισμού:** Τα σημεία αντλούνται από το OpenStreetMap (ODbL 1.0) μέσω Overpass API χωρίς επί πληρωμή API keys. Επειδή δεν διατίθεται ελεύθερο live API συνωστισμού (τύπου Google Popular Times), ο συνωστισμός (`crowd_level`) και η αναμονή (`wait_minutes`) προβλέπονται από το **CART Decision Tree** πάνω σε συνθετικές παρατηρήσεις.
* **Συνέπεια Διάρκειας Πλάνου (`plan_duration_min` + `wait_minutes`):** Στο `data/plans.json`, το `plan_duration_min` αποθηκεύει τον βασικό χρόνο (παραμονή + όλα τα σκέλη περπατήματος με επιστροφή στη σχολή) *χωρίς* την αναμονή. Η προβλεπόμενη αναμονή προστίθεται δυναμικά και με τον ίδιο ακριβώς κανόνα τόσο στη γεννήτρια συνθετικών δεδομένων όσο και στο live inference.
* **Προεπεξεργασία Αποστάσεων & Αξιολόγηση Χωρίς Διαρροή (k-NN & K-Means):** Εξαιρέθηκαν όλα τα πεδία ταυτότητας (`*_id`, `username`) και εφαρμόστηκε `StandardScaler`. Στο **K-Means** οι ομάδες σχηματίζονται από τις 8 πολυεπίπεδες στήλες συμπεριφοράς (ώστε τα δυαδικά `0/1` πεδία να μη διχοτομούν τεχνητά τις ομάδες, αλλά να τις περιγράφουν), ενώ στο **k-NN** ο διαχωρισμός train/test γίνεται ανά φοιτητή (`GroupShuffleSplit`) ώστε η αξιολόγηση να μετρά γενίκευση σε εντελώς νέους φοιτητές.
