import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './FollowersModal.css';
import { X, User, Users } from 'lucide-react';

/**
 * FollowersModal – shows the profile of a user together with their followers and following lists.
 * Props:
 *   isOpen   – boolean to control visibility (parent should conditionally render)
 *   onClose  – callback to close the modal
 *   userId   – id of the user whose data should be displayed (profile, followers, following)
 *   initialTab – optional, 'followers' or 'following' to pre‑select a tab
 */
const FollowersModal = ({ isOpen, onClose, userId, initialTab = 'followers' }) => {
  const [user, setUser] = useState(null);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`/api/users/id/${userId}`);
        const data = res.data;
        setUser(data);
        setFollowers(data.followers || []);
        setFollowing(data.following || []);
      } catch (err) {
        console.error('Failed to load user data for FollowersModal', err);
      }
    };
    if (userId) fetchData();
  }, [userId]);

  const renderList = list =>
    list.map(u => (
      <div key={u._id} className="fm-list-item">
        <div className="fm-avatar">
          {u.avatar ? (
            <img src={u.avatar} alt="avatar" />
          ) : (
            <div className="fm-avatar-default">{u.username?.[0]?.toUpperCase()}</div>
          )}
        </div>
        <div className="fm-info">
          <div className="fm-username">{u.username}</div>
          <div className="fm-fullname">{u.fullName || ''}</div>
        </div>
      </div>
    ));

  if (!isOpen) return null;

  return (
    <div className="fm-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="fm-modal">
        <button className="fm-close" onClick={onClose}>
          <X size={20} />
        </button>
        {user && (
          <div className="fm-profile-header">
            <div className="fm-profile-avatar">
              {user.avatar ? (
                <img src={user.avatar} alt="avatar" />
              ) : (
                <div className="fm-avatar-default fm-avatar-default--lg">{user.username?.[0]?.toUpperCase()}</div>
              )}
            </div>
            <div className="fm-profile-info">
              <div className="fm-profile-username">{user.username}</div>
              <div className="fm-profile-fullname">{user.fullName}</div>
            </div>
          </div>
        )}
        <div className="fm-tabs">
          <button
            className={"fm-tab " + (activeTab === 'followers' ? 'active' : '')}
            onClick={() => setActiveTab('followers')}
          >
            <Users size={16} /> Followers ({followers.length})
          </button>
          <button
            className={"fm-tab " + (activeTab === 'following' ? 'active' : '')}
            onClick={() => setActiveTab('following')}
          >
            <User size={16} /> Following ({following.length})
          </button>
        </div>
        <div className="fm-list">
          {activeTab === 'followers' ? renderList(followers) : renderList(following)}
        </div>
      </div>
    </div>
  );
};

export default FollowersModal;
