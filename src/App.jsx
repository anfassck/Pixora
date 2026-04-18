import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './Layout';
import Feed from './pages/Feed';
import Auth from './pages/Auth';
import Profile from './pages/Profile';
import Explore from './pages/Explore';
import Reels from './pages/Reels';
import Messages from './pages/Messages';
import Notifications from './pages/Notifications';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  const { currentUser } = useAuth();

  if (!currentUser) {
    return (
      <Routes>
        <Route path="*" element={<Auth />} />
      </Routes>
    );
  }

  return (
    <Routes>
      {/* Admin Dashboard — standalone, no sidebar layout */}
      <Route path="/admin" element={<AdminDashboard />} />

      {/* Main App */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Feed />} />
        <Route path="explore"       element={<Explore />} />
        <Route path="reels"         element={<Reels />} />
        <Route path="messages"      element={<Messages />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile/:id"   element={<Profile />} />
        <Route path="search"        element={<Explore />} />
        <Route path="*" element={<div style={{ padding: 50, flex: 1, textAlign: 'center', color: 'var(--text-muted)' }}>Coming Soon!</div>} />
      </Route>
    </Routes>
  );
}

export default App;

