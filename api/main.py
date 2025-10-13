# api/main.py
from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel, Field
from typing import Literal, Optional, List
from fastapi.middleware.cors import CORSMiddleware
# Import 'joinedload' to enable eager loading
from sqlalchemy.orm import Session, joinedload
import uuid
import datetime

from model.predict import predict_transaction
from database import db, models

# Create all DB tables if they don't exist
models.Base.metadata.create_all(bind=db.engine)

app = FastAPI(title="Fraud Detection API", version="3.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Pydantic Schemas (Unchanged) ---
class AccountBase(BaseModel):
    account_id: str
class AccountCreate(AccountBase):
    pass
class Account(AccountBase):
    id: int
    user_id: int
    class Config:
        from_attributes = True
class UserBase(BaseModel):
    username: str
    email: str
class UserCreate(UserBase):
    pass
class User(UserBase):
    id: int
    accounts: List[Account] = []
    class Config:
        from_attributes = True
class TransactionIn(BaseModel):
    account_id: str
    transaction_amount: float = Field(..., gt=0)
    transaction_type: Literal["purchase", "transfer", "withdrawal"]
    account_age_days: int = Field(..., ge=0)
    location: str
    device_type: Literal["mobile", "desktop", "tablet"]
    is_international: int = Field(..., ge=0, le=1)
    time_of_day: Literal["morning", "afternoon", "evening", "night"]
class TransactionOut(BaseModel):
    id: int
    account: AccountBase
    transaction_id: str
    transaction_amount: float
    transaction_type: str
    fraud_status: str
    prediction_probability: float
    transaction_time: datetime.datetime
    class Config:
        from_attributes = True
class TransactionUpdate(BaseModel):
    fraud_status: Literal["Fraudulent", "Not Fraudulent"]
    prediction_probability: Optional[float] = None


# --- ROUTES ---

# --- User & Account CRUD Endpoints (Unchanged) ---
@app.post("/users/", response_model=User)
def create_user(user: UserCreate, database: Session = Depends(db.get_db)):
    db_user = database.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    new_user = models.User(username=user.username, email=user.email)
    database.add(new_user)
    database.commit()
    database.refresh(new_user)
    return new_user

@app.get("/users/", response_model=List[User])
def get_users(skip: int = 0, limit: int = 100, database: Session = Depends(db.get_db)):
    users = database.query(models.User).options(joinedload(models.User.accounts)).offset(skip).limit(limit).all()
    return users

@app.get("/users/{user_id}", response_model=User)
def get_user(user_id: int, database: Session = Depends(db.get_db)):
    db_user = database.query(models.User).options(joinedload(models.User.accounts)).filter(models.User.id == user_id).first()
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return db_user

@app.post("/users/{user_id}/accounts/", response_model=Account)
def create_account_for_user(user_id: int, account: AccountCreate, database: Session = Depends(db.get_db)):
    db_user = database.query(models.User).filter(models.User.id == user_id).first()
    if db_user is None:
        raise HTTPException(status_code=404, detail="User not found")
    new_account = models.Account(**account.model_dump(), user_id=user_id)
    database.add(new_account)
    database.commit()
    database.refresh(new_account)
    return new_account

@app.get("/accounts/", response_model=List[Account])
def get_accounts(skip: int = 0, limit: int = 100, database: Session = Depends(db.get_db)):
    accounts = database.query(models.Account).offset(skip).limit(limit).all()
    return accounts

# --- Transaction Endpoints ---
@app.get("/")
def root():
    return {"message": "Fraud Detection API is running"}

@app.post("/predict", response_model=TransactionOut)
def predict(tx: TransactionIn, database: Session = Depends(db.get_db)):
    db_account = database.query(models.Account).filter(models.Account.account_id == tx.account_id).first()
    if not db_account:
        raise HTTPException(status_code=404, detail=f"Account with ID '{tx.account_id}' not found.")
    try:
        result = predict_transaction(tx.dict())
        probability = result["probability"]
        fraud_status = "Fraudulent" if result["label"] == 1 else "Not Fraudulent"
        new_tx_data = tx.model_dump()
        del new_tx_data['account_id']
        new_tx = models.Transaction(
            **new_tx_data,
            account_id=db_account.id,
            transaction_id=str(uuid.uuid4()),
            fraud_status=fraud_status,
            prediction_probability=probability
        )
        database.add(new_tx)
        database.commit()
        database.refresh(new_tx)
        return new_tx
    except Exception as e:
        print(f"Error during prediction: {e}")
        raise HTTPException(status_code=400, detail="Error processing transaction.")

# ✅ THIS FUNCTION IS NOW FIXED
@app.get("/transactions", response_model=List[TransactionOut])
def get_transactions(account_id: Optional[str] = None, database: Session = Depends(db.get_db)):
    # Use .options(joinedload(...)) to eagerly load the related account
    query = database.query(models.Transaction).options(joinedload(models.Transaction.account))
    if account_id:
        query = query.join(models.Account).filter(models.Account.account_id == account_id)
    transactions = query.order_by(models.Transaction.transaction_time.desc()).all()
    return transactions

# Other transaction endpoints are unchanged and correct
@app.get("/transactions/{transaction_id}", response_model=TransactionOut)
def get_transaction_by_id(transaction_id: str, database: Session = Depends(db.get_db)):
    transaction = database.query(models.Transaction).options(joinedload(models.Transaction.account)).filter(models.Transaction.transaction_id == transaction_id).first()
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found.")
    return transaction

@app.put("/transactions/{transaction_id}", response_model=TransactionOut)
def update_transaction(transaction_id: str, update: TransactionUpdate, database: Session = Depends(db.get_db)):
    tx = database.query(models.Transaction).filter(models.Transaction.transaction_id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    tx.fraud_status = update.fraud_status
    if update.prediction_probability is not None:
        tx.prediction_probability = update.prediction_probability
    database.commit()
    database.refresh(tx)
    return tx

@app.delete("/transactions/{transaction_id}")
def delete_transaction(transaction_id: str, database: Session = Depends(db.get_db)):
    tx = database.query(models.Transaction).filter(models.Transaction.transaction_id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    database.delete(tx)
    database.commit()
    return {"message": f"Transaction {transaction_id} deleted successfully"}