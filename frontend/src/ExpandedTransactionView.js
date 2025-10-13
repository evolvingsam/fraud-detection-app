import React from 'react';
import './App.css';

// This component only displays data, it doesn't use any router hooks.
function ExpandedTransactionView({ transaction }) {
  if (!transaction) {
    return null;
  }

  return (
    <div className="detail-card expanded-view">
      <h4>Full Details</h4>
      {Object.entries(transaction).map(([key, value]) => (
        <p key={key}>
          <strong>{key.replace(/_/g, ' ')}:</strong> {String(value)}
        </p>
      ))}
    </div>
  );
}

export default ExpandedTransactionView;