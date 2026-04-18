import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import RightSidebar from './components/RightSidebar';
import CreateModal from './components/CreateModal';
import StoryModal from './components/StoryModal';
import SearchModal from './components/SearchModal';
import { useAuth } from './context/AuthContext';

// Pages without right sidebar
const NO_RIGHT_SIDEBAR = ['/reels', '/messages'];

const Layout = () => {
  const [isCreateOpen,  setIsCreateOpen]  = useState(false);
  const [isStoryOpen,   setIsStoryOpen]   = useState(false);
  const [isSearchOpen,  setIsSearchOpen]  = useState(false);
  const [isDark, setIsDark] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useAuth();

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
    window.addEventListener('pixora:openStory', storyHandler);
    window.addEventListener('pixora:openCreate', createHandler);
    return () => {
      window.removeEventListener('pixora:openStory', storyHandler);
      window.removeEventListener('pixora:openCreate', createHandler);
    };
  }, []);

  // Dark/light mode on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // Close search on route change
  useEffect(() => {
    setIsSearchOpen(false);
  }, [location.pathname]);

  const hideRightSidebar = NO_RIGHT_SIDEBAR.some(p => location.pathname.startsWith(p));

  return (
    <div className="app-layout">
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
    </div>
  );
};

export default Layout;

