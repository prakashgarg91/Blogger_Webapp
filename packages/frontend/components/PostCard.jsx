import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { Button } from './ui';

export default function PostCard({
  post,
  blogId,
  isSelected,
  onSelectPost,
  onDeletePost,
  onUpdatePublishDate,
}) {
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedPostDate, setSelectedPostDate] = useState('');

  const handleReorderClick = () => {
    setShowDatePicker(true);
    setSelectedPostDate(post.published ? new Date(post.published).toISOString().slice(0, 16) : '');
  };

  const handleSetDate = () => {
    onUpdatePublishDate(post.id, selectedPostDate);
    setShowDatePicker(false);
  };

  return (
    <div key={post.id} className="card group hover:shadow-medium transition-all duration-200">
      <div className="flex items-start">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onSelectPost(post.id)}
          className="mr-3 mt-1"
        />
        <div>
          <h3 className="text-xl font-semibold mb-2">
            <Link to={`/blog/${blogId}/post/${post.id}/edit`} className="text-heading hover:text-primary-600 transition-colors">
              {post.title}
            </Link>
          </h3>
          <p className="text-body text-sm mb-4 line-clamp-3">{post.content}</p>
          {post.commentCount !== undefined && (
            <p className="text-caption">Comments: {post.commentCount}</p>
          )}
        </div>
      </div>
      <div className="flex justify-end space-x-2 mt-2">
        <Link
          to={`/blog/${blogId}/post/${post.id}/comments`}
          className="text-blue-600 hover:text-blue-800 flex items-center text-sm"
        >
          Comments
        </Link>
        <Button
          variant="link"
          size="small"
          onClick={handleReorderClick}
          className="text-blue-600 hover:text-blue-800"
        >
          Reorder
        </Button>
        <Button
          variant="link"
          size="small"
          onClick={() => onDeletePost(post.id)}
          className="text-red-600 hover:text-red-800"
          icon={<Trash2 className="h-4 w-4" />}
        >
          Delete
        </Button>
      </div>
      {showDatePicker && (
        <div className="mt-2">
          <input
            type="datetime-local"
            value={selectedPostDate}
            onChange={(e) => setSelectedPostDate(e.target.value)}
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          />
          <Button
            variant="info"
            size="small"
            onClick={handleSetDate}
            className="mt-2"
          >
            Set Date
          </Button>
          <Button
            variant="secondary"
            size="small"
            onClick={() => setShowDatePicker(false)}
            className="mt-2 ml-2"
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
