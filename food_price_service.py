"""Runtime prediction service for the experimental food-price application."""
from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd


class PredictionError(ValueError):
    pass


def load_artifact(path: str | Path) -> dict[str, Any]:
    artifact_path = Path(path)
    if not artifact_path.is_file():
        raise FileNotFoundError(f"Model artifact not found: {artifact_path}")
    artifact = joblib.load(artifact_path)
    if artifact.get("schema_version") not in (1, 2):
        raise RuntimeError("Unsupported or missing model artifact schema version.")
    return artifact


def _features(history: pd.DataFrame, calendar_features) -> pd.DataFrame:
    y = history["y"]
    X = pd.DataFrame(index=history.index)
    for k in range(1, 11):
        X[f"lag{k}"] = y.shift(k)
    for w in (5, 20, 60):
        X[f"mean{w}"] = y.shift(1).rolling(w).mean()
        X[f"std{w}"] = y.shift(1).rolling(w).std()
    lp = np.log(history.price)
    X["dev20"] = lp.shift(1) - lp.shift(1).rolling(20).mean()
    X["dev60"] = lp.shift(1) - lp.shift(1).rolling(60).mean()
    return X.join(calendar_features(history.index))


def predict(artifact: dict[str, Any], commodity_id: str, horizon: int) -> dict[str, Any]:
    if commodity_id not in artifact["models"]:
        raise PredictionError("Komoditas belum didukung.")
    if isinstance(horizon, bool) or not isinstance(horizon, int):
        raise PredictionError("Horizon harus berupa bilangan bulat hari kerja.")
    if not 1 <= horizon <= int(artifact["max_horizon"]):
        raise PredictionError(f"Horizon yang didukung adalah 1–{artifact['max_horizon']} hari kerja.")

    from importnb import imports
    with imports("ipynb"):
        from _shared_helpers import calendar_features

    payload = artifact["models"][commodity_id]
    history = payload["history"].copy()
    origin_date = pd.Timestamp(artifact["last_data_date"])
    origin_price = float(history.price.iloc[-1])
    projected_y, projected_prices = [], []
    dates = pd.bdate_range(origin_date + pd.offsets.BDay(1), periods=horizon)
    kind = payload.get("kind", "lightgbm")
    if kind == "arima":
        projected_y = np.asarray(payload["model"].forecast(steps=horizon), dtype=float).tolist()
        for target_date, yhat in zip(dates, projected_y):
            price = float(history.price.iloc[-1] * np.exp(yhat))
            projected_prices.append(price)
            history.loc[target_date, ["price", "y", "valid"]] = [price, yhat, True]
    elif kind == "naive":
        projected_y = [0.0] * horizon
        for target_date in dates:
            price = float(history.price.iloc[-1])
            projected_prices.append(price)
            history.loc[target_date, ["price", "y", "valid"]] = [price, 0.0, True]
    elif kind == "lightgbm":
        for target_date in dates:
            index = history.index.append(pd.DatetimeIndex([target_date]))
            simulated = pd.DataFrame({
                "price": np.r_[history.price.to_numpy(), history.price.iloc[-1]],
                "y": np.r_[history.y.to_numpy(), np.nan],
            }, index=index)
            x = _features(simulated, calendar_features).iloc[[-1]][artifact["feature_columns"]]
            yhat = float(payload["model"].predict(x)[0])
            price = float(simulated.price.iloc[-1] * np.exp(yhat))
            projected_y.append(yhat)
            projected_prices.append(price)
            history.loc[target_date, ["price", "y", "valid"]] = [price, yhat, True]
    elif kind in ("lightgbm_bagging", "lightgbm_blockbagging"):
        for target_date in dates:
            index = history.index.append(pd.DatetimeIndex([target_date]))
            simulated = pd.DataFrame({
                "price": np.r_[history.price.to_numpy(), history.price.iloc[-1]],
                "y": np.r_[history.y.to_numpy(), np.nan],
            }, index=index)
            x = _features(simulated, calendar_features).iloc[[-1]][artifact["feature_columns"]]
            yhat = float(np.mean([model.predict(x)[0] for model in payload["models"]]))
            price = float(simulated.price.iloc[-1] * np.exp(yhat))
            projected_y.append(yhat)
            projected_prices.append(price)
            history.loc[target_date, ["price", "y", "valid"]] = [price, yhat, True]
    else:
        raise RuntimeError(f"Unsupported runtime model kind: {kind}")

    cumulative = float(np.sum(projected_y))
    q = float(artifact["calibration_q"][commodity_id][str(horizon)])
    point = origin_price * np.exp(cumulative)
    return {
        "commodity_id": commodity_id,
        "commodity": artifact["commodities"][commodity_id],
        "last_actual_date": origin_date.date().isoformat(),
        "target_date": dates[-1].date().isoformat(),
        "horizon_business_days": horizon,
        "price_origin_rupiah_per_kg": origin_price,
        "price_point_rupiah_per_kg": float(point),
        "interval_90_rupiah_per_kg": {
            "lower": float(origin_price * np.exp(cumulative - q)),
            "upper": float(origin_price * np.exp(cumulative + q)),
        },
        "path": [
            {"date": d.date().isoformat(), "price": float(p)}
            for d, p in zip(dates, projected_prices)
        ],
        "history": [
            {"date": d.date().isoformat(), "price": float(p)}
            for d, p in zip(payload["history"].index[-90:], payload["history"].price.iloc[-90:])
        ],
        "caveat": artifact["caveat"],
    }
