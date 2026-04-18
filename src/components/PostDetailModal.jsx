import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Heart, MessageCircle, Send, Bookmark, MoreHorizontal, Smile } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PostOptionsMenu from './PostOptions';
import './PostDetailModal.css';

/* ── Post Detail Modal ───────────────────────────
   Opens when user clicks a post image.
   Shows full post with all comments.
─────────────────────────────────────────────────── */
const PostDetailModal = ({ postId, onClose, onArchive, onEdit, onDelete }) => {
  const { currentUser } = useAuth();
  const [post, setPost]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked]     = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [saved, setSaved]     = useState(false);
  const [comment, setComment] = useState('');
  const [comments, setComments] = useState([]);
  const [sending, setSending] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  useEffect(() => {
    fetchPost();
  }, [postId]);

  const fetchPost = async () => {
    try {
      const res = await axios.get(`/api/posts/${postId}`);
      const p = res.data;
      setPost(p);
      setLiked(p.likes?.includes(currentUser?._id));
      setLikeCount(p.likes?.length || 0);
      setComments(p.comments || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleLike = async () => {
    try {
      const res = await axios.put(`/api/posts/${postId}/like`, {}, { withCredentials: true });
      setLiked(res.data.likes.includes(currentUser._id));
      setLikeCount(res.data.likes.length);
    } catch {}
  };

  const handleSave = async () => {
    setSaved(s => !s);
    try { await axios.put(`/api/posts/${postId}/save`, {}, { withCredentials: true }); } catch {}
  };

  const submitComment = async () => {
    if (!comment.trim() || sending) return;
    setSending(true);
    try {
      const res = await axios.post(`/api/posts/${postId}/comment`, { text: comment }, { withCredentials: true });
      setComments(prev => [...prev, res.data]);
      setComment('');
    } catch {}
    finally { setSending(false); }
  };

  const timeAgo = (d) => {
    const s = (Date.now() - new Date(d)) / 1000;
    if (s < 60) return `${Math.floor(s)}s ago`;
    if (s < 3600) return `${Math.floor(s/60)}m ago`;
    if (s < 86400) return `${Math.floor(s/3600)}h ago`;
    return `${Math.floor(s/86400)}d ago`;
  };

  if (loading) return (
    <div className="pdm-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="pdm-modal" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner" />
      </div>
    </div>
  );

  if (!post) return null;

  return (
    <div className="pdm-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <button className="pdm-close" onClick={onClose}><X size={26} color="white" /></button>

      <div className="pdm-modal">
        {/* Left: Media */}
        <div className="pdm-media">
          {post.mediaType === 'video' && post.videoUrl
            ? <video src={post.videoUrl} className="pdm-media__content" controls autoPlay loop />
            : <img src={post.imageUrl} alt="post" className="pdm-media__content" />}
        </div>

        {/* Right: Info + Comments */}
        <div className="pdm-right">
          {/* Post header */}
          <div className="pdm-header">
            <Link to={`/profile/${post.user?._id}`} className="pdm-user" onClick={onClose}>
              <div className="pdm-avatar">
                {post.user?.avatar
                  ? <img src={post.user.avatar} alt={post.user.username} />
                  : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 14 }}>
                      {post.user?.username?.[0]?.toUpperCase()}
                    </div>}
              </div>
              <div>
                <div className="pdm-username">{post.user?.username}</div>
                {post.location && <div className="pdm-location">{post.location}</div>}
              </div>
            </Link>
             <button className="pdm-more" onClick={() => setShowOptions(true)}><MoreHorizontal size={20} /></button>
          </div>

          {/* Comments list */}
          <div className="pdm-comments">
            {/* Caption as first comment */}
            {post.caption && (
              <div className="pdm-comment-item">
                <div className="pdm-comment-avatar">
                  {post.user?.avatar
                    ? <img src={post.user.avatar} alt={post.user.username} />
                    : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 12 }}>
                        {post.user?.username?.[0]?.toUpperCase()}
                      </div>}
                </div>
                <div className="pdm-comment-body">
                  <span className="pdm-comment-user">{post.user?.username}</span>{' '}
                  <span>{post.caption}</span>
                  <div className="pdm-comment-time">{timeAgo(post.createdAt)}</div>
                </div>
              </div>
            )}

            {/* Comments */}
            {comments.map((c, i) => (
              <div key={c._id || i} className="pdm-comment-item">
                <div className="pdm-comment-avatar">
                  {c.user?.avatar
                    ? <img src={c.user.avatar} alt={c.user.username} />
                    : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 12 }}>
                        {c.user?.username?.[0]?.toUpperCase()}
                      </div>}
                </div>
                <div className="pdm-comment-body">
                  <span className="pdm-comment-user">{c.user?.username}</span>{' '}
                  <span>{c.text}</span>
                  <div className="pdm-comment-time">{timeAgo(c.createdAt)}</div>
                </div>
                <button className="pdm-comment-like-btn"><Heart size={13} /></button>
              </div>
            ))}
          </div>

          {/* Action bar */}
          <div className="pdm-actions">
            <div className="pdm-actions__left">
              <button
                className={`pdm-action-btn ${liked ? 'pdm-action-btn--liked' : ''}`}
                onClick={handleLike}
              >
                <Heart size={24} fill={liked ? 'var(--accent-red)' : 'none'} color={liked ? 'var(--accent-red)' : 'currentColor'} />
              </button>
              <button className="pdm-action-btn">
                <MessageCircle size={24} />
              </button>
              <button className="pdm-action-btn">
                <Send size={24} />
              </button>
            </div>
            <button className="pdm-action-btn" onClick={handleSave}>
              <Bookmark size={24} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Like count */}
          <div className="pdm-like-count">{likeCount.toLocaleString()} likes</div>
          <div className="pdm-post-time">{timeAgo(post.createdAt)}</div>

          {/* Add comment */}
          <div className="pdm-add-comment">
            <Smile size={20} color="var(--text-muted)" />
            <input
              type="text"
              placeholder="Add a comment..."
              value={comment}
              onChange={e => setComment(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && submitComment()}
              className="pdm-comment-input"
            />
            {comment.trim() && (
              <button className="pdm-post-btn" onClick={submitComment} disabled={sending}>
                {sending ? '...' : 'Post'}
              </button>
            )}
          </div>
        </div>
      </div>
      {showOptions && (
        <PostOptionsMenu
          post={post}
          currentUserId={currentUser?._id}
          onClose={() => setShowOptions(false)}
          onArchive={(pid, isArchived) => {
            onArchive?.(pid, isArchived);
            fetchPost();
          }}
          onEdit={(updated) => {
            setPost(updated);
            onEdit?.(updated);
          }}
          onDelete={(pid) => {
            onDelete?.(pid);
            onClose();
          }}
        />
      )}
    </div>
  );
};

export default PostDetailModal;
