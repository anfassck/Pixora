import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const RightSidebar = () => {
  const { currentUser } = useAuth();
  const [suggestions, setSuggestions] = useState([]);
  const [followStates, setFollowStates] = useState({});
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      axios.get('/api/users/suggestions/list')
        .then(res => setSuggestions(res.data))
        .catch(err => console.error(err));
    }
  }, [currentUser]);

  const handleFollow = async (userId) => {
    try {
      const res = await axios.put(`/api/users/${userId}/follow`, {}, { withCredentials: true });
      setFollowStates(prev => ({ ...prev, [userId]: res.data.isFollowing }));
    } catch (err) { console.error(err); }
  };

  if (!currentUser) return null;

  return (
    <aside className="right-sidebar">
      {/* Current user row */}
      <div className="rs-header">
        <Link to={`/profile/${currentUser._id}`} className="rs-avatar-link">
          {currentUser.avatar
            ? <img src={currentUser.avatar} alt="avatar" className="rs-avatar" />
            : <div className="default-avatar" style={{ width: 44, height: 44, fontSize: 16 }}>
                {currentUser.username?.[0]?.toUpperCase() ?? '?'}
              </div>}
        </Link>
        <div className="rs-header-info">
          <Link to={`/profile/${currentUser._id}`} className="username">{currentUser.username}</Link>
          <div className="fullname">{currentUser.fullName}</div>
        </div>
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <>
          <div className="suggestions-title">Registered Users</div>

          {suggestions.map(user => {
            const isFollowing = followStates[user._id] ?? false;
            return (
              <div key={user._id} className="suggestion-item">
                <Link to={`/profile/${user._id}`} className="rs-avatar-link">
                  {user.avatar
                    ? <img src={user.avatar} alt={user.username} className="rs-sugg-avatar" />
                    : <div className="default-avatar" style={{ width: 34, height: 34, fontSize: 13 }}>
                        {user.username?.[0]?.toUpperCase() ?? '?'}
                      </div>}
                </Link>
                <div className="suggestion-info">
                  <Link to={`/profile/${user._id}`} className="username">{user.username}</Link>
                </div>
                <button
                  className={`rs-follow-btn ${isFollowing ? 'rs-follow-btn--following' : ''}`}
                  onClick={() => handleFollow(user._id)}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              </div>
            );
          })}
        </>
      )}

      <div className="rs-footer">
        About · Help · Privacy · Terms<br />
        © 2025 Pixora
      </div>
    </aside>
  );
};

export default RightSidebar;
