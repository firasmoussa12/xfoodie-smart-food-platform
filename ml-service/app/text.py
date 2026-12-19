"""Normalisation des ingrédients, partagée par l'entraînement et le service.

Le pipeline scikit-learn sauvegardé référence `normalize` : ne pas renommer ce module.
"""

import re
import unicodedata

_QUANTITY = re.compile(
    r"\b\d+(?:[.,]\d+)?\s*(?:kg|g|mg|cl|ml|dl|l|h|min|cm|%|x|pcs?|tranches?)?\b"
)
_NON_WORD = re.compile(r"[^a-z' ]+")
_SPACES = re.compile(r"\s+")


def normalize(text: str) -> str:
    """'2 Steaks smashés', 'Jaune d’œuf 33cl' → 'steaks smashes', 'jaune d'oeuf'."""
    t = str(text).lower().replace("’", "'").replace("`", "'")
    t = t.replace("œ", "oe").replace("æ", "ae")
    t = unicodedata.normalize("NFKD", t)
    t = "".join(c for c in t if not unicodedata.combining(c))
    t = _QUANTITY.sub(" ", t)
    t = _NON_WORD.sub(" ", t)
    t = t.replace("'", "' ")  # « d'oeuf » → « d' oeuf » : « oeuf » devient un mot à part
    return _SPACES.sub(" ", t).strip()
