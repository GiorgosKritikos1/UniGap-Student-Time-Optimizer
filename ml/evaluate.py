"""UniGap HW3 — Βήμα 3 (Step 2 εκφώνησης): Αξιολόγηση Μοντέλων ML & Κοινά Features.

Υπολογίζει και εμφανίζει αναλυτικές μετρικές (με μπάρες προόδου) για:
  1. CART Decision Tree  : Accuracy, Macro-F1, Confusion Matrix, σταθμισμένο Gini φύλλων, MAE/RMSE/R² αναμονής
  2. k-NN Recommender    : ROC-AUC, Accuracy, F1, Top-1 Hit Rate (Precision@1), Precision@3, NDCG@3
  3. K-Means Clustering  : Silhouette Score, SSE (Inertia), προφίλ Personas & ποσοστό οριακών φοιτητών

Εκτέλεση αυτόνομα (αφού πρώτα τρέξει το ml/train.py):
    python ml/evaluate.py
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
    roc_auc_score,
    silhouette_samples,
    silhouette_score,
)
from sklearn.model_selection import GroupShuffleSplit, train_test_split

try:
    from tqdm import tqdm
except ImportError:
    def tqdm(iterable, **kwargs):
        return iterable


if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATA_DIR = ROOT / "data"
DEFAULT_ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
SEED = 42

# Πεδία ταυτότητας — εξαιρούνται ΑΥΣΤΗΡΑ από κάθε εκπαίδευση και υπολογισμό απόστασης
STUDENT_ID_COLS = ("student_id", "username")
INTERACTION_ID_COLS = ("interaction_id", "student_id", "username", "plan_id")

CROWD_FEATURE_COLS = [
    "university",
    "place_type",
    "walk_from_campus_min",
    "day_of_week",
    "hour_of_day",
    "is_exam_period",
]

# Για την Ευκλείδεια απόσταση του K-Means χρησιμοποιούμε τις 8 πολυεπίπεδες
# αριθμητικές στήλες συμπεριφοράς· τα δυαδικά (0/1), το έτος και το social_pref
# χρησιμοποιούνται για την περιγραφή κάθε ομάδας (όπως στο Grouping Mall Customers).
PERSONA_FEATURE_COLS = [
    "typical_budget_eur",
    "max_walk_min",
    "prefers_quiet",
    "crowd_tolerance",
    "pref_study",
    "pref_coffee",
    "pref_food",
    "pref_relax",
]

KNN_CATEGORICAL_COLS = ["university", "social_pref", "mood", "plan_category"]
KNN_BASE_NUMERIC_COLS = [
    "study_year",
    "typical_budget_eur",
    "max_walk_min",
    "prefers_quiet",
    "crowd_tolerance",
    "brings_food_often",
    "needs_wifi_power",
    "pref_study",
    "pref_coffee",
    "pref_food",
    "pref_relax",
    "day_of_week",
    "hour_of_day",
    "gap_duration_min",
    "session_budget_eur",
    "energy_level",
    "has_food_from_home",
    "plan_cost_eur",
    "plan_walk_min",
    "plan_duration_min",
    "plan_is_quiet",
    "plan_has_wifi",
    "plan_crowd_level",
]
KNN_ENGINEERED_COLS = [
    "mood_matches_plan",
    "cat_pref_score",
    "time_buffer_min",
    "fits_time",
    "budget_margin_eur",
    "fits_budget",
    "walk_margin_min",
    "fits_walk",
    "home_food_feasible",
    "crowd_discomfort",
    "quiet_fit",
    "wifi_study_fit",
]


def build_knn_feature_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Κατασκευάζει καθαρό DataFrame χαρακτηριστικών (χωρίς IDs) για τον k-NN Recommender."""
    missing = set(KNN_CATEGORICAL_COLS + KNN_BASE_NUMERIC_COLS) - set(df.columns)
    if missing:
        raise ValueError(f"Λείπουν απαιτούμενες στήλες για το k-NN: {sorted(missing)}")

    out = df[KNN_CATEGORICAL_COLS + KNN_BASE_NUMERIC_COLS].copy()

    cat_pref = np.select(
        [
            out["plan_category"] == "study",
            out["plan_category"] == "coffee",
            out["plan_category"] == "food",
            out["plan_category"] == "relax",
        ],
        [
            out["pref_study"],
            out["pref_coffee"],
            out["pref_food"],
            out["pref_relax"],
        ],
        default=3.0,
    )
    needs_home_food = (out["plan_category"] == "food") & (out["plan_cost_eur"] == 0)

    out["mood_matches_plan"] = (out["mood"] == out["plan_category"]).astype(float)
    out["cat_pref_score"] = cat_pref.astype(float)
    out["time_buffer_min"] = (out["gap_duration_min"] - out["plan_duration_min"]).astype(float)
    out["fits_time"] = (out["gap_duration_min"] >= out["plan_duration_min"]).astype(float)
    out["budget_margin_eur"] = (out["session_budget_eur"] - out["plan_cost_eur"]).astype(float)
    out["fits_budget"] = (out["session_budget_eur"] >= out["plan_cost_eur"]).astype(float)
    out["walk_margin_min"] = (out["max_walk_min"] - out["plan_walk_min"]).astype(float)
    out["fits_walk"] = (out["max_walk_min"] >= out["plan_walk_min"]).astype(float)
    out["home_food_feasible"] = (~(needs_home_food & (out["has_food_from_home"] == 0))).astype(float)
    out["crowd_discomfort"] = (out["plan_crowd_level"] * (6.0 - out["crowd_tolerance"])).astype(float)
    out["quiet_fit"] = (out["plan_is_quiet"] * out["prefers_quiet"]).astype(float)
    out["wifi_study_fit"] = (
        (out["plan_category"] == "study").astype(float)
        * out["needs_wifi_power"]
        * (2.0 * out["plan_has_wifi"] - 1.0)
    )

    for id_col in INTERACTION_ID_COLS:
        if id_col in out.columns:
            raise AssertionError(f"Σφάλμα διαρροής ID στο k-NN: {id_col}")
    return out


def compute_weighted_leaf_gini(tree_clf, X_encoded: np.ndarray, y_true: np.ndarray) -> tuple[float, int]:
    """Υπολογίζει το σταθμισμένο Gini impurity στα φύλλα του CART: 1 - sum((n_c / n)^2)."""
    leaf_ids = tree_clf.apply(X_encoded)
    unique_leaves = np.unique(leaf_ids)
    total_n = len(y_true)
    weighted_gini = 0.0

    for leaf in unique_leaves:
        mask = leaf_ids == leaf
        leaf_y = y_true[mask]
        n = len(leaf_y)
        _, counts = np.unique(leaf_y, return_counts=True)
        probs = counts / n
        gini_leaf = 1.0 - float(np.sum(probs ** 2))
        weighted_gini += (n / total_n) * gini_leaf

    return round(weighted_gini, 4), int(len(unique_leaves))


def split_crowd_data(crowd_df: pd.DataFrame, seed: int = SEED):
    X = crowd_df[CROWD_FEATURE_COLS].copy()
    y_crowd = crowd_df["crowd_level"].astype(str).to_numpy()
    y_wait = crowd_df["wait_minutes"].astype(float).to_numpy()
    return train_test_split(
        X, y_crowd, y_wait, test_size=0.20, random_state=seed, stratify=y_crowd
    )


def split_interactions_by_student(interactions_df: pd.DataFrame, seed: int = SEED):
    """Χωρίζει τις αλληλεπιδράσεις ανά student_id (80% train / 20% unseen test φοιτητές)."""
    splitter = GroupShuffleSplit(n_splits=1, test_size=0.20, random_state=seed)
    train_idx, test_idx = next(splitter.split(interactions_df, groups=interactions_df["student_id"]))
    return interactions_df.iloc[train_idx].reset_index(drop=True), interactions_df.iloc[test_idx].reset_index(drop=True)


def evaluate_cart_bundle(cart_bundle: dict, crowd_df: pd.DataFrame) -> dict:
    """Αξιολογεί το αποθηκευμένο CART μοντέλο στο held-out test set."""
    X_train, X_test, y_c_train, y_c_test, _yw_train, y_w_test = split_crowd_data(crowd_df)
    prep = cart_bundle["preprocessor"]
    clf = cart_bundle["crowd_classifier"]
    reg = cart_bundle["wait_regressor"]
    labels = cart_bundle["class_labels"]

    X_train_enc = prep.transform(X_train)
    X_test_enc = prep.transform(X_test)

    steps = ["Πρόβλεψη crowd_level (CART)", "Υπολογισμός Gini φύλλων", "Πρόβλεψη wait_minutes (CART)"]
    pbar = tqdm(steps, desc="Αξιολόγηση 1/3 · CART Decision Tree", ncols=88)

    pbar.set_postfix_str("classify")
    y_c_pred = clf.predict(X_test_enc)
    acc = float(accuracy_score(y_c_test, y_c_pred))
    macro_f1 = float(f1_score(y_c_test, y_c_pred, average="macro"))
    cm = confusion_matrix(y_c_test, y_c_pred, labels=labels).tolist()
    pbar.update(1)

    pbar.set_postfix_str("leaf gini")
    train_leaf_gini, n_leaves = compute_weighted_leaf_gini(clf, X_train_enc, y_c_train)
    test_leaf_gini, _ = compute_weighted_leaf_gini(clf, X_test_enc, y_c_test)
    _, root_counts = np.unique(y_c_train, return_counts=True)
    root_gini = round(1.0 - float(np.sum((root_counts / len(y_c_train)) ** 2)), 4)
    pbar.update(1)

    pbar.set_postfix_str("wait regression")
    y_w_pred = np.clip(np.rint(reg.predict(X_test_enc)), 0, 18)
    mae = float(mean_absolute_error(y_w_test, y_w_pred))
    rmse = float(math.sqrt(mean_squared_error(y_w_test, y_w_pred)))
    r2 = float(r2_score(y_w_test, y_w_pred))
    pbar.update(1)
    pbar.close()

    return {
        "test_samples": int(len(X_test)),
        "best_params": cart_bundle.get("best_params", {}),
        "tree_depth": int(clf.get_depth()),
        "n_leaves": n_leaves,
        "root_gini": root_gini,
        "train_weighted_leaf_gini": train_leaf_gini,
        "test_weighted_leaf_gini": test_leaf_gini,
        "crowd_accuracy": round(acc, 4),
        "crowd_macro_f1": round(macro_f1, 4),
        "class_labels": labels,
        "confusion_matrix": cm,
        "wait_mae_min": round(mae, 4),
        "wait_rmse_min": round(rmse, 4),
        "wait_r2": round(r2, 4),
    }


def _ndcg_at_k(relevances: list[int], k: int = 3) -> float:
    rel = relevances[:k]
    dcg = sum(r / math.log2(idx + 2) for idx, r in enumerate(rel))
    ideal = sorted(relevances, reverse=True)[:k]
    idcg = sum(r / math.log2(idx + 2) for idx, r in enumerate(ideal))
    return (dcg / idcg) if idcg > 0 else 0.0


def evaluate_knn_bundle(knn_bundle: dict, interactions_df: pd.DataFrame) -> dict:
    """Αξιολογεί τον k-NN Recommender σε unseen φοιτητές (classification + Top-N ranking)."""
    _train_df, test_df = split_interactions_by_student(interactions_df)
    prep = knn_bundle["preprocessor"]
    knn = knn_bundle["knn_model"]

    X_test = prep.transform(build_knn_feature_frame(test_df))
    y_test = test_df["accepted"].astype(int).to_numpy()
    probs = knn.predict_proba(X_test)[:, 1]
    preds = (probs >= 0.5).astype(int)

    auc = float(roc_auc_score(y_test, probs))
    acc = float(accuracy_score(y_test, preds))
    f1 = float(f1_score(y_test, preds))

    # Αξιολόγηση κατάταξης (Top-1 Hit Rate, Precision@3, NDCG@3) ανά unseen φοιτητή
    ranked_df = test_df[["student_id", "accepted"]].copy()
    ranked_df["score"] = probs

    top1_hits: list[float] = []
    prec_at_3: list[float] = []
    ndcg_at_3: list[float] = []

    grouped = list(ranked_df.groupby("student_id"))
    for _sid, group in tqdm(
        grouped,
        desc="Αξιολόγηση 2/3 · k-NN Ranking ανά φοιτητή",
        ncols=88,
    ):
        if len(group) < 3 or group["accepted"].sum() == 0:
            continue
        ordered = group.sort_values("score", ascending=False)["accepted"].astype(int).tolist()
        top1_hits.append(float(ordered[0] == 1))
        prec_at_3.append(float(sum(ordered[:3]) / 3.0))
        ndcg_at_3.append(_ndcg_at_k(ordered, k=3))

    return {
        "best_k": int(knn_bundle["best_k"]),
        "test_interactions": int(len(test_df)),
        "unseen_test_students": int(test_df["student_id"].nunique()),
        "roc_auc": round(auc, 4),
        "accuracy": round(acc, 4),
        "f1_score": round(f1, 4),
        "top1_hit_rate": round(float(np.mean(top1_hits)), 4),
        "precision_at_3": round(float(np.mean(prec_at_3)), 4),
        "ndcg_at_3": round(float(np.mean(ndcg_at_3)), 4),
        "k_sweep": knn_bundle.get("k_sweep", []),
    }


def evaluate_kmeans_bundle(kmeans_bundle: dict, students_df: pd.DataFrame) -> dict:
    """Αξιολογεί το K-Means Clustering (Silhouette, απόσταση από τα 2 κοντινότερα κέντρα & personas)."""
    scaler = kmeans_bundle["scaler"]
    kmeans = kmeans_bundle["kmeans_model"]
    feat_cols = kmeans_bundle["feature_cols"]
    ratio_threshold = float(kmeans_bundle.get("border_ratio_threshold", 1.35))

    X_raw = students_df[feat_cols].astype(float)
    X_std = scaler.transform(X_raw)
    labels = kmeans.predict(X_std)
    sil_overall = float(silhouette_score(X_std, labels))
    sil_samples = silhouette_samples(X_std, labels)
    dists = kmeans.transform(X_std)
    sorted_dists = np.sort(dists, axis=1)
    ratios = sorted_dists[:, 1] / np.maximum(sorted_dists[:, 0], 1e-9)
    clear_mask = ratios >= ratio_threshold

    cluster_summaries = []
    personas_meta = kmeans_bundle.get("personas", {})
    for cid in tqdm(
        sorted(np.unique(labels)),
        desc="Αξιολόγηση 3/3 · K-Means Personas",
        ncols=88,
    ):
        mask = labels == cid
        info = personas_meta.get(int(cid), personas_meta.get(str(cid), {}))
        cluster_summaries.append(
            {
                "cluster_id": int(cid),
                "name_el": info.get("name_el", f"Ομάδα {cid}"),
                "size": int(np.sum(mask)),
                "share_pct": round(float(np.mean(mask) * 100.0), 1),
                "mean_silhouette": round(float(np.mean(sil_samples[mask])), 4),
                "clear_share_pct": round(float(np.mean(clear_mask[mask]) * 100.0), 1),
            }
        )

    return {
        "best_k": int(kmeans_bundle["best_k"]),
        "n_students": int(len(students_df)),
        "silhouette_score": round(sil_overall, 4),
        "inertia_sse": round(float(kmeans.inertia_), 2),
        "border_ratio_threshold": ratio_threshold,
        "clear_assignments_pct": round(float(np.mean(clear_mask) * 100.0), 1),
        "uncertain_border_pct": round(float((1.0 - np.mean(clear_mask)) * 100.0), 1),
        "k_sweep": kmeans_bundle.get("k_sweep", []),
        "clusters": cluster_summaries,
    }


def print_evaluation_report(report: dict) -> None:
    """Εκτυπώνει ευανάγνωστη αναφορά μετρικών στο terminal."""
    cart = report["cart"]
    knn = report["knn"]
    km = report["kmeans"]

    print("\n" + "=" * 78)
    print(" ΣΥΝΟΠΤΙΚΗ ΑΝΑΦΟΡΑ ΑΞΙΟΛΟΓΗΣΗΣ ΜΟΝΤΕΛΩΝ (UniGap HW3)")
    print("=" * 78)

    print("\n[1] CART Decision Tree (Πρόβλεψη Συνωστισμού & Αναμονής)")
    print(f"    • Βάθος δέντρου / Φύλλα        : depth={cart['tree_depth']} | {cart['n_leaves']} φύλλα")
    print(f"    • Gini Impurity (Root → Φύλλα) : {cart['root_gini']:.4f} → {cart['train_weighted_leaf_gini']:.4f} (test: {cart['test_weighted_leaf_gini']:.4f})")
    print(f"    • Crowd Accuracy / Macro-F1    : {cart['crowd_accuracy'] * 100:.2f}% | F1 = {cart['crowd_macro_f1']:.4f}")
    print(f"    • Αναμονή (wait_minutes)       : MAE = {cart['wait_mae_min']:.2f} min | RMSE = {cart['wait_rmse_min']:.2f} min | R² = {cart['wait_r2']:.4f}")

    print("\n[2] k-NN Recommender (Προσωποποιημένη Πρόταση Πλάνων)")
    print(f"    • Επιλεγμένο K                 : K = {knn['best_k']} κοντινότεροι γείτονες (Euclidean σε τυποποιημένα features)")
    print(f"    • ROC-AUC / Accuracy / F1      : AUC = {knn['roc_auc']:.4f} | Acc = {knn['accuracy'] * 100:.2f}% | F1 = {knn['f1_score']:.4f}")
    print(f"    • Top-1 Hit Rate (Precision@1) : {knn['top1_hit_rate'] * 100:.2f}% (σε {knn['unseen_test_students']} unseen φοιτητές)")
    print(f"    • Precision@3 / NDCG@3         : P@3 = {knn['precision_at_3'] * 100:.2f}% | NDCG@3 = {knn['ndcg_at_3']:.4f}")

    print("\n[3] K-Means Clustering (Φοιτητικές Personas)")
    print(f"    • Επιλεγμένος αριθμός ομάδων   : K = {km['best_k']} | Silhouette = {km['silhouette_score']:.4f} | SSE = {km['inertia_sse']:.1f}")
    print(f"    • Σαφής ένταξη vs Οριακοί      : {km['clear_assignments_pct']:.1f}% σαφείς | {km['uncertain_border_pct']:.1f}% οριακοί (d2/d1 < {km['border_ratio_threshold']})")
    for cl in km["clusters"]:
        print(
            f"      - [{cl['cluster_id']}] {cl['name_el']:<42} : "
            f"{cl['size']:>3} φοιτητές ({cl['share_pct']:>4.1f}%) | Sil={cl['mean_silhouette']:.3f}"
        )
    print("=" * 78)


def run_evaluation(data_dir: Path, artifacts_dir: Path, save_json: bool = True) -> dict:
    students_df = pd.read_csv(data_dir / "students.csv")
    crowd_df = pd.read_csv(data_dir / "crowd_observations.csv")
    interactions_df = pd.read_csv(data_dir / "interactions.csv")

    cart_bundle = joblib.load(artifacts_dir / "crowd_cart.joblib")
    knn_bundle = joblib.load(artifacts_dir / "recommender_knn.joblib")
    kmeans_bundle = joblib.load(artifacts_dir / "persona_kmeans.joblib")

    report = {
        "seed": SEED,
        "cart": evaluate_cart_bundle(cart_bundle, crowd_df),
        "knn": evaluate_knn_bundle(knn_bundle, interactions_df),
        "kmeans": evaluate_kmeans_bundle(kmeans_bundle, students_df),
    }

    if save_json:
        metrics_path = artifacts_dir / "metrics.json"
        metrics_path.write_text(
            json.dumps(report, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
            newline="\n",
        )
    print_evaluation_report(report)
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate trained UniGap HW3 ML models")
    parser.add_argument("--data-dir", type=Path, default=DEFAULT_DATA_DIR, help="Path to CSV datasets")
    parser.add_argument("--artifacts-dir", type=Path, default=DEFAULT_ARTIFACTS_DIR, help="Path to saved .joblib artifacts")
    args = parser.parse_args()

    required = ("crowd_cart.joblib", "recommender_knn.joblib", "persona_kmeans.joblib")
    missing = [name for name in required if not (args.artifacts_dir / name).exists()]
    if missing:
        sys.exit(
            f"Λείπουν εκπαιδευμένα μοντέλα από το {args.artifacts_dir}: {missing}. "
            "Τρέξτε πρώτα: python ml/train.py"
        )
    run_evaluation(args.data_dir, args.artifacts_dir, save_json=True)


if __name__ == "__main__":
    main()
