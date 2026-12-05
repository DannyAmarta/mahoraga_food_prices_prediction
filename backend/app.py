"""FastAPI application for the local food-price forecast service."""
from __future__ import annotations

import logging
import os
from functools import lru_cache
from pathlib import Path

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, StrictInt

if __package__:
    from .food_price_service import PredictionError, load_artifact, predict
else:  # Vercel loads backend/app.py as a top-level FastAPI entrypoint.
    from food_price_service import PredictionError, load_artifact, predict

ROOT = Path(__file__).resolve().parent
ARTIFACT = Path(os.environ.get("FOOD_PRICE_ARTIFACT", ROOT / "artifacts" / "food_price_model_final.joblib"))
logger = logging.getLogger("food-price-api")

app = FastAPI(
    title="Food Price Forecast API",
    version="1.0.0",
    description="Local inference API for the final food-price Joblib artifact.",
)

cors_origins = [
    origin.strip()
    for origin in os.environ.get(
        "FOOD_PRICE_CORS_ORIGINS",
        "http://127.0.0.1:5173,http://localhost:5173",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


class PredictionRequest(BaseModel):
    commodity: str
    horizon: StrictInt


@lru_cache(maxsize=1)
def _artifact() -> dict:
    return load_artifact(ARTIFACT)


@app.exception_handler(HTTPException)
async def http_error_response(_: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})


@app.exception_handler(RequestValidationError)
async def request_validation_response(_: Request, __: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=400, content={"error": "Format permintaan tidak valid."})


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/meta")
def metadata() -> dict:
    try:
        artifact = _artifact()
    except (FileNotFoundError, RuntimeError) as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {
        "commodities": artifact["commodities"],
        "last_data_date": artifact["last_data_date"],
        "max_horizon": None,
        "calibrated_interval_max_horizon": max(
            (int(h) for values in artifact.get("calibration_q", {}).values() for h in values),
            default=0,
        ),
        "recursive_backtest_max_horizon": 365,
        "alpha": artifact.get("alpha", 0.10),
        "calendar": artifact["calendar"],
        "strategy_by_commodity": artifact.get("strategy_by_commodity", {}),
        "arima_convergence": artifact.get("arima_convergence", {}),
        "caveat": artifact["caveat"],
    }


@app.post("/api/predict")
def forecast(payload: PredictionRequest) -> dict:
    try:
        return predict(_artifact(), payload.commodity, payload.horizon)
    except PredictionError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except (FileNotFoundError, RuntimeError) as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:  # keep internal model details in server logs
        logger.exception("Prediction failed")
        raise HTTPException(status_code=500, detail="Prediksi gagal. Periksa log server.") from exc


def main() -> None:
    host = os.environ.get("FOOD_PRICE_HOST", "127.0.0.1")
    port = int(os.environ.get("FOOD_PRICE_PORT", "8000"))
    uvicorn.run(app, host=host, port=port, log_level="info")


if __name__ == "__main__":
    main()
