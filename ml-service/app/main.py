"""Microservice FastAPI « AI Allergen Detection System » de XFoodie.

Appelé uniquement par le backend Laravel (jamais directement par le navigateur) :
  POST /predict  (en-tête X-API-Key obligatoire)
  GET  /health   (supervision, sans donnée sensible)

Démarrage : uvicorn app.main:app --host 127.0.0.1 --port 8001 --env-file .env
"""

import hmac
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from pydantic import BaseModel, Field, StringConstraints

from .predictor import AllergenPredictor

ROOT = Path(__file__).resolve().parent.parent
Ingredient = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class PredictRequest(BaseModel):
    ingredients: list[Ingredient] = Field(min_length=1, max_length=50)


@asynccontextmanager
async def lifespan(app: FastAPI):
    key = os.environ.get("ALLERGEN_API_KEY", "")
    if len(key) < 32:
        raise RuntimeError("ALLERGEN_API_KEY manquante ou trop courte (32 caractères minimum).")
    model_path = Path(os.environ.get("ALLERGEN_MODEL_PATH", ROOT / "models" / "allergen_model.joblib"))
    if not model_path.is_file():
        raise RuntimeError(f"Modèle introuvable : {model_path}. Lancez d'abord « python train.py ».")
    app.state.api_key = key
    app.state.predictor = AllergenPredictor(model_path)
    yield


docs = os.environ.get("ALLERGEN_DOCS") == "1"
app = FastAPI(title="XFoodie AI Allergen Detection", version="1.0.0", lifespan=lifespan,
              docs_url="/docs" if docs else None, redoc_url=None,
              openapi_url="/openapi.json" if docs else None)


def require_api_key(request: Request, x_api_key: Annotated[str | None, Header()] = None) -> None:
    if not x_api_key or not hmac.compare_digest(x_api_key, request.app.state.api_key):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Clé API invalide.")


@app.get("/health")
def health(request: Request):
    return {"status": "ok", "model_version": request.app.state.predictor.version}


@app.post("/predict", dependencies=[Depends(require_api_key)])
def predict(body: PredictRequest, request: Request):
    return request.app.state.predictor.analyze(body.ingredients)
