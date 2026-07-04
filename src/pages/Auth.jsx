import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, User, Mail, Lock, AtSign } from 'lucide-react';
import './Auth.css';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ login: '', email: '', username: '', fullName: '', password: '' });
  const [error,    setError]    = useState('');
  const [success,  setSuccess]  = useState('');
  const [loading,  setLoading]  = useState(false);
  const [showPwd,  setShowPwd]  = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Strict email validation
    if (isLogin) {
      if (formData.login.includes('@') && !isValidEmail(formData.login)) {
        return setError('Please enter a beautifully valid full email address (e.g. name@example.com)');
      }
    } else {
      if (!isValidEmail(formData.email)) {
        return setError('Please enter a valid full email address (e.g. name@example.com)');
      }
    }
    
    setLoading(true);
    try {
      if (isLogin) {
        await login({ login: formData.login, password: formData.password });
        navigate('/');
      } else {
        await register({ email: formData.email, username: formData.username, fullName: formData.fullName, password: formData.password });
        setIsLogin(true);
        setSuccess('🎉 Account created successfully! Please log in with your new account.');
        setFormData(f => ({ ...f, password: '' })); // clear password
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const set = (key) => (e) => setFormData(f => ({ ...f, [key]: e.target.value }));

  return (
    <div className="auth-root">
      {/* ── Left panel (brand panel) ── */}
      <div className="auth-left">
        {/* Floating orbs */}
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="auth-orb auth-orb-3" />

        <div className="auth-brand">
          <img src="/logo.png" alt="Pixora" className="auth-brand-logo" />
          <div className="auth-brand-tagline">
            <span className="auth-tagline-main">Share your world,</span>
            <span className="auth-tagline-accent">your way.</span>
          </div>
          <p className="auth-brand-desc">
            Connect with friends, share moments, and discover stories from people around the world.
          </p>

          {/* Feature pills */}
          <div className="auth-features">
            <div className="auth-feat">📸 Share Photos & Videos</div>
            <div className="auth-feat">🎬 Create & Watch Reels</div>
            <div className="auth-feat">💬 Chat with Friends</div>
            <div className="auth-feat">📖 24h Stories</div>
          </div>
        </div>
      </div>

      {/* ── Right panel (form) ── */}
      <div className="auth-right">
        <div className="auth-form-card">
          {/* Logo for mobile / small view */}
          <div className="auth-form-logo">
            <img src="/logo.png" alt="Pixora" className="auth-form-logo-img" />
            <span className="auth-form-logo-text">Pixora</span>
          </div>

          <div className="auth-tabs">
            <button className={`auth-tab ${isLogin ? 'auth-tab--active' : ''}`} onClick={() => { setIsLogin(true); setError(''); setSuccess(''); }}>
              Log in
            </button>
            <button className={`auth-tab ${!isLogin ? 'auth-tab--active' : ''}`} onClick={() => { setIsLogin(false); setError(''); setSuccess(''); }}>
              Sign up
            </button>
          </div>

          <h2 className="auth-form-title">
            {isLogin ? 'Welcome back 👋' : 'Create account 🚀'}
          </h2>
          <p className="auth-form-sub">
            {isLogin ? 'Log in to continue to Pixora' : 'Join millions on Pixora today'}
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isLogin ? (
              <>
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <AtSign size={16} className="auth-field-icon" />
                    <input
                      type="text"
                      placeholder="Username, email or phone"
                      value={formData.login}
                      onChange={set('login')}
                      required
                      autoFocus
                    />
                  </div>
                </div>
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <Lock size={16} className="auth-field-icon" />
                    <input
                      type={showPwd ? 'text' : 'password'}
                      placeholder="Password"
                      value={formData.password}
                      onChange={set('password')}
                      required
                    />
                    <button type="button" className="auth-eye-btn" onClick={() => setShowPwd(s => !s)}>
                      {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="auth-forgot"><a href="#">Forgot password?</a></div>
              </>
            ) : (
              <>
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <Mail size={16} className="auth-field-icon" />
                    <input type="email" placeholder="Email address" value={formData.email} onChange={set('email')} required />
                  </div>
                </div>
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <User size={16} className="auth-field-icon" />
                    <input type="text" placeholder="Full name" value={formData.fullName} onChange={set('fullName')} required />
                  </div>
                </div>
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <AtSign size={16} className="auth-field-icon" />
                    <input type="text" placeholder="Username" value={formData.username} onChange={set('username')} required />
                  </div>
                </div>
                <div className="auth-field">
                  <div className="auth-input-wrap">
                    <Lock size={16} className="auth-field-icon" />
                    <input
                      type={showPwd ? 'text' : 'password'}
                      placeholder="Password (min. 6 characters)"
                      value={formData.password}
                      onChange={set('password')}
                      required
                    />
                    <button type="button" className="auth-eye-btn" onClick={() => setShowPwd(s => !s)}>
                      {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <p className="auth-terms">
                  By signing up, you agree to our <a href="#">Terms</a> and <a href="#">Privacy Policy</a>.
                </p>
              </>
            )}

            {error && (
              <div className="auth-error-msg">
                ⚠️ {error}
              </div>
            )}

            {success && (
              <div className="auth-success-msg">
                <span>{success}</span>
              </div>
            )}

            <button className="auth-submit-btn" type="submit" disabled={loading}>
              {loading
                ? <span className="auth-spinner" />
                : isLogin ? 'Log in to Pixora' : 'Create Account'}
            </button>
          </form>

          <div className="auth-divider"><span>or</span></div>

          <div className="auth-switch-row">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
            <button className="auth-switch-link" onClick={() => { setIsLogin(!isLogin); setError(''); setSuccess(''); }}>
              {isLogin ? 'Sign up' : 'Log in'}
            </button>
          </div>

          <div className="auth-footer" style={{ marginTop: 32 }}>
            <span style={{ opacity: 0.6 }}>© 2026 Pixora · </span>
            <span className="auth-creator-name">Created by Muhammed Anfas</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
