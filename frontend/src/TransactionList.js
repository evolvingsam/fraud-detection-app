import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ExpandedTransactionView from "./ExpandedTransactionView";

// We now receive backendUrl as a prop, so we don't need the hardcoded constant.
export default function TransactionList({ accountId, backendUrl }) {
  const [transactions, setTransactions] = useState([]);
  const [expandedTxId, setExpandedTxId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (accountId && backendUrl) {
      fetch(`${backendUrl}/transactions?account_id=${accountId}`)
        .then((res) => {
          // Add this check to prevent the JSON parse error
          if (!res.ok) {
            throw new Error('Network response was not ok');
          }
          return res.json();
        })
        .then(setTransactions)
        .catch((err) => console.error("Error fetching transactions:", err));
    }
  }, [accountId, backendUrl]);

  async function handleDelete(transactionId) {
    const confirmDelete = window.confirm("Are you sure you want to delete this transaction?");
    if (!confirmDelete) return;

    try {
      const res = await fetch(`${backendUrl}/transactions/${transactionId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete transaction");

      setTransactions((prev) => prev.filter((t) => t.transaction_id !== transactionId));
    } catch (err) {
      alert("Error deleting transaction: " + err.message);
    }
  }

  // The rest of the component's return statement is unchanged
  return (
    <div className="card transaction-list-container">
      <h2>Recent Transactions for Account: {accountId}</h2>
      {transactions.length === 0 ? (
        <p>No transactions found for this account.</p>
      ) : (
        <table className="transaction-table">
          <thead>
            <tr>
              <th>DB ID</th>
              <th>Transaction ID</th>
              <th>Amount</th>
              <th>Type</th>
              <th>Fraud Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => (
              <React.Fragment key={tx.transaction_id}>
                <tr>
                  <td>{tx.id}</td>
                  <td>{tx.transaction_id}</td>
                  <td>${tx.transaction_amount.toFixed(2)}</td>
                  <td>{tx.transaction_type}</td>
                  <td>
                    <span className={tx.fraud_status === 'Fraudulent' ? 'fraudulent-text' : 'non-fraudulent-text'}>
                      {tx.fraud_status}
                    </span>
                  </td>
                  <td>
                    <button className="small-btn" onClick={() => setExpandedTxId(expandedTxId === tx.transaction_id ? null : tx.transaction_id)}>
                      {expandedTxId === tx.transaction_id ? "Hide" : "View"}
                    </button>
                    <button className="small-btn edit-btn" onClick={() => navigate(`/transactions/${tx.transaction_id}`)}>
                      Edit
                    </button>
                    <button className="small-btn delete-btn" onClick={() => handleDelete(tx.transaction_id)}>
                      Delete
                    </button>
                  </td>
                </tr>
                {expandedTxId === tx.transaction_id && (
                  <tr>
                    <td colSpan="6" className="expanded-row">
                      <ExpandedTransactionView transaction={tx} />
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}