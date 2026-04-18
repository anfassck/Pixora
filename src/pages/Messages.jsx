import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Send, Search, ArrowLeft, Mic, MicOff, Image, X, Play, Pause, Video, Phone, Camera, Info } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import CameraCapture from '../components/CameraCapture';
import CallModal from '../components/CallModal';
import './Messages.css';

const Avatar = ({ user, size = 44 }) => (
  <div className="msg-avatar" style={{ width: size, height: size }}>
    {user?.avatar
      ? <img src={user.avatar} alt={user.username} />
      : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: size * 0.35 }}>
          {user?.username?.[0]?.toUpperCase() ?? '?'}
        </div>}
  </div>
);

// Voice player component
const VoiceMessage = ({ url }) => {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(new Audio(url));

  useEffect(() => {
    const audio = audioRef.current;
    const onEnd = () => { setPlaying(false); setProgress(0); };
    const onTime = () => setProgress((audio.currentTime / audio.duration) * 100 || 0);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('timeupdate', onTime);
    return () => { audio.removeEventListener('ended', onEnd); audio.removeEventListener('timeupdate', onTime); audio.pause(); };
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (playing) { audio.pause(); setPlaying(false); }
    else { audio.play(); setPlaying(true); }
  };

  return (
    <div className="voice-msg">
      <button className="voice-play-btn" onClick={toggle}>
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
      <div className="voice-bar">
        <div className="voice-bar-fill" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
};

const Messages = () => {
  const { currentUser } = useAuth();
  const location = useLocation();

  const [users, setUsers]           = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages]     = useState([]);
  const [input, setInput]           = useState('');
  const [search, setSearch]         = useState('');
  const [sending, setSending]       = useState(false);
  const [recording, setRecording]   = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [mediaPreview, setMediaPreview] = useState(null); // {url, type, file}
  const [showCamera, setShowCamera] = useState(false);
  const [activeCall, setActiveCall] = useState(null); // {user, type}
  
  const msgEndRef    = useRef();
  const pollRef      = useRef();
  const fileInputRef = useRef();
  const mediaRecRef  = useRef();
  const recTimerRef  = useRef();

  // Load ALL users (not just non-following)
  useEffect(() => {
    axios.get('/api/users/all')
      .then(res => setUsers(res.data))
      .catch(console.error);
  }, []);

  // Auto-open chat from profile ?chat= param
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const chatId = params.get('chat');
    if (chatId && users.length > 0) {
      const user = users.find(u => u._id === chatId);
      if (user) openChat(user);
    }
  }, [users, location.search]);

  // Scroll to bottom
  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Poll every 3s — use ref to avoid stale closure
  const activeChatRef = useRef(null);
  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  useEffect(() => {
    if (!activeChat) return;
    const fetchMsgs = () => {
      const chat = activeChatRef.current;
      if (!chat) return;
      axios.get(`/api/messages/${chat._id}`)
        .then(res => setMessages(res.data))
        .catch(err => console.error('Poll error:', err.response?.data || err.message));
    };
    fetchMsgs();
    pollRef.current = setInterval(fetchMsgs, 3000);
    return () => clearInterval(pollRef.current);
  }, [activeChat?._id]);

  const openChat = (user) => {
    clearInterval(pollRef.current);
    setActiveChat(user);
    setMessages([]);
    setInput('');
    setMediaPreview(null);
  };

  // Send text message
  const sendMessage = async () => {
    if ((!input.trim() && !mediaPreview) || sending) return;
    setSending(true);
    try {
      if (mediaPreview?.file) {
        // Upload file first
        const form = new FormData();
        form.append('file', mediaPreview.file);
        await axios.post(`/api/messages/${activeChat._id}/media`, form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setMediaPreview(null);
      } else if (mediaPreview?.url) {
        // Reel / external URL share
        await axios.post(`/api/messages/${activeChat._id}`, {
          text: input.trim() || '',
          mediaUrl: mediaPreview.url,
          mediaType: mediaPreview.type,
        });
        setMediaPreview(null);
      } else {
        await axios.post(`/api/messages/${activeChat._id}`, { text: input.trim() });
      }
      setInput('');
      const res = await axios.get(`/api/messages/${activeChat._id}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Send failed:', err.response?.data || err.message);
    } finally {
      setSending(false);
    }
  };

  // Pick image/video from gallery
  const pickMedia = () => fileInputRef.current?.click();
  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video/') ? 'video' : 'image';
    setMediaPreview({ url, type, file });
    e.target.value = '';
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], `voice_${Date.now()}.webm`, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setMediaPreview({ url, type: 'voice', file });
        setRecording(false);
        setRecordTime(0);
        clearInterval(recTimerRef.current);
      };
      mediaRecRef.current = rec;
      rec.start();
      setRecording(true);
      setRecordTime(0);
      recTimerRef.current = setInterval(() => setRecordTime(t => t + 1), 1000);
    } catch (err) {
      alert('Microphone permission denied');
    }
  };

  const stopRecording = () => {
    mediaRecRef.current?.stop();
    clearInterval(recTimerRef.current);
  };

  const filteredUsers = users.filter(u =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.fullName?.toLowerCase().includes(search.toLowerCase())
  );

  const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const renderBubble = (msg) => {
    switch (msg.mediaType) {
      case 'image':
        return <img src={msg.mediaUrl} alt="img" className="msg-media-img" />;
      case 'video':
      case 'reel':
        return <video src={msg.mediaUrl} className="msg-media-video" controls />;
      case 'voice':
        return <VoiceMessage url={msg.mediaUrl} />;
      default:
        return <span>{msg.text}</span>;
    }
  };

  return (
    <div className="messages-page">
      {/* Left: Chat List */}
      <div className={`chat-list ${activeChat ? 'chat-list--hidden' : ''}`}>
        <div className="chat-list-header">
          <span className="chat-list-title">{currentUser?.username}</span>
        </div>

        <div className="chat-search">
          <Search size={14} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="chat-list-label">Users</div>

        {filteredUsers.length === 0 && (
          <div className="chat-empty-list">
            <div style={{ fontSize: 40 }}>💬</div>
            <p>No users found</p>
          </div>
        )}

        {filteredUsers.map(user => (
          <div
            key={user._id}
            className={`chat-user-row ${activeChat?._id === user._id ? 'active' : ''}`}
            onClick={() => openChat(user)}
          >
            <div className="chat-user-avatar-wrap">
              <Avatar user={user} size={50} />
            </div>
            <div className="chat-user-info">
              <div className="chat-user-name">{user.username}</div>
              {user.fullName && <div className="chat-user-preview">{user.fullName}</div>}
            </div>
          </div>
        ))}
      </div>

      {/* Right: Chat Window */}
      <div className={`chat-window ${activeChat ? 'chat-window--active' : ''}`}>
        {!activeChat ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">💬</div>
            <h3>Your messages</h3>
            <p>Select a user to start chatting</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="chat-header">
              <button className="chat-back" onClick={() => { clearInterval(pollRef.current); setActiveChat(null); }}>
                <ArrowLeft size={22} />
              </button>
              <Link to={`/profile/${activeChat._id}`} className="chat-header-user">
                <Avatar user={activeChat} size={36} />
                <div className="chat-header-name">{activeChat.username}</div>
              </Link>
              <div className="chat-header-actions">
                <button className="chat-icon-btn" onClick={() => setActiveCall({ user: activeChat, type: 'audio' })}><Phone size={22} /></button>
                <button className="chat-icon-btn" onClick={() => setActiveCall({ user: activeChat, type: 'video' })}><Video size={24} /></button>
                <button className="chat-icon-btn"><Info size={22} /></button>
              </div>
            </div>

            {/* Messages */}
            <div className="chat-messages">
              <div className="chat-profile-top">
                <Avatar user={activeChat} size={64} />
                <div className="chat-profile-name">{activeChat.username}</div>
                {activeChat.fullName && <div className="chat-profile-sub">{activeChat.fullName}</div>}
                <Link to={`/profile/${activeChat._id}`} className="chat-view-profile-btn">View profile</Link>
              </div>

              {messages.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', margin: '20px 0' }}>
                  No messages yet. Say hi! 👋
                </div>
              )}

              {messages.map(msg => {
                const senderId = (msg.sender?._id || msg.sender || '').toString();
                const myId     = (currentUser?._id || '').toString();
                const isMe     = senderId === myId;
                return (
                  <div key={msg._id} className={`msg-row ${isMe ? 'msg-row--me' : 'msg-row--them'}`}>
                    {!isMe && <div className="msg-avatar-sm"><Avatar user={activeChat} size={28} /></div>}
                    <div className={`msg-bubble ${isMe ? 'msg-bubble--me' : 'msg-bubble--them'} ${msg.mediaType !== 'text' ? 'msg-bubble--media' : ''}`}>
                      {renderBubble(msg)}
                    </div>
                  </div>
                );
              })}
              <div ref={msgEndRef} />
            </div>

            {/* Media preview */}
            {mediaPreview && (
              <div className="chat-media-preview">
                {mediaPreview.type === 'image' && <img src={mediaPreview.url} alt="preview" />}
                {(mediaPreview.type === 'video' || mediaPreview.type === 'reel') && <video src={mediaPreview.url} controls />}
                {mediaPreview.type === 'voice' && <VoiceMessage url={mediaPreview.url} />}
                <button className="chat-media-remove" onClick={() => setMediaPreview(null)}><X size={16} /></button>
              </div>
            )}

            {/* Input bar */}
            <div className="chat-input-bar">
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                style={{ display: 'none' }}
                onChange={onFileChange}
              />

              {/* Camera button */}
              <button className="chat-icon-btn" onClick={() => setShowCamera(true)} title="Take photo/video">
                <Camera size={24} />
              </button>

              {/* Gallery button */}
              <button className="chat-icon-btn" onClick={pickMedia} title="Send photo/video">
                <Image size={22} />
              </button>

              {/* Recording indicator or text input */}
              {recording ? (
                <div className="chat-recording-bar">
                  <span className="rec-dot" /> Recording {formatTime(recordTime)}
                </div>
              ) : (
                <input
                  type="text"
                  className="chat-input"
                  placeholder="Message..."
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
                />
              )}

              {/* Mic or Send */}
              {input.trim() || mediaPreview ? (
                <button className="chat-send-btn" onClick={sendMessage} disabled={sending}>
                  <Send size={20} />
                </button>
              ) : recording ? (
                <button className="chat-icon-btn chat-send-btn" onClick={stopRecording} title="Stop & send">
                  <MicOff size={22} style={{ color: 'red' }} />
                </button>
              ) : (
                <button className="chat-icon-btn" onClick={startRecording} title="Hold to record voice">
                  <Mic size={22} />
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {showCamera && (
        <CameraCapture 
          onClose={() => setShowCamera(false)}
          onCapture={(media) => {
            setMediaPreview(media);
            setShowCamera(false);
          }}
        />
      )}

      {activeCall && (
        <CallModal 
          user={activeCall.user}
          type={activeCall.type}
          onClose={() => setActiveCall(null)}
        />
      )}
    </div>
  );
};

export default Messages;
