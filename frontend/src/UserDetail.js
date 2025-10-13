import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import './App.css';

function UserDetail({ backendUrl }) {
  const { userId } = useParams(); // Get the user ID from the URL
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newAccountId, setNewAccountId] = useState('');

  // Use useCallback to memoize the fetch function
  const fetchUser = useCallback(async () => {
    try {
      setError(null);
      setLoading(true);
      const response = await fetch(`${backendUrl}/users/${userId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch user details');
      }
      const data = await response.json();
      setUser(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, userId]);

  // Fetch the user data when the component mounts
  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Handle the creation of a new account for the user
  async function handleCreateAccount(e) {
    e.preventDefault();
    if (!newAccountId) {
      setError('Please provide a new Account ID.');
      return;
    }

    try {
      const response = await fetch(`${backendUrl}/users/${userId}/accounts/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account_id: newAccountId }),
      });

      if (!response.ok) {
        throw new Error('Failed to create account');
      }
      
      setNewAccountId(''); // Clear the input field
      fetchUser(); // Re-fetch user data to show the new account
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <div className="loading-text">Loading user details...</div>;
  if (error) return <div className="error-message">Error: {error}</div>;
  if (!user) return null;

  return (
    <div className="app-container">
      <h1>User Details</h1>
      
      <div className="card">
        <h2>{user.username}</h2>
        <p><strong>User ID:</strong> {user.id}</p>
        <p><strong>Email:</strong> {user.email}</p>
      </div>

      <div className="card">
        <h2>Accounts</h2>
        {user.accounts.length === 0 ? (
          <p>This user has no accounts.</p>
        ) : (
          <table className="transaction-table">
            <thead>
              <tr>
                <th>Account ID (DB)</th>
                <th>Public Account ID</th>
              </tr>
            </thead>
            <tbody>
              {user.accounts.map((account) => (
                <tr key={account.id}>
                  <td>{account.id}</td>
                  <td>{account.account_id}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Form to create a new account */}
        <form onSubmit={handleCreateAccount} className="prediction-form" style={{marginTop: '2rem'}}>
            <h3>Create New Account</h3>
            <label className="form-label">
                New Public Account ID
                <input
                    name="new_account_id"
                    type="text"
                    value={newAccountId}
                    onChange={(e) => setNewAccountId(e.target.value)}
                    placeholder="e.g., ACC9001"
                    required
                    className="input"
                />
            </label>
            <div className="form-actions">
                <button type="submit" className="btn primary">
                    Create Account
                </button>
            </div>
        </form>
      </div>
    </div>
  );
}

export default UserDetail;