import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './App.css';

function UserList({ backendUrl }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchUsers() {
      try {
        const response = await fetch(`${backendUrl}/users/`);
        if (!response.ok) {
          throw new Error('Failed to fetch users');
        }
        const data = await response.json();
        setUsers(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchUsers();
  }, [backendUrl]);

  if (loading) return <div className="loading-text">Loading users...</div>;
  if (error) return <div className="error-message">Error: {error}</div>;

  return (
    <div className="app-container">
      <h1>User Management</h1>
      
      {/* Add a button to navigate to the create user page */}
      <div className="form-actions" style={{ marginBottom: '2rem' }}>
          <button
            onClick={() => navigate('/users/create')}
            className="btn primary"
          >
            + Create New User
          </button>
      </div>

      <div className="card">
        <h2>All Users</h2>
        {users.length === 0 ? (
          <p>No users found. Create one to get started.</p>
        ) : (
          <table className="transaction-table">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Username</th>
                <th>Email</th>
                <th>No. of Accounts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.username}</td>
                  <td>{user.email}</td>
                  <td>{user.accounts.length}</td>
                  <td>
                    <button
                      className="small-btn edit-btn"
                      onClick={() => navigate(`/users/${user.id}`)}
                    >
                      View Details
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

export default UserList;