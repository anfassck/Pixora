import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Home, Search, Compass, Film, MessageCircle,
  Heart, PlusSquare, User, Menu, Sun, Moon,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const Sidebar = ({ onThemeToggle, isDark, onSearchOpen }) => {
  const { currentUser, logout } = useAuth();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [unreadMsg, setUnreadMsg] = useState(0);
  const [unreadNotif, setUnreadNotif] = useState(0);

  useEffect(() => {
    const fetchCounts = async () => {
      if (!currentUser) return;
      try {
        const [mRes, nRes] = await Promise.all([
          axios.get('/api/messages/unread/count'),
          axios.get('/api/notifications/unread/count')
        ]);
        setUnreadMsg(mRes.data.count);
        setUnreadNotif(nRes.data.count);
      } catch (err) {}
    };

    fetchCounts();
    const interval = setInterval(fetchCounts, 15000); // Poll every 15s
    return () => clearInterval(interval);
  }, [currentUser]);

  const navItems = [
    { name: 'Home',          icon: Home,          path: '/' },
    { name: 'Search',        icon: Search,        path: null,           action: onSearchOpen },
    { name: 'Reels',         icon: Film,          path: '/reels' },
    { name: 'Messages',      icon: MessageCircle, path: '/messages',      badge: unreadMsg },
    { name: 'Notifications', icon: Heart,         path: '/notifications',  badge: unreadNotif },
    { name: 'Create',        icon: PlusSquare,    path: '/create' },
  ];

  const isActive = (path) => {
    if (!path) return false;
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <>
      <aside className="sidebar">
        {/* Logo */}
        <div className="sidebar-logo">
          <Link to="/">
            <span className="sidebar-logo-text">Pixora</span>
          </Link>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {navItems.map(item => (
            item.action ? (
              <button
                key={item.name}
                className="nav-item"
                onClick={item.action}
                style={{ background: 'none', border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left' }}
              >
                <span className="nav-icon"><item.icon size={26} strokeWidth={2} /></span>
                <span className="nav-label">{item.name}</span>
              </button>
            ) : (
              <Link
                key={item.name}
                to={item.path}
                className={`nav-item ${isActive(item.path) ? 'active' : ''}`}
              >
                <span className="nav-icon">
                  <item.icon size={26} strokeWidth={isActive(item.path) ? 2.5 : 2} />
                  {item.badge && (
                    <span className="nav-badge">{item.badge}</span>
                  )}
                </span>
                <span className="nav-label">{item.name}</span>
              </Link>
            )
          ))}

          {/* Profile link */}
          <Link
            to={`/profile/${currentUser?._id}`}
            className={`nav-item ${location.pathname.startsWith('/profile') ? 'active' : ''}`}
          >
            <span className="nav-icon">
              {currentUser?.avatar
                ? <img src={currentUser.avatar} alt="avatar" className="nav-avatar-img" />
                : <div className="nav-avatar-placeholder">
                    {currentUser?.username?.[0]?.toUpperCase()}
                  </div>}
            </span>
            <span className="nav-label">Profile</span>
          </Link>
        </nav>

        {/* Bottom */}
        <div className="nav-bottom">
          <div className="nav-item" onClick={() => setMoreOpen(m => !m)}>
            <span className="nav-icon"><Menu size={26} /></span>
            <span className="nav-label">More</span>
          </div>
        </div>

        {/* More menu popup */}
        {moreOpen && (
          <div className="sidebar-more-menu">
            <button className="more-menu-item" onClick={() => { onThemeToggle?.(); setMoreOpen(false); }}>
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
              {isDark ? 'Light mode' : 'Dark mode'}
            </button>
            {currentUser?.isAdmin && (
              <>
                <div className="more-menu-divider" />
                <a className="more-menu-item" href="/admin" style={{ textDecoration: 'none', color: 'inherit' }} onClick={() => setMoreOpen(false)}>
                  🛡️ Admin Dashboard
                </a>
              </>
            )}
            <div className="more-menu-divider" />
            <button className="more-menu-item more-menu-item--danger" onClick={logout}>
              Log out
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
