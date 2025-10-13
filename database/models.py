# database/models.py
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .db import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)

    # This creates a 'virtual' field to access all accounts owned by this user.
    accounts = relationship("Account", back_populates="owner")

class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(String, unique=True, index=True) # e.g., "ACC1001"
    
    # This column links this account to a user's id.
    user_id = Column(Integer, ForeignKey("users.id"))

    # This creates virtual fields to access the user who owns this account
    # and all transactions for this account.
    owner = relationship("User", back_populates="accounts")
    transactions = relationship("Transaction", back_populates="account")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    
    # This column now links a transaction to an account's primary key (id).
    account_id = Column(Integer, ForeignKey("accounts.id"))
    
    # This creates a virtual field to access the account this transaction belongs to.
    account = relationship("Account", back_populates="transactions")

    # --- All other columns remain the same ---
    transaction_id = Column(String, unique=True, index=True)
    transaction_amount = Column(Float)
    transaction_type = Column(String)
    account_age_days = Column(Integer)
    location = Column(String)
    device_type = Column(String)
    is_international = Column(Boolean)
    time_of_day = Column(String)
    fraud_status = Column(String, default="Unknown")
    prediction_probability = Column(Float, default=0.0)
    transaction_time = Column(DateTime(timezone=True), server_default=func.now())