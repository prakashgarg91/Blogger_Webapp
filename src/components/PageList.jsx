import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { bloggerApi } from '../services/bloggerApi';

export default function PageList() {
  const { blogId } = useParams();
  const { accessToken } = useAuth();
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchPages() {
      setLoading(true);
      try {
        const data = await bloggerApi.getBlogPages(blogId, accessToken);
        setPages(data || []);
      } catch (e) {
        console.error('Failed to fetch pages', e);
        setError('Failed to load pages. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    fetchPages();
  }, [blogId, accessToken]);

  const handleDeletePage = async pageId => {
    if (window.confirm('Are you sure you want to delete this page?')) {
      try {
        await bloggerApi.deletePage(blogId, pageId, accessToken);
        setPages(pages.filter(page => page.id !== pageId));
      } catch (e) {
        console.error('Failed to delete page', e);
        setError('Failed to delete page. Please try again.');
      }
    }
  };

  if (loading) {
    return <div className="text-center text-lg">Loading pages...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500 text-lg">Error: {error}</div>;
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Pages</h2>
      <div className="flex justify-between items-center mb-4">
        <Link
          to={`/blog/${blogId}/page/new`}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          New Page
        </Link>
      </div>
      {pages.length === 0 ? (
        <p>No pages found for this blog.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pages.map(page => (
            <div
              key={page.id}
              className="bg-white p-4 rounded-lg shadow-md flex flex-col justify-between"
            >
              <div>
                <h3 className="text-xl font-semibold mb-2">
                  <Link
                    to={`/blog/${blogId}/page/${page.id}/edit`}
                    className="text-blue-600 hover:underline"
                  >
                    {page.title}
                  </Link>
                </h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">{page.content}</p>
              </div>
              <button
                onClick={() => handleDeletePage(page.id)}
                className="self-end text-red-600 hover:text-red-800 flex items-center"
              >
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
