# model/predict.py
import joblib
import os
import numpy as np

MODEL_PATH = "model/pipeline.joblib"

_pipeline = None

def _load_pipeline():
    global _pipeline
    if _pipeline is None:
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(f"Model not found at {MODEL_PATH}. Run train_model.py first.")
        _pipeline = joblib.load(MODEL_PATH)
    return _pipeline

def predict_transaction(tx_dict):
    """
    tx_dict keys expected:
    - transaction_amount (float)
    - transaction_type (str): purchase|transfer|withdrawal
    - account_age_days (int)
    - location (str)
    - device_type (str)
    - is_international (0 or 1)
    - time_of_day (str): morning|afternoon|evening|night

    Returns: dict: {"label": 0/1, "probability": float}
    """
    pipeline = _load_pipeline()
    # Ensure same column order as training
    features = ["transaction_amount", "transaction_type", "account_age_days",
                "location", "device_type", "is_international", "time_of_day"]

    # Build single-row DataFrame
    import pandas as pd
    row = {k: tx_dict.get(k) for k in features}
    df = pd.DataFrame([row])

    proba = pipeline.predict_proba(df)[0, 1]
    label = int(proba >= 0.5)  # threshold can be tuned
    return {"label": label, "probability": float(proba)}
