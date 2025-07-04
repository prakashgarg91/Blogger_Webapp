import axios from 'axios'

// Blogger API base URL
const BASE_URL = 'https://www.googleapis.com/blogger/v3'

export const bloggerApi = {
  getUserBlogs: async (accessToken) => {
    const res = await axios.get(`${BASE_URL}/users/self/blogs`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return res.data.items
  },
  getBlogPosts: async (blogId, accessToken) => {
    const res = await axios.get(`${BASE_URL}/blogs/${blogId}/posts`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return res.data.items
  },
  getPost: async (blogId, postId, accessToken) => {
    const res = await axios.get(`${BASE_URL}/blogs/${blogId}/posts/${postId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return res.data
  },
  createPost: async (blogId, post, accessToken) => {
    const res = await axios.post(`${BASE_URL}/blogs/${blogId}/posts`, post, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return res.data
  },
  updatePost: async (blogId, postId, post, accessToken) => {
    const res = await axios.put(`${BASE_URL}/blogs/${blogId}/posts/${postId}`, post, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    return res.data
  },
  deletePost: async (blogId, postId, accessToken) => {
    await axios.delete(`${BASE_URL}/blogs/${blogId}/posts/${postId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
  },
}
