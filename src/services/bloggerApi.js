import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:3001/api';

// Existing Blogger API functions...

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