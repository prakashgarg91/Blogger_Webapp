import axios from 'axios';

// Blogger API base URL
const BASE_URL = 'https://www.googleapis.com/blogger/v3';

export const bloggerApi = {
  getUserBlogs: async accessToken => {
    try {
      const res = await axios.get(`${BASE_URL}/users/self/blogs`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data.items;
    } catch (error) {
      console.error('Error fetching user blogs:', error);
      throw error;
    }
  },
  getBlogPosts: async (blogId, accessToken) => {
    try {
      const res = await axios.get(`${BASE_URL}/blogs/${blogId}/posts`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data.items;
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      throw error;
    }
  },
  getPost: async (blogId, postId, accessToken) => {
    try {
      const res = await axios.get(`${BASE_URL}/blogs/${blogId}/posts/${postId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error fetching post:', error);
      throw error;
    }
  },
  createPost: async (blogId, post, accessToken) => {
    try {
      const res = await axios.post(`${BASE_URL}/blogs/${blogId}/posts`, post, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
  },
  updatePost: async (blogId, postId, post, accessToken) => {
    try {
      const res = await axios.put(`${BASE_URL}/blogs/${blogId}/posts/${postId}`, post, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error updating post:', error);
      throw error;
    }
  },
  deletePost: async (blogId, postId, accessToken) => {
    try {
      await axios.delete(`${BASE_URL}/blogs/${blogId}/posts/${postId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch (error) {
      console.error('Error deleting post:', error);
      throw error;
    }
  },
  getBlog: async (blogId, accessToken) => {
    try {
      const res = await axios.get(`${BASE_URL}/blogs/${blogId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error fetching blog:', error);
      throw error;
    }
  },
  updateBlog: async (blogId, blog, accessToken) => {
    try {
      const res = await axios.put(`${BASE_URL}/blogs/${blogId}`, blog, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error updating blog:', error);
      throw error;
    }
  },
  getPostComments: async (blogId, postId, accessToken) => {
    try {
      const res = await axios.get(`${BASE_URL}/blogs/${blogId}/posts/${postId}/comments`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data.items;
    } catch (error) {
      console.error('Error fetching post comments:', error);
      throw error;
    }
  },
  updateComment: async (blogId, postId, commentId, comment, accessToken) => {
    try {
      const res = await axios.put(
        `${BASE_URL}/blogs/${blogId}/posts/${postId}/comments/${commentId}`,
        comment,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      return res.data;
    } catch (error) {
      console.error('Error updating comment:', error);
      throw error;
    }
  },
  deleteComment: async (blogId, postId, commentId, accessToken) => {
    try {
      await axios.delete(`${BASE_URL}/blogs/${blogId}/posts/${postId}/comments/${commentId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch (error) {
      console.error('Error deleting comment:', error);
      throw error;
    }
  },
  getBlogPages: async (blogId, accessToken) => {
    try {
      const res = await axios.get(`${BASE_URL}/blogs/${blogId}/pages`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data.items;
    } catch (error) {
      console.error('Error fetching blog pages:', error);
      throw error;
    }
  },
  getPage: async (blogId, pageId, accessToken) => {
    try {
      const res = await axios.get(`${BASE_URL}/blogs/${blogId}/pages/${pageId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error fetching page:', error);
      throw error;
    }
  },
  createPage: async (blogId, page, accessToken) => {
    try {
      const res = await axios.post(`${BASE_URL}/blogs/${blogId}/pages`, page, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error creating page:', error);
      throw error;
    }
  },
  updatePage: async (blogId, pageId, page, accessToken) => {
    try {
      const res = await axios.put(`${BASE_URL}/blogs/${blogId}/pages/${pageId}`, page, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      return res.data;
    } catch (error) {
      console.error('Error updating page:', error);
      throw error;
    }
  },
  deletePage: async (blogId, pageId, accessToken) => {
    try {
      await axios.delete(`${BASE_URL}/blogs/${blogId}/pages/${pageId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
    } catch (error) {
      console.error('Error deleting page:', error);
      throw error;
    }
  },
};
