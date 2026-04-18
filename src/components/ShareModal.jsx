import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Search, Check } from 'lucide-react';
import './ShareModal.css';

const ShareModal = ({ item, type, onClose }) => {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setLoading(true);
    axios.get('/api/users/all')
      .then(res => setUsers(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    u.fullName?.toLowerCase().includes(search.toLowerCase())
  );

  const toggleUser = (userId) => {
    setSelectedUsers(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  const handleShare = async () => {
    if (selectedUsers.length === 0 || sending) return;
    setSending(true);
    try {
      const shareText = type === 'reel' 
        ? `Check out this reel!` 
        : `Check out this post!`;
      
      const mediaUrl = item.videoUrl || item.imageUrl;

      await Promise.all(selectedUsers.map(userId => 
        axios.post(`/api/messages/${userId}`, {
          text: shareText,
          mediaUrl: mediaUrl,
          mediaType: type // 'reel', 'video', or 'image'
        })
      ));
      
      onClose();
    } catch (err) {
      console.error('Share failed', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="share-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="share-modal">
        <div className="share-header">
          <button className="share-close" onClick={onClose}><X size={24} /></button>
          <h3>Share</h3>
          <button className="share-send-btn" onClick={handleShare} disabled={selectedUsers.length === 0 || sending}>
            {sending ? 'Sending...' : 'Send'}
          </button>
        </div>

        <div className="share-search">
          <Search size={18} color="var(--text-muted)" />
          <input 
            type="text" 
            placeholder="Search users..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="share-user-list">
          {loading ? (
            <div className="share-loading">Loading users...</div>
          ) : filteredUsers.map(user => (
            <div key={user._id} className="share-user-row" onClick={() => toggleUser(user._id)}>
              <div className="share-user-avatar">
                {user.avatar ? <img src={user.avatar} alt="avatar" /> : <div className="default-avatar">{user.username[0].toUpperCase()}</div>}
              </div>
              <div className="share-user-info">
                <div className="share-user-name">{user.username}</div>
                <div className="share-user-full">{user.fullName}</div>
              </div>
              <div className={`share-checkbox ${selectedUsers.includes(user._id) ? 'checked' : ''}`}>
                {selectedUsers.includes(user._id) && <Check size={14} color="white" />}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
