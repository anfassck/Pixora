import React, { useState, useRef, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import './SearchModal.css';

/* ── Full-screen Search Modal ─────────────────
   Triggered by clicking Search in sidebar.
   Real-time user search from /api/users/search/query
──────────────────────────────────────────────── */
const SearchModal = ({ onClose }) => {
  const [query, setQuery]     = useState('');
  const [results, setResults] = useState([]);
  const [recent, setRecent]   = useState(() => {
    try { return JSON.parse(localStorage.getItem('pixora_recent_searches') || '[]'); } catch { return []; }
  });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef();
  const debounceRef = useRef();

  useEffect(() => { inputRef.current?.focus(); }, []);

  const search = useCallback(async (q) => {
    if (!q.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    try {
      const res = await axios.get(`/api/users/search/query?q=${encodeURIComponent(q)}`);
      setResults(res.data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 280);
  };

  const saveRecent = (user) => {
    const updated = [user, ...recent.filter(u => u._id !== user._id)].slice(0, 8);
    setRecent(updated);
    localStorage.setItem('pixora_recent_searches', JSON.stringify(updated));
  };

  const removeRecent = (userId, e) => {
    e.preventDefault(); e.stopPropagation();
    const updated = recent.filter(u => u._id !== userId);
    setRecent(updated);
    localStorage.setItem('pixora_recent_searches', JSON.stringify(updated));
  };

  const clearAll = () => {
    setRecent([]);
    localStorage.removeItem('pixora_recent_searches');
  };

  const displayList = query.trim() ? results : recent;
  const isEmpty     = displayList.length === 0;

  const UserRow = ({ user, isRecent = false }) => (
    <Link
      to={`/profile/${user._id}`}
      className="search-user-row"
      onClick={() => { saveRecent(user); onClose(); }}
    >
      <div className="search-user-avatar">
        {user.avatar
          ? <img src={user.avatar} alt={user.username} />
          : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 16 }}>
              {user.username?.[0]?.toUpperCase()}
            </div>}
      </div>
      <div className="search-user-info">
        <div className="search-user-name">
          {user.username}
          {user.isPrivate && <Lock size={11} style={{ marginLeft: 4, opacity: 0.6 }} />}
        </div>
        {user.fullName && <div className="search-user-sub">{user.fullName}</div>}
      </div>
      {isRecent && (
        <button className="search-remove-btn" onClick={e => removeRecent(user._id, e)} title="Remove">
          <X size={14} />
        </button>
      )}
    </Link>
  );

  return (
    <div className="search-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="search-panel">
        {/* Header */}
        <div className="search-header">
          <h3>Search</h3>
        </div>

        {/* Input */}
        <div className="search-input-wrap">
          <Search size={16} className="search-input-icon" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search users..."
            value={query}
            onChange={handleChange}
            className="search-input"
          />
          {query && (
            <button className="search-clear" onClick={() => { setQuery(''); setResults([]); inputRef.current?.focus(); }}>
              <X size={16} />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="search-body">
          {/* Recent header */}
          {!query && recent.length > 0 && (
            <div className="search-section-header">
              <span>Recent</span>
              <button className="search-clear-all" onClick={clearAll}>Clear all</button>
            </div>
          )}

          {/* Loading */}
          {loading && <div className="search-loading">Searching...</div>}

          {/* Empty state */}
          {!loading && isEmpty && query && (
            <div className="search-empty">
              <Search size={40} />
              <p>No results for "{query}"</p>
            </div>
          )}
          {!loading && isEmpty && !query && (
            <div className="search-empty">
              <Search size={40} />
              <p>No recent searches</p>
            </div>
          )}

          {/* Results or Recent */}
          {!loading && displayList.map(user => (
            <UserRow key={user._id} user={user} isRecent={!query.trim()} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default SearchModal;
