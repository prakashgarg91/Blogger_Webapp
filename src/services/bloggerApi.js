import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api';
const BLOGGER_API_BASE = 'https://www.googleapis.com/blogger/v3';

// Core Blogger API functions
export const fetchBlogs = async (accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/users/self/blogs`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching blogs:', error);
    throw error;
  }
};

export const fetchPosts = async (blogId, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/posts`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching posts:', error);
    throw error;
  }
};

export const createPost = async (blogId, post, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/posts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(post)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error creating post:', error);
    throw error;
  }
};

export const updatePost = async (blogId, postId, post, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/posts/${postId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(post)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error updating post:', error);
    throw error;
  }
};

export const deletePost = async (blogId, postId, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/posts/${postId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok && response.status !== 204) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting post:', error);
    throw error;
  }
};

export const fetchPages = async (blogId, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/pages`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching pages:', error);
    throw error;
  }
};

export const createPage = async (blogId, page, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/pages`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(page)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error creating page:', error);
    throw error;
  }
};

export const updatePage = async (blogId, pageId, page, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/pages/${pageId}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(page)
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error updating page:', error);
    throw error;
  }
};

export const getComments = async (blogId, postId, accessToken) => {
  try {
    const response = await fetch(`${BLOGGER_API_BASE}/blogs/${blogId}/posts/${postId}/comments`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.items || [];
  } catch (error) {
    console.error('Error fetching comments:', error);
    throw error;
  }
};

// Backend API Integration Functions

// Auto Blog Configuration API
export const saveAutoBlogConfig = async (config) => {
  try {
    const response = await axios.post(`${API_BASE}/auto-blog/config`, config, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error saving auto blog config:', error);
    throw error;
  }
};

export const getAutoBlogConfig = async () => {
  try {
    const response = await axios.get(`${API_BASE}/auto-blog/config`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching auto blog config:', error);
    throw error;
  }
};

export const startAutoBlogService = async () => {
  try {
    const response = await axios.post(`${API_BASE}/auto-blog/start`, {}, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error starting auto blog service:', error);
    throw error;
  }
};

export const stopAutoBlogService = async () => {
  try {
    const response = await axios.post(`${API_BASE}/auto-blog/stop`, {}, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error stopping auto blog service:', error);
    throw error;
  }
};

export const getAutoBlogStatus = async () => {
  try {
    const response = await axios.get(`${API_BASE}/auto-blog/status`, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching auto blog status:', error);
    throw error;
  }
};

export const runAutoBlogNow = async () => {
  try {
    const response = await axios.post(`${API_BASE}/auto-blog/run-now`, {}, {
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error triggering manual run:', error);
    throw error;
  }
};

// Create bloggerApi object with all functions for default export compatibility
const bloggerApi = {
  fetchBlogs,
  fetchPosts,
  createPost,
  updatePost,
  deletePost,
  fetchPages,
  createPage,
  updatePage,
  getComments,
  saveAutoBlogConfig,
  getAutoBlogConfig,
  startAutoBlogService,
  stopAutoBlogService,
  getAutoBlogStatus,
  runAutoBlogNow
};

export default bloggerApi;