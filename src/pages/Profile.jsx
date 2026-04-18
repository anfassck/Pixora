import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Settings, Grid, UserPlus, Lock, Plus, Link as LinkIcon, Edit, Share, PlaySquare, Bookmark, ChevronLeft, X } from 'lucide-react';
import EditProfileModal from '../components/EditProfileModal';
import PostDetailModal from '../components/PostDetailModal';
import FollowersModal from '../components/FollowersModal';
import StoryViewer from '../components/StoryViewer';
import './Profile.css';

const Profile = () => {
  const { id } = useParams();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [profileUser, setProfileUser]   = useState(null);
  const [posts, setPosts]               = useState([]);
  const [archivedPosts, setArchivedPosts] = useState([]);
  const [highlights, setHighlights]     = useState([]);
  const [loading, setLoading]           = useState(true);
  const [isFollowing, setIsFollowing]   = useState(false);
  const [isRequested, setIsRequested]   = useState(false);
  const [activeTab, setActiveTab]       = useState('posts');
  const [savedPosts, setSavedPosts]     = useState([]);
  const [profileStories, setProfileStories] = useState([]);
  const [showEdit, setShowEdit]         = useState(false);
  const [showSettings, setShowSettings]         = useState(false);
  const [showHighlightSelector, setShowHighlightSelector] = useState(false);
  const [showFollowersModal, setShowFollowersModal]   = useState(false);
  const [followersModalTab, setFollowersModalTab]   = useState('followers');
  const [archivedStories, setArchivedStories]   = useState([]);
  const [detailPost, setDetailPost]     = useState(null);
  const [selectedHighlight, setSelectedHighlight] = useState(null);
  const [showAvatarView, setShowAvatarView] = useState(false);

  const isMe = currentUser?._id === id;

  useEffect(() => { fetchProfile(); }, [id]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const userRes = await axios.get(`/api/users/id/${id}`).catch(() => null);
      if (userRes?.data) setProfileUser(userRes.data);

      const postsRes = await axios.get(`/api/posts/user/${id}`);
      setPosts(postsRes.data);

      const hlRes = await axios.get(`/api/highlights/user/${id}`).catch(() => ({ data: [] }));
      setHighlights(hlRes.data);

      if (!userRes?.data && postsRes.data.length > 0) {
        setProfileUser(postsRes.data[0].user);
      } else if (!userRes?.data && isMe) {
        setProfileUser(currentUser);
      }

      const fetchedUser = userRes?.data;
      if (fetchedUser && !isMe && currentUser?._id) {
        const followers = fetchedUser.followers || [];
        const amFollowing = followers.some(f => (typeof f === 'object' ? f._id : f)?.toString() === currentUser._id?.toString());
        setIsFollowing(amFollowing);
        
        const requests = fetchedUser.followRequests || [];
        const amRequested = requests.some(r => r.toString() === currentUser._id?.toString());
        setIsRequested(amRequested);
      }

      if (isMe) {
        const archRes = await axios.get('/api/posts/archived').catch(() => ({ data: [] }));
        setArchivedPosts(archRes.data);
        const savedRes = await axios.get('/api/posts/saved').catch(() => ({ data: [] }));
        setSavedPosts(savedRes.data);
      }

      const storiesRes = await axios.get(`/api/stories/user/${id}`).catch(() => ({ data: [] }));
      setProfileStories(storiesRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    try {
      const res = await axios.put(`/api/users/${profileUser._id}/follow`, {}, { withCredentials: true });
      setIsFollowing(res.data.isFollowing);
      setIsRequested(res.data.isRequested || false);
      setProfileUser(prev => ({
        ...prev,
        followers: { length: res.data.followers }
      }));
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="spinner" style={{ marginTop: 80 }} />;

  const displayUser = profileUser || (isMe ? currentUser : { username: 'Unknown', fullName: 'User', followers: [], following: [] });
  const displayPosts = activeTab === 'archived' ? archivedPosts : (activeTab === 'saved' ? savedPosts : posts);
  
  const followersCount = Array.isArray(displayUser.followers) ? displayUser.followers.length : (displayUser.followers?.length || displayUser.followers || 0);
  const followingCount = Array.isArray(displayUser.following) ? displayUser.following.length : (displayUser.following?.length || displayUser.following || 0);

  const isPrivateAndNotFollowing = displayUser.isPrivate && !isMe && !isFollowing;

  return (
    <div className="profile-container">
      {/* ── Top Header ─────────────────── */}
      <div className="profile-mobile-top">
        <Link to="/" className="pm-icon"><ChevronLeft size={28} /></Link>
        <div className="pm-username-area">
          {displayUser.isPrivate && <Lock size={14} className="pm-lock" />}
          <span className="pm-username">{displayUser.username}</span>
          <span className="pm-dropdown-arrow">▼</span>
        </div>
        <div className="pm-top-actions">
          {isMe && <Plus size={24} className="pm-icon" onClick={() => window.dispatchEvent(new CustomEvent('pixora:openCreate'))} />}
          <Settings size={24} className="pm-icon" onClick={() => setShowSettings(true)} style={{ cursor: 'pointer' }} />
        </div>
      </div>

      {/* ── Profile Top Info ─────────────────── */}
      <div className="profile-info-grid">
        <div className={`pi-avatar-wrap ${profileStories.length > 0 ? 'pi-avatar-wrap--has-story' : ''}`} 
             onClick={() => {
               if (profileStories.length > 0) setSelectedHighlight({ user: displayUser, stories: profileStories });
               else setShowAvatarView(true);
             }}>
          <span className="pi-avatar-speech">Obsessed with...</span>
          <div className="pi-avatar-img">
            {displayUser.avatar
              ? <img src={displayUser.avatar} alt="avatar" />
              : <div className="default-avatar">{displayUser.username?.[0]?.toUpperCase()}</div>}
          </div>
          {isMe && (
            <div className="pi-avatar-plus" onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('pixora:openStory')); }}>
              <Plus size={14} />
            </div>
          )}
        </div>
        
        <div className="pi-stats-area">
          <div className="pi-stat"><span className="pi-stat-number">{displayUser.postCount || 0}</span><span className="pi-stat-label">posts</span></div>
          <div className="pi-stat" style={{ cursor: isPrivateAndNotFollowing ? 'default' : 'pointer' }} onClick={() => { if (!isPrivateAndNotFollowing) { setFollowersModalTab('followers'); setShowFollowersModal(true); } }}>
            <span className="pi-stat-number">{followersCount}</span>
            <span className="pi-stat-label">followers</span>
          </div>
          <div className="pi-stat" style={{ cursor: isPrivateAndNotFollowing ? 'default' : 'pointer' }} onClick={() => { if (!isPrivateAndNotFollowing) { setFollowersModalTab('following'); setShowFollowersModal(true); } }}>
            <span className="pi-stat-number">{displayUser.following?.length || 0}</span>
            <span className="pi-stat-label">following</span>
          </div>
        </div>
      </div>

      <div className="pi-bio-section">
        <div className="pi-fullName">{displayUser.fullName}</div>
        {displayUser.bio && <div className="pi-bio">{displayUser.bio}</div>}
      </div>

      {/* ── Action Buttons ─────────────────── */}
      <div className="pi-action-buttons">
        {isMe ? (
          <>
            <button className="pi-btn" onClick={() => setShowEdit(true)}>Edit profile</button>
            <button className="pi-btn" onClick={() => window.dispatchEvent(new CustomEvent('pixora:openCreate'))}>Create</button>
            <button className="pi-icon-btn" onClick={() => setShowSettings(true)}><Settings size={18} /></button>
          </>
        ) : (
          <>
            <button 
              className={`pi-btn ${isFollowing ? 'pi-btn-light' : 'pi-btn-blue'}`} 
              onClick={handleFollow}
            >
              {isFollowing ? 'Following' : isRequested ? 'Requested' : 'Follow'}
            </button>
            <button className="pi-btn pi-btn-light" onClick={() => navigate(`/messages?chat=${id}`)}>Message</button>
            <button className="pi-icon-btn"><UserPlus size={18} /></button>
          </>
        )}
      </div>

      {/* ── Highlights & Tabs (Hidden if Private) ─────────────────── */}
      {!isPrivateAndNotFollowing && (
        <>
          <div className="pi-highlights">
            {isMe && (
              <div className="pi-highlight-item" style={{ cursor: 'pointer' }} onClick={async () => {
                setShowHighlightSelector(true);
                try {
                  const res = await axios.get('/api/stories/archive', { withCredentials: true });
                  setArchivedStories(res.data);
                } catch {}
              }}>
                <div className="pi-highlight-circle pi-highlight-new"><Plus size={24} /></div>
                <span>New</span>
              </div>
            )}
            {highlights.map(hl => (
              <div key={hl._id} className="pi-highlight-item" style={{ cursor: 'pointer' }} onClick={() => setSelectedHighlight(hl)}>
                <div className="pi-highlight-circle">
                  <img src={hl.cover || (hl.stories?.[0]?.mediaUrl) || (hl.stories?.[0]?.imageUrl)} alt="H" />
                </div>
                <span>{hl.title}</span>
              </div>
            ))}
            {highlights.length === 0 && !isMe && (
               <div className="pi-highlight-item">
                 <div className="pi-highlight-circle" style={{ borderStyle: 'dashed' }}></div>
                 <span>No Highlights</span>
               </div>
            )}
          </div>

          <div className="profile-tabs">
            <div className={`pt-item ${activeTab === 'posts' ? 'active' : ''}`} onClick={() => setActiveTab('posts')}>
              <Grid size={18} />
              <span>POSTS</span>
            </div>
            {isMe && (
              <div className={`pt-item ${activeTab === 'saved' ? 'active' : ''}`} onClick={() => setActiveTab('saved')}>
                <Bookmark size={18} />
                <span>SAVED</span>
              </div>
            )}
            {isMe && (
              <div className={`pt-item ${activeTab === 'archived' ? 'active' : ''}`} onClick={() => setActiveTab('archived')}>
                <PlaySquare size={18} />
                <span>ARCHIVE</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* ── Posts / Empty State / Private  ─────────────────── */}
      {isPrivateAndNotFollowing ? (
        <div className="profile-private-notice">
          <div className="private-circle"><Lock size={32} color="var(--text-primary)" /></div>
          <h3>This account is private</h3>
          <p>Follow to see their photos and videos.</p>
        </div>
      ) : displayPosts.length === 0 ? (
        <div className="profile-empty-state">
           {activeTab === 'posts' && isMe ? (
             <>
               <h2>Create your first post</h2>
               <p>Make this space your own.</p>
               <button className="pi-btn-blue pi-create-btn" onClick={() => window.dispatchEvent(new CustomEvent('pixora:openCreate'))}>Create</button>
             </>
           ) : (
             <>
               <div className="private-circle" style={{ background: 'transparent' }}>📷</div>
               <h2>No Posts Yet</h2>
             </>
           )}
        </div>
      ) : (
        <div className="profile-grid">
          {displayPosts
            .filter(p => activeTab === 'reels' ? p.mediaType === 'video' : true)
            .map(post => {
            const isVideo = post.mediaType === 'video' || post.videoUrl;
            return (
              <div
                key={post._id}
                className="profile-grid-item"
                onClick={() => setDetailPost(post._id)}
              >
                {isVideo ? (
                  <video src={post.videoUrl} preload="metadata" />
                ) : (
                  <img src={post.imageUrl} loading="lazy" alt="post" />
                )}
                {isVideo && <div className="video-badge"><PlaySquare size={16} fill="white" /></div>}
              </div>
            );
          })}
        </div>
      )}

      {showEdit && <EditProfileModal user={displayUser} onClose={() => { setShowEdit(false); fetchProfile(); }} />}
      
      {showSettings && (
        <div className="sv-overlay" style={{ zIndex: 9999, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowSettings(false)}>
           <div style={{ background: '#262626', width: 300, padding: 20, borderRadius: 12, color: 'white' }} onClick={e => e.stopPropagation()}>
             <h3 style={{ marginTop: 0, borderBottom: '1px solid #444', paddingBottom: 10 }}>Settings</h3>
             
             {isMe && (
               <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '20px 0', cursor: 'pointer' }}>
                  <span>Private Account</span>
                  <input type="checkbox" checked={displayUser.isPrivate} onChange={async () => {
                    try {
                      await axios.put('/api/users/privacy/toggle', {}, { withCredentials: true });
                      fetchProfile();
                    } catch (err) {}
                  }} style={{ width: 18, height: 18 }} />
               </label>
             )}
             
             {!isMe && <p style={{ color: '#aaa', fontSize: 13 }}>No settings available for this user.</p>}
             
             <button className="pi-btn-blue" style={{ width: '100%', marginTop: 10 }} onClick={() => setShowSettings(false)}>Close</button>
           </div>
        </div>
      )}

      {showHighlightSelector && (
        <div className="sv-overlay" style={{ zIndex: 9999, background: 'rgba(0,0,0,0.8)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} onClick={() => setShowHighlightSelector(false)}>
          <div style={{ background: '#262626', width: '90%', maxWidth: 400, height: '70vh', borderRadius: 12, color: 'white', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
             <div style={{ display: 'flex', justifyContent: 'space-between', padding: 15, borderBottom: '1px solid #444' }}>
               <h3 style={{ margin: 0 }}>Select Story</h3>
               <button onClick={() => setShowHighlightSelector(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}><X size={20} /></button>
             </div>
             <div style={{ flex: 1, overflowY: 'auto', padding: 15, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                {archivedStories.length === 0 ? (
                  <div style={{ gridColumn: 'span 3', textAlign: 'center', marginTop: 40 }}>
                    <div style={{ color: '#888', marginBottom: 15 }}>No past stories available</div>
                    <button className="pi-btn-blue" onClick={() => { setShowHighlightSelector(false); window.dispatchEvent(new CustomEvent('pixora:openStory')); }}>Create a Story</button>
                  </div>
                ) : (
                  archivedStories.map(s => (
                    <div key={s._id} style={{ aspectRatio: '9/16', background: '#333', cursor: 'pointer', position: 'relative' }}
                         onClick={async () => {
                           const title = prompt("Enter Highlight Title:", "Highlights");
                           if (!title) return;
                           try {
                             await axios.post('/api/highlights', { title, storyId: s._id }, { withCredentials: true });
                             setShowHighlightSelector(false);
                             fetchProfile();
                           } catch (err) { alert('Failed to create highlight'); }
                         }}>
                       {s.mediaType === 'video' ? (
                         <video src={s.videoUrl || s.mediaUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                       ) : (
                         <img src={s.imageUrl || s.mediaUrl} alt="story" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                       )}
                    </div>
                  ))
                )}
             </div>
          </div>
        </div>
      )}
      
      <FollowersModal
        isOpen={showFollowersModal}
        onClose={() => setShowFollowersModal(false)}
        userId={displayUser._id}
        initialTab={followersModalTab}
      />
      
      {detailPost && (
        <PostDetailModal 
          postId={detailPost} 
          onClose={() => setDetailPost(null)} 
          onArchive={fetchProfile}
          onDelete={fetchProfile}
        />
      )}

      {selectedHighlight && (
        <StoryViewer
          groups={[{
            user: displayUser,
            stories: selectedHighlight.stories
          }]}
          onClose={() => setSelectedHighlight(null)}
        />
      )}
      {showAvatarView && (
        <div className="avatar-view-overlay" onClick={() => setShowAvatarView(false)}>
          <div className="avatar-view-content">
            {displayUser.avatar ? (
              <img src={displayUser.avatar} alt="avatar large" />
            ) : (
              <div className="default-avatar-large">{displayUser.username?.[0]?.toUpperCase()}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
