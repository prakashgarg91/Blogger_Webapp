import React, { useState, useEffect } from 'react';
import { Button } from '../ui';
import axios from 'axios';
import { Link } from 'react-router-dom';

export default function BlogManagement() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchBlogs() {
      try {
        const response = await axios.get('/api/admin/blogs');
        setBlogs(response.data);
      } catch (err) {
        setError('Failed to fetch blogs.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchBlogs();
  }, []);

  const handleDeleteBlog = async (blogId) => {
    if (window.confirm('Are you sure you want to delete this blog?')) {
      try {
        await axios.delete(`/api/admin/blogs/${blogId}`);
        setBlogs(blogs.filter(blog => blog.id !== blogId));
      } catch (err) {
        alert('Failed to delete blog.');
        console.error(err);
      }
    }
  };

  if (loading) return <p>Loading blogs...</p>;
  if (error) return <p className="text-danger-600">{error}</p>;

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Blog Management</h2>
      <table className="min-w-full bg-white">
        <thead>
          <tr>
            <th className="py-2 px-4 border-b">Blog Name</th>
            <th className="py-2 px-4 border-b">Owner</th>
            <th className="py-2 px-4 border-b">Posts</th>
            <th className="py-2 px-4 border-b">Actions</th>
          </tr>
        </thead>
        <tbody>
          {blogs.map(blog => (
            <tr key={blog.id}>
              <td className="py-2 px-4 border-b">{blog.name}</td>
              <td className="py-2 px-4 border-b">{blog.owner}</td>
              <td className="py-2 px-4 border-b">{blog.posts}</td>
              <td className="py-2 px-4 border-b">
                <Button as={Link} to={`/blog/${blog.id}/posts`} variant="outline" size="small" className="mr-2">
                  View
                </Button>
                <Button variant="danger" size="small" onClick={() => handleDeleteBlog(blog.id)}>
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
