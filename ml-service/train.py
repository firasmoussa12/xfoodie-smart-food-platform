"""Entraîne et évalue le modèle de détection d'allergènes, puis le sauvegarde avec joblib.

  python build_dataset.py   # (re)génère data/allergen_dataset.csv
  python train.py           # → models/allergen_model.joblib + reports/

Protocole :
  * 15 % des concepts mis de côté pour le test final (GroupShuffleSplit) : tous les synonymes
    d'un même ingrédient restent du même côté, le test mesure la généralisation à des
    ingrédients jamais vus ;
  * sur les 85 % restants, validation croisée groupée 5 plis (GroupKFold) pour choisir C et le
    seuil de décision (F2 micro : le rappel compte double, oublier un allergène est plus grave
    qu'en suggérer un de trop) ;
  * test externe : les 15 plats de démo de XFoodie (backend/database/seeders/data/menu.json)
    comparés aux allergènes déclarés par l'équipe ;
  * le modèle livré est ré-entraîné sur tout le dataset avec les réglages retenus.
"""

import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (classification_report, f1_score, fbeta_score, hamming_loss,
                             precision_score, recall_score, roc_auc_score)
from sklearn.model_selection import GroupKFold, GroupShuffleSplit
from sklearn.multiclass import OneVsRestClassifier
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.preprocessing import MultiLabelBinarizer

from app.labels import LABELS
from app.text import normalize

ROOT = Path(__file__).parent
DATA = ROOT / "data" / "allergen_dataset.csv"
MENU = ROOT.parent / "backend" / "database" / "seeders" / "data" / "menu.json"
MODEL = ROOT / "models" / "allergen_model.joblib"
REPORTS = ROOT / "reports"
SEED = 42
C_GRID = [1.0, 4.0, 10.0]
THRESHOLDS = np.round(np.arange(0.25, 0.61, 0.05), 2)
FOLDS = 5


def make_pipeline(C: float) -> Pipeline:
    features = FeatureUnion([
        ("words", TfidfVectorizer(preprocessor=normalize, ngram_range=(1, 2), sublinear_tf=True,
                                  token_pattern=r"(?u)\b[a-z]{2,}\b")),
        ("chars", TfidfVectorizer(preprocessor=normalize, analyzer="char_wb", ngram_range=(2, 5),
                                  min_df=2, sublinear_tf=True)),
    ])
    clf = OneVsRestClassifier(LogisticRegression(C=C, class_weight="balanced", max_iter=3000,
                                                 solver="liblinear"))
    return Pipeline([("tfidf", features), ("clf", clf)])


def scores(y_true, proba, thr):
    y_pred = (proba >= thr).astype(int)
    return {
        "micro_precision": precision_score(y_true, y_pred, average="micro", zero_division=0),
        "micro_recall": recall_score(y_true, y_pred, average="micro", zero_division=0),
        "micro_f1": f1_score(y_true, y_pred, average="micro", zero_division=0),
        "macro_f1": f1_score(y_true, y_pred, average="macro", zero_division=0),
        "micro_f2": fbeta_score(y_true, y_pred, beta=2, average="micro", zero_division=0),
        "hamming_loss": hamming_loss(y_true, y_pred),
        "subset_accuracy": float((y_pred == y_true).all(axis=1).mean()),
    }


def split(groups, test_size, seed):
    gss = GroupShuffleSplit(n_splits=1, test_size=test_size, random_state=seed)
    return next(gss.split(np.zeros(len(groups)), groups=groups))


def nearest_similarity(char_vec, train_texts, query_texts):
    a = char_vec.transform(train_texts)
    b = char_vec.transform(query_texts)
    return np.asarray((b @ a.T).max(axis=1).todense()).ravel()


def evaluate_menu(pipe, thr):
    menu = json.loads(MENU.read_text(encoding="utf-8"))["dishes"]
    rows, tp, fp, fn = [], 0, 0, 0
    for dish in menu:
        proba = pipe.predict_proba(dish["ingredients"])
        predicted = {LABELS[j] for j in range(len(LABELS)) if (proba[:, j] >= thr).any()}
        declared = set(dish["allergens"])
        tp += len(predicted & declared)
        fp += len(predicted - declared)
        fn += len(declared - predicted)
        rows.append({"dish": dish["name"], "ingredients": dish["ingredients"],
                     "declared": sorted(declared), "predicted": sorted(predicted),
                     "missed": sorted(declared - predicted), "extra": sorted(predicted - declared)})
    p = tp / (tp + fp) if tp + fp else 0.0
    r = tp / (tp + fn) if tp + fn else 0.0
    return {"precision": p, "recall": r, "f1": 2 * p * r / (p + r) if p + r else 0.0,
            "tp": tp, "fp": fp, "fn": fn, "dishes": rows}


def main():
    df = pd.read_csv(DATA, keep_default_na=False)
    mlb = MultiLabelBinarizer(classes=LABELS)
    Y = mlb.fit_transform([[x for x in a.split("|") if x] for a in df["allergens"]])
    X = df["ingredient"].to_numpy()
    groups = df["group"].to_numpy()

    trval_idx, test_idx = split(groups, 0.15, SEED)
    print(f"Dataset : {len(df)} lignes | train+val {len(trval_idx)} (CV {FOLDS} plis) / test {len(test_idx)}")

    # 1. Sélection de C et du seuil par validation croisée groupée (prédictions hors pli)
    Xtv, Ytv, Gtv = X[trval_idx], Y[trval_idx], groups[trval_idx]
    folds = list(GroupKFold(n_splits=FOLDS).split(Xtv, groups=Gtv))
    best, oof_best = None, None
    for C in C_GRID:
        oof = np.zeros(Ytv.shape)
        for tr, va in folds:
            oof[va] = make_pipeline(C).fit(Xtv[tr], Ytv[tr]).predict_proba(Xtv[va])
        for thr in THRESHOLDS:
            s = scores(Ytv, oof, thr)
            if best is None or s["micro_f2"] > best["micro_f2"]:
                best, oof_best = {"C": C, "threshold": float(thr), **s}, oof
        print(f"  C={C:<5} meilleur F2 (CV) jusqu'ici = {best['micro_f2']:.3f}")
    C, thr = best["C"], best["threshold"]
    per_fold = [scores(Ytv[va], oof_best[va], thr)["micro_f1"] for _, va in folds]
    best["micro_f1_per_fold"] = per_fold
    best["micro_f1_std"] = float(np.std(per_fold))
    print(f"Retenu : C={C}, seuil={thr} | F1 micro CV = {np.mean(per_fold):.3f} ± {np.std(per_fold):.3f}")

    # 2. Évaluation sur le test (concepts jamais vus)
    pipe = make_pipeline(C).fit(X[trval_idx], Y[trval_idx])
    proba = pipe.predict_proba(X[test_idx])
    test = scores(Y[test_idx], proba, thr)
    present = Y[test_idx].sum(axis=0) > 0  # Lupin peut être absent du test
    test["macro_roc_auc"] = float(roc_auc_score(Y[test_idx][:, present], proba[:, present], average="macro"))
    test_default = scores(Y[test_idx], proba, 0.5)
    report = classification_report(Y[test_idx], (proba >= thr).astype(int), target_names=LABELS,
                                   zero_division=0, output_dict=True)
    report_txt = classification_report(Y[test_idx], (proba >= thr).astype(int), target_names=LABELS,
                                       zero_division=0, digits=3)
    print(report_txt)

    # Seuil « ingrédient inconnu » : similarité au plus proche voisin (n-grammes de caractères)
    char_vec = pipe.named_steps["tfidf"].transformer_list[1][1]
    sim_test = nearest_similarity(char_vec, X[trval_idx], X[test_idx])
    unknown_threshold = float(np.round(np.quantile(sim_test, 0.05), 2))
    probe = ["xqzt", "blorvak", "produit e9000", "ingrédient secret"]
    sim_probe = nearest_similarity(char_vec, X[trval_idx], probe)

    # 3. Test externe : menu de démo XFoodie (modèle train+val, sans le test)
    menu_eval = evaluate_menu(pipe, thr)
    print(f"Menu XFoodie : précision {menu_eval['precision']:.3f} | rappel {menu_eval['recall']:.3f}")
    train_norm = set(map(normalize, X))
    menu_ings = [i for d in menu_eval["dishes"] for i in d["ingredients"]]
    overlap = sum(normalize(i) in train_norm for i in menu_ings)

    # 4. Modèle final sur tout le dataset
    final = make_pipeline(C).fit(X, Y)
    final_char = final.named_steps["tfidf"].transformer_list[1][1]
    final_words = final.named_steps["tfidf"].transformer_list[0][1]
    version = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M")
    MODEL.parent.mkdir(exist_ok=True)
    joblib.dump({
        "version": version,
        "pipeline": final,
        "labels": LABELS,
        "threshold": thr,
        "possible_threshold": round(thr / 2, 3),
        "unknown_similarity": unknown_threshold,
        "known_words": set(final_words.vocabulary_),
        "reference_texts": X.tolist(),
        "reference_labels": [a for a in df["allergens"]],
        "reference_matrix": final_char.transform(X),
    }, MODEL, compress=3)

    REPORTS.mkdir(exist_ok=True)
    metrics = {
        "model_version": version, "dataset_rows": int(len(df)),
        "split": {"train_val": int(len(trval_idx)), "cv_folds": FOLDS, "test": int(len(test_idx))},
        "selected": {"C": C, "threshold": thr, "unknown_similarity": unknown_threshold},
        "cross_validation": best, "test": test, "test_threshold_0_5": test_default,
        "test_per_label": {k: report[k] for k in LABELS},
        "unknown_probe_similarity": dict(zip(probe, map(float, sim_probe))),
        "xfoodie_menu": {**{k: v for k, v in menu_eval.items() if k != "dishes"},
                         "ingredients_seen_verbatim_in_dataset": f"{overlap}/{len(menu_ings)}"},
    }
    (REPORTS / "metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2, default=float),
                                         encoding="utf-8")
    write_markdown(metrics, report_txt, menu_eval)
    print(f"Modèle sauvegardé : {MODEL.relative_to(ROOT)} (version {version})")


def write_markdown(m, report_txt, menu_eval):
    t, v = m["test"], m["cross_validation"]
    lines = [
        "# Évaluation — AI Allergen Detection System", "",
        f"Version du modèle : `{m['model_version']}` — dataset : {m['dataset_rows']} ingrédients "
        f"(train+val {m['split']['train_val']} en validation croisée groupée {m['split']['cv_folds']} plis / "
        f"test {m['split']['test']}, découpage par concept).", "",
        f"Réglages retenus par validation croisée : C = {m['selected']['C']}, seuil = {m['selected']['threshold']} "
        f"(F2 micro CV = {v['micro_f2']:.3f} ; F1 micro CV = {np.mean(v['micro_f1_per_fold']):.3f} ± {v['micro_f1_std']:.3f}).", "",
        "## Test (ingrédients jamais vus à l'entraînement)", "",
        "| Mesure | Seuil retenu | Seuil 0,5 |", "|---|---|---|",
    ]
    d = m["test_threshold_0_5"]
    for k in ["micro_precision", "micro_recall", "micro_f1", "macro_f1", "hamming_loss", "subset_accuracy"]:
        lines.append(f"| {k} | {t[k]:.3f} | {d[k]:.3f} |")
    lines += [f"| macro ROC-AUC | {t['macro_roc_auc']:.3f} | — |", "", "```", report_txt, "```", "",
              "## Test externe : menu de démo XFoodie", "",
              f"Précision {menu_eval['precision']:.3f} · rappel {menu_eval['recall']:.3f} · F1 {menu_eval['f1']:.3f} "
              f"(VP {menu_eval['tp']}, FP {menu_eval['fp']}, FN {menu_eval['fn']}). "
              f"Ingrédients du menu présents tels quels dans le dataset : {m['xfoodie_menu']['ingredients_seen_verbatim_in_dataset']}.", "",
              "| Plat | Déclarés | Prédits | Oubliés | En trop |", "|---|---|---|---|---|"]
    for r in menu_eval["dishes"]:
        lines.append(f"| {r['dish']} | {', '.join(r['declared']) or '—'} | {', '.join(r['predicted']) or '—'} | "
                     f"{', '.join(r['missed']) or '—'} | {', '.join(r['extra']) or '—'} |")
    lines += ["", f"Seuil « ingrédient inconnu » (similarité au plus proche voisin) : {m['selected']['unknown_similarity']}. "
              "Exemples hors vocabulaire : " + ", ".join(f"« {k} » = {v:.2f}" for k, v in m["unknown_probe_similarity"].items()), ""]
    (REPORTS / "evaluation.md").write_text("\n".join(lines), encoding="utf-8")


if __name__ == "__main__":
    main()
