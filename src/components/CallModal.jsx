import React, { useEffect, useState } from 'react';
import { X, Phone, Video, Mic, MicOff, VideoOff, PhoneOff } from 'lucide-react';
import './CallModal.css';

const CallModal = ({ user, type, onClose }) => {
  const [status, setStatus] = useState('Calling...');
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setStatus('Ringing...');
    }, 2000);
    
    // Simulate connection after 5s
    const connectTimer = setTimeout(() => {
      setStatus('Connected');
    }, 5000);

    return () => {
      clearTimeout(timer);
      clearTimeout(connectTimer);
    };
  }, []);

  useEffect(() => {
    if (status === 'Connected') {
      const interval = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [status]);

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="call-overlay">
      <div className={`call-modal ${type === 'video' ? 'video-call' : 'audio-call'}`}>
        <div className="call-user-info">
          <div className="call-avatar">
            {user.avatar ? <img src={user.avatar} alt="avatar" /> : <div className="default-avatar">{user.username[0].toUpperCase()}</div>}
          </div>
          <h2>{user.username}</h2>
          <p>{status} {status === 'Connected' && formatTime(duration)}</p>
        </div>

        {type === 'video' && status === 'Connected' && !videoOff && (
          <div className="call-video-bg">
            <video src="" autoPlay muted className="call-video-self" />
            <div className="call-video-remote">
              {/* Remote video placeholder */}
              <div className="remote-placeholder">Video from {user.username}</div>
            </div>
          </div>
        )}

        <div className="call-actions">
          <button className={`call-btn ${muted ? 'active' : ''}`} onClick={() => setMuted(!muted)}>
            {muted ? <MicOff size={24} /> : <Mic size={24} />}
          </button>
          
          {type === 'video' && (
            <button className={`call-btn ${videoOff ? 'active' : ''}`} onClick={() => setVideoOff(!videoOff)}>
              {videoOff ? <VideoOff size={24} /> : <Video size={24} />}
            </button>
          )}

          <button className="call-btn end-call" onClick={onClose}>
            <PhoneOff size={24} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CallModal;
