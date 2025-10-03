# api/main.py
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from typing import Literal
from model.predict import predict_transaction
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Fraud Detection API", version="1.0")

# Allow local frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For production, restrict origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TransactionIn(BaseModel):
    transaction_amount: float = Field(..., gt=0)
    transaction_type: Literal["purchase", "transfer", "withdrawal"]
    account_age_days: int = Field(..., ge=0)
    location: str
    device_type: Literal["mobile", "desktop", "tablet"]
    is_international: int = Field(..., ge=0, le=1)
    time_of_day: Literal["morning", "afternoon", "evening", "night"]

class PredictionOut(BaseModel):
    label: int
    probability: float

@app.get("/")
def root():
    return {"message": "Fraud Detection API is running. POST to /predict"}

@app.post("/predict", response_model=PredictionOut)
def predict(tx: TransactionIn):
    try:
        result = predict_transaction(tx.dict())
        return PredictionOut(label=result["label"], probability=result["probability"])
    except FileNotFoundError as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
