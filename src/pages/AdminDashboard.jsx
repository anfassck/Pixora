import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import {
  Users, Image, Film, BarChart2, Trash2, Shield, ShieldOff,
  Lock, Globe, Search, ChevronLeft, ChevronRight, LogOut,
  CheckCircle, AlertTriangle, X, Eye, UserCog, RefreshCw,
  BookOpen, Activity, TrendingUp, Film as VideoIcon,
  UserCheck, Clock, Calendar, Mail
} from 'lucide-react';
import './AdminDashboard.css';

/* ══════════════════════════════════
   LOCAL ADMIN AUTH (separate from main app)
══════════════════════════════════ */
const ADMIN_KEY = 'pixora_admin_token';
const ADMIN_USER_KEY = 'pixora_admin_user';

const adminAxios = axios.create();
adminAxios.interceptors.request.use(cfg => {
  const token = localStorage.getItem(ADMIN_KEY);
  if (token) cfg.headers['Authorization'] = `Bearer ${token}`;
  return cfg;
});

/* ── Toast ──────────────────────── */
const Toast = ({ msg, type, onHide }) => {
  useEffect(() => { const t = setTimeout(onHide, 3200); return () => clearTimeout(t); }, []);
  return (
    <div className={`adm-toast adm-toast--${type}`}>
      {type === 'success' ? <CheckCircle size={16}/> : <X size={16}/>}
      {msg}
    </div>
  );
};

/* ── Confirm Dialog ─────────────── */
const ConfirmDialog = ({ message, subtext, onConfirm, onCancel }) => (
  <div className="adm-confirm-overlay">
    <div className="adm-confirm-box">
      <div className="adm-confirm-icon adm-confirm-icon--danger"><AlertTriangle size={28}/></div>
      <h3>{message}</h3>
      {subtext && <p>{subtext}</p>}
      <div className="adm-confirm-actions">
        <button className="adm-btn adm-btn--ghost" onClick={onCancel}>Cancel</button>
        <button className="adm-btn adm-btn--danger" onClick={onConfirm}>Delete</button>
      </div>
    </div>
  </div>
);

/* ── Stat Card ──────────────────── */
const StatCard = ({ icon: Icon, label, value, sub, color, small }) => (
  <div className={`adm-stat-card ${small ? 'adm-stat-card--small' : ''}`}>
    <div className="adm-stat-icon" style={{ background: color }}><Icon size={small ? 18 : 22} color="white"/></div>
    <div className="adm-stat-body">
      <div className="adm-stat-value">{typeof value === 'number' ? value.toLocaleString() : (value ?? '…')}</div>
      <div className="adm-stat-label">{label}</div>
      {sub && <div className="adm-stat-sub">{sub}</div>}
    </div>
  </div>
);

/* ══════════════════════════════════
   ADMIN LOGIN PAGE
══════════════════════════════════ */
const AdminLogin = ({ onLogin }) => {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Both fields required'); return; }
    setLoading(true); setError('');
    try {
      const res = await axios.post('/api/admin/login', { email, password });
      localStorage.setItem(ADMIN_KEY,      res.data.token);
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(res.data.admin));
      onLogin(res.data.admin);
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="adm-login-page">
      <div className="adm-login-card">
        <div className="adm-login-logo">
          <div className="adm-logo-icon">P</div>
          <span className="adm-logo-name">Pixora</span>
        </div>
        <h1 className="adm-login-title">Admin Panel</h1>
        <p className="adm-login-sub">Sign in with your admin credentials</p>

        <form className="adm-login-form" onSubmit={handleSubmit}>
          <div className="adm-login-field">
            <label>Email or Username</label>
            <div className="adm-login-input-wrap">
              <Mail size={16} />
              <input
                type="text"
                placeholder="admin@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <div className="adm-login-field">
            <label>Password</label>
            <div className="adm-login-input-wrap">
              <Lock size={16} />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
              />
            </div>
          </div>

          {error && <div className="adm-login-error">{error}</div>}

          <button className="adm-btn adm-btn--primary adm-login-btn" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In to Dashboard'}
          </button>
        </form>

        <a href="/" className="adm-login-back">← Back to Pixora</a>
      </div>
    </div>
  );
};

/* ══════════════════════════════════
   USERS PANEL
══════════════════════════════════ */
const UsersPanel = ({ toast }) => {
  const [users,   setUsers]   = useState([]);
  const [total,   setTotal]   = useState(0);
  const [pages,   setPages]   = useState(1);
  const [page,    setPage]    = useState(1);
  const [q,       setQ]       = useState('');
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);
  const debounceRef = useRef();

  const load = useCallback(async (pg, query) => {
    setLoading(true);
    try {
      const r = await adminAxios.get(`/api/admin/users?page=${pg}&limit=15&q=${encodeURIComponent(query)}`);
      setUsers(r.data.users); setTotal(r.data.total); setPages(r.data.pages);
    } catch { toast('Failed to load users', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(1, ''); }, []);

  const handleSearch = (val) => {
    setQ(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { setPage(1); load(1, val); }, 400);
  };

  const deleteUser = async (id) => {
    try {
      await adminAxios.delete(`/api/admin/users/${id}`);
      setUsers(u => u.filter(x => x._id !== id));
      setTotal(t => t - 1);
      toast('User deleted', 'success');
    } catch (err) { toast(err.response?.data?.message || 'Delete failed', 'error'); }
    setConfirm(null);
  };

  const toggleAdmin = async (id) => {
    try {
      const r = await adminAxios.put(`/api/admin/users/${id}/admin`);
      setUsers(u => u.map(x => x._id === id ? { ...x, isAdmin: r.data.isAdmin } : x));
      toast(`Admin role ${r.data.isAdmin ? 'granted' : 'removed'}`, 'success');
    } catch { toast('Failed', 'error'); }
  };

  const togglePrivacy = async (id) => {
    try {
      const r = await adminAxios.put(`/api/admin/users/${id}/privacy`);
      setUsers(u => u.map(x => x._id === id ? { ...x, isPrivate: r.data.isPrivate } : x));
      toast(`Account set to ${r.data.isPrivate ? 'Private' : 'Public'}`, 'success');
    } catch { toast('Failed', 'error'); }
  };

  const fmt = (d) => d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: '2-digit' }) : '—';

  return (
    <div className="adm-panel">
      <div className="adm-panel-header">
        <div>
          <h2 className="adm-panel-title">Users</h2>
          <p className="adm-panel-sub">{total.toLocaleString()} total users</p>
        </div>
        <div className="adm-panel-actions">
          <div className="adm-search-box">
            <Search size={15}/>
            <input placeholder="Search name, username, email…" value={q} onChange={e => handleSearch(e.target.value)}/>
          </div>
          <button className="adm-icon-btn" onClick={() => load(page, q)} title="Refresh"><RefreshCw size={16}/></button>
        </div>
      </div>

      <div className="adm-table-wrap">
        {loading ? <div className="adm-loading"><div className="spinner"/></div>
        : users.length === 0 ? <div className="adm-empty"><Users size={44}/><p>No users found</p></div>
        : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>User</th><th>Email</th><th>Password Hash</th><th>Posts</th>
                <th>Logins</th><th>Last Login</th><th>Joined</th>
                <th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td>
                    <div className="adm-user-cell">
                      <div className="adm-user-avatar">
                        {u.avatar
                          ? <img src={u.avatar} alt={u.username}/>
                          : <div className="adm-avatar-placeholder">{u.username?.[0]?.toUpperCase()}</div>}
                      </div>
                      <div>
                        <div className="adm-user-name">
                          {u.fullName}
                          {u.isAdmin && <span className="adm-badge adm-badge--admin">Admin</span>}
                        </div>
                        <div className="adm-user-sub">@{u.username}</div>
                      </div>
                    </div>
                  </td>
                  <td className="adm-text-muted">{u.email}</td>
                  <td className="adm-text-muted" style={{ maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={u.password}>{u.password}</td>
                  <td><span className="adm-count">{u.postCount}</span></td>
                  <td><span className="adm-count">{u.loginCount || 0}</span></td>
                  <td className="adm-text-muted">{fmt(u.lastLoginAt)}</td>
                  <td className="adm-text-muted">{fmt(u.createdAt)}</td>
                  <td>
                    <span className={`adm-badge ${u.isPrivate ? 'adm-badge--private' : 'adm-badge--public'}`}>
                      {u.isPrivate ? <><Lock size={10}/> Private</> : <><Globe size={10}/> Public</>}
                    </span>
                  </td>
                  <td>
                    <div className="adm-action-row">
                      <button className="adm-action-btn adm-action-btn--blue" title={u.isAdmin ? 'Remove Admin' : 'Make Admin'} onClick={() => toggleAdmin(u._id)}>
                        {u.isAdmin ? <ShieldOff size={14}/> : <Shield size={14}/>}
                      </button>
                      <button className="adm-action-btn adm-action-btn--yellow" title={u.isPrivate ? 'Make Public' : 'Make Private'} onClick={() => togglePrivacy(u._id)}>
                        {u.isPrivate ? <Globe size={14}/> : <Lock size={14}/>}
                      </button>
                      <button className="adm-action-btn adm-action-btn--red" title="Delete User" onClick={() => setConfirm({ id: u._id, name: u.username })}>
                        <Trash2 size={14}/>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <div className="adm-pagination">
          <button className="adm-page-btn" disabled={page <= 1} onClick={() => { setPage(p => p-1); load(page-1, q); }}><ChevronLeft size={16}/></button>
          <span className="adm-page-info">Page {page} of {pages}</span>
          <button className="adm-page-btn" disabled={page >= pages} onClick={() => { setPage(p => p+1); load(page+1, q); }}><ChevronRight size={16}/></button>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          message={`Delete @${confirm.name}?`}
          subtext="This will permanently delete the user and ALL their posts, comments, stories, and notifications."
          onConfirm={() => deleteUser(confirm.id)}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  );
};

/* ══════════════════════════════════
   POSTS / VIDEOS PANEL
══════════════════════════════════ */
const PostsPanel = ({ toast, defaultType = 'all' }) => {
  const [posts,   setPosts]   = useState([]);
  const [total,   setTotal]   = useState(0);
  const [pages,   setPages]   = useState(1);
  const [page,    setPage]    = useState(1);
  const [type,    setType]    = useState(defaultType);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);
  const [preview, setPreview] = useState(null);

  const load = useCallback(async (pg, t) => {
    setLoading(true);
    try {
      const r = await adminAxios.get(`/api/admin/posts?page=${pg}&limit=24&type=${t}`);
      setPosts(r.data.posts); setTotal(r.data.total); setPages(r.data.pages);
    } catch { toast('Failed to load posts', 'error'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(1, type); }, [type]);

  const deletePost = async (id) => {
    try {
      await adminAxios.delete(`/api/admin/posts/${id}`);
      setPosts(p => p.filter(x => x._id !== id));
      setTotal(t => t - 1);
      toast('Post deleted', 'success');
    } catch { toast('Delete failed', 'error'); }
    setConfirm(null);
    if (preview?._id === id) setPreview(null);
  };

  const isVideo = (p) => p.mediaType === 'video' || !!p.videoUrl;

  return (
    <div className="adm-panel">
      <div className="adm-panel-header">
        <div>
          <h2 className="adm-panel-title">{type === 'video' ? 'Videos' : type === 'image' ? 'Photos' : 'All Posts'}</h2>
          <p className="adm-panel-sub">{total.toLocaleString()} items</p>
        </div>
        <div className="adm-panel-actions">
          <div className="adm-tab-group">
            {[['all','All'],['image','📸 Photos'],['video','🎬 Videos']].map(([t, label]) => (
              <button key={t} className={`adm-tab ${type === t ? 'adm-tab--active' : ''}`} onClick={() => { setType(t); setPage(1); }}>{label}</button>
            ))}
          </div>
          <button className="adm-icon-btn" onClick={() => load(page, type)}><RefreshCw size={16}/></button>
        </div>
      </div>

      {loading ? <div className="adm-loading"><div className="spinner"/></div>
      : posts.length === 0 ? <div className="adm-empty"><Image size={44}/><p>No posts found</p></div>
      : (
        <div className="adm-posts-grid">
          {posts.map(post => (
            <div key={post._id} className="adm-post-card">
              <div className="adm-post-thumb" onClick={() => setPreview(post)}>
                {isVideo(post) && post.videoUrl
                  ? <video src={post.videoUrl} className="adm-post-media"/>
                  : <img src={post.imageUrl} alt="post" className="adm-post-media"/>}
                {isVideo(post) && <div className="adm-post-video-badge">▶</div>}
                <div className="adm-post-overlay">
                  <span>❤️ {post.likes?.length || 0}</span>
                  <span>💬 {post.comments?.length || 0}</span>
                </div>
              </div>
              <div className="adm-post-info">
                <div className="adm-post-user">
                  <div className="adm-post-avatar">
                    {post.user?.avatar
                      ? <img src={post.user.avatar} alt=""/>
                      : <div className="adm-avatar-placeholder" style={{fontSize:10}}>{post.user?.username?.[0]?.toUpperCase()}</div>}
                  </div>
                  <span>@{post.user?.username}</span>
                </div>
                <button className="adm-post-delete" onClick={() => setConfirm({ id: post._id })} title="Delete">
                  <Trash2 size={14}/>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="adm-pagination">
          <button className="adm-page-btn" disabled={page<=1} onClick={()=>{setPage(p=>p-1);load(page-1,type);}}><ChevronLeft size={16}/></button>
          <span className="adm-page-info">Page {page} of {pages}</span>
          <button className="adm-page-btn" disabled={page>=pages} onClick={()=>{setPage(p=>p+1);load(page+1,type);}}><ChevronRight size={16}/></button>
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          message="Delete this post?"
          subtext="This action cannot be undone."
          onConfirm={() => deletePost(confirm.id)}
          onCancel={() => setConfirm(null)}
        />
      )}

      {preview && (
        <div className="adm-preview-overlay" onClick={() => setPreview(null)}>
          <div className="adm-preview-box" onClick={e => e.stopPropagation()}>
            <button className="adm-preview-close" onClick={() => setPreview(null)}><X size={22}/></button>
            {isVideo(preview) && preview.videoUrl
              ? <video src={preview.videoUrl} className="adm-preview-media" controls autoPlay/>
              : <img src={preview.imageUrl} alt="preview" className="adm-preview-media"/>}
            <div className="adm-preview-meta">
              <div className="adm-post-user" style={{marginBottom:8}}>
                <div className="adm-post-avatar">
                  {preview.user?.avatar
                    ? <img src={preview.user.avatar} alt=""/>
                    : <div className="adm-avatar-placeholder" style={{fontSize:10}}>{preview.user?.username?.[0]?.toUpperCase()}</div>}
                </div>
                <div>
                  <strong>@{preview.user?.username}</strong>
                  <div className="adm-text-muted" style={{fontSize:12}}>{preview.user?.email}</div>
                </div>
              </div>
              {preview.caption && <p className="adm-preview-caption">{preview.caption}</p>}
              <div className="adm-preview-stats">
                <span>❤️ {preview.likes?.length || 0} likes</span>
                <span>💬 {preview.comments?.length || 0} comments</span>
              </div>
              <button className="adm-btn adm-btn--danger" style={{marginTop:14,width:'100%'}}
                onClick={() => { setConfirm({ id: preview._id }); setPreview(null); }}>
                <Trash2 size={14}/> Delete Post
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ══════════════════════════════════
   OVERVIEW PANEL
══════════════════════════════════ */
const OverviewPanel = ({ stats, onRefresh, onNav }) => (
  <div className="adm-overview">
    <div className="adm-page-header">
      <div>
        <h1>Dashboard Overview</h1>
        <p>Pixora Platform Analytics</p>
      </div>
      <button className="adm-icon-btn" onClick={onRefresh} title="Refresh stats"><RefreshCw size={16}/></button>
    </div>

    {/* Main stats */}
    <div className="adm-stats-grid">
      <StatCard icon={Users}    label="Total Users"   value={stats?.totalUsers}   color="#6366f1" sub="Registered accounts"/>
      <StatCard icon={Image}    label="Total Posts"   value={stats?.totalPosts}   color="#0ea5e9" sub="Published content"/>
      <StatCard icon={Film}     label="Videos"        value={stats?.totalVideos}  color="#8b5cf6" sub="Video posts"/>
      <StatCard icon={BookOpen} label="Active Stories" value={stats?.totalStories} color="#f59e0b" sub="Last 24h"/>
    </div>

    {/* Login activity */}
    <div className="adm-section-title">Login Activity</div>
    <div className="adm-stats-grid adm-stats-grid--4">
      <StatCard icon={Activity}    label="Active Today"    value={stats?.activeToday}    color="#10b981" small sub="Logged in today" />
      <StatCard icon={TrendingUp}  label="Active This Week" value={stats?.activeWeek}    color="#f59e0b" small sub="Last 7 days"/>
      <StatCard icon={Clock}       label="Active This Month" value={stats?.activeMonth}   color="#3b82f6" small sub="Last 30 days"/>
      <StatCard icon={UserCheck}   label="Total Logins"    value={stats?.totalLogins}    color="#6366f1" small sub="All time"/>
    </div>

    {/* New users */}
    <div className="adm-section-title">New Registrations</div>
    <div className="adm-stats-grid adm-stats-grid--2">
      <StatCard icon={Calendar} label="Joined Today"    value={stats?.newUsersToday} color="#ec4899" sub="New accounts today"/>
      <StatCard icon={Calendar} label="Joined This Week" value={stats?.newUsersWeek}  color="#14b8a6" sub="New accounts this week"/>
    </div>

    {/* Quick actions */}
    <div className="adm-section-title">Quick Actions</div>
    <div className="adm-quick-grid">
      <button className="adm-quick-card" onClick={() => onNav('users')}>
        <UserCog size={30}/><span>Manage Users</span><p>View, delete, change roles</p>
      </button>
      <button className="adm-quick-card" onClick={() => onNav('posts')}>
        <Image size={30}/><span>Review Posts</span><p>Moderate all user content</p>
      </button>
      <button className="adm-quick-card" onClick={() => onNav('videos')}>
        <Film size={30}/><span>Review Videos</span><p>Manage video uploads</p>
      </button>
      <button className="adm-quick-card" onClick={onRefresh}>
        <Activity size={30}/><span>Refresh Stats</span><p>Reload dashboard data</p>
      </button>
    </div>
  </div>
);

/* ══════════════════════════════════
   MAIN ADMIN DASHBOARD
══════════════════════════════════ */
const AdminDashboard = () => {
  const [admin,   setAdmin]   = useState(() => {
    try { return JSON.parse(localStorage.getItem(ADMIN_USER_KEY)); } catch { return null; }
  });
  const [stats,   setStats]   = useState(null);
  const [section, setSection] = useState('overview');
  const [toasts,  setToasts]  = useState([]);

  const toast = (msg, type = 'success') => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
  };
  const removeToast = (id) => setToasts(t => t.filter(x => x.id !== id));

  const loadStats = useCallback(async () => {
    try {
      const r = await adminAxios.get('/api/admin/stats');
      setStats(r.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
      }
      toast('Failed to load stats', 'error');
    }
  }, []);

  useEffect(() => { if (admin) loadStats(); }, [admin]);

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
    setAdmin(null);
    setStats(null);
  };

  if (!admin) return <AdminLogin onLogin={u => { setAdmin(u); }} />;

  const navItems = [
    { key: 'overview', label: 'Overview',  icon: BarChart2  },
    { key: 'users',    label: 'Users',     icon: Users      },
    { key: 'posts',    label: 'Posts',     icon: Image      },
    { key: 'videos',   label: 'Videos',    icon: Film       },
  ];

  return (
    <div className="adm-root">
      {/* Toasts */}
      <div className="adm-toasts">
        {toasts.map(t => (
          <Toast key={t.id} msg={t.msg} type={t.type} onHide={() => removeToast(t.id)}/>
        ))}
      </div>

      {/* Sidebar */}
      <aside className="adm-sidebar">
        <div className="adm-sidebar-logo">
          <div className="adm-logo-icon">P</div>
          <div>
            <div className="adm-logo-name">Pixora</div>
            <div className="adm-logo-sub">Admin Panel</div>
          </div>
        </div>

        <nav className="adm-nav">
          {navItems.map(item => (
            <button
              key={item.key}
              className={`adm-nav-item ${section === item.key ? 'adm-nav-item--active' : ''}`}
              onClick={() => setSection(item.key)}
            >
              <item.icon size={18}/><span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="adm-sidebar-footer">
          <div className="adm-admin-profile">
            {admin.avatar
              ? <img src={admin.avatar} alt="admin" className="adm-admin-avatar"/>
              : <div className="adm-avatar-placeholder adm-admin-avatar">{admin.username?.[0]?.toUpperCase()}</div>}
            <div>
              <div className="adm-admin-name">{admin.fullName || admin.username}</div>
              <div className="adm-admin-role">Administrator</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <a href="/" className="adm-icon-btn" title="Back to Pixora"><Eye size={16}/></a>
            <button className="adm-icon-btn" title="Logout" onClick={handleLogout}><LogOut size={16}/></button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="adm-main">
        {section === 'overview' && <OverviewPanel stats={stats} onRefresh={loadStats} onNav={setSection}/>}
        {section === 'users'    && <UsersPanel    toast={toast}/>}
        {section === 'posts'    && <PostsPanel    toast={toast} defaultType="all"/>}
        {section === 'videos'   && <PostsPanel    toast={toast} defaultType="video"/>}
      </main>
    </div>
  );
};

export default AdminDashboard;
