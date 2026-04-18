import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { X, Image as ImageIcon, Camera, Upload } from 'lucide-react';
import './StoryModal.css';

/* Story Create Modal – Instagram style */
const StoryModal = ({ onClose, currentUser }) => {
  const [step, setStep]         = useState('choose'); // 'choose'|'preview'
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState('image');
  const [file, setFile]         = useState(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const [stream, setStream]     = useState(null);

  const fileRef  = useRef();
  const videoRef = useRef();

  useEffect(() => () => stream?.getTracks().forEach(t => t.stop()), [stream]);

  useEffect(() => {
    if (stream && videoRef.current) videoRef.current.srcObject = stream;
  }, [stream, cameraOn]);

  const handleFile = (f) => {
    if (!f) return;
    setFile(f);
    setMediaType(f.type.startsWith('video/') ? 'video' : 'image');
    const reader = new FileReader();
    reader.onload = e => { setMediaUrl(e.target.result); setStep('preview'); };
    reader.readAsDataURL(f);
  };

  const startCamera = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      setStream(s);
      setCameraOn(true);
    } catch { setError('Camera permission denied'); }
  };

  const capturePhoto = () => {
    const v = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth; canvas.height = v.videoHeight;
    canvas.getContext('2d').drawImage(v, 0, 0);
    const url = canvas.toDataURL('image/jpeg', 0.9);
    stream?.getTracks().forEach(t => t.stop());
    setStream(null); setCameraOn(false);
    setMediaUrl(url); setMediaType('image'); setFile(null);
    setStep('preview');
  };

  const handleShare = async () => {
    if (!mediaUrl) return;
    setLoading(true); setError('');
    try {
      let uploadedUrl = mediaUrl;
      if (file) {
        const formData = new FormData();
        formData.append('file', file);
        const res = await axios.post('/api/upload/media', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true,
        });
        uploadedUrl = res.data.url;
      }
      await axios.post('/api/stories', {
        mediaUrl: uploadedUrl,
        mediaType,
        duration: 5,
      }, { withCredentials: true });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post story');
    } finally { setLoading(false); }
  };

  return (
    <div className="story-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="story-modal">
        {/* Header */}
        <div className="story-modal__header">
          {step === 'preview' && (
            <button className="story-modal__back" onClick={() => { setStep('choose'); setMediaUrl(''); }}>‹</button>
          )}
          <span>Add to story</span>
          {step === 'preview' && (
            <button className="story-modal__share" onClick={handleShare} disabled={loading}>
              {loading ? 'Posting...' : 'Share'}
            </button>
          )}
        </div>

        {/* Choose step */}
        {step === 'choose' && !cameraOn && (
          <div className="story-choose">
            <input ref={fileRef} type="file" accept="image/*,video/*" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
            <div className="story-choose__icon"><ImageIcon size={56} strokeWidth={1} /></div>
            <p className="story-choose__text">Share a photo or video</p>
            <div className="story-choose__btns">
              <button className="story-choose__btn" onClick={() => fileRef.current.click()}>
                <Upload size={16} /> Choose from device
              </button>
              <button className="story-choose__btn story-choose__btn--sec" onClick={startCamera}>
                <Camera size={16} /> Open camera
              </button>
            </div>
            {error && <p className="story-error">{error}</p>}
          </div>
        )}

        {/* Camera step */}
        {cameraOn && (
          <div className="story-camera">
            <video ref={videoRef} autoPlay muted playsInline className="story-camera__video" />
            <div className="story-camera__controls">
              <button className="story-shutter" onClick={capturePhoto}>
                <div className="story-shutter__inner" />
              </button>
            </div>
          </div>
        )}

        {/* Preview step */}
        {step === 'preview' && (
          <div className="story-preview">
            <div className="story-preview__media">
              {mediaType === 'video'
                ? <video src={mediaUrl} autoPlay muted loop className="story-preview__img" />
                : <img src={mediaUrl} alt="story" className="story-preview__img" />}
              {/* Story overlay with gradient */}
              <div className="story-preview__gradient" />
              <div className="story-preview__user">
                <div className="story-preview__avatar">
                  {currentUser?.avatar
                    ? <img src={currentUser.avatar} alt="you" />
                    : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 14 }}>
                        {currentUser?.username?.[0]?.toUpperCase()}
                      </div>}
                </div>
                <span>{currentUser?.username}</span>
              </div>
            </div>
            {error && <p className="story-error">{error}</p>}
          </div>
        )}
      </div>
      <button className="story-modal__close" onClick={onClose}><X size={26} /></button>
    </div>
  );
};

export default StoryModal;
