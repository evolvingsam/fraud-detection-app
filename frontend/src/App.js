import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import TransactionList from "./TransactionList";
import TransactionDetail from "./TransactionDetail";
import AllTransactions from "./AllTransactions";
import UserList from "./UserList";
import UserDetail from "./UserDetail";
import CreateUser from "./CreateUser";
import "./App.css";

function Home({ backendUrl }) {
  // ✅ CORRECTED THIS LINE: Replaced the placeholder comment with the actual state object.
  const [form, setForm] = useState({
    account_id: "",
    transaction_amount: "",
    transaction_type: "purchase",
    account_age_days: "",
    location: "US",
    device_type: "mobile",
    is_international: 0,
    time_of_day: "morning",
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [accountIdToDisplay, setAccountIdToDisplay] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!form.account_id || !form.transaction_amount || !form.account_age_days) {
      setError("Please fill out all required fields.");
      return;
    }

    const payload = {
      ...form,
      transaction_amount: Number(form.transaction_amount),
      account_age_days: Number(form.account_age_days),
      is_international: Number(form.is_international),
    };

    setLoading(true);
    try {
      const resp = await fetch(`${backendUrl}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error(await resp.text());
      const data = await resp.json();
      setResult(data);
      setAccountIdToDisplay(data.account.account_id);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-container">
      <h1>Fraud Detection</h1>
      <div className="card">
        <h2>New Transaction</h2>
        <form onSubmit={handleSubmit} className="prediction-form">
           <label className="form-label">
            Account ID <input name="account_id" type="text" value={form.account_id} onChange={handleChange} required className="input" />
          </label>
          <label className="form-label">
            Transaction amount <input name="transaction_amount" type="number" step="0.01" value={form.transaction_amount} onChange={handleChange} required className="input" />
          </label>
          <label className="form-label">
            Transaction type
            <select name="transaction_type" value={form.transaction_type} onChange={handleChange} className="select">
              <option value="purchase">Purchase</option> <option value="transfer">Transfer</option> <option value="withdrawal">Withdrawal</option>
            </select>
          </label>
          <label className="form-label">
            Account age (days) <input name="account_age_days" type="number" value={form.account_age_days} onChange={handleChange} required className="input" />
          </label>
          <label className="form-label">
            Location
            <select name="location" value={form.location} onChange={handleChange} className="select">
              <option value="US">US</option><option value="NG">NG</option><option value="GB">GB</option><option value="IN">IN</option><option value="CN">CN</option><option value="Other">Other</option>
            </select>
          </label>
          <label className="form-label">
            Device type
            <select name="device_type" value={form.device_type} onChange={handleChange} className="select">
              <option value="mobile">Mobile</option><option value="desktop">Desktop</option><option value="tablet">Tablet</option>
            </select>
          </label>
          <label className="form-label">
            International?
            <select name="is_international" value={form.is_international} onChange={handleChange} className="select">
              <option value={0}>No</option><option value={1}>Yes</option>
            </select>
          </label>
          <label className="form-label">
            Time of day
            <select name="time_of_day" value={form.time_of_day} onChange={handleChange} className="select">
              <option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option><option value="night">Night</option>
            </select>
          </label>
          <div className="form-actions">
            <button type="submit" className="btn primary" disabled={loading}> {loading ? "Checking..." : "Check Transaction"} </button>
          </div>
        </form>
      </div>

      {error && <div className="error-message"><strong>Error: </strong>{error}</div>}

      {result && (
        <div className="result-card">
          <h3>Prediction Result</h3>
          <p> <strong>Fraud Status:</strong>{" "} <span className={result.fraud_status === "Fraudulent" ? "fraudulent-text" : "non-fraudulent-text"}> {result.fraud_status} </span> </p>
          <p><strong>Probability:</strong> {(result.prediction_probability * 100).toFixed(2)}%</p>
          <p><strong>Transaction Time:</strong> {new Date(result.transaction_time).toLocaleString()}</p>
        </div>
      )}

      {accountIdToDisplay && <TransactionList accountId={accountIdToDisplay} backendUrl={backendUrl} />}
    </div>
  );
}

function App() {
  const backendUrl = process.env.REACT_App_API_URL || "http://localhost:8000";

  return (
    <Router>
      <nav className="navbar">
        <Link to="/" className="nav-link">Home</Link>
        <Link to="/transactions" className="nav-link">All Transactions</Link>
        <Link to="/users" className="nav-link">Users</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home backendUrl={backendUrl} />} />
        <Route path="/transactions" element={<AllTransactions backendUrl={backendUrl} />} />
        <Route path="/transactions/:transactionId" element={<TransactionDetail backendUrl={backendUrl} />} />
        <Route path="/users" element={<UserList backendUrl={backendUrl} />} />
        <Route path="/users/:userId" element={<UserDetail backendUrl={backendUrl} />} />
        <Route path="/users/create" element={<CreateUser backendUrl={backendUrl} />} />
      </Routes>
    </Router>
  );
}

export default App;