"""Compatibility exports for research notebooks.

The inference implementation is maintained in ``backend.food_price_service``.
"""
from backend.food_price_service import PredictionError, load_artifact, predict

__all__ = ["PredictionError", "load_artifact", "predict"]
