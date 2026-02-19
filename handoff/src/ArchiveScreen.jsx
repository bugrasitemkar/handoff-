import React, { useState } from 'react';

const CLEAR_LABELS = ['clear', 'sure?', 'really sure?'];

export default function ArchiveScreen({ entries, onBack, onClear }) {
  const [clearStep, setClearStep] = useState(0);

  const eveningEntries = entries
    .filter((e) => e.type === 'evening')
    .reverse();

  const formatDate = (ts) => {
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const handleClear = () => {
    if (clearStep < CLEAR_LABELS.length - 1) {
      setClearStep(clearStep + 1);
    } else {
      onClear();
    }
  };

  return (
    <div className="screen archive">
      <div className="archive-header">
        <button className="archive-link" onClick={onBack}>back</button>
        {eveningEntries.length > 0 && (
          <button className="archive-clear-btn" onClick={handleClear}>
            {CLEAR_LABELS[clearStep]}
          </button>
        )}
      </div>
      <div className="archive-list">
        {eveningEntries.map((entry, i) => (
          <div key={i} className="archive-entry">
            <p className="archive-date">{formatDate(entry.timestamp)}</p>
            <p className="archive-content">{entry.content}</p>
          </div>
        ))}
        {eveningEntries.length === 0 && (
          <p className="archive-empty">Nothing here yet.</p>
        )}
      </div>
    </div>
  );
}
