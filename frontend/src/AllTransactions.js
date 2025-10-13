import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import './App.css';

function AllTransactions({ backendUrl }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchAllTransactions() {
      try {
        const res = await fetch(`${backendUrl}/transactions`);
        if (!res.ok) {
          throw new Error("Failed to fetch transactions");
        }
        const data = await res.json();
        setTransactions(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchAllTransactions();
  }, [backendUrl]);

  if (loading) return <div className="loading-text">Loading all transactions...</div>;
  if (error) return <div className="error-message">Error: {error}</div>;

  return (
    <div className="app-container">
      <h1>All Transactions</h1>
      <div className="card">
        {transactions.length === 0 ? (
          <p>No transactions found.</p>
        ) : (
          <table className="transaction-table">
            <thead>
              <tr>
                <th>DB ID</th>
                <th>Account ID</th>
                <th>Transaction ID</th>
                <th>Amount</th>
                <th>Type</th>
                <th>Fraud Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.transaction_id}>
                  <td>{tx.id}</td>
                  {/* ✅ Correctly access the nested account ID */}
                  <td>{tx.account.account_id}</td>
                  <td>{tx.transaction_id}</td>
                  <td>${tx.transaction_amount.toFixed(2)}</td>
                  <td>{tx.transaction_type}</td>
                  <td>
                    <span className={tx.fraud_status === 'Fraudulent' ? 'fraudulent-text' : 'non-fraudulent-text'}>
                      {tx.fraud_status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="small-btn edit-btn"
                      onClick={() => navigate(`/transactions/${tx.transaction_id}`)}
                    >
                      View / Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default AllTransactions;