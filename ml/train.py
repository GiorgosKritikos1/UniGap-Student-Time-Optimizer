"""UniGap HW3 — Βήμα 3 (Step 2 εκφώνησης): Εκπαίδευση Μοντέλων ML.

Εκπαιδεύει με μπάρες προόδου (tqdm) και αποθηκεύει στο ml/artifacts/:
  1. crowd_cart.joblib       — CART Decision Tree (Gini) για crowd_level & wait_minutes
  2. recommender_knn.joblib  — k-NN Recommender με StandardScaler & επιλογή βέλτιστου K
  3. persona_kmeans.joblib   — K-Means Clustering (n_init=20, seed=42) με επιλογή K μέσω Silhouette
  4. metrics.json            — Πλήρης αναφορά αξιολόγησης (μέσω του ml/evaluate.py)

Εκτέλεση:
    python ml/train.py
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.compose import ColumnTransformer
from sklearn.metrics import accuracy_score, mean_absolute_error, roc_auc_score, silhouette_score
from sklearn.model_selection import GroupShuffleSplit, StratifiedKFold, cross_val_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

try:
    from tqdm import tqdm
except ImportError:
    def tqdm(iterable, **kwargs):
        return iterable


if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ML_DIR = Path(__file__).resolve().parent
if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

from evaluate import (  # noqa: E402
    CROWD_FEATURE_COLS,
    DEFAULT_ARTIFACTS_DIR,
    DEFAULT_DATA_DIR,
    KNN_BASE_NUMERIC_COLS,
    KNN_CATEGORICAL_COLS,
    KNN_ENGINEERED_COLS,
    PERSONA_FEATURE_COLS,
    SEED,
    build_knn_feature_frame,
    compute_weighted_leaf_gini,
    run_evaluation,
    split_crowd_data,
    split_interactions_by_student,
)


PERSONA_TEMPLATES = (
    {
        "key": "quiet_scholar",
        "name_el": "Εστιασμένος Μελετητής Βιβλιοθήκης",
        "tagline_el": "Αναζητά απόλυτη ησυχία, βιβλιοθήκες και χαμηλό κόστος χωρίς πολυκοσμία.",
        "tip_el": "Προτίμησε βιβλιοθήκες εκτός ωρών αιχμής 12:00–14:00 ή συνδυασμό βιβλιοθήκης με γρήγορο καφέ.",
        "weights": {"pref_study": 1.6, "prefers_quiet": 1.5, "crowd_tolerance": -1.4, "typical_budget_eur": -0.9, "pref_coffee": -0.8},
    },
    {
        "key": "digital_cafe_worker",
        "name_el": "Ψηφιακός Μελετητής Καφέ (Laptop & Wi-Fi)",
        "tagline_el": "Συνδυάζει παραγωγικό διάβασμα με καφέ, απαραίτητο Wi-Fi και μέτρια ζωντάνια.",
        "tip_el": "Τα study cafes με επιβεβαιωμένο Wi-Fi σου ταιριάζουν ιδανικά σε κενά άνω των 60 λεπτών.",
        "weights": {"pref_study": 1.4, "pref_coffee": 1.4, "typical_budget_eur": 0.4, "pref_relax": -0.8},
    },
    {
        "key": "social_coffee",
        "name_el": "Κοινωνικός Λάτρης του Καφέ",
        "tagline_el": "Προτιμά κοντινά στέκια δίπλα στη σχολή για καφέ και κουβέντα με παρέα.",
        "tip_el": "Σε ώρες αιχμής υπολόγισε 5–10′ επιπλέον αναμονή στα πολύ κοντινά καφέ της σχολής.",
        "weights": {"pref_coffee": 1.6, "crowd_tolerance": 1.3, "prefers_quiet": -1.3, "max_walk_min": -1.2, "pref_study": -0.8},
    },
    {
        "key": "budget_park_chill",
        "name_el": "Οικονομικός & Χαλαρός (Πάρκο / Κολατσιό)",
        "tagline_el": "Αξιοποιεί δωρεάν βόλτες σε πάρκα, καθαρό αέρα και φαγητό από το σπίτι.",
        "tip_el": "Δήλωσε ότι έχεις φαγητό μαζί σου για να ξεκλειδώνεις δωρεάν διαλείμματα κολατσιού σε κοντινό πάρκο.",
        "weights": {"pref_relax": 1.9, "typical_budget_eur": -1.1, "prefers_quiet": 0.9, "pref_study": -0.7},
    },
    {
        "key": "campus_foodie",
        "name_el": "Καλοφαγάς Διαλείμματος",
        "tagline_el": "Δίνει προτεραιότητα σε καλό γεύμα ή γρήγορο φαγητό με άνετο budget και παρέα.",
        "tip_el": "Για πλήρες γεύμα προτίμησε κενά ≥ 60′ ώστε η μεσημεριανή αναμονή να μη μειώσει το περιθώριο επιστροφής.",
        "weights": {"pref_food": 1.8, "typical_budget_eur": 1.6, "crowd_tolerance": 0.8, "pref_study": -0.8},
    },
    {
        "key": "balanced_everyday",
        "name_el": "Ισορροπημένος Καθημερινός Φοιτητής",
        "tagline_el": "Εναλλάσσει ευέλικτα καφέ, ελαφρύ σνακ, μελέτη και σύντομη ξεκούραση.",
        "tip_el": "Δοκίμασε τα συνδυαστικά πλάνα 2 στάσεων όταν το κενό σου ξεπερνά τα 60 λεπτά.",
        "weights": {},
    },
)


def train_cart_model(crowd_df: pd.DataFrame) -> dict:
    """Εκπαιδεύει CART Decision Tree (Gini) για crowd_level και wait_minutes."""
    X_train, _X_test, y_c_train, _yc_test, y_w_train, _yw_test = split_crowd_data(crowd_df)

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "cat",
                OneHotEncoder(handle_unknown="ignore", sparse_output=False),
                ["university", "place_type"],
            ),
            (
                "num",
                "passthrough",
                ["walk_from_campus_min", "day_of_week", "hour_of_day", "is_exam_period"],
            ),
        ]
    )
    X_train_enc = preprocessor.fit_transform(X_train)

    param_grid = [
        (depth, min_leaf)
        for depth in (4, 6, 8, 10, 12)
        for min_leaf in (5, 10, 20, 35)
    ]
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)

    best_score = -1.0
    best_params = {"max_depth": 8, "min_samples_leaf": 10}
    search_history = []

    pbar = tqdm(param_grid, desc="1/3 Εκπαίδευση CART (Grid Search 5-fold CV)", ncols=88)
    for depth, min_leaf in pbar:
        cand_clf = DecisionTreeClassifier(
            criterion="gini",
            max_depth=depth,
            min_samples_leaf=min_leaf,
            random_state=SEED,
        )
        cv_acc = float(np.mean(cross_val_score(cand_clf, X_train_enc, y_c_train, cv=cv, scoring="accuracy")))
        cand_clf.fit(X_train_enc, y_c_train)
        leaf_gini, n_leaves = compute_weighted_leaf_gini(cand_clf, X_train_enc, y_c_train)

        search_history.append(
            {
                "max_depth": depth,
                "min_samples_leaf": min_leaf,
                "cv_accuracy": round(cv_acc, 4),
                "train_leaf_gini": leaf_gini,
                "n_leaves": n_leaves,
            }
        )
        if cv_acc > best_score:
            best_score = cv_acc
            best_params = {"max_depth": depth, "min_samples_leaf": min_leaf}
        pbar.set_postfix(best_cv=f"{best_score * 100:.1f}%", depth=best_params["max_depth"], leaf=best_params["min_samples_leaf"])
    pbar.close()

    crowd_clf = DecisionTreeClassifier(
        criterion="gini",
        max_depth=best_params["max_depth"],
        min_samples_leaf=best_params["min_samples_leaf"],
        random_state=SEED,
    )
    crowd_clf.fit(X_train_enc, y_c_train)

    # Επιλογή αντίστοιχου CART Regressor για τα λεπτά αναμονής (wait_minutes)
    best_reg_mae = float("inf")
    best_reg_params = best_params
    for depth in (5, 7, 9, 11):
        for min_leaf in (5, 10, 20):
            cand_reg = DecisionTreeRegressor(max_depth=depth, min_samples_leaf=min_leaf, random_state=SEED)
            neg_mae = float(np.mean(cross_val_score(cand_reg, X_train_enc, y_w_train, cv=5, scoring="neg_mean_absolute_error")))
            if -neg_mae < best_reg_mae:
                best_reg_mae = -neg_mae
                best_reg_params = {"max_depth": depth, "min_samples_leaf": min_leaf}

    wait_reg = DecisionTreeRegressor(
        max_depth=best_reg_params["max_depth"],
        min_samples_leaf=best_reg_params["min_samples_leaf"],
        random_state=SEED,
    )
    wait_reg.fit(X_train_enc, y_w_train)

    return {
        "preprocessor": preprocessor,
        "crowd_classifier": crowd_clf,
        "wait_regressor": wait_reg,
        "feature_cols": CROWD_FEATURE_COLS,
        "class_labels": ["low", "medium", "high"],
        "best_params": {
            "classifier": best_params,
            "regressor": best_reg_params,
            "cv_accuracy": round(best_score, 4),
            "cv_wait_mae": round(best_reg_mae, 4),
        },
        "search_history": search_history,
    }


def train_knn_recommender(interactions_df: pd.DataFrame) -> dict:
    """Εκπαιδεύει k-NN Recommender με τυποποίηση (StandardScaler) και επιλογή βέλτιστου K."""
    train_full_df, _test_df = split_interactions_by_student(interactions_df)

    # Εσωτερικό validation split ανά student_id για καθαρή επιλογή του K
    val_splitter = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=SEED)
    sub_tr_idx, val_idx = next(val_splitter.split(train_full_df, groups=train_full_df["student_id"]))
    sub_train_df = train_full_df.iloc[sub_tr_idx].reset_index(drop=True)
    val_df = train_full_df.iloc[val_idx].reset_index(drop=True)

    numeric_cols = KNN_BASE_NUMERIC_COLS + KNN_ENGINEERED_COLS
    sub_preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_cols),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), KNN_CATEGORICAL_COLS),
        ]
    )

    X_sub_tr = sub_preprocessor.fit_transform(build_knn_feature_frame(sub_train_df))
    y_sub_tr = sub_train_df["accepted"].astype(int).to_numpy()
    X_val = sub_preprocessor.transform(build_knn_feature_frame(val_df))
    y_val = val_df["accepted"].astype(int).to_numpy()

    candidate_ks = (3, 5, 9, 13, 19, 25, 35, 45)
    k_sweep = []
    best_k = 19
    best_val_score = -1.0

    pbar = tqdm(candidate_ks, desc="2/3 Εκπαίδευση k-NN (Αναζήτηση βέλτιστου K)", ncols=88)
    for k in pbar:
        knn = KNeighborsClassifier(n_neighbors=k, weights="distance", metric="euclidean", n_jobs=-1)
        knn.fit(X_sub_tr, y_sub_tr)
        val_probs = knn.predict_proba(X_val)[:, 1]
        val_auc = float(roc_auc_score(y_val, val_probs))
        val_acc = float(accuracy_score(y_val, (val_probs >= 0.5).astype(int)))

        # Top-1 Hit Rate στο validation set
        tmp = val_df[["student_id", "accepted"]].copy()
        tmp["score"] = val_probs
        hits = [
            float(g.sort_values("score", ascending=False)["accepted"].iloc[0] == 1)
            for _, g in tmp.groupby("student_id")
            if len(g) >= 3 and g["accepted"].sum() > 0
        ]
        val_top1 = float(np.mean(hits)) if hits else 0.0
        combined = 0.65 * val_auc + 0.35 * val_top1

        k_sweep.append(
            {
                "k": int(k),
                "val_roc_auc": round(val_auc, 4),
                "val_accuracy": round(val_acc, 4),
                "val_top1_hit_rate": round(val_top1, 4),
            }
        )
        if combined > best_val_score:
            best_val_score = combined
            best_k = int(k)
        pbar.set_postfix(K=k, best_K=best_k, val_AUC=f"{val_auc:.3f}", top1=f"{val_top1 * 100:.1f}%")
    pbar.close()

    # Τελική εκπαίδευση σε όλο το 80% training split με το βέλτιστο K
    final_preprocessor = ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_cols),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), KNN_CATEGORICAL_COLS),
        ]
    )
    X_train_full = final_preprocessor.fit_transform(build_knn_feature_frame(train_full_df))
    y_train_full = train_full_df["accepted"].astype(int).to_numpy()

    final_knn = KNeighborsClassifier(
        n_neighbors=best_k,
        weights="distance",
        metric="euclidean",
        n_jobs=-1,
    )
    final_knn.fit(X_train_full, y_train_full)

    # Κρατάμε τη διάμεση απόσταση των K γειτόνων για καλιμπραρισμένο ποσοστό ομοιότητας γειτονιάς
    sample_dists, _ = final_knn.kneighbors(X_train_full[: min(400, len(X_train_full))], n_neighbors=best_k + 1)
    ref_dist = float(np.median(sample_dists[:, 1:]))

    return {
        "preprocessor": final_preprocessor,
        "knn_model": final_knn,
        "best_k": best_k,
        "categorical_cols": KNN_CATEGORICAL_COLS,
        "base_numeric_cols": KNN_BASE_NUMERIC_COLS,
        "engineered_cols": KNN_ENGINEERED_COLS,
        "y_train": y_train_full,
        "reference_neighbor_distance": round(ref_dist, 4),
        "k_sweep": k_sweep,
    }


def _assign_persona_metadata(
    kmeans: KMeans,
    scaler: StandardScaler,
    students_df: pd.DataFrame,
    labels: np.ndarray,
) -> dict[int, dict]:
    """Ονομάζει κάθε ομάδα K-Means από το κέντρο της (όπως στο tutorial Grouping Mall Customers)."""
    centers_std = kmeans.cluster_centers_
    centers_raw = scaler.inverse_transform(centers_std)
    col_idx = {col: idx for idx, col in enumerate(PERSONA_FEATURE_COLS)}

    # Υπολογισμός βαθμολογίας αντιστοίχισης κάθε cluster με κάθε πρότυπο persona
    pairs = []
    for cid in range(len(centers_std)):
        z = centers_std[cid]
        for tidx, tmpl in enumerate(PERSONA_TEMPLATES):
            if not tmpl["weights"]:
                score = -0.35 * float(np.linalg.norm(z))
            else:
                score = sum(w * float(z[col_idx[col]]) for col, w in tmpl["weights"].items())
            pairs.append((score, cid, tidx))

    assigned_clusters: set[int] = set()
    assigned_templates: set[int] = set()
    cluster_to_template: dict[int, dict] = {}

    for _score, cid, tidx in sorted(pairs, key=lambda item: item[0], reverse=True):
        if cid in assigned_clusters or tidx in assigned_templates:
            continue
        assigned_clusters.add(cid)
        assigned_templates.add(tidx)
        cluster_to_template[cid] = PERSONA_TEMPLATES[tidx]

    personas: dict[int, dict] = {}
    for cid in range(len(centers_std)):
        tmpl = cluster_to_template.get(
            cid,
            {
                "key": f"persona_{cid}",
                "name_el": f"Φοιτητική Ομάδα {cid + 1}",
                "tagline_el": "Διακριτό προφίλ προτιμήσεων χρόνου και εξόδων.",
                "tip_el": "Ρύθμισε διάθεση και budget για πιο στοχευμένες προτάσεις.",
            },
        )
        mask = labels == cid
        subset = students_df.loc[mask]
        dominant_social = (
            str(subset["social_pref"].mode().iloc[0]) if len(subset) > 0 else "any"
        )
        center_dict = {
            col: round(float(centers_raw[cid, idx]), 2)
            for idx, col in enumerate(PERSONA_FEATURE_COLS)
        }
        personas[int(cid)] = {
            "cluster_id": int(cid),
            "key": tmpl["key"],
            "name_el": tmpl["name_el"],
            "tagline_el": tmpl["tagline_el"],
            "tip_el": tmpl["tip_el"],
            "size": int(np.sum(mask)),
            "share_pct": round(float(np.mean(mask) * 100.0), 1),
            "dominant_social_pref": dominant_social,
            "mean_study_year": round(float(subset["study_year"].mean()), 1) if len(subset) > 0 else 3.0,
            "brings_food_pct": round(float(subset["brings_food_often"].mean() * 100.0), 1) if len(subset) > 0 else 0.0,
            "needs_wifi_pct": round(float(subset["needs_wifi_power"].mean() * 100.0), 1) if len(subset) > 0 else 0.0,
            "center": center_dict,
        }
    return personas


def train_kmeans_personas(students_df: pd.DataFrame) -> dict:
    """Εκπαιδεύει K-Means (n_init=20, seed=42) σε τυποποιημένα προφίλ και επιλέγει K με Silhouette."""
    for id_col in ("student_id", "username"):
        if id_col in PERSONA_FEATURE_COLS:
            raise AssertionError(f"Απαγορεύεται πεδίο ID στο K-Means: {id_col}")

    X_raw = students_df[PERSONA_FEATURE_COLS].astype(float)
    scaler = StandardScaler()
    X_std = scaler.fit_transform(X_raw)

    candidate_ks = range(2, 9)
    k_sweep = []
    best_k = 5
    best_sil = -1.0
    models_by_k: dict[int, tuple[KMeans, np.ndarray]] = {}

    pbar = tqdm(candidate_ks, desc="3/3 Εκπαίδευση K-Means (Silhouette K=2..8)", ncols=88)
    for k in pbar:
        km = KMeans(n_clusters=k, n_init=20, random_state=SEED)
        labels = km.fit_predict(X_std)
        sil = float(silhouette_score(X_std, labels))
        models_by_k[k] = (km, labels)
        k_sweep.append(
            {
                "k": int(k),
                "silhouette": round(sil, 4),
                "inertia_sse": round(float(km.inertia_), 2),
            }
        )
        # Επιλέγουμε το K με το υψηλότερο Silhouette (για K >= 3 ώστε να έχουμε ουσιαστικές personas)
        if k >= 3 and sil > best_sil:
            best_sil = sil
            best_k = int(k)
        pbar.set_postfix(K=k, sil=f"{sil:.3f}", best_K=best_k)
    pbar.close()

    best_km, best_labels = models_by_k[best_k]
    personas = _assign_persona_metadata(best_km, scaler, students_df, best_labels)

    return {
        "scaler": scaler,
        "kmeans_model": best_km,
        "best_k": best_k,
        "feature_cols": PERSONA_FEATURE_COLS,
        "border_ratio_threshold": 1.35,
        "personas": personas,
        "k_sweep": k_sweep,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Train UniGap HW3 ML models (CART, k-NN, K-Means)")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR, help="Path to CSV datasets")
    parser.add_argument("--artifacts-dir", type=Path, default=DEFAULT_ARTIFACTS_DIR, help="Directory to store .joblib models")
    args = parser.parse_args()

    required_csvs = ("students.csv", "crowd_observations.csv", "interactions.csv")
    missing = [name for name in required_csvs if not (args.data_dir / name).exists()]
    if missing:
        sys.exit(
            f"Λείπουν datasets από το {args.data_dir}: {missing}. "
            "Τρέξτε πρώτα: python ml/generate_data.py"
        )

    print(f"=== UniGap HW3 · Εκπαίδευση Μοντέλων ML (seed={SEED}) ===")
    students_df = pd.read_csv(args.data_dir / "students.csv")
    crowd_df = pd.read_csv(args.data_dir / "crowd_observations.csv")
    interactions_df = pd.read_csv(args.data_dir / "interactions.csv")

    if len(students_df) == 0 or len(crowd_df) == 0 or len(interactions_df) == 0:
        sys.exit("Κάποιο από τα CSV είναι κενό. Τρέξτε πρώτα: python ml/generate_data.py")

    cart_bundle = train_cart_model(crowd_df)
    knn_bundle = train_knn_recommender(interactions_df)
    kmeans_bundle = train_kmeans_personas(students_df)

    args.artifacts_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(cart_bundle, args.artifacts_dir / "crowd_cart.joblib")
    joblib.dump(knn_bundle, args.artifacts_dir / "recommender_knn.joblib")
    joblib.dump(kmeans_bundle, args.artifacts_dir / "persona_kmeans.joblib")
    print(f"\nΑποθηκεύτηκαν επιτυχώς 3 μοντέλα (.joblib) στον φάκελο: {args.artifacts_dir}")

    print("\n=== Αυτόματη Αξιολόγηση Εκπαιδευμένων Μοντέλων ===")
    run_evaluation(args.data_dir, args.artifacts_dir, save_json=True)


if __name__ == "__main__":
    main()
