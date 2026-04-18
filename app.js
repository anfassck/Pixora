// Base URL for API
const API_URL = '/api';

// ========== DOM ELEMENTS ==========
const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');

// Auth boxes
const loginBox = document.getElementById('login-box');
const registerBox = document.getElementById('register-box');
const toRegisterWrap = document.getElementById('to-register');
const toLoginWrap = document.getElementById('to-login');

// Forms & Inputs
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginError = document.getElementById('login-error');
const registerError = document.getElementById('register-error');

// Sidebar NAV
const navItems = document.querySelectorAll('.nav-item[data-page]');
const navCreate = document.getElementById('nav-create');
const navLogout = document.getElementById('nav-logout');
const sidebarAvatar = document.getElementById('sidebar-avatar');

// Pages
const pages = {
  feed: document.getElementById('page-feed'),
  search: document.getElementById('page-search'),
  explore: document.getElementById('page-explore'),
  reels: document.getElementById('page-reels'),
  messages: document.getElementById('page-messages'),
  notifications: document.getElementById('page-notifications'),
  profile: document.getElementById('page-profile'),
  admin: document.getElementById('page-admin')
};

// Feed Elements
const storiesBar = document.getElementById('stories-bar');
const postsFeed = document.getElementById('posts-feed');

// Modals
const createPostModal = document.getElementById('create-post-modal');
const closeCreateModalBtn = document.getElementById('close-create-modal');
const createPostForm = document.getElementById('create-post-form');

const postDetailModal = document.getElementById('post-detail-modal');
const closePostDetailBtn = document.getElementById('close-post-detail');

// Toast
const toastEl = document.getElementById('toast');

// Current user state
let currentUser = null;
let selectedPage = 'feed';
let allPosts = [];

// ========== INITIALIZATION ==========
document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  setupSwitchForms();
  setupNav();
  setupModals();
});

// ========== AUTHENTICATION ==========
function checkAuth() {
  const token = localStorage.getItem('token');
  const savedUser = localStorage.getItem('user');

  if (token && savedUser) {
    currentUser = JSON.parse(savedUser);
    showApp();
    loadCurrentUser();
    loadFeed();
  } else {
    showAuth();
  }
}

function showAuth() {
  authSection.style.display = 'flex';
  appSection.style.display = 'none';
}

function showApp() {
  authSection.style.display = 'none';
  appSection.style.display = 'flex';
  sidebarAvatar.src = currentUser.avatar || 'https://i.pravatar.cc/150?u=' + currentUser._id;
  
  if (currentUser.isAdmin) {
    document.getElementById('nav-admin').style.display = 'flex';
  }
}

function setupSwitchForms() {
  document.getElementById('show-register').addEventListener('click', () => {
    loginBox.style.display = 'none';
    toRegisterWrap.style.display = 'none';
    registerBox.style.display = 'block';
    toLoginWrap.style.display = 'block';
  });

  document.getElementById('show-login').addEventListener('click', () => {
    registerBox.style.display = 'none';
    toLoginWrap.style.display = 'none';
    loginBox.style.display = 'block';
    toRegisterWrap.style.display = 'block';
  });
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const login = document.getElementById('login-login').value;
  const password = document.getElementById('login-password').value;
  const btn = document.getElementById('login-btn');
  
  try {
    btn.disabled = true;
    loginError.textContent = '';
    
    // Accept either phone, username or email for "email" field in backend
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: login, username: login, password })
    });
    
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      currentUser = data.user;
      showApp();
      loadFeed();
      loadCurrentUser();
    } else {
      loginError.textContent = data.message || 'Login failed';
    }
  } catch (err) {
    loginError.textContent = 'Network error. Please try again.';
  } finally {
    btn.disabled = false;
  }
});

registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('reg-email').value;
  const fullname = document.getElementById('reg-fullname').value;
  const username = document.getElementById('reg-username').value;
  const password = document.getElementById('reg-password').value;
  const btn = document.getElementById('register-btn');
  
  try {
    btn.disabled = true;
    registerError.textContent = '';
    
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, fullName: fullname, username, password })
    });
    
    const data = await res.json();
    if (res.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      currentUser = data.user;
      showApp();
      loadFeed();
      loadCurrentUser();
    } else {
      registerError.textContent = data.message || 'Registration failed';
    }
  } catch (err) {
    registerError.textContent = 'Network error. Please try again.';
  } finally {
    btn.disabled = false;
  }
});

navLogout.addEventListener('click', () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser = null;
  location.reload();
});

// ========== NAVIGATION ==========
function setupNav() {
  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const page = item.getAttribute('data-page');
      
      // Update active state
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      
      // Hide all pages
      Object.values(pages).forEach(p => {
        if (p) p.style.display = 'none';
      });
      
      // Show selected page
      if (pages[page]) {
        pages[page].style.display = 'block';
      }
      
      // Load page specific data
      if (page === 'feed') loadFeed();
      else if (page === 'explore') loadExplore();
      else if (page === 'profile') loadProfile();
      else if (page === 'admin') loadAdmin();
    });
  });
  
  navCreate.addEventListener('click', () => {
    createPostModal.style.display = 'flex';
  });
}

// ========== SIDEBAR DATA ==========
async function loadCurrentUser() {
  document.getElementById('right-username').textContent = currentUser.username;
  document.getElementById('right-fullname').textContent = currentUser.fullName;
  document.getElementById('right-user-avatar').src = currentUser.avatar || 'https://i.pravatar.cc/150?u=' + currentUser._id;
  
  try {
    const res = await fetch(`${API_URL}/users/suggestions`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      const suggestions = await res.json();
      renderSuggestions(suggestions);
    }
  } catch (err) {
    console.error("Failed to load suggestions", err);
  }
}

function renderSuggestions(users) {
  const container = document.getElementById('suggestions-list');
  container.innerHTML = '';
  
  users.slice(0, 5).forEach(u => {
    container.innerHTML += `
      <div class="suggestion-item">
        <img src="${u.avatar || 'https://i.pravatar.cc/150?u='+u._id}" alt="avatar" />
        <div class="suggestion-info">
          <div class="s-username">${u.username}</div>
          <div class="s-relation">Suggested for you</div>
        </div>
        <button class="follow-btn" onclick="followUser('${u._id}')">Follow</button>
      </div>
    `;
  });
}

window.followUser = async function(userId) {
  try {
    const res = await fetch(`${API_URL}/users/${userId}/follow`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      showToast('User followed!');
      loadCurrentUser(); // Reload suggestions
    }
  } catch (err) {
    console.error(err);
  }
};

// ========== FEED DATA ==========
async function loadFeed() {
  loadStories();
  
  postsFeed.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
  try {
    const res = await fetch(`${API_URL}/posts/feed`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      let posts = await res.json();
      if (posts.length === 0) {
        // Fallback to all posts if feed is empty (e.g. not following anyone)
        const resAll = await fetch(`${API_URL}/posts`, {
          headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        posts = await resAll.json();
      }
      renderPosts(posts);
    } else {
      postsFeed.innerHTML = '<p style="text-align:center;">Failed to load posts.</p>';
    }
  } catch (err) {
    postsFeed.innerHTML = '<p style="text-align:center;">Network error.</p>';
  }
}

async function loadStories() {
  storiesBar.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
  try {
    const res = await fetch(`${API_URL}/stories/feed`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    
    let html = `
      <div class="story-item" onclick="openCreateStoryModal()">
        <div class="story-ring add-story">
          <img src="${currentUser.avatar || 'https://i.pravatar.cc/150?u='+currentUser._id}" alt="avatar" class="story-avatar" style="border:none;" />
        </div>
        <div class="story-username">Your story</div>
      </div>
    `;
    
    if (res.ok) {
      const stories = await res.json();
      const groupedStories = {};
      stories.forEach(s => {
        if(!groupedStories[s.user._id]) groupedStories[s.user._id] = { user: s.user, items: [] };
        groupedStories[s.user._id].items.push(s);
      });
      
      Object.values(groupedStories).forEach(group => {
        html += `
          <div class="story-item" onclick="viewStories('${group.user._id}')">
            <div class="story-ring">
              <img src="${group.user.avatar || 'https://i.pravatar.cc/150?u='+group.user._id}" alt="avatar" class="story-avatar" />
            </div>
            <div class="story-username">${group.user.username}</div>
          </div>
        `;
      });
    }
    storiesBar.innerHTML = html;
  } catch(err) {
    storiesBar.innerHTML = '';
  }
}

function renderPosts(posts) {
  if (posts.length === 0) {
    postsFeed.innerHTML = `
      <div class="empty-state" style="padding-top:60px;">
        <div class="empty-icon" style="font-size:48px;">📸</div>
        <h3 style="margin:16px 0 8px;">No Posts Yet</h3>
        <p style="color:var(--text-muted);font-size:14px;">Follow people or create a new post to see photos here.</p>
      </div>`;
    return;
  }
  
  allPosts = posts; // Cache for modals
  
  postsFeed.innerHTML = posts.map(post => {
    const isLiked = post.likes.includes(currentUser._id);
    const likeIcon = isLiked 
      ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>' 
      : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
      
    // Format timestamp
    const now = new Date();
    const postDate = new Date(post.createdAt);
    const diffHours = Math.floor((now - postDate) / (1000 * 60 * 60));
    const timeStr = diffHours < 1 ? 'Just now' : diffHours < 24 ? `${diffHours} hours ago` : `${Math.floor(diffHours/24)} days ago`;

    return `
      <article class="post-card">
        <div class="post-header">
          <img src="${post.user?.avatar || 'https://i.pravatar.cc/150?u=' + (post.user?._id || 'unknown')}" alt="avatar" class="post-user-avatar" onclick="viewProfile('${post.user?._id}')" />
          <div class="post-header-info">
            <div class="post-username" onclick="viewProfile('${post.user?._id}')">${post.user?.username || 'Unknown'}</div>
            ${post.location ? `<div class="post-location">${post.location}</div>` : ''}
          </div>
          <button class="post-menu-btn">···</button>
        </div>
        
        <div class="post-image-wrap" ondblclick="toggleLike('${post._id}')">
          <img src="${post.imageUrl}" alt="post image" />
          <div class="heart-burst" id="hb-${post._id}">❤️</div>
        </div>
        
        <div class="post-actions">
          <button class="action-btn ${isLiked ? 'liked' : ''}" id="like-btn-${post._id}" onclick="toggleLike('${post._id}')">
            ${likeIcon}
          </button>
          <button class="action-btn" onclick="openPostModal('${post._id}')">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </button>
          <button class="action-btn">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
          <button class="action-btn save-btn" onclick="this.classList.toggle('saved')">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
          </button>
        </div>
        
        <div class="post-details">
          <div class="post-likes" id="like-count-${post._id}">${post.likes.length} likes</div>
          ${post.caption ? `
          <div class="post-caption">
            <span class="caption-username">${post.user?.username}</span>
            <span class="caption-text">${post.caption}</span>
          </div>` : ''}
          ${post.comments.length > 0 ? `<div class="post-view-comments" onclick="openPostModal('${post._id}')">View all ${post.comments.length} comments</div>` : ''}
          <div class="post-time">${timeStr}</div>
        </div>
        
        <div class="post-comment-input">
          <span class="emoji-btn">😊</span>
          <input type="text" placeholder="Add a comment…" id="quick-comment-${post._id}" onkeydown="if(event.key === 'Enter') addComment('${post._id}')" />
          <span class="post-comment-btn active" onclick="addComment('${post._id}')">Post</span>
        </div>
      </article>
    `;
  }).join('');
}

// ========== ACTIONS ==========
window.toggleLike = async function(postId) {
  const btn = document.getElementById(`like-btn-${postId}`);
  const counter = document.getElementById(`like-count-${postId}`);
  const heartBurst = document.getElementById(`hb-${postId}`);
  
  if (heartBurst) {
    heartBurst.classList.remove('animate');
    void heartBurst.offsetWidth; // trigger reflow
    heartBurst.classList.add('animate');
  }

  try {
    const res = await fetch(`${API_URL}/posts/${postId}/like`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      const updatedPost = await res.json();
      
      const isLiked = updatedPost.likes.includes(currentUser._id);
      
      if (isLiked) {
        btn.classList.add('liked');
        btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
      } else {
        btn.classList.remove('liked');
        btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
      }
      counter.textContent = `${updatedPost.likes.length} likes`;
    }
  } catch(err) {
    console.error(err);
  }
}

window.addComment = async function(postId, textInputId = null) {
  const inputId = textInputId || `quick-comment-${postId}`;
  const inputEl = document.getElementById(inputId);
  const text = inputEl.value.trim();
  
  if (!text) return;
  
  try {
    const res = await fetch(`${API_URL}/posts/${postId}/comment`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}` 
      },
      body: JSON.stringify({ text })
    });
    
    if(res.ok) {
      inputEl.value = '';
      showToast('Comment posted!');
      
      // If modal is open, refresh it
      if (postDetailModal.style.display === 'flex') {
        openPostModal(postId);
      }
    }
  } catch(err) {
    console.error(err);
  }
}

// ========== CREATE POST ==========
document.getElementById('new-post-image').addEventListener('input', function() {
  const preview = document.getElementById('post-image-preview');
  if (this.value) {
    preview.src = this.value;
    preview.style.display = 'block';
  } else {
    preview.style.display = 'none';
  }
});

createPostForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const imageUrl = document.getElementById('new-post-image').value;
  const caption = document.getElementById('new-post-caption').value;
  const location = document.getElementById('new-post-location').value;
  const tagsText = document.getElementById('new-post-tags').value;
  const tags = tagsText ? tagsText.split(',').map(t => t.trim()) : [];
  
  const btn = createPostForm.querySelector('button[type="submit"]');
  const errorEl = document.getElementById('create-post-error');
  
  try {
    btn.disabled = true;
    errorEl.textContent = '';
    
    const res = await fetch(`${API_URL}/posts`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}` 
      },
      body: JSON.stringify({ imageUrl, caption, location, tags })
    });
    
    if (res.ok) {
      createPostModal.style.display = 'none';
      createPostForm.reset();
      document.getElementById('post-image-preview').style.display = 'none';
      loadFeed();
      showToast('Post shared successfully!');
    } else {
      const data = await res.json();
      errorEl.textContent = data.message || 'Failed to create post';
    }
  } catch(err) {
    errorEl.textContent = 'Network error.';
  } finally {
    btn.disabled = false;
  }
});

// ========== MODALS ==========
function setupModals() {
  closeCreateModalBtn.addEventListener('click', () => createPostModal.style.display = 'none');
  closePostDetailBtn.addEventListener('click', () => postDetailModal.style.display = 'none');
  
  const closeStory = document.getElementById('close-story-modal');
  if (closeStory) {
    closeStory.addEventListener('click', () => {
      document.getElementById('create-story-modal').style.display = 'none';
    });
  }
  
  const closeEditProfile = document.getElementById('close-edit-profile');
  if (closeEditProfile) {
    closeEditProfile.addEventListener('click', () => {
      document.getElementById('edit-profile-modal').style.display = 'none';
    });
  }
  
  const closeStoryViewer = document.getElementById('close-story-viewer');
  if (closeStoryViewer) {
    closeStoryViewer.addEventListener('click', () => {
      document.getElementById('story-viewer').style.display = 'none';
    });
  }
}

window.openPostModal = async function(postId) {
  try {
    const res = await fetch(`${API_URL}/posts/` + postId, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    
    if (res.ok) {
      const post = await res.json();
      
      document.getElementById('modal-post-image').src = post.imageUrl;
      document.getElementById('modal-post-avatar').src = post.user?.avatar || 'https://i.pravatar.cc/150?u=' + (post.user?._id || 'unknown');
      document.getElementById('modal-post-username').textContent = post.user?.username || 'Unknown';
      document.getElementById('modal-likes-count').textContent = `${post.likes.length} likes`;
      
      const now = new Date();
      const postDate = new Date(post.createdAt);
      const diffHours = Math.floor((now - postDate) / (1000 * 60 * 60));
      document.getElementById('modal-post-time').textContent = diffHours < 1 ? 'Just now' : diffHours < 24 ? `${diffHours} hours ago` : `${Math.floor(diffHours/24)} days ago`;
      
      const commentsList = document.getElementById('modal-comments-list');
      commentsList.innerHTML = '';
      
      // Caption as first comment
      if (post.caption) {
        commentsList.innerHTML += `
          <div style="display:flex; gap:12px; margin-bottom:16px;">
            <img src="${post.user?.avatar || 'https://i.pravatar.cc/150?u='+post.user?._id}" alt="avatar" style="width:32px;height:32px;border-radius:50%;object-fit:cover;" />
            <div style="flex:1;">
              <span style="font-weight:600;font-size:14px;margin-right:6px;">${post.user?.username}</span>
              <span style="font-size:14px;">${post.caption}</span>
            </div>
          </div>
        `;
      }
      
      // Comments
      post.comments.forEach(c => {
        commentsList.innerHTML += `
          <div style="display:flex; gap:12px; margin-bottom:16px;">
            <img src="${c.user?.avatar || 'https://i.pravatar.cc/150?u='+c.user?._id}" alt="avatar" style="width:32px;height:32px;border-radius:50%;object-fit:cover;" />
            <div style="flex:1;">
              <span style="font-weight:600;font-size:14px;margin-right:6px;">${c.user?.username}</span>
              <span style="font-size:14px;">${c.text}</span>
            </div>
          </div>
        `;
      });
      
      // override input box to post to this id
      const commentBtn = document.getElementById('modal-post-comment-btn');
      
      // Remove old event listeners
      const newBtn = commentBtn.cloneNode(true);
      commentBtn.parentNode.replaceChild(newBtn, commentBtn);
      
      newBtn.addEventListener('click', () => addComment(postId, 'modal-comment-input'));
      
      document.getElementById('modal-comment-input').onkeydown = function(e) {
        if(e.key === 'Enter') addComment(postId, 'modal-comment-input');
      };
      
      postDetailModal.style.display = 'flex';
    }
  } catch(err) {
    console.error(err);
  }
}

// ========== CREATE STORY ==========
const createStoryForm = document.getElementById('create-story-form');
if (createStoryForm) {
  createStoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const url = document.getElementById('story-image-url').value;
    const text = document.getElementById('story-caption').value;
    
    try {
      const res = await fetch(`${API_URL}/stories`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify({ mediaUrl: url, mediaType: 'image', textCation: text })
      });
      if (res.ok) {
        document.getElementById('create-story-modal').style.display = 'none';
        createStoryForm.reset();
        showToast('Story added!');
        loadStories();
      }
    } catch(err) {
      console.error(err);
    }
  });
}

window.openCreateStoryModal = function() {
  document.getElementById('create-story-modal').style.display = 'flex';
}

// ========== EXPLORE PAGE ==========
async function loadExplore() {
  const grid = document.getElementById('explore-grid');
  grid.innerHTML = '<div class="loading-spinner" style="grid-column:1/-1;"><div class="spinner"></div></div>';
  
  try {
    const res = await fetch(`${API_URL}/posts`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      const posts = await res.json();
      // shuffle posts for explore
      const shuffled = posts.sort(() => 0.5 - Math.random());
      
      grid.innerHTML = shuffled.map(p => `
        <div class="explore-item" onclick="openPostModal('${p._id}')">
          <img src="${p.imageUrl}" alt="explore image" />
          <div class="explore-overlay">
            <span>❤️ ${p.likes.length}</span>
            <span>💬 ${p.comments.length}</span>
          </div>
        </div>
      `).join('');
    }
  } catch(err) {
    grid.innerHTML = '<p>Error loading explore data.</p>';
  }
}

// ========== PROFILE PAGE ==========
async function loadProfile(userId = currentUser._id) {
  const profileSection = document.getElementById('profile-content');
  profileSection.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
  
  try {
    // Note: To simplify, we fetch user info then all posts and filter
    // Alternatively, backend should have a route for user profile
    const allPostsRes = await fetch(`${API_URL}/posts`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const allUsersRes = await fetch(`${API_URL}/users/suggestions`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    }); // Just to get mock user data
    
    if (allPostsRes.ok) {
      const posts = await allPostsRes.json();
      const userPosts = posts.filter(p => p.user && p.user._id === userId);
      
      let u = currentUser; // Default to me
      // If backend had /api/users/:id we would use it, but keeping it simple for now
      
      const isMe = u._id === userId;
      
      let html = `
        <div class="profile-header" style="display:flex;gap:40px;margin-bottom:40px;">
          <div style="flex-shrink:0;">
             <img src="${u.avatar || 'https://i.pravatar.cc/150?u='+u._id}" style="width:150px;height:150px;border-radius:50%;object-fit:cover;border:2px solid var(--border-color);"/>
          </div>
          <div style="flex:1;">
             <div style="display:flex;align-items:center;gap:20px;margin-bottom:16px;">
               <h2 style="font-size:20px;font-weight:400;">${u.username}</h2>
               ${isMe 
                 ? `<button class="auth-btn" style="width:auto;margin:0;background:var(--bg-elevated);color:var(--text-primary);" onclick="openEditProfile()">Edit profile</button>` 
                 : `<button class="auth-btn" style="width:auto;margin:0;" onclick="followUser('${u._id}')">Follow</button>`}
               <button style="color:var(--text-primary);font-size:24px;">⚙️</button>
             </div>
             
             <div style="display:flex;gap:30px;margin-bottom:16px;font-size:15px;">
               <div><strong>${userPosts.length}</strong> posts</div>
               <div><strong>${u.followers?.length || 0}</strong> followers</div>
               <div><strong>${u.following?.length || 0}</strong> following</div>
             </div>
             
             <div>
               <div style="font-weight:600;font-size:14px;">${u.fullName}</div>
               <div style="font-size:14px;white-space:pre-line;">${u.bio || 'Photography & Design 📸\nExploring the world.'}</div>
               ${u.website ? `<a href="${u.website}" target="_blank" style="color:var(--accent-blue);font-size:14px;font-weight:600;">${u.website}</a>` : ''}
             </div>
          </div>
        </div>
        
        <div style="border-top:1px solid var(--border-color); display:flex; justify-content:center; gap:40px; margin-bottom:20px;">
          <div style="padding:16px 0; border-top:1px solid var(--text-primary); font-size:12px; font-weight:600; letter-spacing:1px; color:var(--text-primary); display:flex; align-items:center; gap:6px; cursor:pointer;">
             <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
             POSTS
          </div>
          <div style="padding:16px 0; color:var(--text-muted); font-size:12px; font-weight:600; letter-spacing:1px; display:flex; align-items:center; gap:6px; cursor:pointer;">
             <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
             SAVED
          </div>
        </div>
        
        <div class="explore-grid">
           ${userPosts.length > 0 ? userPosts.map(p => `
             <div class="explore-item" onclick="openPostModal('${p._id}')">
               <img src="${p.imageUrl}" alt="post" />
               <div class="explore-overlay">
                 <span>❤️ ${p.likes.length}</span>
                 <span>💬 ${p.comments.length}</span>
               </div>
             </div>
           `).join('') : '<p style="grid-column:1/-1;text-align:center;padding:40px 0;">No posts yet.</p>'}
        </div>
      `;
      profileSection.innerHTML = `<div style="max-width:935px;margin:0 auto;padding:30px 20px;">${html}</div>`;
    }
  } catch(err) {
    profileSection.innerHTML = '<p>Error loading profile.</p>';
  }
}

window.openEditProfile = function() {
  document.getElementById('edit-profile-modal').style.display = 'flex';
  document.getElementById('edit-avatar').value = currentUser.avatar || '';
  document.getElementById('edit-fullname').value = currentUser.fullName || '';
  document.getElementById('edit-bio').value = currentUser.bio || '';
  document.getElementById('edit-website').value = currentUser.website || '';
}

const editProfileForm = document.getElementById('edit-profile-form');
if (editProfileForm) {
  editProfileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      avatar: document.getElementById('edit-avatar').value,
      fullName: document.getElementById('edit-fullname').value,
      bio: document.getElementById('edit-bio').value,
      website: document.getElementById('edit-website').value
    };
    
    try {
      const res = await fetch(`${API_URL}/users/` + currentUser._id, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}` 
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const u = await res.json();
        currentUser = { ...currentUser, ...u };
        localStorage.setItem('user', JSON.stringify(currentUser));
        document.getElementById('edit-profile-modal').style.display = 'none';
        showToast('Profile updated!');
        loadProfile();
        loadCurrentUser(); // update sidebar
      }
    } catch(err) {
      console.error(err);
    }
  });
}

// ========== ADMIN DASHBOARD ==========
async function loadAdmin() {
  if (!currentUser.isAdmin) return;
  
  const statsEl = document.getElementById('admin-stats');
  const postsListEl = document.getElementById('admin-posts-list');
  
  try {
    const resUsers = await fetch(`${API_URL}/users/suggestions`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    const resPosts = await fetch(`${API_URL}/posts`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    
    if (resUsers.ok && resPosts.ok) {
      const users = await resUsers.json();
      const posts = await resPosts.json();
      
      statsEl.innerHTML = `
        <div style="background:var(--bg-secondary);padding:20px;border-radius:12px;border:1px solid var(--border-color);text-align:center;">
          <h3 style="font-size:36px;background:var(--gradient-brand);-webkit-background-clip:text;-webkit-text-fill-color:transparent;">${users.length + 1}</h3>
          <p style="color:var(--text-muted);font-weight:600;font-size:14px;text-transform:uppercase;">Total Users</p>
        </div>
        <div style="background:var(--bg-secondary);padding:20px;border-radius:12px;border:1px solid var(--border-color);text-align:center;">
          <h3 style="font-size:36px;color:var(--accent-blue);">${posts.length}</h3>
          <p style="color:var(--text-muted);font-weight:600;font-size:14px;text-transform:uppercase;">Total Posts</p>
        </div>
        <div style="background:var(--bg-secondary);padding:20px;border-radius:12px;border:1px solid var(--border-color);text-align:center;">
          <h3 style="font-size:36px;color:var(--accent-green);">${posts.reduce((acc, p) => acc + p.likes.length, 0)}</h3>
          <p style="color:var(--text-muted);font-weight:600;font-size:14px;text-transform:uppercase;">Total Likes</p>
        </div>
      `;
      
      postsListEl.innerHTML = `
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <thead>
            <tr style="text-align:left;border-bottom:1px solid var(--border-color);">
              <th style="padding:12px;color:var(--text-muted);">Content</th>
              <th style="padding:12px;color:var(--text-muted);">User</th>
              <th style="padding:12px;color:var(--text-muted);">Likes</th>
              <th style="padding:12px;color:var(--text-muted);">Action</th>
            </tr>
          </thead>
          <tbody>
            ${posts.map(p => `
              <tr style="border-bottom:1px solid var(--border-color);">
                <td style="padding:12px;">
                  <div style="display:flex;align-items:center;gap:12px;">
                    <img src="${p.imageUrl}" style="width:40px;height:40px;border-radius:6px;object-fit:cover;" />
                    <div style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                      ${p.caption || 'No caption'}
                    </div>
                  </div>
                </td>
                <td style="padding:12px;">${p.user?.username || 'Unknown'}</td>
                <td style="padding:12px;">${p.likes.length} ❤️</td>
                <td style="padding:12px;">
                  <button style="color:var(--accent-red);background:rgba(237,73,86,0.1);padding:6px 12px;border-radius:6px;font-weight:600;" onclick="adminDeletePost('${p._id}')">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
  } catch(err) {
    console.error(err);
  }
}

window.adminDeletePost = async function(postId) {
  if(!confirm('Are you sure you want to delete this post?')) return;
  
  try {
    const res = await fetch(`${API_URL}/posts/` + postId, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    if (res.ok) {
      showToast('Post deleted!');
      loadAdmin();
    }
  } catch(err) {
    console.error(err);
  }
}

// ========== UTILS ==========
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => {
    toastEl.classList.remove('show');
  }, 3000);
}
