import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import RightSidebar from './components/RightSidebar';
import CreateModal from './components/CreateModal';
import StoryModal from './components/StoryModal';
import SearchModal from './components/SearchModal';
import CallModal from './components/CallModal';
import { useAuth } from './context/AuthContext';
import { useSocket } from './context/SocketContext';
import { X } from 'lucide-react';
import axios from 'axios';

// Pages without right sidebar
const NO_RIGHT_SIDEBAR = ['/reels', '/messages'];

const Layout = () => {
  const [isCreateOpen,  setIsCreateOpen]  = useState(false);
  const [isStoryOpen,   setIsStoryOpen]   = useState(false);
  const [isSearchOpen,  setIsSearchOpen]  = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [activeCall, setActiveCall] = useState(null); // global call overlay { user, type, incoming: boolean }
  const [toast, setToast] = useState(null); // { sender, text }
  
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { socket } = useSocket();

  // Open create modal when navigating to /create
  useEffect(() => {
    if (location.pathname === '/create') {
      setIsCreateOpen(true);
      navigate('/', { replace: true });
    }
  }, [location.pathname]);

  // Listen for global open events
  useEffect(() => {
    const storyHandler = () => setIsStoryOpen(true);
    const createHandler = () => setIsCreateOpen(true);
    const callHandler = (e) => {
      // Allow triggering outgoing calls from messages page
      setActiveCall({ user: e.detail.user, type: e.detail.type, incoming: false });
    };
    
    window.addEventListener('pixora:openStory', storyHandler);
    window.addEventListener('pixora:openCreate', createHandler);
    window.addEventListener('pixora:startCall', callHandler);
    return () => {
      window.removeEventListener('pixora:openStory', storyHandler);
      window.removeEventListener('pixora:openCreate', createHandler);
      window.removeEventListener('pixora:startCall', callHandler);
    };
  }, []);

  // Socket listeners for messages and calls
  useEffect(() => {
    if (!socket) return;

    // 📩 Listen for new messages
    socket.on('receive-message', (msg) => {
      // Check if we are actively viewing this chat session
      const queryParams = new URLSearchParams(location.search);
      const isChattingWithSender = location.pathname.startsWith('/messages') && queryParams.get('chat') === msg.sender._id;

      if (!isChattingWithSender) {
        setToast({
          sender: msg.sender,
          text: msg.text || 'Sent an attachment 📎'
        });
        
        // Auto hide toast after 4s
        const t = setTimeout(() => setToast(null), 4000);
        return () => clearTimeout(t);
      }
    });

    // 📞 Listen for incoming call
    socket.on('incoming-call', ({ from, type }) => {
      // Fetch caller information
      axios.get(`/api/users/id/${from}`)
        .then(res => {
          setActiveCall({ user: res.data, type, incoming: true });
        })
        .catch(() => {
          // Fallback if user fetch fails
          setActiveCall({ user: { _id: from, username: 'User' }, type, incoming: true });
        });
    });

    return () => {
      socket.off('receive-message');
      socket.off('incoming-call');
    };
  }, [socket, location.pathname, location.search]);

  // Dark/light mode on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // Close search on route change
  useEffect(() => {
    setIsSearchOpen(false);
  }, [location.pathname]);

  const hideRightSidebar = NO_RIGHT_SIDEBAR.some(p => location.pathname.startsWith(p));

  const handleToastClick = () => {
    if (toast?.sender) {
      navigate(`/messages?chat=${toast.sender._id}`);
      setToast(null);
    }
  };

  return (
    <div className="app-layout">
      {/* 📩 Global Notification Toast */}
      {toast && (
        <div className="ig-toast-container">
          <div className="ig-toast" onClick={handleToastClick}>
            <div className="ig-toast-avatar">
              {toast.sender.avatar ? (
                <img src={toast.sender.avatar} alt="avatar" />
              ) : (
                <div className="default-avatar">{toast.sender.username[0].toUpperCase()}</div>
              )}
            </div>
            <div className="ig-toast-body">
              <div className="ig-toast-header">
                <span className="ig-toast-title">@{toast.sender.username}</span>
                <span className="ig-toast-time">now</span>
              </div>
              <p className="ig-toast-text">{toast.text}</p>
            </div>
            <button className="ig-toast-close" onClick={(e) => { e.stopPropagation(); setToast(null); }}>
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <Sidebar
        onThemeToggle={() => setIsDark(d => !d)}
        isDark={isDark}
        onSearchOpen={() => setIsSearchOpen(true)}
      />

      <div className={`main-content ${hideRightSidebar ? 'main-content--full' : ''}`}>
        <Outlet />
      </div>

      {!hideRightSidebar && <RightSidebar />}

      {/* Modals */}
      {isCreateOpen && (
        <CreateModal
          onClose={() => setIsCreateOpen(false)}
          currentUser={currentUser}
        />
      )}

      {isStoryOpen && (
        <StoryModal
          onClose={() => setIsStoryOpen(false)}
          currentUser={currentUser}
        />
      )}

      {isSearchOpen && (
        <SearchModal onClose={() => setIsSearchOpen(false)} />
      )}

      {activeCall && (
        <CallModal
          user={activeCall.user}
          type={activeCall.type}
          incoming={activeCall.incoming}
          onClose={() => setActiveCall(null)}
        />
      )}
    </div>
  );
};

export default Layout;

