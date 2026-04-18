import React, { useState, useRef } from 'react';
import axios from 'axios';
import { X, Camera, Globe, Lock } from 'lucide-react';
import './EditProfileModal.css';

const EditProfileModal = ({ user, onClose, onSave }) => {
  const [form, setForm] = useState({
    fullName:  user?.fullName  || '',
    username:  user?.username  || '',
    bio:       user?.bio       || '',
    website:   user?.website   || '',
    isPrivate: user?.isPrivate || false,
  });
  const [avatar, setAvatar]       = useState(user?.avatar || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const fileRef = useRef();

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = ev => setAvatar(ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setLoading(true); setError('');
    try {
      let avatarUrl = user?.avatar || '';

      // Upload new avatar if selected
      if (avatarFile) {
        const formData = new FormData();
        formData.append('avatar', avatarFile);
        const res = await axios.post('/api/upload/avatar', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true,
        });
        avatarUrl = res.data.avatar;
      }

      // Update profile
      const res = await axios.put('/api/users/edit', {
        fullName:  form.fullName,
        bio:       form.bio,
        website:   form.website,
        avatar:    avatarUrl,
        isPrivate: form.isPrivate,
      }, { withCredentials: true });

      onSave(res.data); // update parent state
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ep-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="ep-modal">
        {/* Header */}
        <div className="ep-header">
          <button className="ep-close" onClick={onClose}><X size={22} /></button>
          <span className="ep-title">Edit profile</span>
          <button className="ep-save-btn" onClick={handleSave} disabled={loading}>
            {loading ? 'Saving...' : 'Done'}
          </button>
        </div>

        {/* Avatar */}
        <div className="ep-avatar-section">
          <div className="ep-avatar-wrap" onClick={() => fileRef.current.click()}>
            {avatar
              ? <img src={avatar} alt="avatar" className="ep-avatar-img" />
              : <div className="ep-avatar-placeholder">{form.fullName?.[0]?.toUpperCase() || '?'}</div>}
            <div className="ep-avatar-overlay">
              <Camera size={20} color="white" />
            </div>
          </div>
          <button className="ep-change-photo" onClick={() => fileRef.current.click()}>
            Change profile photo
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleAvatarChange}
          />
        </div>

        {/* Form fields */}
        <div className="ep-form">
          <div className="ep-field">
            <label className="ep-label">Name</label>
            <input
              className="ep-input"
              value={form.fullName}
              onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
              placeholder="Full name"
              maxLength={50}
            />
          </div>

          <div className="ep-field">
            <label className="ep-label">Username</label>
            <input
              className="ep-input ep-input--disabled"
              value={form.username}
              readOnly
              title="Username cannot be changed here"
            />
          </div>

          <div className="ep-field">
            <label className="ep-label">Bio</label>
            <textarea
              className="ep-input ep-textarea"
              value={form.bio}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
              placeholder="Bio (max 150 characters)"
              maxLength={150}
              rows={3}
            />
            <span className="ep-char-count">{form.bio.length}/150</span>
          </div>

          <div className="ep-field">
            <label className="ep-label">Website</label>
            <input
              className="ep-input"
              value={form.website}
              onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
              placeholder="Website URL"
              type="url"
            />
          </div>

          {/* Privacy Toggle */}
          <div className="ep-field">
            <label className="ep-label">Account Privacy</label>
            <div className="ep-privacy-row">
              <div className="ep-privacy-info">
                {form.isPrivate
                  ? <><Lock size={16} /> <span>Private account</span></>
                  : <><Globe size={16} /> <span>Public account</span></>}
                <p className="ep-privacy-desc">
                  {form.isPrivate
                    ? 'Only approved followers can see your posts'
                    : 'Anyone can see your posts and profile'}
                </p>
              </div>
              <button
                className={`ep-toggle ${form.isPrivate ? 'ep-toggle--on' : ''}`}
                onClick={() => setForm(f => ({ ...f, isPrivate: !f.isPrivate }))}
              >
                <div className="ep-toggle__thumb" />
              </button>
            </div>
          </div>
        </div>

        {error && <p className="ep-error">{error}</p>}
      </div>
    </div>
  );
};

export default EditProfileModal;
