"""Construit data/allergen_dataset.csv (une ligne = un ingrédient, étiquettes multi-label).

Sources (toutes versionnées dans data/sources/ pour un résultat reproductible) :
  1. Open Food Facts — taxonomie des ingrédients (taxonomies/food/ingredients.txt) :
     hiérarchie d'ingrédients ; la propriété `allergens:en:` est héritée des parents
     (ex. mozzarella < fromage < produit laitier → lait).
  2. Open Food Facts — taxonomie des allergènes (taxonomies/allergens.txt) :
     synonymes FR/EN des 14 allergènes de l'Annexe II.
  3. data/curated_ingredients.csv : ingrédients culinaires composés (mayonnaise, brioche…)
     que OFF laisse sans allergène car les recettes varient, et corrections pour coller
     strictement à l'Annexe II (avoine = gluten, châtaigne/pignon/coco ≠ fruits à coque).

Négatifs (aucun allergène) : uniquement les ingrédients OFF sans allergène hérité ET rangés
sous des familles « simples » (légumes, fruits, viandes, herbes, riz…). Les familles composées
(sauces, pâtes, pains, biscuits, préparations, alcools…) sont exclues car « aucun allergène
dans la taxonomie » n'y veut pas dire « aucun allergène dans la recette ».

Usage : python build_dataset.py
"""

import csv
import random
import re
from collections import defaultdict
from pathlib import Path

from app.labels import LABELS, OFF_TO_LABEL
from app.text import normalize

ROOT = Path(__file__).parent
SRC = ROOT / "data" / "sources"
OUT = ROOT / "data" / "allergen_dataset.csv"
LANGS = ("fr", "en")
MAX_NAMES_PER_NODE = 8
SAFE_NEGATIVE_ROOTS = {
    "en:vegetable", "en:fruit", "en:meat", "en:poultry", "en:herb", "en:rice", "en:salt",
    "en:mushroom", "en:water", "en:coffee", "en:added sugar", "en:juice", "en:oil and fat",
    "en:plant", "en:seed", "en:cereal", "en:flour", "en:starch", "en:algae", "en:fiber",
    "en:red beans", "en:chopped tomatoes", "en:purée", "en:pulp", "en:jam", "en:flax",
    "en:maltodextrin", "en:gelatin", "en:collagen", "en:condiment",
}
# Corrections pour coller à l'Annexe II (OFF est plus large ou plus étroit que le règlement)
NOT_ANNEX_NUTS = {"en:chestnut", "en:cola nut", "en:ginkgo nuts", "en:apricot kernel", "en:coconut",
                  "en:pine nuts"}
ANNEX_GLUTEN_EXTRA = {"en:oat"}  # l'Annexe II cite blé, seigle, orge, avoine, épeautre, kamut
# Modificateurs culinaires neutres (ne changent pas les allergènes) pour l'augmentation
MODIFIERS = ["{} frais", "{} fraîche", "{} bio", "{} maison", "{} grillé", "{} râpé", "{} haché",
             "{} émincé", "{} rôti", "{} fumé", "{} en dés", "{} au four", "{} séché",
             "éclats de {}", "copeaux de {}", "tranches de {}", "{} mariné", "{} confit",
             "{} toasté", "{} toastée", "{} moelleux", "{} moelleuse", "{} pressé", "{} pressés",
             "{} épicé", "{} glacé", "{} infusé", "{} poêlé", "{} sauté", "{} cuit", "{} cru",
             "{} entier", "{} doux", "{} piquant", "{} nature", "{} du jour", "{} vapeur"]


def _id(raw: str) -> str:
    return re.sub(r"^([a-z]+):\s*", r"\1:", raw.strip().lower())


def parse_taxonomy(path: Path) -> dict:
    nodes = {}
    for block in re.split(r"\n\s*\n", path.read_text(encoding="utf-8")):
        parents, names, props = [], {}, {}
        for line in block.splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("<"):
                parents.append(_id(line[1:]))
                continue
            m = re.match(r"^([a-z]{2,3}):\s*(.*)$", line)
            if m and m.group(1) not in ("synonyms", "stopwords"):
                names[m.group(1)] = [x.strip() for x in m.group(2).split(",") if x.strip()]
                continue
            m = re.match(r"^([a-z_]+):([a-z]{2}):\s*(.*)$", line)
            if m:
                props[m.group(1)] = m.group(3)
        if not names:
            continue
        lang = "en" if "en" in names else next(iter(names))
        nodes[f"{lang}:{names[lang][0].lower()}"] = {"parents": parents, "names": names, "props": props}
    return nodes


def inherited(nodes, nid, key, seen=()):
    node = nodes.get(nid)
    if node is None or nid in seen:
        return set()
    out = {x.strip() for x in node["props"].get(key, "").split(",") if x.strip()}
    for p in node["parents"]:
        out |= inherited(nodes, p, key, seen + (nid,))
    return out


def ancestors(nodes, nid, seen=()):
    node = nodes.get(nid)
    if node is None or nid in seen:
        return {nid}
    return {nid}.union(*(ancestors(nodes, p, seen + (nid,)) for p in node["parents"]))


def roots(nodes, nid, seen=()):
    node = nodes.get(nid)
    if node is None or not node["parents"] or nid in seen:
        return {nid}
    return set().union(*(roots(nodes, p, seen + (nid,)) for p in node["parents"]))


def names_of(node):
    out = []
    for lang in LANGS:
        out += node["names"].get(lang, [])[:MAX_NAMES_PER_NODE]
    return [n for n in out if 2 <= len(n) <= 60]


def main():
    rng = random.Random(42)
    rows = {}  # texte normalisé → ligne ; priorité : curated > allergènes OFF > ingrédients OFF

    def add(text, labels, source, group, priority, augment=False):
        norm = normalize(text)
        if not norm:
            return
        prev = rows.get(norm)
        if prev and prev["priority"] > priority:
            return
        if prev and prev["priority"] == priority and prev["source"] == source:
            labels = set(labels) | set(prev["labels"])  # synonymes partagés : union
        rows[norm] = {"text": text.strip(), "labels": sorted(set(labels), key=LABELS.index),
                      "source": source, "group": group, "priority": priority}
        if augment and rng.random() < 0.35:
            variant = rng.choice(MODIFIERS).format(text.strip())
            vnorm = normalize(variant)
            if vnorm not in rows:
                rows[vnorm] = {**rows[norm], "text": variant, "source": source + "+augmentation"}

    # 1. Taxonomie des ingrédients OFF
    ing = parse_taxonomy(SRC / "ingredients.txt")
    n_pos = n_neg = 0
    for nid, node in ing.items():
        labels = {OFF_TO_LABEL[a] for a in inherited(ing, nid, "allergens") if a in OFF_TO_LABEL}
        family = ancestors(ing, nid)
        if family & NOT_ANNEX_NUTS:
            labels.discard("Fruits à coque")
        if family & ANNEX_GLUTEN_EXTRA:
            labels.add("Gluten")
        if not labels and not (roots(ing, nid) & SAFE_NEGATIVE_ROOTS):
            continue
        if labels:
            n_pos += 1
        else:
            n_neg += 1
        for name in names_of(node):
            add(name, labels, "off-ingredients", nid, 1, augment=True)

    # 2. Synonymes de la taxonomie des allergènes OFF
    alg = parse_taxonomy(SRC / "allergens.txt")
    for nid, node in alg.items():
        label = OFF_TO_LABEL.get(nid.replace(" ", "-"))
        if label:
            for name in names_of(node):
                add(name, {label}, "off-allergens", nid, 2)

    # 3. Ingrédients composés et corrections Annexe II
    with open(ROOT / "data" / "curated_ingredients.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            labels = [x for x in r["allergens"].split("|") if x]
            assert all(x in LABELS for x in labels), r
            add(r["text"], labels, "curated", "curated:" + normalize(r["text"]), 3, augment=True)

    with open(OUT, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["ingredient", "allergens", "source", "group"])
        for r in sorted(rows.values(), key=lambda r: (r["group"], r["text"])):
            w.writerow([r["text"], "|".join(r["labels"]), r["source"], r["group"]])

    counts = defaultdict(int)
    for r in rows.values():
        for lab in r["labels"]:
            counts[lab] += 1
        if not r["labels"]:
            counts["(aucun)"] += 1
    print(f"Concepts OFF retenus : {n_pos} avec allergène(s), {n_neg} sans")
    print(f"{len(rows)} lignes écrites dans {OUT.relative_to(ROOT)}")
    for lab in LABELS + ["(aucun)"]:
        print(f"  {lab:<16} {counts[lab]}")


if __name__ == "__main__":
    main()
