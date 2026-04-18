import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import {
  Heart, MessageCircle, Send, Bookmark, Music,
  Volume2, VolumeX, X, Smile, ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ShareModal from '../components/ShareModal';
import './Reels.css';

/* ── Comment Sheet ────────────────────────────── */
const CommentSheet = ({ post, onClose, currentUser }) => {
  const [comments, setComments]   = useState(post.comments || []);
  const [input, setInput]         = useState('');
  const [sending, setSending]     = useState(false);
  const inputRef = useRef();

  useEffect(() => { inputRef.current?.focus(); }, []);

  const submitComment = async () => {
    if (!input.trim() || sending) return;
    setSending(true);
    try {
      const res = await axios.post(`/api/posts/${post._id}/comment`, { text: input }, { withCredentials: true });
      setComments(prev => [res.data, ...prev]);
      setInput('');
    } catch (err) { console.error(err); }
    finally { setSending(false); }
  };

  const timeAgo = (d) => {
    const s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return `${Math.floor(s)}s`;
    if (s < 3600) return `${Math.floor(s/60)}m`;
    if (s < 86400) return `${Math.floor(s/3600)}h`;
    return `${Math.floor(s/86400)}d`;
  };

  return (
    <div className="reel-comment-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="reel-comment-sheet">
        <div className="reel-comment-handle" />
        <div className="reel-comment-header">
          <span>Comments</span>
          <button className="reel-comment-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="reel-comment-list">
          {comments.length === 0 && (
            <div className="reel-comment-empty">
              <MessageCircle size={44} strokeWidth={1.2} />
              <p>No comments yet</p>
              <span>Be the first to comment</span>
            </div>
          )}
          {comments.map((c, i) => (
            <div key={c._id || i} className="reel-comment-item">
              <div className="reel-comment-avatar">
                {c.user?.avatar
                  ? <img src={c.user.avatar} alt={c.user.username} />
                  : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 13 }}>
                      {c.user?.username?.[0]?.toUpperCase()}
                    </div>}
              </div>
              <div className="reel-comment-body">
                <span className="reel-comment-user">{c.user?.username}</span>
                {' '}<span className="reel-comment-text">{c.text}</span>
                <div className="reel-comment-time">{timeAgo(c.createdAt)}</div>
              </div>
              <button className="reel-comment-like">
                <Heart size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="reel-comment-input-row">
          <div className="reel-comment-input-avatar">
            {currentUser?.avatar
              ? <img src={currentUser.avatar} alt="me" />
              : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 13 }}>
                  {currentUser?.username?.[0]?.toUpperCase()}
                </div>}
          </div>
          <div className="reel-comment-input-wrap">
            <input
              ref={inputRef}
              type="text"
              placeholder={`Add a comment for @${post.user?.username}...`}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submitComment()}
              className="reel-comment-input"
            />
            <button className="reel-comment-emoji"><Smile size={18} /></button>
          </div>
          {input.trim() && (
            <button className="reel-comment-post" onClick={submitComment} disabled={sending}>
              {sending ? '...' : 'Post'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ── Single Reel Card ─────────────────────────── */
const ReelCard = ({ post, isActive, currentUser, onCommentOpen, onShareOpen }) => {
  const [liked,     setLiked]     = useState(post.likes?.includes(currentUser?._id));
  const [likeCount, setLikeCount] = useState(post.likes?.length || 0);
  const [saved,     setSaved]     = useState(false);
  const [muted,     setMuted]     = useState(true);
  const [showHeart, setShowHeart] = useState(false);
  const [followed,  setFollowed]  = useState(false);
  const [views, setViews]         = useState(post.views || 0);
  const videoRef  = useRef();
  const lastTap   = useRef(0);

  // Auto-play / pause based on visibility
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [isActive]);

  // Sync mute
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (isActive && (post.mediaType === 'video' || !!post.videoUrl)) {
      const timer = setTimeout(() => {
        axios.put(`/api/posts/${post._id}/view`).catch(() => {});
        setViews(v => v + 1);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isActive]);

  const handleLike = async (e) => {
    e?.stopPropagation();
    try {
      const res = await axios.put(`/api/posts/${post._id}/like`, {}, { withCredentials: true });
      setLiked(res.data.likes.includes(currentUser._id));
      setLikeCount(res.data.likes.length);
    } catch {}
  };

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 350) {
      if (!liked) handleLike();
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 900);
    }
    lastTap.current = now;
  };

  const handleSave = async (e) => {
    e.stopPropagation();
    setSaved(s => !s);
    try { await axios.put(`/api/posts/${post._id}/save`, {}, { withCredentials: true }); } catch {}
  };

  const handleFollow = async (e) => {
    e.stopPropagation();
    try {
      const res = await axios.put(`/api/users/${post.user?._id}/follow`, {}, { withCredentials: true });
      setFollowed(res.data.isFollowing);
    } catch {}
  };

  const isVideo  = post.mediaType === 'video' || !!post.videoUrl;
  const mediaSrc = post.videoUrl || post.imageUrl || '';

  return (
    <div className={`reel-card ${isActive ? 'reel-active' : ''}`} onClick={handleDoubleTap}>
      {/* Media */}
      {isVideo ? (
        <video
          ref={videoRef}
          src={mediaSrc}
          className="reel-media"
          loop playsInline muted={muted}
          preload={isActive ? 'auto' : 'metadata'}
        />
      ) : (
        <img src={post.imageUrl || ''} alt="reel" className="reel-media" loading={isActive ? 'eager' : 'lazy'} />
      )}

      {/* Double-tap heart burst */}
      {showHeart && (
        <div className="reel-heart-burst">
          <Heart size={90} fill="white" color="white" />
        </div>
      )}

      {/* Gradient */}
      <div className="reel-gradient" />

      {/* Bottom info */}
      <div className="reel-bottom">
        <div className="reel-user-row">
          <Link to={`/profile/${post.user?._id}`} className="reel-user" onClick={e => e.stopPropagation()}>
            <div className="reel-avatar">
              {post.user?.avatar
                ? <img src={post.user.avatar} alt="avatar" />
                : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 14 }}>
                    {post.user?.username?.[0]?.toUpperCase()}
                  </div>}
            </div>
            <span className="reel-username">@{post.user?.username}</span>
          </Link>
          {post.user?._id !== currentUser?._id && (
            <button
              className={`reel-follow-btn ${followed ? 'reel-follow-btn--following' : ''}`}
              onClick={handleFollow}
            >
              {followed ? 'Following' : 'Follow'}
            </button>
          )}
        </div>

        {post.caption && <div className="reel-caption">{post.caption}</div>}

        <div className="reel-music">
          <Music size={13} />
          <span>{post.user?.username || 'Original'} · Original audio</span>
        </div>
      </div>

      {/* Right action buttons */}
      <div className="reel-actions">
        {/* Like */}
        <button
          className={`reel-action ${liked ? 'reel-liked' : ''}`}
          onClick={e => { e.stopPropagation(); handleLike(); }}
        >
          <Heart size={28} fill={liked ? 'var(--accent-red)' : 'none'} color={liked ? 'var(--accent-red)' : 'white'} />
          <span>{likeCount}</span>
        </button>
        {views > 0 && <span style={{fontSize: 12, marginTop: -12, marginBottom: 8, color: '#ddd'}}>{views} views</span>}

        {/* Comment */}
        <button className="reel-action" onClick={e => { e.stopPropagation(); onCommentOpen(post); }}>
          <MessageCircle size={28} color="white" />
          <span>{post.comments?.length || 0}</span>
        </button>

        {/* Share */}
        <button className="reel-action" onClick={e => { e.stopPropagation(); onShareOpen(post); }}>
          <Send size={26} color="white" />
          <span>Share</span>
        </button>

        {/* Save */}
        <button className="reel-action" onClick={handleSave}>
          <Bookmark size={26} fill={saved ? 'white' : 'none'} color="white" />
        </button>

        {/* Mute/unmute (only for videos) */}
        {isVideo && (
          <button className="reel-action" onClick={e => { e.stopPropagation(); setMuted(m => !m); }}>
            {muted ? <VolumeX size={24} color="white" /> : <Volume2 size={24} color="white" />}
          </button>
        )}

        {/* Mini avatar */}
        <div className="reel-user-mini">
          {post.user?.avatar
            ? <img src={post.user.avatar} alt="avatar" />
            : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 10 }}>
                {post.user?.username?.[0]?.toUpperCase()}
              </div>}
        </div>
      </div>
    </div>
  );
};

/* ── Main Reels Page ──────────────────────────── */
const Reels = () => {
  const { currentUser } = useAuth();
  const [posts,       setPosts]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [commentPost, setCommentPost] = useState(null);
  const [sharePost,   setSharePost]   = useState(null);
  const containerRef = useRef();

  useEffect(() => {
    // Get all public reels
    axios.get('/api/posts/reels')
      .then(res => {
        setPosts(res.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Intersection observer for active reel detection
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const idx = Math.round(container.scrollTop / container.clientHeight);
      setActiveIndex(idx);
    };
    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  if (loading) return (
    <div className="reels-container">
      <div className="reel-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" />
      </div>
    </div>
  );

  if (posts.length === 0) return (
    <div className="reels-container">
      <div className="reel-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16, color: 'white' }}>
        <div style={{ fontSize: 56 }}>🎬</div>
        <p style={{ fontSize: 18, fontWeight: 600 }}>No Reels yet</p>
        <p style={{ fontSize: 14, color: '#aaa' }}>Upload a video to see it here</p>
      </div>
    </div>
  );

  return (
    <>
      <div className="reels-container" ref={containerRef}>
        {posts.map((post, i) => (
          <ReelCard
            key={post._id}
            post={post}
            isActive={i === activeIndex}
            currentUser={currentUser}
            onCommentOpen={setCommentPost}
            onShareOpen={setSharePost}
          />
        ))}
      </div>

      {commentPost && (
        <CommentSheet
          post={commentPost}
          onClose={() => setCommentPost(null)}
          currentUser={currentUser}
        />
      )}

      {sharePost && (
        <ShareModal
          item={sharePost}
          type="reel"
          onClose={() => setSharePost(null)}
        />
      )}
    </>
  );
};

export default Reels;
