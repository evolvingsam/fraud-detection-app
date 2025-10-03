# model/train_model.py
"""
Generate synthetic transaction data, train a RandomForest model inside a pipeline
(includes preprocessing), evaluate, and save the pipeline to disk.
"""

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, roc_auc_score
import joblib
import os

RANDOM_STATE = 42
MODEL_PATH = "model/pipeline.joblib"

def generate_synthetic_data(n_samples=20000, random_state=RANDOM_STATE):
    rng = np.random.RandomState(random_state)
    # Numeric features
    transaction_amount = np.clip(rng.exponential(scale=100.0, size=n_samples), 0.01, 10000)
    account_age_days = rng.randint(1, 3650, size=n_samples)  # up to 10 years

    # Categorical features
    transaction_types = ["purchase", "transfer", "withdrawal"]
    transaction_type = rng.choice(transaction_types, size=n_samples, p=[0.7, 0.2, 0.1])

    locations = ["US", "NG", "GB", "IN", "CN", "Other"]
    location = rng.choice(locations, size=n_samples, p=[0.4, 0.15, 0.1, 0.15, 0.05, 0.15])

    device_types = ["mobile", "desktop", "tablet"]
    device_type = rng.choice(device_types, size=n_samples, p=[0.6, 0.35, 0.05])

    is_international = rng.binomial(1, p=0.12, size=n_samples)

    times_of_day = ["morning", "afternoon", "evening", "night"]
    time_of_day = rng.choice(times_of_day, size=n_samples, p=[0.3, 0.35, 0.25, 0.1])

    # Create a fraud label with some heuristics (not perfect — just for testing)
    # Start with small base fraud probability
    prob = np.full(n_samples, 0.01)

    # large amounts slightly increase fraud probability
    prob += (transaction_amount > 1000) * 0.10
    # transfers are riskier
    prob += (transaction_type == "transfer") * 0.05
    # international transactions risk
    prob += (is_international == 1) * 0.15
    # night transactions on new accounts
    prob += ((time_of_day == "night") & (account_age_days < 30)) * 0.08
    # suspicious locations
    prob += np.isin(location, ["CN", "Other"]) * 0.04
    # device mismatch: mobile has slightly lower risk here
    prob += (device_type == "desktop") * 0.01

    # Cap probabilities to < 0.9
    prob = np.clip(prob, 0.001, 0.9)
    labels = (rng.rand(n_samples) < prob).astype(int)

    df = pd.DataFrame({
        "transaction_amount": transaction_amount,
        "transaction_type": transaction_type,
        "account_age_days": account_age_days,
        "location": location,
        "device_type": device_type,
        "is_international": is_international,
        "time_of_day": time_of_day,
        "label": labels
    })
    return df

def train_and_save(n_samples=20000):
    df = generate_synthetic_data(n_samples=n_samples)
    X = df.drop(columns=["label"])
    y = df["label"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=RANDOM_STATE
    )

    numeric_features = ["transaction_amount", "account_age_days", "is_international"]
    categorical_features = ["transaction_type", "location", "device_type", "time_of_day"]

    numeric_transformer = Pipeline([
        ("scaler", StandardScaler())
    ])

    categorical_transformer = Pipeline([
        ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False))
    ])

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", numeric_transformer, numeric_features),
            ("cat", categorical_transformer, categorical_features),
        ]
    )

    clf = Pipeline(steps=[
        ("preprocessor", preprocessor),
        ("classifier", RandomForestClassifier(n_estimators=200, random_state=RANDOM_STATE, n_jobs=-1))
    ])

    print("Training model...")
    clf.fit(X_train, y_train)

    # Evaluate
    y_pred = clf.predict(X_test)
    y_proba = clf.predict_proba(X_test)[:, 1]
    print("\n=== Classification report ===")
    print(classification_report(y_test, y_pred, digits=4))
    try:
        auc = roc_auc_score(y_test, y_proba)
        print(f"ROC AUC: {auc:.4f}")
    except Exception:
        pass

    # Save pipeline (preprocessor + model)
    os.makedirs("model", exist_ok=True)
    joblib.dump(clf, MODEL_PATH)
    print(f"Saved pipeline to {MODEL_PATH}")

if __name__ == "__main__":
    train_and_save()
