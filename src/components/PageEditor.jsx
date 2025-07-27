import React, { useState, useEffect } from 'react';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { bloggerApi } from '../services/bloggerApi';

export default function PageEditor() {
  const { blogId, pageId } = useParams();
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(!!pageId);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (pageId) {
      bloggerApi.getPage(blogId, pageId, accessToken).then(page => {
        setTitle(page.title);
        setContent(page.content);
        setLoading(false);
      });
    }
  }, [blogId, pageId, accessToken]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const page = { title, content };
      if (pageId) {
        await bloggerApi.updatePage(blogId, pageId, page, accessToken);
      } else {
        await bloggerApi.createPage(blogId, page, accessToken);
      }
      navigate(`/blog/${blogId}/pages`);
    } catch (err) {
      console.error('Error submitting page:', err);
      setError('Failed to save page. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="text-center text-lg">Loading page...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">{pageId ? 'Edit Page' : 'New Page'}</h2>
      <div className="mb-4">
        <label htmlFor="title" className="block text-gray-700 text-sm font-bold mb-2">
          Title
        </label>
        <input
          id="title"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          placeholder="Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />
      </div>

      <div className="mb-6">
        <label htmlFor="content" className="block text-gray-700 text-sm font-bold mb-2">
          Content
        </label>
        <ReactQuill theme="snow" value={content} onChange={setContent} className="h-48 mb-4" />
      </div>
      {error ? <p className="text-red-500 text-xs italic mb-4">{error}</p> : null}
      <div className="flex items-center justify-between">
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={submitting}
        >
          {submitting ? 'Saving...' : pageId ? 'Update Page' : 'Create Page'}
        </button>
        <button
          type="button"
          onClick={() => navigate(`/blog/${blogId}/pages`)}
          className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
