# XFoodie — AI Allergen Detection System

Microservice Python qui suggère les allergènes d'un plat à partir de sa liste d'ingrédients.
Apprentissage supervisé multi-label : **TF-IDF** (mots + n-grammes de caractères) →
**Logistic Regression** en **OneVsRestClassifier** (scikit-learn). Pas de deep learning, pas d'API payante.

```
Navigateur admin ──(jeton Sanctum)──▶ Laravel  POST /api/admin/allergens/detect
                                         │  auth:sanctum + admin + throttle 30/min
                                         ▼  X-API-Key (secret partagé, jamais envoyé au navigateur)
                                  FastAPI  POST /predict   (127.0.0.1:8001)
```

Le modèle **suggère**, l'administrateur **décide** : rien n'est enregistré tant qu'il n'a pas
coché/décoché les suggestions, cliqué « Ajouter la sélection » puis « Enregistrer ».

## Installation et démarrage

```bash
cd ml-service
python -m venv .venv
source .venv/bin/activate            # Windows : .venv\Scripts\activate
pip install -r requirements.txt

python build_dataset.py              # (re)génère data/allergen_dataset.csv
python train.py                      # entraîne, évalue → models/allergen_model.joblib + reports/
python -m pytest -q                  # 7 tests de l'API

# Clé partagée : même valeur dans ml-service/.env (ALLERGEN_API_KEY) et backend/.env (ALLERGEN_AI_KEY)
# (déjà générée dans ce projet ; pour en créer une nouvelle :)
python -c "import secrets; print(secrets.token_hex(32))"

uvicorn app.main:app --host 127.0.0.1 --port 8001 --env-file .env
```

Ensuite, comme d'habitude : `php artisan serve` (backend) et `npm run dev` (frontend). Dans
`/admin` → Plats → modifier un plat → bouton **Detect Allergens** à côté des ingrédients.

Le service écoute sur `127.0.0.1` uniquement : il n'est joignable que depuis la machine du backend.
Si le microservice est arrêté, l'admin reçoit un message clair (503) et saisit les allergènes à la main.

## Dataset (data/allergen_dataset.csv)

Une ligne = un ingrédient et ses allergènes (0 à n parmi les **14 de l'Annexe II du Règlement UE
n° 1169/2011** : Gluten, Crustacés, Œuf, Poisson, Arachides, Soja, Lait, Fruits à coque, Céleri,
Moutarde, Sésame, Sulfites, Lupin, Mollusques — mêmes libellés que le champ `allergens` de XFoodie).

| Source | Rôle |
|---|---|
| Open Food Facts, `taxonomies/food/ingredients.txt` (commit `f654863`, licence ODbL) | ~4 500 concepts d'ingrédients FR/EN ; l'allergène est hérité de la hiérarchie (mozzarella < fromage < produit laitier → Lait) |
| Open Food Facts, `taxonomies/allergens.txt` | synonymes FR/EN des 14 allergènes |
| `data/curated_ingredients.csv` | ~165 ingrédients culinaires composés (mayonnaise, brioche, béchamel…) avec leur recette de référence, et corrections pour suivre strictement l'Annexe II (avoine = gluten ; châtaigne, pignon, coco ≠ fruits à coque ; vin = sulfites) |

Les copies des fichiers OFF sont dans `data/sources/` : `python build_dataset.py` redonne
exactement le même CSV. Les négatifs (« aucun allergène ») ne viennent que de familles simples
(légumes, fruits, viandes, herbes…), jamais de sauces ou de préparations dont la recette varie.

## Résultats (reports/evaluation.md)

Découpage **par concept** : les synonymes d'un ingrédient restent du même côté, le test mesure
donc des ingrédients jamais vus. Réglages (C = 10, seuil = 0,25) choisis par validation croisée
groupée 5 plis en maximisant le F2 (le rappel compte double : oublier un allergène coûte plus cher
qu'en suggérer un de trop).

| Jeu | Précision | Rappel | F1 |
|---|---|---|---|
| Validation croisée (5 plis, micro) | — | — | 0,874 ± 0,018 |
| Test, 2 158 ingrédients jamais vus (micro) | 0,861 | 0,859 | 0,860 |
| Menu de démo XFoodie (15 plats, niveau plat) | 0,703 | 0,788 | 0,743 |

ROC-AUC macro sur le test : 0,972. Le détail par allergène et par plat est dans `reports/`.

Limites à connaître :
- **Sulfites, Céleri, Lupin** ont peu d'exemples : leurs scores sont les moins fiables.
- Le menu XFoodie n'est **plus un test totalement aveugle** : après un premier passage
  (précision 0,750, rappel 0,636), j'ai ajouté au lexique des termes culinaires génériques
  (pâtes, pâte, beignets, pancake…) qui manquaient. Les libellés exacts du menu ont été retirés
  du lexique pour limiter la fuite, mais 26 des 54 ingrédients du menu existent tels quels dans
  les sources (ex. « Mozzarella »).
- Le modèle ne voit que le texte : il ignore les traces, contaminations croisées et la
  recette réelle d'un fournisseur. D'où l'avertissement permanent dans l'interface.

## Ce que renvoie /predict

- `suggested` : allergènes avec confiance ≥ seuil venant d'ingrédients **reconnus** (pré-cochés).
- `possible` : confiance plus faible, ou venant d'un ingrédient inconnu/vague (non cochés).
- `ingredients[].status` : `known`, `unknown` (mot jamais vu, ex. « ponzu », ou trop éloigné
  de tout ingrédient connu) ou `vague` (« Sauce maison », composition non précisée).
- `unknown_ingredients` : à vérifier manuellement.
- `disclaimer` : rappelle qu'une prédiction ne garantit jamais l'absence d'allergènes.

## Structure

```
app/labels.py      14 allergènes + avertissement
app/text.py        normalisation (accents, quantités « 33 cl », apostrophes)
app/predictor.py   chargement joblib, inconnus/vagues, agrégation par plat
app/main.py        FastAPI : /health, /predict (X-API-Key, validation des entrées)
build_dataset.py   construction du dataset
train.py           entraînement, évaluation, sauvegarde
tests/test_api.py  tests du service
```
