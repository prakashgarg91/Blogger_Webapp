import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { bloggerApi } from '../services/bloggerApi';

export default function CommentModeration() {
  const { blogId, postId } = useParams();
  const { accessToken } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchComments() {
      try {
        const fetchedComments = await bloggerApi.getPostComments(blogId, postId, accessToken);
        setComments(fetchedComments || []);
      } catch (err) {
        console.error('Error fetching comments:', err);
        setError('Failed to load comments.');
      } finally {
        setLoading(false);
      }
    }
    fetchComments();
  }, [blogId, postId, accessToken]);

  const handleModerateComment = async (commentId, status) => {
    try {
      await bloggerApi.updateComment(blogId, postId, commentId, { status }, accessToken);
      setComments(prevComments =>
        prevComments.map(comment => (comment.id === commentId ? { ...comment, status } : comment))
      );
    } catch (err) {
      console.error('Error moderating comment:', err);
      setError('Failed to moderate comment.');
    }
  };

  const handleDeleteComment = async commentId => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }
    try {
      await bloggerApi.deleteComment(blogId, postId, commentId, accessToken);
      setComments(prevComments => prevComments.filter(comment => comment.id !== commentId));
    } catch (err) {
      console.error('Error deleting comment:', err);
      setError('Failed to delete comment.');
    }
  };

  if (loading) {
    return <div className="text-center text-lg">Loading comments...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500 text-lg">Error: {error}</div>;
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Comment Moderation</h2>
      {comments.length === 0 ? (
        <p>No comments found for this post.</p>
      ) : (
        <ul>
          {comments.map(comment => (
            <li key={comment.id} className="border-b border-gray-200 py-4">
              <p className="text-gray-800 font-semibold">{comment.author.displayName}</p>
              <p className="text-gray-600 text-sm mb-2">
                {new Date(comment.published).toLocaleString()}
              </p>
              <div
                className="text-gray-700 mb-2"
                dangerouslySetInnerHTML={{ __html: comment.content }}
              />
              <div className="flex space-x-2">
                {comment.status === 'PENDING' && (
                  <button
                    onClick={() => handleModerateComment(comment.id, 'LIVE')}
                    className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded text-sm"
                  >
                    Approve
                  </button>
                )}
                {comment.status === 'LIVE' && (
                  <button
                    onClick={() => handleModerateComment(comment.id, 'PENDING')}
                    className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-sm"
                  >
                    Unapprove
                  </button>
                )}
                <button
                  onClick={() => handleDeleteComment(comment.id)}
                  className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
