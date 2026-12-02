"""Static interface for reusable notebook definitions in _shared_helpers.ipynb."""
from pathlib import Path
from typing import Callable

import numpy as np
import pandas as pd

ROOT: Path
DATA: Path
FC_DIR: Path
EXP_DIR: Path
COMMODITIES: dict[str, str]
FORECAST_START: str
CALIB_END: str
TEST_START: str
REFIT_EVERY: int
ALPHA: float
RAMADAN: list[tuple[str, str]]
EVENTS: dict[str, tuple[str, str]]
METHODS: dict[str, Callable[..., tuple[np.ndarray, np.ndarray]]]
N_LAGS: int

def load_series(commodity_id: str) -> pd.DataFrame: ...
def calendar_features(index: object) -> pd.DataFrame: ...
def event_mask(index: object) -> dict[str, np.ndarray]: ...
def refit_points(index: pd.Index) -> list[int]: ...
def ml_features(price_series: pd.DataFrame) -> pd.DataFrame: ...
def forecast_naive(price_series: pd.DataFrame) -> pd.DataFrame: ...
def forecast_with_lightgbm_bagging(price_series: pd.DataFrame, n_members: int = ..., pool_size: int = ..., random_seed: int = ...) -> pd.DataFrame: ...
def enbpi(resid: np.ndarray, valid: np.ndarray, alpha: float, dates: object, loo: pd.DataFrame, pool_size: int = ..., delay: int = ...) -> tuple[np.ndarray, np.ndarray]: ...
