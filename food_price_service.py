"""Runtime prediction service for the experimental food-price application."""
from __future__ import annotations

import csv
from functools import lru_cache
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


def _read_metric_rows(filename: str) -> list[dict[str, str]]:
    path = Path(__file__).resolve().parent / "outputs" / "experiments" / "recursive" / filename
    if not path.is_file():
        return []
    with path.open("r", encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


@lru_cache(maxsize=4)
def _evaluation_rows(filename: str) -> list[dict[str, str]]:
    return _read_metric_rows(filename)


def _evaluation_metrics(commodity: str, selected_model: str, horizon: int) -> dict[str, Any]:
    if horizon <= 5:
        rows = _evaluation_rows("final_model_holdout_point_metrics.csv")
        row = next((r for r in rows if r["commodity"] == commodity and r["model"] == selected_model and int(r["horizon"]) == horizon), None)
        if row:
            return {
                "source": "final_joblib_holdout",
                "model": selected_model,
                "sample_count": int(row["n"]),
                "mae_log_change_pct": float(row["mae"]) * 100,
                "rmse_log_change_pct": float(row["rmse"]) * 100,
                "warning": "Metrik berasal dari 13 origin holdout historis. Ini ringkasan historis, bukan jaminan untuk proyeksi saat ini.",
            }
        return {"source": None, "warning": "Metrik holdout untuk kombinasi komoditas dan model ini tidak tersedia."}

    if horizon <= 365:
        rows = _evaluation_rows("recursive_metrics_by_commodity.csv")
        row = next((r for r in rows if r["commodity"] == commodity and int(r["horizon"]) == horizon), None)
        if row:
            return {
                "source": "recursive_lightgbm_backtest",
                "model": "Recursive LightGBM (benchmark notebook 06)",
                "sample_count": int(row["n"]),
                "mae_log_change_pct": float(row["mae"]) * 100,
                "rmse_log_change_pct": float(row["rmse"]) * 100,
                "mae_rupiah_per_kg": float(row["mae_rupiah"]),
                "warning": "MAE/RMSE ini berasal dari benchmark Recursive LightGBM notebook 06, bukan strategi Joblib terpilih yang menghasilkan proyeksi ini. Gunakan sebagai gambaran historis, bukan estimasi akurasi model ini.",
            }
    return {
        "source": None,
        "warning": "Backtest historis untuk horizon ini belum tersedia; MAE/RMSE tidak ditampilkan agar tidak mengarang estimasi.",
    }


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
    if horizon < 1:
        raise PredictionError("Horizon minimal adalah 1 hari kerja.")

    from importnb import imports
    with imports("ipynb"):
        from _shared_helpers import calendar_features

    payload = artifact["models"][commodity_id]
    history = payload["history"].copy()
    origin_date = pd.Timestamp(artifact["last_data_date"])
    origin_price = float(history.price.iloc[-1])
    projected_y, projected_prices = [], []
    try:
        dates = pd.bdate_range(origin_date + pd.offsets.BDay(1), periods=horizon)
    except (OverflowError, ValueError) as exc:
        raise PredictionError("Horizon terlalu jauh untuk direpresentasikan sebagai tanggal.") from exc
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
    point = origin_price * np.exp(cumulative)
    calibration = artifact.get("calibration_q", {}).get(commodity_id, {}).get(str(horizon))
    interval = None
    if calibration is not None:
        q = float(calibration)
        interval = {
            "lower": float(origin_price * np.exp(cumulative - q)),
            "upper": float(origin_price * np.exp(cumulative + q)),
        }
    selected_model = payload.get("selected_model")
    evaluation = _evaluation_metrics(artifact["commodities"][commodity_id], selected_model, horizon)
    warning = "Proyeksi lebih jauh dari 5 hari bersifat ekstrapolasi berulang; ketidakpastian dan galat historis cenderung meningkat."
    return {
        "commodity_id": commodity_id,
        "commodity": artifact["commodities"][commodity_id],
        "selected_model": selected_model,
        "last_actual_date": origin_date.date().isoformat(),
        "target_date": dates[-1].date().isoformat(),
        "horizon_business_days": horizon,
        "price_origin_rupiah_per_kg": origin_price,
        "price_point_rupiah_per_kg": float(point),
        "interval_90_rupiah_per_kg": interval,
        "evaluation": evaluation,
        "warning": warning if horizon > 5 else None,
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
