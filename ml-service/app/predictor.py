"""Chargement du modèle joblib et analyse d'une liste d'ingrédients."""

from pathlib import Path

import joblib
import numpy as np

from .labels import DISCLAIMER
from .text import normalize

# « Sauce maison », « Glaçages du jour » : un mot générique + un mot qui cache la recette.
# La composition n'est pas précisée, la prédiction reste une simple piste.
VAGUE_WORDS = {"maison", "jour", "secret", "secrete", "speciale", "special", "assortiment",
               "mix", "melange", "surprise", "chef"}
GENERIC_WORDS = {"sauce", "sauces", "glacage", "glacages", "garniture", "pate", "pates", "creme",
                 "vinaigrette", "dessert", "assaisonnement", "epices", "marinade", "farce", "topping",
                 "toppings", "condiment", "dressing", "du", "de", "des", "la", "le", "les", "d'", "au",
                 "aux", "et", "notre", "nos", "selection"}


class AllergenPredictor:
    def __init__(self, path: Path):
        bundle = joblib.load(path)
        self.version = bundle["version"]
        self.pipeline = bundle["pipeline"]
        self.labels = bundle["labels"]
        self.threshold = bundle["threshold"]
        self.possible_threshold = bundle["possible_threshold"]
        self.unknown_similarity = bundle["unknown_similarity"]
        self.known_words = bundle["known_words"]
        self.reference_texts = bundle["reference_texts"]
        self.reference_matrix = bundle["reference_matrix"]
        self.char_vectorizer = self.pipeline.named_steps["tfidf"].transformer_list[1][1]

    def _known(self, word: str) -> bool:
        """Mot vu à l'entraînement, au singulier ou au pluriel près (pancakes → pancake)."""
        return any(w in self.known_words for w in (word, word.rstrip("sx"), word + "s"))

    def analyze(self, ingredients: list[str]) -> dict:
        texts = [t.strip() for t in ingredients if t and t.strip()]
        proba = self.pipeline.predict_proba(texts) if texts else np.zeros((0, len(self.labels)))
        sims = (self.char_vectorizer.transform(texts) @ self.reference_matrix.T) if texts else None

        details, suggested, possible = [], {}, {}
        for i, text in enumerate(texts):
            norm = normalize(text)
            words = [w for w in norm.replace("'", " ").split() if len(w) >= 2]
            # « sauce ponzu » : « sauce » est connu mais pas « ponzu » → la recette réelle échappe au modèle
            unknown_words = [w for w in words if len(w) >= 3 and not self._known(w)]
            row = sims[i].toarray().ravel()
            best = int(row.argmax())
            similarity = float(row[best])

            if not words or unknown_words or similarity < self.unknown_similarity:
                status = "unknown"
            elif any(w in VAGUE_WORDS for w in words) and all(
                    w in VAGUE_WORDS or w in GENERIC_WORDS for w in words):
                status = "vague"
            else:
                status = "known"

            found = []
            for j, label in enumerate(self.labels):
                p = float(proba[i, j])
                if p < self.possible_threshold:
                    continue
                found.append({"label": label, "confidence": round(p, 3)})
                # Ingrédient inconnu ou vague : jamais de suggestion « sûre », seulement « possible »
                target = suggested if (p >= self.threshold and status == "known") else possible
                entry = target.setdefault(label, {"label": label, "confidence": 0.0, "ingredients": []})
                entry["confidence"] = round(max(entry["confidence"], p), 3)
                entry["ingredients"].append(text)

            details.append({
                "text": text,
                "status": status,
                "nearest": self.reference_texts[best] if status != "unknown" else None,
                "similarity": round(similarity, 3),
                "unknown_words": unknown_words,
                "allergens": sorted(found, key=lambda a: -a["confidence"]),
            })

        for label in suggested:
            possible.pop(label, None)

        def order(d):
            return sorted(d.values(), key=lambda a: (-a["confidence"], self.labels.index(a["label"])))

        return {
            "model_version": self.version,
            "threshold": self.threshold,
            "suggested": order(suggested),
            "possible": order(possible),
            "ingredients": details,
            "unknown_ingredients": [d["text"] for d in details if d["status"] != "known"],
            "disclaimer": DISCLAIMER,
        }
