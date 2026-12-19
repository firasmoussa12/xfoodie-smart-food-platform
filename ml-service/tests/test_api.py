"""Tests du microservice : python -m pytest -q (depuis ml-service/, après python train.py)."""

import os

import pytest
from fastapi.testclient import TestClient

KEY = "test-key-" + "x" * 40
os.environ["ALLERGEN_API_KEY"] = KEY

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def predict(client, ingredients, key=KEY):
    return client.post("/predict", json={"ingredients": ingredients}, headers={"X-API-Key": key})


def labels(items):
    return {a["label"] for a in items}


def test_health(client):
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_api_key_is_required(client):
    assert client.post("/predict", json={"ingredients": ["lait"]}).status_code == 401
    assert predict(client, ["lait"], key="mauvaise-cle").status_code == 401


def test_input_is_validated(client):
    assert predict(client, []).status_code == 422
    assert predict(client, ["x" * 101]).status_code == 422
    assert predict(client, ["sel"] * 51).status_code == 422


def test_obvious_allergens_are_suggested(client):
    body = predict(client, ["Mozzarella", "Farine de blé", "Crevettes", "Beurre de cacahuète"]).json()
    assert {"Lait", "Gluten", "Crustacés", "Arachides"} <= labels(body["suggested"])
    lait = next(a for a in body["suggested"] if a["label"] == "Lait")
    assert "Mozzarella" in lait["ingredients"]


def test_allergen_free_ingredients(client):
    body = predict(client, ["Tomate", "Basilic frais", "Huile d'olive", "Sel"]).json()
    assert body["suggested"] == []
    assert "garantissent jamais" in body["disclaimer"]


def test_unknown_and_vague_ingredients_are_flagged_not_suggested(client):
    body = predict(client, ["xqzt blorvak", "Sauce maison", "Saumon"]).json()
    assert "xqzt blorvak" in body["unknown_ingredients"]
    assert "Sauce maison" in body["unknown_ingredients"]
    assert "Saumon" not in body["unknown_ingredients"]
    for item in body["suggested"]:  # une suggestion « sûre » ne vient jamais d'un ingrédient inconnu
        assert item["ingredients"] == ["Saumon"]


def test_partially_unknown_ingredient_is_not_trusted(client):
    body = predict(client, ["Sauce ponzu"]).json()
    assert body["suggested"] == []
    detail = body["ingredients"][0]
    assert detail["status"] == "unknown" and detail["unknown_words"] == ["ponzu"]
