import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Send, Search, ArrowLeft, Mic, MicOff, Image, X,
  Play, Pause, Video, Phone, Camera, Info, Edit, Heart,
  Smile, MoreHorizontal, ChevronDown
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import CameraCapture from '../components/CameraCapture';
import { useSocket } from '../context/SocketContext';
import './Messages.css';

/* ── Avatar ─────────────────────────────────── */
const Avatar = ({ user, size = 44, showRing = false, online = false }) => (
  <div
    className={`msg-avatar-wrap ${showRing ? 'story-ring-active' : ''}`}
    style={{ width: size, height: size }}
  >
    <div className="msg-avatar" style={{ width: '100%', height: '100%' }}>
      {user?.avatar
        ? <img src={user.avatar} alt={user.username} />
        : <div className="default-avatar" style={{ fontSize: size * 0.38 }}>
            {user?.username?.[0]?.toUpperCase() ?? '?'}
          </div>}
    </div>
    {online && <span className="online-badge" />}
  </div>
);

/* ── Voice Player ────────────────────────────── */
const VoiceMessage = ({ url, isMe }) => {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(new Audio(url));

  useEffect(() => {
    const audio = audioRef.current;
    const onEnd = () => { setPlaying(false); setProgress(0); };
    const onTime = () => setProgress((audio.currentTime / audio.duration) * 100 || 0);
    audio.addEventListener('ended', onEnd);
    audio.addEventListener('timeupdate', onTime);
    return () => {
      audio.removeEventListener('ended', onEnd);
      audio.removeEventListener('timeupdate', onTime);
      audio.pause();
    };
  }, []);

  const toggle = () => {
    const audio = audioRef.current;
    if (playing) { audio.pause(); setPlaying(false); }
    else { audio.play(); setPlaying(true); }
  };

  return (
    <div className={`voice-msg ${isMe ? 'voice-msg--me' : ''}`}>
      <button className="voice-play-btn" onClick={toggle}>
        {playing ? <Pause size={14} /> : <Play size={14} />}
      </button>
      <div className="voice-waveform">
        {Array.from({ length: 18 }).map((_, i) => (
          <div
            key={i}
            className={`wave-bar ${(i / 18) * 100 < progress ? 'wave-bar--active' : ''}`}
            style={{ height: `${8 + Math.sin(i * 0.8) * 6}px` }}
          />
        ))}
      </div>
    </div>
  );
};

/* ── Floating Instant Camera (Mobile View Only) ── */
const FloatingInstantCamera = ({ onClick }) => {
  const videoRef = useRef(null);

  useEffect(() => {
    let activeStream = null;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } })
      .then(s => {
        activeStream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(err => console.log("Floating camera stream error:", err));

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  return (
    <div className="floating-instant-bubble" onClick={onClick}>
      <video ref={videoRef} autoPlay playsInline muted className="floating-video" />
      <div className="floating-camera-icon">
        <Camera size={18} color="white" />
      </div>
    </div>
  );
};

/* ── Main Component ──────────────────────────── */
const Messages = () => {
  const { currentUser } = useAuth();
  const { socket } = useSocket();
  const location = useLocation();

  const [users, setUsers]           = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages]     = useState([]);
  const [input, setInput]           = useState('');
  const [search, setSearch]         = useState('');
  const [sending, setSending]       = useState(false);
  const [recording, setRecording]   = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [activeMenuId, setActiveMenuId] = useState(null); // click/longpress msg id
  const [replyingTo, setReplyingTo] = useState(null); // reply message info
  const [showInstantCamera, setShowInstantCamera] = useState(false); // floating cam modal
  const [instantCapturedMedia, setInstantCapturedMedia] = useState(null); // captured media
  const [showFriendSelector, setShowFriendSelector] = useState(false); // friend select modal

  const msgEndRef    = useRef();
  const pollRef      = useRef();
  const fileInputRef = useRef();
  const mediaRecRef  = useRef();
  const recTimerRef  = useRef();
  const activeChatRef = useRef(null);
  const pressTimerRef = useRef(null);

  // Close message options menu on clicking elsewhere
  useEffect(() => {
    const closeMenu = () => setActiveMenuId(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const handleTouchStart = (e, msgId) => {
    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
    pressTimerRef.current = setTimeout(() => {
      setActiveMenuId(msgId);
      if (navigator.vibrate) navigator.vibrate(50);
    }, 600);
  };

  const handleTouchEnd = () => {
    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
  };

  const handleBubbleClick = (e, msgId) => {
    e.stopPropagation(); // prevent global click handler from immediately closing
    setActiveMenuId(prev => prev === msgId ? null : msgId);
  };

  // 🔔 Sockets Real-time message reactions/deletion listeners
  useEffect(() => {
    if (!socket) return;

    const handleMessageReacted = ({ messageId, reactions }) => {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, reactions } : m));
    };

    const handleMessageDeleted = ({ messageId }) => {
      setMessages(prev => prev.filter(m => m._id !== messageId));
    };

    socket.on('message-reacted', handleMessageReacted);
    socket.on('message-deleted', handleMessageDeleted);

    return () => {
      socket.off('message-reacted', handleMessageReacted);
      socket.off('message-deleted', handleMessageDeleted);
    };
  }, [socket]);

  const handleReactMessage = async (msgId, emoji) => {
    try {
      const res = await axios.put(`/api/messages/${msgId}/react`, { emoji });
      setMessages(prev => prev.map(m => m._id === msgId ? { ...m, reactions: res.data.reactions } : m));
    } catch (err) {
      console.error('Failed to react:', err);
    }
  };

  const handleUnsendMessage = async (msgId) => {
    try {
      await axios.delete(`/api/messages/${msgId}`);
      setMessages(prev => prev.filter(m => m._id !== msgId));
    } catch (err) {
      console.error('Failed to unsend message:', err);
    }
  };

  const fetchUnreadCounts = () => {
    axios.get('/api/messages/unread/counts')
      .then(res => setUnreadCounts(res.data))
      .catch(console.error);
  };

  useEffect(() => {
    axios.get('/api/users/all')
      .then(res => setUsers(res.data))
      .catch(console.error);
    fetchUnreadCounts();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const chatId = params.get('chat');
    if (chatId && users.length > 0) {
      const user = users.find(u => u._id === chatId);
      if (user) openChat(user);
    }
  }, [users, location.search]);

  useEffect(() => {
    msgEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => { activeChatRef.current = activeChat; }, [activeChat]);

  // Combined messages & unread counts polling
  useEffect(() => {
    // Poll unread counts globally if no chat is open or alongside active messages
    fetchUnreadCounts();
    const intervalId = setInterval(fetchUnreadCounts, 4000);

    if (!activeChat) {
      return () => clearInterval(intervalId);
    }

    const fetchMsgs = () => {
      const chat = activeChatRef.current;
      if (!chat) return;
      axios.get(`/api/messages/${chat._id}`)
        .then(res => {
          setMessages(res.data);
          fetchUnreadCounts(); // update unread markers after viewing
        })
        .catch(err => console.error('Poll error:', err.response?.data || err.message));
    };

    fetchMsgs();
    pollRef.current = setInterval(fetchMsgs, 3000);
    return () => {
      clearInterval(pollRef.current);
      clearInterval(intervalId);
    };
  }, [activeChat?._id]);

  const openChat = (user) => {
    clearInterval(pollRef.current);
    setActiveChat(user);
    setMessages([]);
    setInput('');
    setMediaPreview(null);
    fetchUnreadCounts();
  };

  const sendMessage = async () => {
    if ((!input.trim() && !mediaPreview) || sending) return;
    setSending(true);
    try {
      if (mediaPreview?.file) {
        const form = new FormData();
        form.append('file', mediaPreview.file);
        if (replyingTo) {
          form.append('replyTo', replyingTo._id);
        }
        await axios.post(`/api/messages/${activeChat._id}/media`, form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setMediaPreview(null);
      } else if (mediaPreview?.url) {
        await axios.post(`/api/messages/${activeChat._id}`, {
          text: input.trim() || '',
          mediaUrl: mediaPreview.url,
          mediaType: mediaPreview.type,
          replyTo: replyingTo ? replyingTo._id : null
        });
        setMediaPreview(null);
      } else {
        await axios.post(`/api/messages/${activeChat._id}`, {
          text: input.trim(),
          replyTo: replyingTo ? replyingTo._id : null
        });
      }
      setInput('');
      setReplyingTo(null);
      const res = await axios.get(`/api/messages/${activeChat._id}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Send failed:', err.response?.data || err.message);
    } finally {
      setSending(false);
    }
  };

  const handleSendInstantMedia = async (targetUserId) => {
    if (!instantCapturedMedia) return;
    try {
      let fileToUpload = null;
      if (instantCapturedMedia.url.startsWith('data:')) {
        const res = await fetch(instantCapturedMedia.url);
        const blob = await res.blob();
        fileToUpload = new File([blob], `instant_${Date.now()}.jpg`, { type: 'image/jpeg' });
      } else if (instantCapturedMedia.url.startsWith('blob:')) {
        const res = await fetch(instantCapturedMedia.url);
        const blob = await res.blob();
        fileToUpload = new File([blob], `instant_${Date.now()}.mp4`, { type: 'video/mp4' });
      }

      if (fileToUpload) {
        const form = new FormData();
        form.append('file', fileToUpload);
        await axios.post(`/api/messages/${targetUserId}/media`, form, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await axios.post(`/api/messages/${targetUserId}`, {
          mediaUrl: instantCapturedMedia.url,
          mediaType: instantCapturedMedia.type
        });
      }

      alert("Photo sent successfully!");
      setShowFriendSelector(false);
      setInstantCapturedMedia(null);
      
      if (activeChat?._id === targetUserId) {
        const res = await axios.get(`/api/messages/${targetUserId}`);
        setMessages(res.data);
      }
    } catch (err) {
      console.error("Failed to send instant media:", err);
      alert("Failed to send media.");
    }
  };

  const pickMedia = () => fileInputRef.current?.click();
  const onFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const type = file.type.startsWith('video/') ? 'video' : 'image';
    setMediaPreview({ url, type, file });
    e.target.value = '';
  };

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
    } catch {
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

  const renderBubble = (msg, isMe) => {
    switch (msg.mediaType) {
      case 'image':
        return <img src={msg.mediaUrl} alt="img" className="msg-media-img" />;
      case 'video':
      case 'reel':
        return <video src={msg.mediaUrl} className="msg-media-video" controls />;
      case 'voice':
        return <VoiceMessage url={msg.mediaUrl} isMe={isMe} />;
      default:
        return <span>{msg.text}</span>;
    }
  };

  return (
    <div className="messages-page">

      {/* ── LEFT: Chat List ─────────────────────── */}
      <div className={`chat-list ${activeChat ? 'chat-list--hidden' : ''}`}>

        {/* Header */}
        <div className="chat-list-header">
          <div className="cl-header-left">
            <span className="cl-username">{currentUser?.username}</span>
            <ChevronDown size={16} strokeWidth={2.5} className="cl-chevron" />
          </div>
          <button className="cl-compose-btn" title="New message">
            <Edit size={22} strokeWidth={1.8} />
          </button>
        </div>

        {/* Tabs */}
        <div className="cl-tabs">
          <button className="cl-tab cl-tab--active">Primary</button>
          <button className="cl-tab">General</button>
          <button className="cl-tab">Requests</button>
        </div>

        {/* Search */}
        <div className="cl-search">
          <Search size={13} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* User rows */}
        <div className="cl-list-scroll">
          {filteredUsers.length === 0 && (
            <div className="cl-empty">
              <div style={{ fontSize: 38 }}>💬</div>
              <p>No users found</p>
            </div>
          )}
          {filteredUsers.map(user => {
            const hasUnread = unreadCounts[user._id] > 0;
            return (
              <div
                key={user._id}
                className={`cl-user-row ${activeChat?._id === user._id ? 'cl-user-row--active' : ''} ${hasUnread ? 'cl-user-row--unread' : ''}`}
                onClick={() => openChat(user)}
              >
                <div className="cl-avatar-wrap">
                  <Avatar user={user} size={56} showRing={hasUnread} />
                </div>
                <div className="cl-user-info">
                  <div className={`cl-user-name ${hasUnread ? 'cl-user-name--unread' : ''}`}>{user.username}</div>
                  <div className={`cl-user-preview ${hasUnread ? 'cl-user-preview--unread' : ''}`}>
                    {user.fullName || 'Tap to message'}
                  </div>
                </div>
                <div className="cl-user-meta">
                  {hasUnread ? (
                    <span className="cl-unread-dot" title={`${unreadCounts[user._id]} unread messages`} />
                  ) : (
                    <span className="cl-time">2d</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Floating Instant Camera (Mobile view only) */}
        {!activeChat && (
          <FloatingInstantCamera onClick={() => setShowInstantCamera(true)} />
        )}
      </div>

      {/* ── RIGHT: Chat Window ──────────────────── */}
      <div className={`chat-window ${activeChat ? 'chat-window--active' : ''}`}>
        {!activeChat ? (
          <div className="cw-empty">
            <div className="cw-empty-icon">
              <svg viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" width="96" height="96">
                <circle cx="48" cy="48" r="47" stroke="var(--border-light)" strokeWidth="2" />
                <path d="M48 24C35.85 24 26 33.85 26 46c0 6.48 2.76 12.33 7.18 16.48L30 72l10.08-2.94A22.08 22.08 0 0 0 48 70c12.15 0 22-9.85 22-22S60.15 24 48 24z"
                  stroke="var(--text-muted)" strokeWidth="2" strokeLinejoin="round" fill="none" />
              </svg>
            </div>
            <h3>Your messages</h3>
            <p>Send a message to start a chat.</p>
            <button className="cw-empty-btn" onClick={() => {}}>Send message</button>
          </div>
        ) : (
          <>
            {/* ── Chat Header ── */}
            <div className="cw-header">
              <button className="cw-back-btn" onClick={() => { clearInterval(pollRef.current); setActiveChat(null); }}>
                <ArrowLeft size={22} strokeWidth={2} />
              </button>

              <Link to={`/profile/${activeChat._id}`} className="cw-header-user">
                <Avatar user={activeChat} size={40} online={true} />
                <div className="cw-header-info">
                  <div className="cw-header-name">{activeChat.username}</div>
                  <div className="cw-header-status">Active 26m ago</div>
                </div>
              </Link>

              <div className="cw-header-actions">
                <button
                  className="cw-action-btn"
                  title="Voice call"
                  onClick={() => window.dispatchEvent(new CustomEvent('pixora:startCall', { detail: { user: activeChat, type: 'audio' } }))}
                >
                  <Phone size={22} strokeWidth={1.8} />
                </button>
                <button
                  className="cw-action-btn"
                  title="Video call"
                  onClick={() => window.dispatchEvent(new CustomEvent('pixora:startCall', { detail: { user: activeChat, type: 'video' } }))}
                >
                  <Video size={24} strokeWidth={1.8} />
                </button>
                <button className="cw-action-btn" title="Info">
                  <Info size={22} strokeWidth={1.8} />
                </button>
              </div>
            </div>

            {/* ── Messages ── */}
            <div className="cw-messages">
              {/* Profile intro at top */}
              <div className="cw-profile-top">
                <Avatar user={activeChat} size={72} showRing />
                <div className="cw-profile-name">{activeChat.username}</div>
                {activeChat.fullName && (
                  <div className="cw-profile-sub">{activeChat.fullName}</div>
                )}
                <Link to={`/profile/${activeChat._id}`} className="cw-profile-btn">
                  View profile
                </Link>
              </div>

              {messages.length === 0 && (
                <div className="cw-no-msgs">No messages yet. Say hi 👋</div>
              )}

              {messages.map((msg, idx) => {
                const senderId = (msg.sender?._id || msg.sender || '').toString();
                const myId     = (currentUser?._id || '').toString();
                const isMe     = senderId === myId;
                const isLast   = idx === messages.length - 1;

                return (
                  <div
                    key={msg._id}
                    className={`cw-msg-row ${isMe ? 'cw-msg-row--me' : 'cw-msg-row--them'}`}
                  >
                    {!isMe && (
                      <div className="cw-msg-avatar">
                        <Avatar user={activeChat} size={28} />
                      </div>
                    )}

                    <div
                      className={`cw-bubble-wrap`}
                      onClick={(e) => handleBubbleClick(e, msg._id)}
                      onTouchStart={(e) => handleTouchStart(e, msg._id)}
                      onTouchEnd={handleTouchEnd}
                    >
                      <div className={`cw-bubble ${isMe ? 'cw-bubble--me' : 'cw-bubble--them'} ${msg.mediaType && msg.mediaType !== 'text' ? 'cw-bubble--media' : ''}`}>
                        {msg.replyTo && (
                          <div className="cw-msg-reply-ref">
                            <span className="reply-ref-user">
                              Replying to {msg.replyTo.sender?.username || 'user'}
                            </span>
                            <span className="reply-ref-text">
                              {msg.replyTo.mediaType === 'text' ? msg.replyTo.text : `[${msg.replyTo.mediaType}]`}
                            </span>
                          </div>
                        )}
                        {renderBubble(msg, isMe)}
                      </div>

                      {/* Render reactions list attached to bubble */}
                      {msg.reactions && msg.reactions.length > 0 && (
                        <div className={`cw-bubble-reactions ${isMe ? 'cw-bubble-reactions--me' : 'cw-bubble-reactions--them'}`}>
                          {msg.reactions.map((r, i) => (
                            <span key={i} className="cw-bubble-reaction">
                              {r.emoji}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Reaction bar and options menu */}
                      {activeMenuId === msg._id && (
                        <div className={`cw-reaction-bar ${isMe ? 'cw-reaction-bar--me' : ''}`} onClick={(e) => e.stopPropagation()}>
                          <div className="cw-emojis-list">
                            {['❤️', '😂', '😮', '😢', '😡', '👍'].map(e => (
                              <button
                                key={e}
                                className="cw-emoji-btn"
                                onClick={() => {
                                  handleReactMessage(msg._id, e);
                                  setActiveMenuId(null);
                                }}
                              >
                                {e}
                              </button>
                            ))}
                          </div>
                          <div className="cw-actions-list">
                            <button
                              className="cw-action-reply-btn"
                              onClick={() => {
                                setReplyingTo(msg);
                                setActiveMenuId(null);
                              }}
                              title="Reply to message"
                            >
                              Reply
                            </button>
                            {isMe && (
                              <button
                                className="cw-unsend-btn"
                                onClick={() => {
                                  handleUnsendMessage(msg._id);
                                  setActiveMenuId(null);
                                }}
                                title="Unsend message"
                              >
                                Unsend
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <div ref={msgEndRef} />
            </div>

            {/* ── Media Preview ── */}
            {mediaPreview && (
              <div className="cw-media-preview">
                {mediaPreview.type === 'image' && <img src={mediaPreview.url} alt="preview" />}
                {(mediaPreview.type === 'video' || mediaPreview.type === 'reel') && (
                  <video src={mediaPreview.url} controls />
                )}
                {mediaPreview.type === 'voice' && <VoiceMessage url={mediaPreview.url} />}
                <button className="cw-media-remove" onClick={() => setMediaPreview(null)}>
                  <X size={14} />
                </button>
              </div>
            )}

            {/* ── Reply Preview ── */}
            {replyingTo && (
              <div className="cw-reply-preview">
                <div className="cw-reply-preview-content">
                  <span className="reply-label">Replying to {replyingTo.sender?.username || 'user'}</span>
                  <span className="reply-text">
                    {replyingTo.mediaType === 'text' ? replyingTo.text : `[${replyingTo.mediaType}]`}
                  </span>
                </div>
                <button className="cw-reply-cancel" onClick={() => setReplyingTo(null)}>
                  <X size={14} />
                </button>
              </div>
            )}

            {/* ── Input Bar ── */}
            <div className="cw-input-bar">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                style={{ display: 'none' }}
                onChange={onFileChange}
              />

              {/* Camera */}
              <button className="cw-input-icon" onClick={() => setShowCamera(true)} title="Camera">
                <Camera size={24} strokeWidth={1.8} />
              </button>

              {/* Gallery */}
              <button className="cw-input-icon" onClick={pickMedia} title="Gallery">
                <Image size={22} strokeWidth={1.8} />
              </button>

              {/* Text input or recording */}
              <div className="cw-input-field-wrap">
                {recording ? (
                  <div className="cw-recording-bar">
                    <span className="rec-dot" />
                    <span>Recording {formatTime(recordTime)}</span>
                  </div>
                ) : (
                  <input
                    type="text"
                    className="cw-input"
                    placeholder="Message..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') sendMessage(); }}
                  />
                )}
                {!input.trim() && !mediaPreview && !recording && (
                  <button className="cw-input-emoji" title="Emoji">
                    <Smile size={20} strokeWidth={1.8} />
                  </button>
                )}
              </div>

              {/* Send / Mic / Heart */}
              {input.trim() || mediaPreview ? (
                <button className="cw-send-btn" onClick={sendMessage} disabled={sending}>
                  <Send size={18} strokeWidth={2} />
                </button>
              ) : recording ? (
                <button className="cw-input-icon cw-send-btn" onClick={stopRecording} title="Stop & send">
                  <MicOff size={22} style={{ color: '#ff3040' }} />
                </button>
              ) : (
                <>
                  <button className="cw-input-icon" onClick={startRecording} title="Voice message">
                    <Mic size={22} strokeWidth={1.8} />
                  </button>
                  <button className="cw-heart-btn" title="Like">
                    <Heart size={26} strokeWidth={1.5} />
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* ── Overlays ── */}
      {showCamera && (
        <CameraCapture
          onClose={() => setShowCamera(false)}
          onCapture={(media) => { setMediaPreview(media); setShowCamera(false); }}
        />
      )}

      {showInstantCamera && (
        <CameraCapture
          onClose={() => setShowInstantCamera(false)}
          onCapture={(media) => {
            setInstantCapturedMedia(media);
            setShowInstantCamera(false);
            setShowFriendSelector(true);
          }}
        />
      )}

      {showFriendSelector && (
        <div className="instant-friend-modal-overlay" onClick={() => setShowFriendSelector(false)}>
          <div className="instant-friend-modal" onClick={e => e.stopPropagation()}>
            <div className="ifm-header">
              <h3>Send Photo to...</h3>
              <button onClick={() => setShowFriendSelector(false)} className="ifm-close-btn">
                <X size={20} />
              </button>
            </div>
            
            {/* Captured Preview */}
            <div className="ifm-preview">
              {instantCapturedMedia?.type === 'video' ? (
                <video src={instantCapturedMedia.url} autoPlay loop muted />
              ) : (
                <img src={instantCapturedMedia?.url} alt="captured preview" />
              )}
            </div>

            <div className="ifm-list">
              {users.map(u => (
                <div key={u._id} className="ifm-user-row">
                  <div className="ifm-user-left">
                    <Avatar user={u} size={40} />
                    <div className="ifm-user-info">
                      <span className="ifm-username">{u.username}</span>
                      <span className="ifm-fullname">{u.fullName}</span>
                    </div>
                  </div>
                  <button 
                    className="ifm-send-btn"
                    onClick={() => handleSendInstantMedia(u._id)}
                  >
                    Send
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Messages;
