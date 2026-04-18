import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Search, X, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import PostDetailModal from '../components/PostDetailModal';
import './Explore.css';

const Explore = () => {
  const [posts,       setPosts]       = useState([]);
  const [filtered,    setFiltered]    = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [query,       setQuery]       = useState('');
  const [users,       setUsers]       = useState([]);
  const [userResults, setUserResults] = useState([]);
  const [showDropdown,setShowDropdown]= useState(false);
  const [hoveredPost, setHoveredPost] = useState(null);
  const [detailPost,  setDetailPost]  = useState(null);
  const debounceRef = useRef();

  useEffect(() => {
    Promise.all([
      axios.get('/api/posts/explore').catch(() => ({ data: [] })),
      axios.get('/api/users/suggestions/list').catch(() => ({ data: [] })),
    ]).then(([postsRes, usersRes]) => {
      setPosts(postsRes.data);
      setFiltered(postsRes.data);
      setUsers(usersRes.data);
    }).finally(() => setLoading(false));
  }, []);

  /* Live search */
  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setFiltered(posts); setUserResults([]); setShowDropdown(false); return;
    }
    debounceRef.current = setTimeout(() => {
      const q = query.toLowerCase();
      setFiltered(posts.filter(p =>
        p.caption?.toLowerCase().includes(q) || p.user?.username?.toLowerCase().includes(q)
      ));
      const matched = users.filter(u =>
        u.username?.toLowerCase().includes(q) || u.fullName?.toLowerCase().includes(q)
      );
      setUserResults(matched);
      setShowDropdown(matched.length > 0);
    }, 250);
  }, [query, posts, users]);

  /* 3-column masonry */
  const cols = [[], [], []];
  filtered.forEach((p, i) => cols[i % 3].push(p));

  const isVideo = (post) => post.mediaType === 'video' || !!post.videoUrl;

  const renderCol = (col) => col.map(post => (
    <div
      key={post._id}
      className="explore-item"
      onMouseEnter={() => setHoveredPost(post._id)}
      onMouseLeave={() => setHoveredPost(null)}
      onClick={() => setDetailPost(post._id)}
    >
      {/* Thumbnail — video shows poster frame */}
      {isVideo(post) ? (
        <video
          src={post.videoUrl}
          className="explore-img"
          muted
          preload="metadata"
          style={{ objectFit: 'cover', width: '100%', height: '100%' }}
        />
      ) : (
        <img src={post.imageUrl || ''} alt="explore" loading="lazy" className="explore-img" />
      )}

      {/* Video badge */}
      {isVideo(post) && (
        <div className="explore-video-badge"><Play size={14} fill="white" color="white" /></div>
      )}

      {/* Hover overlay */}
      {hoveredPost === post._id && (
        <div className="explore-overlay">
          <span>❤️ {post.likes?.length || 0}</span>
          <span>💬 {post.comments?.length || 0}</span>
        </div>
      )}
    </div>
  ));

  return (
    <div className="explore-page">
      {/* Search Bar */}
      <div className="explore-search-wrap" style={{ position: 'relative' }}>
        <div className="explore-search-bar">
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search users or posts..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => userResults.length > 0 && setShowDropdown(true)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
            autoComplete="off"
          />
          {query && (
            <button onClick={() => { setQuery(''); setShowDropdown(false); }}>
              <X size={16} color="var(--text-muted)" />
            </button>
          )}
        </div>

        {showDropdown && (
          <div className="explore-search-dropdown">
            {userResults.map(u => (
              <Link
                key={u._id}
                to={`/profile/${u._id}`}
                className="search-user-row"
                onClick={() => { setQuery(''); setShowDropdown(false); }}
              >
                <div className="search-avatar">
                  {u.avatar
                    ? <img src={u.avatar} alt={u.username} />
                    : <div className="default-avatar" style={{ width: '100%', height: '100%', fontSize: 14 }}>{u.username?.[0]?.toUpperCase()}</div>}
                </div>
                <div>
                  <div className="search-username">{u.username}</div>
                  <div className="search-fullname">{u.fullName}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="explore-filter-tabs">
        <span className="explore-section-label" style={{ margin: 0 }}>
          {query ? `Results for "${query}"` : '✨ Trending'}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          {/* All */}
          <button
            className={`explore-filter-btn ${!query ? '' : ''}`}
            onClick={() => { setQuery(''); }}
          >All</button>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="explore-skeleton-grid">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="explore-sk-item" style={{ height: [180, 240, 200, 260, 190, 210, 250, 170, 230][i] }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="explore-empty">
          <div style={{ fontSize: 48 }}>🔍</div>
          <p>{query ? `No results for "${query}"` : 'No posts yet'}</p>
        </div>
      ) : (
        <div className="masonry-grid">
          <div className="masonry-col">{renderCol(cols[0])}</div>
          <div className="masonry-col">{renderCol(cols[1])}</div>
          <div className="masonry-col">{renderCol(cols[2])}</div>
        </div>
      )}

      {/* Post Detail Modal */}
      {detailPost && (
        <PostDetailModal
          postId={detailPost}
          onClose={() => setDetailPost(null)}
        />
      )}
    </div>
  );
};

export default Explore;
