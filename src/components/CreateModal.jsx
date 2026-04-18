import React, { useState, useRef, useCallback, useEffect } from 'react';
import axios from 'axios';
import { X, Image as ImageIcon, ChevronLeft, Smile, Camera, Video, Upload } from 'lucide-react';
import './CreateModal.css';

/* ──────────────────────────────────────────────
   Instagram-style Create Post Modal
   Steps: 1=choose type → 2=upload/camera → 3=caption/share
   ────────────────────────────────────────────── */

const CreateModal = ({ onClose, currentUser }) => {
  const [step, setStep]           = useState(1);          // 1=upload, 2=preview, 3=caption
  const [file, setFile]           = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [mediaType, setMediaType] = useState('image');    // 'image' | 'video'
  const [caption, setCaption]     = useState('');
  const [location, setLocation]   = useState('');
  const [loading, setLoading]     = useState(false);
  const [dragging, setDragging]   = useState(false);
  const [error, setError]         = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [cameraMode, setCameraMode] = useState(false);

  // Camera state
  const [cameraStream, setCameraStream] = useState(null);
  const [captureMode, setCaptureMode]   = useState('photo'); // 'photo'|'video'
  const [isRecording, setIsRecording]   = useState(false);
  const [recordedChunks, setRecordedChunks] = useState([]);

  const fileInputRef   = useRef();
  const videoPreviewRef = useRef();  // camera live view
  const mediaRecorderRef = useRef();

  // Cleanup camera on unmount
  useEffect(() => {
    return () => stopCamera();
  }, []);

  // Attach stream to video element
  useEffect(() => {
    if (cameraStream && videoPreviewRef.current) {
      videoPreviewRef.current.srcObject = cameraStream;
    }
  }, [cameraStream, cameraMode]);

  /* ── Camera control ─────────────────────── */
  const startCamera = async (mode = 'photo') => {
    try {
      const constraints = {
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: mode === 'video',
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(stream);
      setCameraMode(true);
      setCaptureMode(mode);
      setError('');
    } catch (err) {
      setError('Camera access denied. Please allow camera permission.');
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(t => t.stop());
      setCameraStream(null);
    }
    setCameraMode(false);
    setIsRecording(false);
  };

  const capturePhoto = () => {
    const video = videoPreviewRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setPreviewUrl(dataUrl);
    setMediaType('image');
    setFile(null); // base64 — no File object needed
    stopCamera();
    setStep(2);
  };

  const startRecording = () => {
    if (!cameraStream) return;
    const chunks = [];
    setRecordedChunks([]);
    const rec = new MediaRecorder(cameraStream, { mimeType: 'video/webm;codecs=vp9,opus' });
    rec.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url  = URL.createObjectURL(blob);
      const fileObj = new File([blob], 'recording.webm', { type: 'video/webm' });
      setFile(fileObj);
      setPreviewUrl(url);
      setMediaType('video');
      stopCamera();
      setStep(2);
    };
    mediaRecorderRef.current = rec;
    rec.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
  };

  /* ── File pick / drag-drop ──────────────── */
  const handleFile = useCallback((f) => {
    if (!f) return;
    const isVideo = f.type.startsWith('video/');
    const isImage = f.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setError('Please select an image or video file.');
      return;
    }
    setError('');
    setFile(f);
    setMediaType(isVideo ? 'video' : 'image');
    const reader = new FileReader();
    reader.onload = e => {
      setPreviewUrl(e.target.result);
      setStep(2);
    };
    reader.readAsDataURL(f);
  }, []);

  const onFileChange = e => handleFile(e.target.files[0]);
  const onDrop = useCallback(e => {
    e.preventDefault(); setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }, [handleFile]);

  /* ── Upload + share ─────────────────────── */
  const handleShare = async () => {
    if (!previewUrl) return;
    setLoading(true); setError(''); setUploadProgress(0);

    try {
      let imageUrl = '';
      let videoUrl = '';

      if (file) {
        // Real file → upload to server
        const formData = new FormData();
        formData.append('file', file);
        const res = await axios.post('/api/upload/media', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          withCredentials: true,
          onUploadProgress: e => setUploadProgress(Math.round((e.loaded / e.total) * 100)),
        });
        if (mediaType === 'video') videoUrl = res.data.url;
        else                       imageUrl = res.data.url;
      } else {
        // Camera photo (base64) or URL → send directly
        imageUrl = previewUrl;
      }

      await axios.post('/api/posts', {
        imageUrl, videoUrl, mediaType, caption, location,
      }, { withCredentials: true });

      onClose();
      window.location.reload();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to share. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const stepTitle = { 1: 'Create new post', 2: 'Crop', 3: 'Create new post' };

  /* ── RENDER ─────────────────────────────── */
  return (
    <div className="ig-modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={`ig-modal ${step === 1 && !cameraMode ? 'ig-modal--small' : 'ig-modal--large'}`}>

        {/* Header */}
        <div className="ig-modal__header">
          {(step > 1 || cameraMode) && (
            <button className="ig-modal__back" onClick={() => {
              if (cameraMode) { stopCamera(); return; }
              setStep(step - 1);
              if (step === 2) { setPreviewUrl(''); setFile(null); }
            }}>
              <ChevronLeft size={24} />
            </button>
          )}
          <span className="ig-modal__title">
            {cameraMode ? (captureMode === 'video' ? 'Record Video' : 'Take Photo') : stepTitle[step]}
          </span>
          {step === 2 && !cameraMode && (
            <button className="ig-modal__next" onClick={() => setStep(3)}>Next</button>
          )}
          {step === 3 && (
            <button className="ig-modal__share" onClick={handleShare} disabled={loading}>
              {loading ? `Sharing${uploadProgress > 0 ? ` ${uploadProgress}%` : '...'}` : 'Share'}
            </button>
          )}
        </div>

        {/* STEP 1: Upload Options */}
        {step === 1 && !cameraMode && (
          <div
            className={`ig-upload-zone ${dragging ? 'ig-upload-zone--dragging' : ''}`}
            onDrop={onDrop}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              style={{ display: 'none' }}
              onChange={onFileChange}
            />
            <div className="ig-upload-zone__icon">
              <ImageIcon size={72} strokeWidth={1} />
            </div>
            <p className="ig-upload-zone__text">Drag photos and videos here</p>

            {/* Three action buttons */}
            <div className="ig-upload-zone__actions">
              <button
                className="ig-upload-zone__btn"
                onClick={() => fileInputRef.current.click()}
              >
                <Upload size={16} />
                Select from device
              </button>
              <button
                className="ig-upload-zone__btn ig-upload-zone__btn--secondary"
                onClick={() => startCamera('photo')}
              >
                <Camera size={16} />
                Take a photo
              </button>
              <button
                className="ig-upload-zone__btn ig-upload-zone__btn--secondary"
                onClick={() => startCamera('video')}
              >
                <Video size={16} />
                Record video
              </button>
            </div>

            {error && <p className="ig-upload-zone__error">{error}</p>}
          </div>
        )}

        {/* CAMERA MODE */}
        {cameraMode && (
          <div className="ig-camera">
            <video
              ref={videoPreviewRef}
              autoPlay
              muted
              playsInline
              className="ig-camera__video"
            />
            <div className="ig-camera__controls">
              {captureMode === 'photo' ? (
                <button className="ig-camera__shutter" onClick={capturePhoto} title="Take photo">
                  <div className="ig-camera__shutter-inner" />
                </button>
              ) : isRecording ? (
                <button className="ig-camera__shutter ig-camera__shutter--recording" onClick={stopRecording} title="Stop recording">
                  <div className="ig-camera__shutter-stop" />
                </button>
              ) : (
                <button className="ig-camera__shutter ig-camera__shutter--video" onClick={startRecording} title="Start recording">
                  <div className="ig-camera__shutter-rec" />
                </button>
              )}
            </div>
            {isRecording && <div className="ig-camera__rec-badge">● REC</div>}
            {error && <p className="ig-upload-zone__error" style={{ margin: '8px 16px' }}>{error}</p>}
          </div>
        )}

        {/* STEP 2: Preview */}
        {step === 2 && !cameraMode && (
          <div className="ig-preview">
            <div className="ig-preview__image-wrap">
              {mediaType === 'video' ? (
                <video src={previewUrl} className="ig-preview__image" controls autoPlay muted loop />
              ) : (
                <img src={previewUrl} alt="Preview" className="ig-preview__image" />
              )}
            </div>
          </div>
        )}

        {/* STEP 3: Caption */}
        {step === 3 && !cameraMode && (
          <div className="ig-caption-step">
            {/* Left: preview */}
            <div className="ig-caption-step__left">
              {mediaType === 'video' ? (
                <video src={previewUrl} className="ig-caption-step__img" autoPlay muted loop />
              ) : (
                <img src={previewUrl} alt="Preview" className="ig-caption-step__img" />
              )}
            </div>

            {/* Right: form */}
            <div className="ig-caption-step__right">
              <div className="ig-caption-step__user">
                <div className="ig-caption-step__avatar">
                  {currentUser?.avatar
                    ? <img src={currentUser.avatar} alt="avatar" />
                    : <div className="ig-caption-step__avatar-placeholder">
                        {currentUser?.username?.[0]?.toUpperCase() || 'U'}
                      </div>}
                </div>
                <span className="ig-caption-step__username">
                  {currentUser?.username || 'username'}
                </span>
              </div>

              <textarea
                className="ig-caption-step__textarea"
                placeholder="Write a caption..."
                value={caption}
                onChange={e => setCaption(e.target.value)}
                maxLength={2200}
                autoFocus
              />

              <div className="ig-caption-step__bottom">
                <button className="ig-caption-step__emoji"><Smile size={20} color="var(--text-muted)" /></button>
                <span className="ig-caption-step__charcount">{caption.length}/2,200</span>
              </div>

              <div className="ig-caption-step__divider" />

              {/* Location */}
              <div className="ig-caption-step__field">
                <input
                  type="text"
                  placeholder="Add location"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  className="ig-caption-step__input"
                />
              </div>

              <div className="ig-caption-step__divider" />

              {/* Media type badge */}
              <div className="ig-caption-step__meta">
                <span className="ig-caption-step__media-badge">
                  {mediaType === 'video' ? '🎬 Video' : '📸 Photo'}
                </span>
              </div>

              {/* Upload progress bar */}
              {loading && uploadProgress > 0 && (
                <div className="ig-upload-progress">
                  <div className="ig-upload-progress__bar" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}

              {error && <p className="ig-caption-step__error">{error}</p>}
            </div>
          </div>
        )}
      </div>

      {/* Close button */}
      <button className="ig-modal__close" onClick={onClose}>
        <X size={28} />
      </button>
    </div>
  );
};

export default CreateModal;
