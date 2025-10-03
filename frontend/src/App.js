import React, { useState } from "react";

const defaultForm = {
  transaction_amount: "",
  transaction_type: "purchase",
  account_age_days: "",
  location: "US",
  device_type: "mobile",
  is_international: 0,
  time_of_day: "morning",
};

function App() {
  const [form, setForm] = useState(defaultForm);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // CRA uses REACT_APP_* env vars
  const backendUrl = process.env.REACT_APP_API_URL || "http://localhost:8000";

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!form.transaction_amount || !form.account_age_days) {
      setError("Please provide numeric transaction amount and account age.");
      return;
    }

    const payload = {
      transaction_amount: Number(form.transaction_amount),
      transaction_type: form.transaction_type,
      account_age_days: Number(form.account_age_days),
      location: form.location,
      device_type: form.device_type,
      is_international: Number(form.is_international),
      time_of_day: form.time_of_day,
    };

    setLoading(true);
    try {
      const resp = await fetch(`${backendUrl}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(txt || `HTTP ${resp.status}`);
      }
      const data = await resp.json();
      setResult(data);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 680, margin: "40px auto", fontFamily: "system-ui, sans-serif" }}>
      <h1>Fraud Detection — Demo</h1>
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <label>
          Transaction amount
          <input name="transaction_amount" type="number" step="0.01"
                 value={form.transaction_amount} onChange={handleChange} required />
        </label>

        <label>
          Transaction type
          <select name="transaction_type" value={form.transaction_type} onChange={handleChange}>
            <option value="purchase">Purchase</option>
            <option value="transfer">Transfer</option>
            <option value="withdrawal">Withdrawal</option>
          </select>
        </label>

        <label>
          Account age (days)
          <input name="account_age_days" type="number" value={form.account_age_days} onChange={handleChange} required />
        </label>

        <label>
          Location
          <select name="location" value={form.location} onChange={handleChange}>
            <option value="US">US</option>
            <option value="NG">NG</option>
            <option value="GB">GB</option>
            <option value="IN">IN</option>
            <option value="CN">CN</option>
            <option value="Other">Other</option>
          </select>
        </label>

        <label>
          Device type
          <select name="device_type" value={form.device_type} onChange={handleChange}>
            <option value="mobile">Mobile</option>
            <option value="desktop">Desktop</option>
            <option value="tablet">Tablet</option>
          </select>
        </label>

        <label>
          International?
          <select name="is_international" value={form.is_international} onChange={handleChange}>
            <option value={0}>No</option>
            <option value={1}>Yes</option>
          </select>
        </label>

        <label>
          Time of day
          <select name="time_of_day" value={form.time_of_day} onChange={handleChange}>
            <option value="morning">Morning</option>
            <option value="afternoon">Afternoon</option>
            <option value="evening">Evening</option>
            <option value="night">Night</option>
          </select>
        </label>

        <div>
          <button type="submit" disabled={loading}>
            {loading ? "Checking..." : "Check Transaction"}
          </button>
        </div>
      </form>

      {error && <div style={{ marginTop: 16, color: "crimson" }}><strong>Error: </strong>{error}</div>}

      {result && (
        <div style={{ marginTop: 16, padding: 12, border: "1px solid #ddd", borderRadius: 8 }}>
          <h3>Result</h3>
          <p><strong>Prediction:</strong> {result.label === 1 ? <span style={{color:'crimson'}}>Fraudulent</span> : <span style={{color:'green'}}>Not Fraudulent</span>}</p>
          <p><strong>Probability:</strong> {(result.probability * 100).toFixed(2)}%</p>
        </div>
      )}
    </div>
  );
}

export default App;
