import React, { useState, useEffect, useRef } from 'react';
import { X, ChevronLeft, ChevronRight, Pause, Play, Heart, Eye, Send } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import './StoryViewer.css';

const StoryViewer = ({ groups, startGroupIndex = 0, onClose }) => {
  const [groupIdx, setGroupIdx]   = useState(startGroupIndex);
  const [storyIdx, setStoryIdx]   = useState(0);
  const [paused,   setPaused]     = useState(false);
  const [progress, setProgress]   = useState(0);
  const [liked,    setLiked]      = useState(false);
  const [likeCount,setLikeCount]  = useState(0);
  const [viewCount,setViewCount]  = useState(0);
  const [replyText,setReplyText]  = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const [viewers, setViewers] = useState([]);
  const intervalRef = useRef();
  const DURATION = 5000;

  const group    = groups[groupIdx];
  const story    = group?.stories?.[storyIdx];
  const isVideo  = story?.mediaType === 'video';
  const mediaSrc = story?.mediaUrl || story?.imageUrl;
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const isMe = currentUser && group?.user?._id === currentUser._id;

  // When story changes: track view, load likes, load view count
  useEffect(() => {
    if (!story) return;
    setLiked(story.likes?.includes(currentUser?._id) || false);
    setLikeCount(story.likes?.length || 0);
    setViewCount(story.viewers?.length || 0);
    // Mark as viewed
    axios.put(`/api/stories/${story._id}/view`).catch(() => {});
    // If owner, fetch viewers
    if (isMe) {
      axios.get(`/api/stories/${story._id}/viewers`)
        .then(r => {
          setViewCount(r.data.count);
          setViewers(r.data.viewers || []);
        })
        .catch(() => {});
    }
  }, [story?._id]);

  // Handle highlight
  const handleHighlight = async () => {
    if (!story) return;
    setPaused(true);
    const title = prompt('Enter a title for this Highlight:', 'Highlights');
    setPaused(false);
    if (!title) return;
    try {
      await axios.post('/api/highlights', { title, storyId: story._id });
      alert('Added to highlights!');
    } catch (err) {
      alert('Failed to add highlight');
    }
  };

  // Like/Unlike
  const toggleLike = async () => {
    try {
      const res = await axios.put(`/api/stories/${story._id}/like`);
      setLiked(res.data.liked);
      setLikeCount(res.data.likes);
    } catch (err) { console.error(err); }
  };

  // Send reply as DM
  const sendReply = async () => {
    if (!replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      const recipientId = group.user?._id || group.user;
      await axios.post(`/api/messages/${recipientId}`, {
        text: replyText.trim(),
      });
      setReplyText('');
    } catch (err) {
      console.error(err);
    } finally {
      setSendingReply(false);
    }
  };

  // Auto-progress
  useEffect(() => {
    clearInterval(intervalRef.current);
    setProgress(0);
    if (paused) return;
    const start = Date.now();
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min((elapsed / DURATION) * 100, 100);
      setProgress(pct);
      if (pct >= 100) { clearInterval(intervalRef.current); goNext(); }
    }, 50);
    return () => clearInterval(intervalRef.current);
  }, [groupIdx, storyIdx, paused]);

  // Keyboard
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft')  goPrev();
      if (e.key === 'Escape')     onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [groupIdx, storyIdx]);

  const goNext = () => {
    const stories = group?.stories || [];
    if (storyIdx < stories.length - 1) setStoryIdx(s => s + 1);
    else if (groupIdx < groups.length - 1) { setGroupIdx(g => g + 1); setStoryIdx(0); }
    else onClose();
  };

  const goPrev = () => {
    if (storyIdx > 0) setStoryIdx(s => s - 1);
    else if (groupIdx > 0) { setGroupIdx(g => g - 1); setStoryIdx(0); }
  };

  if (!story) return null;
  const storyCount = group.stories?.length || 1;

  return (
    <div className="sv-overlay">
      <div className="sv-modal">
        {/* Progress bars */}
        <div className="sv-progress-bars">
          {Array.from({ length: storyCount }).map((_, i) => (
            <div key={i} className="sv-progress-track">
              <div className="sv-progress-fill" style={{
                width: i < storyIdx ? '100%' : i === storyIdx ? `${progress}%` : '0%'
              }} />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="sv-header">
          <Link to={`/profile/${group.user._id}`} className="sv-user" onClick={onClose}>
            <div className="sv-avatar">
            {group.user?.avatar 
              ? <img src={group.user.avatar} alt={group.user.username} />
              : <div className="default-avatar">{group.user?.username?.[0]?.toUpperCase()}</div>
            }
            </div>
            <span className="sv-username">{group.user.username}</span>
          </Link>
          <div className="sv-header-actions">
            {isMe && (
              <button className="sv-btn" onClick={handleHighlight}
                style={{ fontSize: '12px', fontWeight: '600', padding: '4px 10px', borderRadius: '6px', background: 'rgba(255,255,255,0.2)' }}>
                + Highlight
              </button>
            )}
            <button className="sv-btn" onClick={() => setPaused(p => !p)}>
              {paused ? <Play size={20} color="white" /> : <Pause size={20} color="white" />}
            </button>
            <button className="sv-btn" onClick={onClose}>
              <X size={22} color="white" />
            </button>
          </div>
        </div>

        {/* Media */}
        <div className="sv-media-wrap" onMouseDown={() => setPaused(true)} onMouseUp={() => setPaused(false)}>
          {isVideo
            ? <video src={mediaSrc} className="sv-media" autoPlay loop muted playsInline />
            : <img src={mediaSrc} alt="story" className="sv-media" />}
        </div>

        {/* Tap zones */}
        <button className="sv-tap-zone sv-tap-zone--left"  onClick={goPrev} />
        <button className="sv-tap-zone sv-tap-zone--right" onClick={goNext} />

        {/* Caption */}
        {story.caption && <div className="sv-caption">{story.caption}</div>}

        {/* Bottom bar: Like + Views + Send Message */}
        <div className="sv-bottom-bar">
          {/* View count (owner only) */}
          {isMe && (
            <div className="sv-views" onClick={() => { setPaused(true); setShowViewers(true); }}>
              <Eye size={16} color="white" />
              <span>{viewCount}</span>
            </div>
          )}

          {/* Reply input (non-owner) */}
          {!isMe && (
            <div className="sv-reply-bar">
              <input
                className="sv-reply-input"
                placeholder={`Send message to ${group.user.username}...`}
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') sendReply(); }}
                onClick={() => setPaused(true)}
                onBlur={() => setPaused(false)}
              />
              {replyText.trim() && (
                <button className="sv-send-btn" onClick={sendReply} disabled={sendingReply}>
                  <Send size={18} />
                </button>
              )}
            </div>
          )}

          {/* Like button */}
          <button
            className={`sv-like-btn ${liked ? 'sv-like-btn--liked' : ''}`}
            onClick={toggleLike}
          >
            <Heart size={24} fill={liked ? '#ff4d6d' : 'none'} color={liked ? '#ff4d6d' : 'white'} />
            {likeCount > 0 && <span className="sv-like-count">{likeCount}</span>}
          </button>
        </div>

        {showViewers && (
          <div className="sv-viewers-modal">
            <div className="sv-viewers-header">
              <h3>Views</h3>
              <button onClick={() => { setShowViewers(false); setPaused(false); }}><X size={20} /></button>
            </div>
            <div className="sv-viewers-list">
              {viewers.length === 0 ? <p className="sv-no-views">No views yet</p> : viewers.map(v => (
                <div key={v._id} className="sv-viewer-row">
                  <div className="sv-viewer-avatar">
                    {v.avatar ? <img src={v.avatar} alt="v" /> : <div className="default-avatar">{v.username[0].toUpperCase()}</div>}
                  </div>
                  <span className="sv-viewer-name">{v.username}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Group navigation */}
      {groupIdx > 0 && (
        <button className="sv-group-btn sv-group-btn--left" onClick={() => { setGroupIdx(g => g - 1); setStoryIdx(0); }}>
          <ChevronLeft size={28} color="white" />
        </button>
      )}
      {groupIdx < groups.length - 1 && (
        <button className="sv-group-btn sv-group-btn--right" onClick={() => { setGroupIdx(g => g + 1); setStoryIdx(0); }}>
          <ChevronRight size={28} color="white" />
        </button>
      )}
    </div>
  );
};

export default StoryViewer;
