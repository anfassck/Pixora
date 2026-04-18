import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Heart, UserPlus, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Notifications.css';

const typeIcon = {
  like:    <Heart size={16} fill="var(--accent-red)" color="var(--accent-red)" />,
  follow:  <UserPlus size={16} color="var(--accent-blue)" />,
  follow_request:  <UserPlus size={16} color="var(--accent-orange)" />,
  follow_accept:  <UserPlus size={16} color="var(--accent-green)" />,
  comment: <MessageCircle size={16} color="#a78bfa" />,
};

const timeAgo = (dateStr) => {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return `${Math.floor(diff / 604800)}w`;
};

const Notifications = () => {
  const { currentUser } = useAuth();
  const [notifs, setNotifs]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [followStates, setFollowStates] = useState({});

  useEffect(() => { fetchNotifs(); }, []);

  useEffect(() => {
    if (currentUser && notifs.length > 0) {
      const states = {};
      const myFollowing = currentUser.following || [];
      notifs.forEach(n => {
        if (n.sender?._id) {
          states[n.sender._id] = myFollowing.includes(n.sender._id);
        }
      });
      setFollowStates(prev => ({ ...prev, ...states }));
    }
  }, [notifs, currentUser]);

  const fetchNotifs = async () => {
    try {
      const res = await axios.get('/api/notifications', { withCredentials: true });
      setNotifs(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const markAll = async () => {
    try {
      await axios.put('/api/notifications/read-all', {}, { withCredentials: true });
      setNotifs(n => n.map(x => ({ ...x, read: true })));
    } catch (err) { console.error(err); }
  };

  const handleFollow = async (senderId, notifId) => {
    try {
      const res = await axios.put(`/api/users/${senderId}/follow`, {}, { withCredentials: true });
      setFollowStates(prev => ({ ...prev, [senderId]: res.data.isFollowing }));
      // mark notif as read
      await axios.put(`/api/notifications/${notifId}/read`, {}, { withCredentials: true });
      setNotifs(n => n.map(x => x._id === notifId ? { ...x, read: true } : x));
    } catch (err) { console.error(err); }
  };
  
  const handleAcceptRequest = async (senderId, notifId) => {
    try {
      await axios.put(`/api/users/${senderId}/accept-follow`, {}, { withCredentials: true });
      // mark notif as read
      await axios.put(`/api/notifications/${notifId}/read`, {}, { withCredentials: true });
      // Remove follow_request notification from UI
      setNotifs(n => n.filter(x => x._id !== notifId));
    } catch (err) { console.error(err); }
  };

  const unread  = notifs.filter(n => !n.read);
  const earlier = notifs.filter(n => n.read);

  const NotifItem = ({ n }) => {
    const sender = n.sender;
    const isFollowing = followStates[sender?._id] ?? false;

    return (
      <div
        className={`notif-item ${!n.read ? 'notif-unread' : ''}`}
        onClick={async () => {
          if (!n.read) {
            await axios.put(`/api/notifications/${n._id}/read`, {}, { withCredentials: true });
            setNotifs(prev => prev.map(x => x._id === n._id ? { ...x, read: true } : x));
          }
        }}
      >
        {/* icon badge */}
        <div className="notif-icon-badge">{typeIcon[n.type]}</div>

        {/* avatar */}
        <Link to={`/profile/${sender?._id}`} className="notif-avatar-link">
          <div className="notif-avatar">
            {sender?.avatar
              ? <img src={sender.avatar} alt={sender.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 16 }}>
                  {sender?.username?.[0]?.toUpperCase()}
                </div>}
          </div>
        </Link>

        {/* text */}
        <div className="notif-text" style={{ flex: 1 }}>
          <Link to={`/profile/${sender?._id}`} className="notif-username">{sender?.username}</Link>
          {' '}
          {n.type === 'follow'  && 'started following you.'}
          {n.type === 'follow_request' && 'requested to follow you.'}
          {n.type === 'follow_accept'  && 'accepted your follow request.'}
          {n.type === 'like'    && 'liked your post.'}
          {n.type === 'comment' && 'commented on your post.'}
        </div>

        <div className="notif-time">{timeAgo(n.createdAt)}</div>

        {/* Follow back button */}
        {n.type === 'follow' && (
          <button
            className={`notif-follow-btn ${isFollowing ? 'notif-follow-btn--following' : ''}`}
            onClick={e => { e.stopPropagation(); handleFollow(sender?._id, n._id); }}
          >
            {isFollowing ? 'Following' : 'Follow'}
          </button>
        )}
        
        {/* Accept request button */}
        {n.type === 'follow_request' && (
          <button
            className="notif-follow-btn"
            style={{ background: 'var(--accent-blue)', color: 'white', border: 'none' }}
            onClick={e => { e.stopPropagation(); handleAcceptRequest(sender?._id, n._id); }}
          >
            Accept
          </button>
        )}

        {/* Post thumbnail */}
        {n.post?.imageUrl && (
          <img
            src={n.post.imageUrl}
            className="notif-post-thumb"
            alt="post"
          />
        )}
      </div>
    );
  };

  if (loading) return <div className="notifs-page"><div className="spinner" style={{ marginTop: 60 }} /></div>;

  return (
    <div className="notifs-page">
      <div className="notifs-header">
        <h2>Notifications</h2>
        {unread.length > 0 && (
          <button className="notifs-mark-all" onClick={markAll}>Mark all as read</button>
        )}
      </div>

      {notifs.length === 0 && (
        <div className="notifs-empty">
          <div style={{ fontSize: 52 }}>🔔</div>
          <h3>No notifications yet</h3>
          <p>When someone follows you, it'll show up here.</p>
        </div>
      )}

      {unread.length > 0 && (
        <>
          <div className="notifs-section-label">New</div>
          {unread.map(n => <NotifItem key={n._id} n={n} />)}
        </>
      )}

      {earlier.length > 0 && (
        <>
          <div className="notifs-section-label">Earlier</div>
          {earlier.map(n => <NotifItem key={n._id} n={n} />)}
        </>
      )}
    </div>
  );
};

export default Notifications;
