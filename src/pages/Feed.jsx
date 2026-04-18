import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Smile, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import PostOptionsMenu from '../components/PostOptions';
import StoryViewer from '../components/StoryViewer';
import ShareModal from '../components/ShareModal';
import './Feed.css';

/* ── Skeleton Card ───────────────────────────────────────── */
const SkeletonCard = () => (
  <div className="post-card skeleton-card">
    <div className="post-header">
      <div className="sk-circle" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div className="sk-line" style={{ width: '40%' }} />
        <div className="sk-line" style={{ width: '25%', height: 10 }} />
      </div>
    </div>
    <div className="sk-image" />
    <div style={{ padding: '10px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="sk-line" style={{ width: '30%' }} />
      <div className="sk-line" style={{ width: '70%' }} />
    </div>
  </div>
);

/* ── Stories Bar ─────────────────────────────────────────── */
const StoriesBar = ({ currentUser, storyGroups = [], myStories = [] }) => {
  const [viewerGroups, setViewerGroups] = useState(null);
  const [viewerStart,  setViewerStart]  = useState(0);

  const hasOwnStory = myStories.length > 0;

  const handleMyStoryClick = () => {
    if (hasOwnStory) {
      const ownGroup = [{ user: currentUser, stories: myStories, hasUnviewed: false }];
      setViewerGroups(ownGroup);
      setViewerStart(0);
    } else {
      window.dispatchEvent(new CustomEvent('pixora:openStory'));
    }
  };

  const openStory = (idx) => {
    if (!storyGroups[idx]?.stories?.length) return;
    setViewerGroups(storyGroups);
    setViewerStart(idx);
  };

  return (
    <>
      <div className="stories-container">
        {/* Your Story */}
        <div className="story-item" onClick={handleMyStoryClick} style={{ cursor: 'pointer' }}>
          <div
            className="story-ring"
            style={!hasOwnStory ? { background: 'transparent', border: '2px dashed var(--border-light)' } : {}}
          >
            <div className="story-ring-inner" style={{ position: 'relative' }}>
              {currentUser?.avatar
                ? <img src={currentUser.avatar} alt="you" />
                : <div className="default-avatar">{currentUser?.username?.[0]?.toUpperCase() ?? '?'}</div>}
              {!hasOwnStory && <div className="story-add-btn">+</div>}
            </div>
          </div>
          <div className="story-username">{hasOwnStory ? 'Your story' : 'Add story'}</div>
        </div>

        {/* Other stories from followed users */}
        {storyGroups.map((g, i) => (
          <div className="story-item" key={g.user?._id || i} onClick={() => openStory(i)} style={{ cursor: 'pointer' }}>
            <div className={`story-ring ${g.hasUnviewed ? '' : 'story-ring--seen'}`}>
              <div className="story-ring-inner">
                {g.user?.avatar
                  ? <img src={g.user.avatar} alt={g.user?.username} />
                  : <div className="default-avatar">{g.user?.username?.[0]?.toUpperCase()}</div>}
              </div>
            </div>
            <div className="story-username">{g.user?.username}</div>
          </div>
        ))}
      </div>

      {viewerGroups && (
        <StoryViewer
          groups={viewerGroups}
          startGroupIndex={viewerStart}
          onClose={() => setViewerGroups(null)}
        />
      )}
    </>
  );
};

/* ── Post Card ───────────────────────────────────────────── */
const PostCard = ({ post, currentUser, onLike, onSave, onComment, onOptions, onShare }) => {
  const [showHeart,    setShowHeart]    = useState(false);
  const [commentInput, setCommentInput] = useState('');
  const [saved,        setSaved]        = useState(false);
  const [showComments, setShowComments] = useState(false);
  const isLiked = post.likes.includes(currentUser._id);
  const lastTap = useRef(0);

  const handleDoubleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 350) {
      if (!isLiked) onLike(post._id);
      setShowHeart(true);
      setTimeout(() => setShowHeart(false), 1000);
    }
    lastTap.current = now;
  };

  const handleSave = () => { setSaved(s => !s); onSave(post._id); };

  const submitComment = () => {
    if (!commentInput.trim()) return;
    onComment(post._id, commentInput);
    setCommentInput('');
  };

  const timeAgo = (d) => {
    const s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return `${Math.floor(s)}s`;
    if (s < 3600) return `${Math.floor(s / 60)}m`;
    if (s < 86400) return `${Math.floor(s / 3600)}h`;
    return `${Math.floor(s / 86400)}d`;
  };

  /* decide what media to show */
  const isVideo = (post.mediaType === 'video' && !!post.videoUrl);

  return (
    <div className="post-card">
      {/* Header */}
      <div className="post-header">
        <Link to={`/profile/${post.user._id}`} className="post-header-left">
          <div className="post-avatar-wrap">
            {post.user.avatar
              ? <img src={post.user.avatar} className="post-avatar" alt="avatar" />
              : <div className="default-avatar post-avatar" style={{ fontSize: 14 }}>{post.user?.username?.[0]?.toUpperCase()}</div>}
          </div>
          <div>
            <div className="post-username">{post.user.username}</div>
            {post.location && <div className="post-location">{post.location}</div>}
          </div>
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="post-time">{timeAgo(post.createdAt)}</span>
          <button className="post-action-btn" onClick={() => onOptions?.(post)} style={{ padding: 4 }}>
            <MoreHorizontal size={20} color="var(--text-muted)" />
          </button>
        </div>
      </div>

      {/* Image or Video */}
      <div className="post-image-wrap" onClick={handleDoubleTap}>
        {isVideo ? (
          <video src={post.videoUrl} className="post-image" controls style={{ background: '#000' }} />
        ) : post.imageUrl ? (
          <img src={post.imageUrl} className="post-image" alt="post" loading="lazy" />
        ) : (
          <div className="post-image" style={{ background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, color: '#666' }}>
            No media
          </div>
        )}
        {showHeart && (
          <div className="heart-burst">
            <Heart size={80} fill="white" color="white" />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="post-actions">
        <div style={{ display: 'flex', gap: 4 }}>
          <button className={`post-action-btn ${isLiked ? 'liked' : ''}`} onClick={() => onLike(post._id)} title="Like">
            <Heart size={24} fill={isLiked ? 'var(--accent-red)' : 'none'} color={isLiked ? 'var(--accent-red)' : 'currentColor'} />
          </button>
          <button className="post-action-btn" title="Comment" onClick={() => setShowComments(s => !s)}>
            <MessageCircle size={24} />
          </button>
          <button className="post-action-btn" title="Share" onClick={() => onShare?.(post)}>
            <Send size={24} />
          </button>
        </div>
        <button className={`post-action-btn ${saved ? 'saved' : ''}`} onClick={handleSave} title="Save" style={{ marginRight: 0 }}>
          <Bookmark size={24} fill={saved ? 'var(--text-primary)' : 'none'} />
        </button>
      </div>

      {/* Likes */}
      <div className="post-likes">{post.likes.length.toLocaleString()} likes</div>

      {/* Caption */}
      {post.caption && (
        <div className="post-caption">
          <Link to={`/profile/${post.user._id}`} className="post-caption-user">{post.user.username}</Link>
          {' '}{post.caption}
        </div>
      )}

      {/* Comments preview */}
      {post.comments?.length > 0 && (
        <button className="post-view-comments" onClick={() => setShowComments(s => !s)}>
          View all {post.comments.length} comments
        </button>
      )}

      {showComments && post.comments?.length > 0 && (
        <div className="post-comments-list">
          {post.comments.slice(0, 3).map((c, i) => (
            <div key={i} className="comment-item">
              <span className="comment-user">{c.user?.username}</span>
              {' '}{c.text}
            </div>
          ))}
        </div>
      )}

      {/* Add comment */}
      <div className="post-add-comment">
        <Smile size={20} color="var(--text-muted)" style={{ flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Add a comment..."
          value={commentInput}
          onChange={e => setCommentInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') submitComment(); }}
        />
        {commentInput.trim() && (
          <button className="post-comment-post-btn" onClick={submitComment}>Post</button>
        )}
      </div>
    </div>
  );
};

/* ── Main Feed ───────────────────────────────────────────── */
const Feed = () => {
  const [posts,       setPosts]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [storyGroups, setStoryGroups] = useState([]);
  const [myStories,   setMyStories]   = useState([]);
  const [optionsPost, setOptionsPost] = useState(null);
  const [sharePost,   setSharePost]   = useState(null);
  const { currentUser } = useAuth();

  useEffect(() => { fetchFeed(); }, []);

  const fetchFeed = async () => {
    try {
      const [feedRes, storiesRes] = await Promise.all([
        axios.get('/api/posts/feed').catch(() => ({ data: [] })),
        axios.get('/api/stories').catch(() => ({ data: {} })),
      ]);
      setPosts(feedRes.data);
      const sd = storiesRes.data;
      if (Array.isArray(sd)) {
        setStoryGroups(sd);
      } else {
        setStoryGroups(sd.groups   || []);
        setMyStories  (sd.myStories || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLike = useCallback(async (postId) => {
    try {
      const res = await axios.put(`/api/posts/${postId}/like`, {}, { withCredentials: true });
      setPosts(prev => prev.map(p => p._id === postId ? { ...p, likes: res.data.likes } : p));
    } catch (err) { console.error(err); }
  }, []);

  const handleSave = useCallback(async (postId) => {
    try { await axios.put(`/api/posts/${postId}/save`, {}, { withCredentials: true }); } catch (err) { console.error(err); }
  }, []);

  const handleComment = useCallback(async (postId, text) => {
    if (!text.trim()) return;
    try {
      const res = await axios.post(`/api/posts/${postId}/comment`, { text }, { withCredentials: true });
      setPosts(prev => prev.map(p => p._id === postId ? { ...p, comments: [...(p.comments || []), res.data] } : p));
    } catch (err) { console.error(err); }
  }, []);

  const handlePostDelete  = useCallback((id)      => setPosts(p => p.filter(x => x._id !== id)), []);
  const handlePostEdit    = useCallback((updated)  => setPosts(p => p.map(x => x._id === updated._id ? updated : x)), []);
  const handlePostArchive = useCallback((id)       => setPosts(p => p.filter(x => x._id !== id)), []);

  return (
    <div className="feed-container">
      {/* Mobile Top Header (Instagram Style) */}
      <div style={{ position: 'absolute', top: 15, right: 15, zIndex: 100 }}>
        <Link to="/notifications" style={{ color: 'var(--text-primary)' }}>
          <Heart size={28} />
        </Link>
      </div>

      <StoriesBar currentUser={currentUser} storyGroups={storyGroups} myStories={myStories} />

      <div className="posts-list">
        {loading
          ? [1, 2, 3].map(i => <SkeletonCard key={i} />)
          : posts.length === 0
            ? <div className="empty-feed">
                <div className="empty-feed-icon">📸</div>
                <h3>No posts yet</h3>
                <p>Follow people to see their posts here</p>
              </div>
            : posts.map(post => (
                <PostCard
                  key={post._id}
                  post={post}
                  currentUser={currentUser}
                  onLike={handleLike}
                  onSave={handleSave}
                  onComment={handleComment}
                  onOptions={setOptionsPost}
                  onShare={setSharePost}
                />
              ))
        }
      </div>

      {sharePost && (
        <ShareModal
          item={sharePost}
          type={sharePost.videoUrl ? 'video' : 'image'}
          onClose={() => setSharePost(null)}
        />
      )}

      {optionsPost && (
        <PostOptionsMenu
          post={optionsPost}
          currentUserId={currentUser?._id}
          onClose={() => setOptionsPost(null)}
          onDelete={handlePostDelete}
          onEdit={handlePostEdit}
          onArchive={handlePostArchive}
        />
      )}
    </div>
  );
};

export default Feed;
