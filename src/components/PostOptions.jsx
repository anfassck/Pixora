import React, { useState } from 'react';
import axios from 'axios';
import { X, Trash2, Edit2, Archive, MoreHorizontal } from 'lucide-react';
import './PostOptions.css';

/* ─── Post Options Bottom Sheet / Menu ────────────
   Shows: Edit caption | Archive | Delete
   Props: post, currentUserId, onClose, onDelete, onEdit, onArchive
─────────────────────────────────────────────────── */

const PostOptionsMenu = ({ post, currentUserId, onClose, onDelete, onEdit, onArchive }) => {
  const [editMode, setEditMode]     = useState(false);
  const [caption, setCaption]       = useState(post?.caption || '');
  const [location, setLocation]     = useState(post?.location || '');
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isOwn = post?.user?._id === currentUserId || post?.user === currentUserId;

  /* ─── Delete ───────────────────────────── */
  const handleDelete = async () => {
    setLoading(true);
    try {
      await axios.delete(`/api/posts/${post._id}`, { withCredentials: true });
      onDelete(post._id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  /* ─── Archive ──────────────────────────── */
  const handleArchive = async () => {
    try {
      const res = await axios.put(`/api/posts/${post._id}/archive`, {}, { withCredentials: true });
      onArchive?.(post._id, res.data.isArchived);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Archive failed');
    }
  };

  /* ─── Edit caption ─────────────────────── */
  const handleEditSave = async () => {
    setLoading(true);
    try {
      const res = await axios.put(`/api/posts/${post._id}/edit`, { caption, location }, { withCredentials: true });
      onEdit?.(res.data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Edit failed');
    } finally {
      setLoading(false);
    }
  };

  /* ─── Delete confirm ───────────────────── */
  if (confirmDelete) {
    return (
      <div className="po-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="po-sheet po-confirm">
          <p className="po-confirm-title">Delete post?</p>
          <p className="po-confirm-sub">This will delete your post permanently.</p>
          <button className="po-btn po-btn--danger" onClick={handleDelete} disabled={loading}>
            {loading ? 'Deleting...' : 'Delete'}
          </button>
          <button className="po-btn" onClick={() => setConfirmDelete(false)}>Cancel</button>
          {error && <p className="po-error">{error}</p>}
        </div>
      </div>
    );
  }

  /* ─── Edit mode ────────────────────────── */
  if (editMode) {
    return (
      <div className="po-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="po-sheet po-edit">
          <div className="po-edit-header">
            <button onClick={() => setEditMode(false)} className="po-back">Cancel</button>
            <span>Edit info</span>
            <button onClick={handleEditSave} className="po-done" disabled={loading}>
              {loading ? 'Saving...' : 'Done'}
            </button>
          </div>
          <div className="po-edit-preview">
            {post.mediaType === 'video'
              ? <video src={post.videoUrl} className="po-edit-img" />
              : <img src={post.imageUrl} alt="post" className="po-edit-img" />}
          </div>
          <div className="po-edit-fields">
            <textarea
              className="po-edit-textarea"
              value={caption}
              onChange={e => setCaption(e.target.value)}
              placeholder="Write a caption..."
              rows={4}
              maxLength={2200}
              autoFocus
            />
            <input
              className="po-edit-input"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="Add location"
            />
          </div>
          {error && <p className="po-error">{error}</p>}
        </div>
      </div>
    );
  }

  /* ─── Main menu ────────────────────────── */
  return (
    <div className="po-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="po-sheet">
        <div className="po-handle" />

        {isOwn ? (
          <>
            <button className="po-menu-item po-menu-item--danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={18} /> Delete
            </button>
            <div className="po-divider" />
            <button className="po-menu-item" onClick={() => setEditMode(true)}>
              <Edit2 size={18} /> Edit
            </button>
            <div className="po-divider" />
            <button className="po-menu-item" onClick={handleArchive}>
              <Archive size={18} />
              {post.isArchived ? 'Unarchive' : 'Archive'}
            </button>
            <div className="po-divider" />
          </>
        ) : (
          <button className="po-menu-item po-menu-item--danger">
            Report
          </button>
        )}

        <button className="po-menu-item" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
};

export default PostOptionsMenu;
