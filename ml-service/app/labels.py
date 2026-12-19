"""Les 14 allergènes à déclaration obligatoire (Règlement UE n° 1169/2011, Annexe II).

Les libellés reprennent ceux déjà utilisés dans XFoodie (champ `allergens` des plats).
La clé de droite est l'identifiant de la taxonomie Open Food Facts correspondante.
"""

LABELS = [
    "Gluten",
    "Crustacés",
    "Œuf",
    "Poisson",
    "Arachides",
    "Soja",
    "Lait",
    "Fruits à coque",
    "Céleri",
    "Moutarde",
    "Sésame",
    "Sulfites",
    "Lupin",
    "Mollusques",
]

OFF_TO_LABEL = {
    "en:gluten": "Gluten",
    "en:crustaceans": "Crustacés",
    "en:eggs": "Œuf",
    "en:fish": "Poisson",
    "en:peanuts": "Arachides",
    "en:soybeans": "Soja",
    "en:milk": "Lait",
    "en:nuts": "Fruits à coque",
    "en:celery": "Céleri",
    "en:mustard": "Moutarde",
    "en:sesame-seeds": "Sésame",
    "en:sulphur-dioxide-and-sulphites": "Sulfites",
    "en:lupin": "Lupin",
    "en:molluscs": "Mollusques",
}

DISCLAIMER = (
    "Suggestions automatiques à vérifier : le modèle peut se tromper ou ignorer un ingrédient. "
    "Elles ne garantissent jamais l'absence d'allergènes. Contrôlez les fiches techniques et "
    "étiquettes des fournisseurs (traces, contaminations croisées) avant d'enregistrer."
)
