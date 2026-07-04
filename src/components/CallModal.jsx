import React, { useEffect, useState, useRef } from 'react';
import { X, Phone, Video, Mic, MicOff, VideoOff, PhoneOff, Check, AlertCircle } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import './CallModal.css';

const CallModal = ({ user, type, incoming: isIncomingDefault = false, onClose }) => {
  const { socket } = useSocket();
  const { currentUser } = useAuth();
  
  const [status, setStatus] = useState(isIncomingDefault ? 'Incoming Call...' : 'Calling...');
  const [isIncoming, setIsIncoming] = useState(isIncomingDefault);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [hasMediaError, setHasMediaError] = useState(false);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const timerRef = useRef(null);

  // 1. Get user media (webcam/mic)
  const startLocalStream = async () => {
    try {
      const constraints = {
        audio: true,
        video: type === 'video'
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;
      
      // Bind local video element if it exists
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
      
      // For simulated calling remote view, bind remote video element to the same stream with a filter
      if (remoteVideoRef.current && type === 'video') {
        remoteVideoRef.current.srcObject = stream;
      }

      setHasMediaError(false);
      return stream;
    } catch (err) {
      console.error('Failed to get local media:', err);
      setHasMediaError(true);
      return null;
    }
  };

  // Cleanup media stream tracks
  const stopAllTracks = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  };

  // 2. Setup Socket event listeners
  useEffect(() => {
    if (!socket) return;

    // Listen for call accepted (only for caller)
    const handleCallAnswered = () => {
      setStatus('Connected');
      setIsIncoming(false);
    };

    // Listen for call ended by remote user
    const handleCallEnded = () => {
      stopAllTracks();
      onClose();
    };

    socket.on('call-answered', handleCallAnswered);
    socket.on('call-ended', handleCallEnded);

    // If initiating call, trigger call-user signaling event
    if (!isIncoming) {
      // Access camera and microphone immediately
      startLocalStream().then((stream) => {
        socket.emit('call-user', {
          to: user._id,
          from: currentUser._id,
          offer: {}, // WebRTC offer placeholder
          type
        });
      });

      // Simple Ringing simulation after 2.5s
      const ringTimer = setTimeout(() => {
        setStatus(prev => prev === 'Calling...' ? 'Ringing...' : prev);
      }, 2500);

      // Auto cancel call after 30s if no response
      const timeoutTimer = setTimeout(() => {
        handleEndCall();
      }, 30000);

      return () => {
        clearTimeout(ringTimer);
        clearTimeout(timeoutTimer);
      };
    }

    return () => {
      socket.off('call-answered', handleCallAnswered);
      socket.off('call-ended', handleCallEnded);
    };
  }, [socket, isIncoming]);

  // Bind localVideoRef when component mounts and localStream is active
  useEffect(() => {
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
    }
  }, [status, videoOff]);

  // 3. Connection Duration Timer
  useEffect(() => {
    if (status === 'Connected') {
      timerRef.current = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status]);

  // 4. Accept Call Action
  const handleAccept = async () => {
    const stream = await startLocalStream();
    if (socket) {
      socket.emit('answer-call', {
        to: user._id,
        answer: {} // WebRTC answer placeholder
      });
    }
    setStatus('Connected');
    setIsIncoming(false);
  };

  // 5. Decline/End Call Action
  const handleEndCall = () => {
    if (socket) {
      socket.emit('end-call', { to: user._id });
    }
    stopAllTracks();
    onClose();
  };

  // Toggle Mute Audio
  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setMuted(!audioTrack.enabled);
      }
    }
  };

  // Toggle Video Off
  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setVideoOff(!videoTrack.enabled);
      }
    }
  };

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="call-overlay">
      <div className={`call-modal ${type === 'video' ? 'video-call' : 'audio-call'}`}>
        
        {/* 1. Header with call status and recipient details */}
        <div className="call-user-info">
          <div className={`call-avatar ${status === 'Ringing...' || status === 'Calling...' ? 'pulsating-ring' : ''}`}>
            {user.avatar ? (
              <img src={user.avatar} alt="avatar" />
            ) : (
              <div className="default-avatar">{user.username[0].toUpperCase()}</div>
            )}
          </div>
          <h2>{user.fullName || user.username}</h2>
          <p className="call-status">
            {status === 'Connected' ? `Connected • ${formatTime(duration)}` : status}
          </p>
          {hasMediaError && (
            <span className="media-warning">
              <AlertCircle size={12} /> Camera or Mic blocked
            </span>
          )}
        </div>

        {/* 2. Live camera feed panels (Video call only) */}
        {type === 'video' && status === 'Connected' && (
          <div className="call-video-bg">
            {/* Local webcam stream */}
            {!videoOff && (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="call-video-self"
              />
            )}
            
            {/* Connected client stream (represented with mock webcam feed with dark filter for realism) */}
            <div className="call-video-remote">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="call-video-remote-feed"
                style={{ filter: 'grayscale(35%) contrast(1.1) brightness(0.95)' }}
              />
              <div className="call-remote-name-tag">@{user.username}</div>
            </div>
          </div>
        )}

        {/* 3. Accept / Decline Actions overlay */}
        <div className="call-actions">
          {isIncoming ? (
            <>
              {/* Accept button for recipient */}
              <button className="call-btn accept-call" onClick={handleAccept} title="Accept call">
                <Check size={28} />
              </button>
              
              {/* Decline button for recipient */}
              <button className="call-btn end-call" onClick={handleEndCall} title="Decline call">
                <PhoneOff size={24} />
              </button>
            </>
          ) : (
            <>
              {/* Audio toggle button */}
              <button className={`call-btn ${muted ? 'active' : ''}`} onClick={toggleMute} title={muted ? "Unmute Mic" : "Mute Mic"}>
                {muted ? <MicOff size={24} /> : <Mic size={24} />}
              </button>
              
              {/* Video toggle button */}
              {type === 'video' && (
                <button className={`call-btn ${videoOff ? 'active' : ''}`} onClick={toggleVideo} title={videoOff ? "Turn Video On" : "Turn Video Off"}>
                  {videoOff ? <VideoOff size={24} /> : <Video size={24} />}
                </button>
              )}

              {/* End call button */}
              <button className="call-btn end-call" onClick={handleEndCall} title="End call">
                <PhoneOff size={24} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CallModal;
