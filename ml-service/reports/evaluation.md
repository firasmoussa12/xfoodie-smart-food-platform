# Évaluation — AI Allergen Detection System

Version du modèle : `20261207-1705` — dataset : 14883 ingrédients (train+val 12725 en validation croisée groupée 5 plis / test 2158, découpage par concept).

Réglages retenus par validation croisée : C = 10.0, seuil = 0.25 (F2 micro CV = 0.876 ; F1 micro CV = 0.874 ± 0.018).

## Test (ingrédients jamais vus à l'entraînement)

| Mesure | Seuil retenu | Seuil 0,5 |
|---|---|---|
| micro_precision | 0.861 | 0.921 |
| micro_recall | 0.859 | 0.823 |
| micro_f1 | 0.860 | 0.870 |
| macro_f1 | 0.855 | 0.867 |
| hamming_loss | 0.006 | 0.005 |
| subset_accuracy | 0.931 | 0.940 |
| macro ROC-AUC | 0.972 | — |

```
                precision    recall  f1-score   support

        Gluten      0.829     0.843     0.836       115
     Crustacés      1.000     0.957     0.978        23
           Œuf      0.841     0.841     0.841        63
       Poisson      0.840     0.868     0.854       121
     Arachides      1.000     0.769     0.870        13
          Soja      0.914     0.865     0.889        37
          Lait      0.892     0.892     0.892       194
Fruits à coque      0.818     0.871     0.844        31
        Céleri      1.000     0.833     0.909         6
      Moutarde      0.875     0.667     0.757        21
        Sésame      1.000     1.000     1.000        10
      Sulfites      0.429     0.750     0.545         4
         Lupin      1.000     1.000     1.000         2
    Mollusques      0.750     0.750     0.750        28

     micro avg      0.861     0.859     0.860       668
     macro avg      0.871     0.850     0.855       668
  weighted avg      0.864     0.859     0.861       668
   samples avg      0.258     0.262     0.259       668

```

## Test externe : menu de démo XFoodie

Précision 0.703 · rappel 0.788 · F1 0.743 (VP 26, FP 11, FN 7). Ingrédients du menu présents tels quels dans le dataset : 26/54.

| Plat | Déclarés | Prédits | Oubliés | En trop |
|---|---|---|---|---|
| Smash Double Cheese | Gluten, Lait, Moutarde, Œuf | Gluten, Lait, Moutarde, Poisson, Soja, Œuf | — | Poisson, Soja |
| Crispy Chicken | Gluten, Lait, Œuf | Moutarde, Œuf | Gluten, Lait | Moutarde |
| Margherita Fior di Latte | Gluten, Lait | Gluten, Lait, Œuf | — | Œuf |
| Pepperoni Honey | Gluten, Lait | Gluten, Lait, Œuf | — | Œuf |
| Green Power Bowl | Soja, Sésame | Soja, Sulfites, Sésame | — | Sulfites |
| Salmon Poke | Poisson, Soja, Sésame | Lait, Moutarde, Poisson, Soja, Sulfites, Œuf | Sésame | Lait, Moutarde, Sulfites, Œuf |
| Tagliatelle Pesto | Fruits à coque, Gluten, Lait, Œuf | Fruits à coque, Gluten, Lait | Œuf | — |
| Carbonara Cremosa | Gluten, Lait, Œuf | Gluten, Lait, Œuf | — | — |
| Fondant Chocolat | Fruits à coque, Gluten, Lait, Œuf | Fruits à coque, Lait, Soja | Gluten, Œuf | Soja |
| Donuts Glacés | Gluten, Lait, Œuf | Gluten, Lait | Œuf | — |
| Pancakes Stack | Gluten, Lait, Œuf | Gluten, Lait, Œuf | — | — |
| Limonade Maison | — | — | — | — |
| Cola Glacé | — | — | — | — |
| Thé Glacé Pêche | — | — | — | — |
| Eau Pétillante | — | — | — | — |

Seuil « ingrédient inconnu » (similarité au plus proche voisin) : 0.44. Exemples hors vocabulaire : « xqzt » = 0.15, « blorvak » = 0.20, « produit e9000 » = 0.76, « ingrédient secret » = 0.60
