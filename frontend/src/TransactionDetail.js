import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import "./App.css";

function TransactionDetail({ backendUrl }) {
  const { transactionId } = useParams();
  const navigate = useNavigate();

  const [transaction, setTransaction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [error, setError] = useState(null);

  const [updatedFraudStatus, setUpdatedFraudStatus] = useState("");
  const [updatedProbability, setUpdatedProbability] = useState("");

  useEffect(() => {
    async function fetchTransaction() {
      try {
        const resp = await fetch(`${backendUrl}/transactions/${transactionId}`);
        if (!resp.ok) throw new Error(`Failed to fetch transaction`);
        const data = await resp.json();
        setTransaction(data);
        setUpdatedFraudStatus(data.fraud_status);
        setUpdatedProbability(data.prediction_probability);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchTransaction();
  }, [transactionId, backendUrl]);

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this transaction?")) return;
    try {
      await fetch(`${backendUrl}/transactions/${transactionId}`, { method: "DELETE" });
      navigate("/transactions");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSave() {
    try {
      const resp = await fetch(`${backendUrl}/transactions/${transactionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fraud_status: updatedFraudStatus,
          prediction_probability: parseFloat(updatedProbability),
        }),
      });
      if (!resp.ok) throw new Error("Failed to update transaction");
      const updated = await resp.json();
      setTransaction(updated);
      setEditMode(false);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="loading-text">Loading transaction...</div>;
  if (error) return <div className="error-message">Error: {error}</div>;
  if (!transaction) return <div className="error-message">Transaction not found.</div>;

  // Create a flattened object for easier display
  const displayTransaction = {
    "DB ID": transaction.id,
    "Public Account ID": transaction.account.account_id, // ✅ Correctly access nested data
    "Transaction ID": transaction.transaction_id,
    "Amount": `$${transaction.transaction_amount.toFixed(2)}`,
    "Type": transaction.transaction_type,
    "Fraud Status": transaction.fraud_status,
    "Prediction Probability": `${(transaction.prediction_probability * 100).toFixed(2)}%`,
    "Transaction Time": new Date(transaction.transaction_time).toLocaleString(),
  };

  return (
    <div className="detail-container">
      <div className="detail-card">
        <h2>Transaction Details</h2>
        {Object.entries(displayTransaction).map(([key, value]) => (
          <p key={key}>
            <strong>{key}:</strong>
            <span>{String(value)}</span>
          </p>
        ))}

        {editMode ? (
          <div className="edit-section">
            <label>
              Fraud Status:
              <select
                className="select"
                value={updatedFraudStatus}
                onChange={(e) => setUpdatedFraudStatus(e.target.value)}
              >
                <option value="Fraudulent">Fraudulent</option>
                <option value="Not Fraudulent">Not Fraudulent</option>
              </select>
            </label>
            <label>
              Prediction Probability:
              <input
                type="number" step="0.01" min="0" max="1"
                className="input"
                value={updatedProbability}
                onChange={(e) => setUpdatedProbability(e.target.value)}
              />
            </label>
          </div>
        ) : null}

        <div className="detail-buttons">
          {editMode ? (
            <>
              <button className="btn save" onClick={handleSave}>Save Changes</button>
              <button className="btn secondary" onClick={() => setEditMode(false)}>Cancel</button>
            </>
          ) : (
            <>
              <button className="btn primary" onClick={() => setEditMode(true)}>Edit</button>
              <button className="btn delete" onClick={handleDelete}>Delete Transaction</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default TransactionDetail;