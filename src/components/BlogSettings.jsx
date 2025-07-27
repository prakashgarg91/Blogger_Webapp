import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { bloggerApi } from '../services/bloggerApi';
import aiService from '../services/aiService';
import AIModelSelector from './AIModelSelector';

export default function BlogSettings() {
  const { blogId } = useParams();
  const { accessToken } = useAuth();
  const [blogTitle, setBlogTitle] = useState('');
  const [blogDescription, setBlogDescription] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [selectedGeminiModel, setSelectedGeminiModel] = useState(aiService.getSelectedModel());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    async function fetchBlogSettings() {
      try {
        const blog = await bloggerApi.getBlog(blogId, accessToken);
        setBlogTitle(blog.name);
        setBlogDescription(blog.description || '');
        setIsPrivate(blog.access === 'PRIVATE');
      } catch (err) {
        console.error('Error fetching blog settings:', err);
        setError('Failed to load blog settings.');
      } finally {
        setLoading(false);
      }
    }
    fetchBlogSettings();
  }, [blogId, accessToken]);

  const handleSubmit = async e => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      // Update blog settings
      const updatedBlog = {
        name: blogTitle,
        description: blogDescription,
        access: isPrivate ? 'PRIVATE' : 'PUBLIC',
      };
      await bloggerApi.updateBlog(blogId, updatedBlog, accessToken);

      // Update Gemini model selection
      aiService.setSelectedModel(selectedGeminiModel);

      setSuccess('Blog settings and AI model preferences updated successfully!');
    } catch (err) {
      console.error('Error updating blog settings:', err);
      setError('Failed to update blog settings. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="text-center text-lg">Loading blog settings...</div>;
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Blog Settings</h2>

      {success ? (
        <div
          className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4"
          role="alert"
        >
          {success}
        </div>
      ) : null}
      {error ? (
        <div
          className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4"
          role="alert"
        >
          {error}
        </div>
      ) : null}

      <div className="mb-4">
        <label htmlFor="blogTitle" className="block text-gray-700 text-sm font-bold mb-2">
          Blog Title
        </label>
        <input
          id="blogTitle"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          placeholder="Blog Title"
          value={blogTitle}
          onChange={e => setBlogTitle(e.target.value)}
          required
        />
      </div>

      <div className="mb-4">
        <label htmlFor="blogDescription" className="block text-gray-700 text-sm font-bold mb-2">
          Blog Description
        </label>
        <textarea
          id="blogDescription"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline h-32"
          placeholder="Blog Description"
          value={blogDescription}
          onChange={e => setBlogDescription(e.target.value)}
        />
      </div>

      <div className="mb-4 flex items-center">
        <input
          type="checkbox"
          id="isPrivate"
          className="mr-2 leading-tight"
          checked={isPrivate}
          onChange={e => setIsPrivate(e.target.checked)}
        />
        <label htmlFor="isPrivate" className="text-sm text-gray-700">
          Make blog private
        </label>
      </div>

      <div className="mb-6">
        <label className="block text-gray-700 text-sm font-bold mb-2">
          AI Content Generation Model
        </label>
        <AIModelSelector
          onModelChange={setSelectedGeminiModel}
          showLabel={false}
          className="w-full"
        />
        <p className="text-xs text-gray-600 mt-1">
          Choose the AI model for content generation and enhancement features across all providers.
        </p>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={submitting}
        >
          {submitting ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
