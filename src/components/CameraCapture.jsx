import React, { useState, useRef, useEffect } from 'react';
import { X, Camera, Zap, RefreshCw } from 'lucide-react';
import './CameraCapture.css';

const CameraCapture = ({ onClose, onCapture }) => {
  const [stream, setStream] = useState(null);
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState('image');
  const [recording, setRecording] = useState(false);
  const [facingMode, setFacingMode] = useState('user');
  
  const videoRef = useRef();
  const mediaRecorderRef = useRef();
  const chunksRef = useRef([]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [facingMode]);

  const startCamera = async () => {
    stopCamera();
    try {
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode }, 
        audio: true 
      });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
    } catch (err) {
      console.error("Camera access denied", err);
    }
  };

  const stopCamera = () => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
  };

  const takePhoto = () => {
    const v = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d').drawImage(v, 0, 0);
    const url = canvas.toDataURL('image/jpeg');
    setMediaUrl(url);
    setMediaType('image');
  };

  const startRecording = () => {
    setRecording(true);
    chunksRef.current = [];
    const recorder = new MediaRecorder(stream);
    mediaRecorderRef.current = recorder;
    recorder.ondataavailable = e => chunksRef.current.push(e.data);
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      setMediaUrl(url);
      setMediaType('video');
    };
    recorder.start();
  };

  const stopRecording = () => {
    setRecording(false);
    mediaRecorderRef.current?.stop();
  };

  const handleDone = () => {
    onCapture({ url: mediaUrl, type: mediaType });
    onClose();
  };

  return (
    <div className="camera-overlay">
      <div className="camera-modal">
        <button className="camera-close" onClick={onClose}><X size={30} /></button>
        
        {!mediaUrl ? (
          <div className="camera-preview-container">
            <video ref={videoRef} autoPlay playsInline muted className="camera-video" />
            <div className="camera-controls">
              <button className="camera-flip" onClick={() => setFacingMode(f => f === 'user' ? 'environment' : 'user')}>
                <RefreshCw size={24} />
              </button>
              
              <div className="camera-shutter-container">
                <button 
                  className={`camera-shutter ${recording ? 'recording' : ''}`}
                  onClick={takePhoto}
                  onMouseDown={() => {
                    this.timer = setTimeout(startRecording, 500);
                  }}
                  onMouseUp={() => {
                    clearTimeout(this.timer);
                    if (recording) stopRecording();
                  }}
                />
                <p>{recording ? 'Recording...' : 'Tap for photo, hold for video'}</p>
              </div>
              
              <div className="camera-empty" />
            </div>
          </div>
        ) : (
          <div className="camera-result-container">
            {mediaType === 'video' ? (
              <video src={mediaUrl} autoPlay loop className="camera-video" />
            ) : (
              <img src={mediaUrl} alt="captured" className="camera-video" />
            )}
            <div className="camera-result-actions">
              <button className="camera-retake" onClick={() => setMediaUrl('')}>Retake</button>
              <button className="camera-send" onClick={handleDone}>Send</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CameraCapture;
