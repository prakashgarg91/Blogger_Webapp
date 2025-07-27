import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { bloggerApi } from '../services/bloggerApi';
import aiService from '../services/aiService';
import AIModelSelector from './AIModelSelector';

export default function PostList() {
  const { blogId } = useParams();
  const { accessToken } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedPosts, setSelectedPosts] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [updatingLabels, setUpdatingLabels] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const [updatingLocation, setUpdatingLocation] = useState(false);
  const [newDescription, setNewDescription] = useState('');
  const [updatingDescription, setUpdatingDescription] = useState(false);
  const [updatingPublishStatus, setUpdatingPublishStatus] = useState(false);
  const [deletingPosts, setDeletingPosts] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(null);
  const [selectedPostDate, setSelectedPostDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLabel, setFilterLabel] = useState('');
  const [lastDeletedPosts, setLastDeletedPosts] = useState(null);
  const [showUndo, setShowUndo] = useState(false);

  // AI-powered bulk operations states
  const [aiUpdatingLabels, setAiUpdatingLabels] = useState(false);
  const [aiUpdatingLocation, setAiUpdatingLocation] = useState(false);
  const [aiGeneratingDescriptions, setAiGeneratingDescriptions] = useState(false);
  const [selectedModel, setSelectedModel] = useState(aiService.getSelectedModel());

  useEffect(() => {
    async function fetchPosts() {
      setLoading(true);

      // Demo mode - provide sample data if using demo token
      if (accessToken === 'demo-token') {
        const demoPosts = [
          {
            id: 'demo-post-1',
            title: 'The Future of Artificial Intelligence in Healthcare',
            content:
              'AI is revolutionizing healthcare by improving diagnostics, treatment plans, and patient care. Machine learning algorithms can analyze medical images with unprecedented accuracy...',
            labels: ['AI', 'Healthcare', 'Technology', 'Innovation'],
            published: '2024-01-15T10:00:00.000Z',
            commentCount: 5,
            location: { name: 'San Francisco' },
          },
          {
            id: 'demo-post-2',
            title: 'Best Practices for React Development',
            content:
              'React has become the go-to library for building modern web applications. In this post, we explore the best practices that every React developer should know...',
            labels: ['React', 'JavaScript', 'Web Development', 'Frontend'],
            published: '2024-01-10T14:30:00.000Z',
            commentCount: 12,
            location: { name: 'Global' },
          },
          {
            id: 'demo-post-3',
            title: 'Exploring the Wonders of Machine Learning',
            content:
              'Machine learning is transforming industries across the globe. From recommendation systems to autonomous vehicles, ML algorithms are...',
            labels: ['Machine Learning', 'Data Science', 'Technology', 'AI'],
            published: '2024-01-05T09:15:00.000Z',
            commentCount: 8,
            location: { name: 'New York' },
          },
        ];
        setPosts(demoPosts);
        setLoading(false);
        return;
      }

      try {
        const data = await bloggerApi.getBlogPosts(blogId, accessToken);
        // Fetch comment counts for each post
        const postsWithComments = await Promise.all(
          data.map(async post => {
            try {
              const comments = await bloggerApi.getPostComments(blogId, post.id, accessToken);
              return { ...post, commentCount: comments ? comments.length : 0 };
            } catch (commentError) {
              console.error(`Error fetching comments for post ${post.id}:`, commentError);
              return { ...post, commentCount: 0 }; // Return 0 if comments can't be fetched
            }
          })
        );
        setPosts(postsWithComments);
      } catch (e) {
        console.error('Failed to fetch posts', e);
        setError('Failed to load posts. Please try again.');
      } finally {
        setLoading(false);
      }
    }
    fetchPosts();
  }, [blogId, accessToken]);

  useEffect(() => {
    if (selectAll) {
      setSelectedPosts(posts.map(post => post.id));
    } else if (selectedPosts.length === posts.length && posts.length > 0) {
      setSelectAll(true);
    } else if (selectedPosts.length === 0) {
      setSelectAll(false);
    }
  }, [selectAll, posts, selectedPosts.length]);

  const handleSelectPost = id => {
    setSelectedPosts(prev => (prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id]));
  };

  const handleSelectAllPosts = () => {
    setSelectAll(!selectAll);
    setSelectedPosts(!selectAll ? posts.map(post => post.id) : []);
  };

  const handleDeletePost = async postId => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await bloggerApi.deletePost(blogId, postId, accessToken);
        setPosts(posts.filter(post => post.id !== postId));
      } catch (e) {
        console.error('Failed to delete post', e);
        setError('Failed to delete post. Please try again.');
      }
    }
  };

  const handleBulkLabelUpdate = async () => {
    if (!newLabel.trim()) {
      alert('Please enter a label to apply.');
      return;
    }
    if (
      !window.confirm(
        `Are you sure you want to add label "${newLabel}" to ${selectedPosts.length} post(s)?`
      )
    ) {
      return;
    }

    setUpdatingLabels(true);
    setError(null);
    const updatedPosts = [...posts];
    const failedUpdates = [];

    for (const postId of selectedPosts) {
      try {
        const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken);
        const currentLabels = postToUpdate.labels || [];
        const newLabels = Array.from(new Set([...currentLabels, newLabel.trim()]));

        await bloggerApi.updatePost(blogId, postId, { labels: newLabels }, accessToken);

        const index = updatedPosts.findIndex(p => p.id === postId);
        if (index !== -1) {
          updatedPosts[index] = { ...updatedPosts[index], labels: newLabels };
        }
      } catch (e) {
        console.error(`Failed to update labels for post ${postId}:`, e);
        failedUpdates.push(postId);
      }
    }

    setPosts(updatedPosts);
    setSelectedPosts([]);
    setNewLabel('');
    setUpdatingLabels(false);

    if (failedUpdates.length > 0) {
      setError(
        `Failed to update labels for ${failedUpdates.length} post(s). Check console for details.`
      );
    } else {
      alert('Labels updated successfully!');
    }
  };

  const handleBulkLocationUpdate = async () => {
    if (!newLocation.trim()) {
      alert('Please enter a location to apply.');
      return;
    }
    if (
      !window.confirm(
        `Are you sure you want to set location to "${newLocation}" for ${selectedPosts.length} post(s)?`
      )
    ) {
      return;
    }

    setUpdatingLocation(true);
    setError(null);
    const updatedPosts = [...posts];
    const failedUpdates = [];

    for (const postId of selectedPosts) {
      try {
        // Blogger API does not directly support updating location via a simple field.
        // It's usually part of the post's `location` object which includes lat, lng, name, etc.
        // For simplicity, we'll assume a basic update to the 'name' field of the location object.
        // A more robust solution would involve fetching the existing post and merging location data.
        await bloggerApi.updatePost(
          blogId,
          postId,
          { location: { name: newLocation.trim() } },
          accessToken
        );

        const index = updatedPosts.findIndex(p => p.id === postId);
        if (index !== -1) {
          updatedPosts[index] = { ...updatedPosts[index], location: { name: newLocation.trim() } };
        }
      } catch (e) {
        console.error(`Failed to update location for post ${postId}:`, e);
        failedUpdates.push(postId);
      }
    }

    setPosts(updatedPosts);
    setSelectedPosts([]);
    setNewLocation('');
    setUpdatingLocation(false);

    if (failedUpdates.length > 0) {
      setError(
        `Failed to update location for ${failedUpdates.length} post(s). Check console for details.`
      );
    } else {
      alert('Location updated successfully!');
    }
  };

  const handleBulkDescriptionUpdate = async () => {
    if (!newDescription.trim()) {
      alert('Please enter a description to apply.');
      return;
    }
    if (
      !window.confirm(
        `Are you sure you want to set description to "${newDescription}" for ${selectedPosts.length} post(s)?`
      )
    ) {
      return;
    }

    setUpdatingDescription(true);
    setError(null);
    const updatedPosts = [...posts];
    const failedUpdates = [];

    for (const postId of selectedPosts) {
      try {
        await bloggerApi.updatePost(
          blogId,
          postId,
          { content: newDescription.trim() },
          accessToken
        );

        const index = updatedPosts.findIndex(p => p.id === postId);
        if (index !== -1) {
          updatedPosts[index] = { ...updatedPosts[index], content: newDescription.trim() };
        }
      } catch (e) {
        console.error(`Failed to update description for post ${postId}:`, e);
        failedUpdates.push(postId);
      }
    }

    setPosts(updatedPosts);
    setSelectedPosts([]);
    setNewDescription('');
    setUpdatingDescription(false);

    if (failedUpdates.length > 0) {
      setError(
        `Failed to update description for ${failedUpdates.length} post(s). Check console for details.`
      );
    } else {
      alert('Description updated successfully!');
    }
  };

  const handleBulkPublish = async publish => {
    const action = publish ? 'publish' : 'unpublish';
    if (!window.confirm(`Are you sure you want to ${action} ${selectedPosts.length} post(s)?`)) {
      return;
    }

    setUpdatingPublishStatus(true);
    setError(null);
    const updatedPosts = [...posts];
    const failedUpdates = [];

    for (const postId of selectedPosts) {
      try {
        await bloggerApi.updatePost(
          blogId,
          postId,
          { published: publish ? new Date().toISOString() : null },
          accessToken
        );

        const index = updatedPosts.findIndex(p => p.id === postId);
        if (index !== -1) {
          updatedPosts[index] = {
            ...updatedPosts[index],
            published: publish ? new Date().toISOString() : null,
          };
        }
      } catch (e) {
        console.error(`Failed to ${action} post ${postId}:`, e);
        failedUpdates.push(postId);
      }
    }

    setPosts(updatedPosts);
    setSelectedPosts([]);
    setUpdatingPublishStatus(false);

    if (failedUpdates.length > 0) {
      setError(`Failed to ${action} ${failedUpdates.length} post(s). Check console for details.`);
    } else {
      alert(`Post(s) ${action}ed successfully!`);
    }
  };

  const handleBulkDelete = async () => {
    if (
      !window.confirm(
        `Are you sure you want to delete ${selectedPosts.length} post(s)? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingPosts(true);
    setError(null);
    const failedDeletes = [];
    const successfulDeletes = [];

    for (const postId of selectedPosts) {
      try {
        await bloggerApi.deletePost(blogId, postId, accessToken);
        successfulDeletes.push(postId);
      } catch (e) {
        console.error(`Failed to delete post ${postId}:`, e);
        failedDeletes.push(postId);
      }
    }

    setPosts(prevPosts => prevPosts.filter(post => !successfulDeletes.includes(post.id)));
    setSelectedPosts([]);
    setDeletingPosts(false);

    if (failedDeletes.length > 0) {
      setError(`Failed to delete ${failedDeletes.length} post(s). Check console for details.`);
    } else {
      alert('Post(s) deleted successfully!');
      setLastDeletedPosts(posts.filter(post => successfulDeletes.includes(post.id)));
      setShowUndo(true);
      setTimeout(() => setShowUndo(false), 5000); // Hide undo button after 5 seconds
    }
  };

  const handleUndoDelete = () => {
    setPosts(prevPosts => [...prevPosts, ...lastDeletedPosts]);
    setLastDeletedPosts(null);
    setShowUndo(false);
    alert('Deletion undone!');
  };

  const handleUpdatePublishDate = async (postId, newDate) => {
    try {
      const updatedPost = await bloggerApi.updatePost(
        blogId,
        postId,
        { published: newDate ? new Date(newDate).toISOString() : null },
        accessToken
      );
      setPosts(prevPosts => prevPosts.map(post => (post.id === postId ? updatedPost : post)));
      setShowDatePicker(null);
      alert('Post publish date updated successfully!');
    } catch (e) {
      console.error('Failed to update publish date:', e);
      setError('Failed to update publish date. Please try again.');
    }
  };

  const handleAIBulkLabelUpdate = async () => {
    if (
      !window.confirm(
        `Are you sure you want to use AI to analyze and update labels for ${selectedPosts.length} post(s)? This will optimize labels for SEO and website structure.`
      )
    ) {
      return;
    }

    setAiUpdatingLabels(true);
    setError(null);
    const updatedPosts = [...posts];
    const failedUpdates = [];

    for (const postId of selectedPosts) {
      try {
        // Demo mode - simulate AI label generation
        if (accessToken === 'demo-token') {
          const postToUpdate = posts.find(p => p.id === postId);

          // Simulate AI-generated labels based on content
          const demoLabels =
            postToUpdate.title.includes('AI') ||
            postToUpdate.title.includes('Artificial Intelligence')
              ? ['AI', 'Technology', 'Innovation', 'Healthcare', 'Future', 'SEO-Optimized']
              : postToUpdate.title.includes('React')
                ? [
                    'React',
                    'JavaScript',
                    'Web Development',
                    'Frontend',
                    'Best Practices',
                    'SEO-Optimized',
                  ]
                : ['Technology', 'Innovation', 'Industry', 'Analysis', 'SEO-Optimized'];

          // Merge with existing labels
          const currentLabels = postToUpdate.labels || [];
          const mergedLabels = Array.from(new Set([...currentLabels, ...demoLabels]));

          const index = updatedPosts.findIndex(p => p.id === postId);
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], labels: mergedLabels };
          }
        } else {
          const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken);

          // Use AI to analyze and generate optimized labels
          const prompt = `Analyze the following blog post and generate 4-6 SEO-optimized labels/tags that would improve search visibility and website structure. Consider the content, keywords, categories, and target audience. Return only the labels separated by commas, no additional text:

Title: ${postToUpdate.title}
Content: ${postToUpdate.content.substring(0, 1500)}...`;

          const aiLabels = await aiService.generateContent(prompt, selectedModel);
          const labelArray = aiLabels
            .split(',')
            .map(label => label.trim())
            .filter(label => label.length > 0);

          // Merge with existing labels, keeping unique ones
          const currentLabels = postToUpdate.labels || [];
          const mergedLabels = Array.from(new Set([...currentLabels, ...labelArray]));

          await bloggerApi.updatePost(blogId, postId, { labels: mergedLabels }, accessToken);

          const index = updatedPosts.findIndex(p => p.id === postId);
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], labels: mergedLabels };
          }
        }
      } catch (e) {
        console.error(`Failed to AI update labels for post ${postId}:`, e);
        failedUpdates.push(postId);
      }
    }

    setPosts(updatedPosts);
    setSelectedPosts([]);
    setAiUpdatingLabels(false);

    if (failedUpdates.length > 0) {
      setError(
        `Failed to AI update labels for ${failedUpdates.length} post(s). Check console for details.`
      );
    } else {
      alert('AI label updates completed successfully!');
    }
  };

  const handleAIBulkLocationUpdate = async () => {
    if (
      !window.confirm(
        `Are you sure you want to use AI to analyze and update locations for ${selectedPosts.length} post(s)?`
      )
    ) {
      return;
    }

    setAiUpdatingLocation(true);
    setError(null);
    const updatedPosts = [...posts];
    const failedUpdates = [];

    for (const postId of selectedPosts) {
      try {
        // Demo mode - simulate AI location detection
        if (accessToken === 'demo-token') {
          const postToUpdate = posts.find(p => p.id === postId);

          // Simulate AI-detected location based on content
          let detectedLocation = 'Global';
          if (postToUpdate.title.includes('Healthcare')) {
            detectedLocation = 'Silicon Valley';
          } else if (
            postToUpdate.title.includes('React') ||
            postToUpdate.title.includes('Development')
          ) {
            detectedLocation = 'Global';
          } else if (postToUpdate.title.includes('Machine Learning')) {
            detectedLocation = 'Boston';
          }

          const index = updatedPosts.findIndex(p => p.id === postId);
          if (index !== -1 && detectedLocation !== 'Global') {
            updatedPosts[index] = { ...updatedPosts[index], location: { name: detectedLocation } };
          }
        } else {
          const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken);

          // Use AI to analyze and detect relevant location
          const prompt = `Analyze the following blog post content and identify any geographic locations, places, cities, countries, or regions mentioned. If locations are found, return the most relevant primary location. If no specific location is mentioned, return "Global" or suggest a relevant location based on the content context. Return only the location name, no additional text:

Title: ${postToUpdate.title}
Content: ${postToUpdate.content.substring(0, 1500)}...`;

          const aiLocation = await aiService.generateContent(prompt, selectedModel);
          const detectedLocation = aiLocation.trim();

          if (detectedLocation && detectedLocation !== 'Global') {
            await bloggerApi.updatePost(
              blogId,
              postId,
              { location: { name: detectedLocation } },
              accessToken
            );

            const index = updatedPosts.findIndex(p => p.id === postId);
            if (index !== -1) {
              updatedPosts[index] = {
                ...updatedPosts[index],
                location: { name: detectedLocation },
              };
            }
          }
        }
      } catch (e) {
        console.error(`Failed to AI update location for post ${postId}:`, e);
        failedUpdates.push(postId);
      }
    }

    setPosts(updatedPosts);
    setSelectedPosts([]);
    setAiUpdatingLocation(false);

    if (failedUpdates.length > 0) {
      setError(
        `Failed to AI update location for ${failedUpdates.length} post(s). Check console for details.`
      );
    } else {
      alert('AI location updates completed successfully!');
    }
  };

  const handleAIBulkDescriptionGeneration = async () => {
    if (
      !window.confirm(
        `Are you sure you want to use AI to generate SEO-friendly descriptions for ${selectedPosts.length} post(s)?`
      )
    ) {
      return;
    }

    setAiGeneratingDescriptions(true);
    setError(null);
    const updatedPosts = [...posts];
    const failedUpdates = [];

    for (const postId of selectedPosts) {
      try {
        // Demo mode - simulate AI description generation
        if (accessToken === 'demo-token') {
          const postToUpdate = posts.find(p => p.id === postId);

          // Simulate AI-generated descriptions
          let generatedDescription = '';
          if (postToUpdate.title.includes('Healthcare')) {
            generatedDescription =
              'Discover how AI is revolutionizing healthcare with advanced diagnostics, personalized treatment plans, and improved patient outcomes.';
          } else if (postToUpdate.title.includes('React')) {
            generatedDescription =
              'Learn essential React best practices for building scalable, maintainable web applications with modern development techniques.';
          } else if (postToUpdate.title.includes('Machine Learning')) {
            generatedDescription =
              'Explore the transformative power of machine learning across industries, from autonomous vehicles to recommendation systems.';
          } else {
            generatedDescription = `Comprehensive guide to ${postToUpdate.title} with expert insights, practical tips, and real-world applications.`;
          }

          // Add description as HTML comment to content
          let updatedContent = postToUpdate.content;
          const existingDescMatch = updatedContent.match(/<!-- Description: .*? -->\n/);
          if (existingDescMatch) {
            updatedContent = updatedContent.replace(
              /<!-- Description: .*? -->\n/,
              `<!-- Description: ${generatedDescription} -->\n`
            );
          } else {
            updatedContent = `<!-- Description: ${generatedDescription} -->\n${updatedContent}`;
          }

          const index = updatedPosts.findIndex(p => p.id === postId);
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], content: updatedContent };
          }
        } else {
          const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken);

          // Use AI to generate SEO-friendly description
          const prompt = `Generate a compelling, SEO-friendly meta description (150-160 characters) for the following blog post. The description should be engaging, include relevant keywords, and encourage clicks. Return only the description text, no additional formatting:

Title: ${postToUpdate.title}
Content: ${postToUpdate.content.substring(0, 1000)}...`;

          const aiDescription = await aiService.generateContent(prompt, selectedModel);
          const generatedDescription = aiDescription.trim();

          // Add description as HTML comment to content (since customMetaData is not supported)
          let updatedContent = postToUpdate.content;
          const existingDescMatch = updatedContent.match(/<!-- Description: .*? -->\n/);
          if (existingDescMatch) {
            updatedContent = updatedContent.replace(
              /<!-- Description: .*? -->\n/,
              `<!-- Description: ${generatedDescription} -->\n`
            );
          } else {
            updatedContent = `<!-- Description: ${generatedDescription} -->\n${updatedContent}`;
          }

          await bloggerApi.updatePost(blogId, postId, { content: updatedContent }, accessToken);

          const index = updatedPosts.findIndex(p => p.id === postId);
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], content: updatedContent };
          }
        }
      } catch (e) {
        console.error(`Failed to AI generate description for post ${postId}:`, e);
        failedUpdates.push(postId);
      }
    }

    setPosts(updatedPosts);
    setSelectedPosts([]);
    setAiGeneratingDescriptions(false);

    if (failedUpdates.length > 0) {
      setError(
        `Failed to AI generate descriptions for ${failedUpdates.length} post(s). Check console for details.`
      );
    } else {
      alert('AI description generation completed successfully!');
    }
  };

  if (loading) {
    return <div className="text-center text-lg">Loading posts...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500 text-lg">Error: {error}</div>;
  }

  const filteredPosts = posts.filter(post => {
    const matchesSearch =
      searchTerm === '' ||
      post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (post.content && post.content.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLabel =
      filterLabel === '' ||
      (post.labels &&
        post.labels.some(label => label.toLowerCase().includes(filterLabel.toLowerCase())));
    return matchesSearch && matchesLabel;
  });

  return (
    <div className="flex gap-6">
      {/* Main Content */}
      <div className="flex-1">
        <h2 className="text-2xl font-bold mb-4">Posts</h2>
        <div className="flex justify-between items-center mb-4">
          <Link
            to={`/blog/${blogId}/post/new`}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            New Post
          </Link>
          <div className="flex items-center space-x-4">
            <input
              type="text"
              placeholder="Search posts by title or content..."
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
            <input
              type="text"
              placeholder="Filter by label..."
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              value={filterLabel}
              onChange={e => setFilterLabel(e.target.value)}
            />
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={selectAll}
                onChange={handleSelectAllPosts}
                className="mr-2"
              />{' '}
              Select All
            </label>
          </div>
        </div>
        {selectedPosts.length > 0 && (
          <div className="mb-4 p-4 bg-gray-50 border rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <div className="text-sm text-gray-600">
                <strong>{selectedPosts.length}</strong> post(s) selected for bulk actions.
              </div>
            </div>

            {/* Manual Bulk Operations - Clean Grid Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Add Label</label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Add label (e.g., 'featured')"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                    value={newLabel}
                    onChange={e => setNewLabel(e.target.value)}
                  />
                  <button
                    className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                    onClick={handleBulkLabelUpdate}
                    disabled={updatingLabels}
                  >
                    {updatingLabels ? 'Applying...' : 'Apply Label'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">Update Location</label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Update location (e.g., 'New York')"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={newLocation}
                    onChange={e => setNewLocation(e.target.value)}
                  />
                  <button
                    className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                    onClick={handleBulkLocationUpdate}
                    disabled={updatingLocation}
                  >
                    {updatingLocation ? 'Updating...' : 'Update Location'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  Update Description
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Update description (e.g., 'A great read')"
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                    value={newDescription}
                    onChange={e => setNewDescription(e.target.value)}
                  />
                  <button
                    className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                    onClick={handleBulkDescriptionUpdate}
                    disabled={updatingDescription}
                  >
                    {updatingDescription ? 'Updating...' : 'Update Description'}
                  </button>
                </div>
              </div>
            </div>

            {/* Publish/Unpublish and Delete Actions */}
            <div className="flex flex-wrap gap-2 border-t pt-4">
              <button
                className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50"
                onClick={() => handleBulkPublish(true)}
                disabled={updatingPublishStatus}
              >
                {updatingPublishStatus ? 'Publishing...' : 'Publish Selected'}
              </button>
              <button
                className="px-4 py-2 bg-yellow-600 text-white text-sm font-medium rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 disabled:opacity-50"
                onClick={() => handleBulkPublish(false)}
                disabled={updatingPublishStatus}
              >
                {updatingPublishStatus ? 'Unpublishing...' : 'Unpublish Selected'}
              </button>
              <button
                className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                onClick={handleBulkDelete}
                disabled={deletingPosts}
              >
                {deletingPosts ? 'Deleting...' : 'Delete Selected'}
              </button>
            </div>
          </div>
        )}
        {showUndo ? (
          <div className="mb-4 p-2 bg-yellow-100 border border-yellow-400 rounded flex items-center justify-between">
            <span>Deletion successful.</span>
            <button
              className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-1 px-3 rounded text-sm"
              onClick={handleUndoDelete}
            >
              Undo
            </button>
          </div>
        ) : null}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map(post => (
            <div
              key={post.id}
              className="bg-white p-4 rounded-lg shadow-md flex flex-col justify-between"
            >
              <div className="flex items-start">
                <input
                  type="checkbox"
                  checked={selectedPosts.includes(post.id)}
                  onChange={() => handleSelectPost(post.id)}
                  className="mr-3 mt-1"
                />
                <div>
                  <h3 className="text-xl font-semibold mb-2">
                    <Link
                      to={`/blog/${blogId}/post/${post.id}/edit`}
                      className="text-blue-600 hover:underline"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-3">{post.content}</p>
                  {post.commentCount !== undefined && (
                    <p className="text-gray-500 text-xs">Comments: {post.commentCount}</p>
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
                <button
                  onClick={() => {
                    setShowDatePicker(post.id);
                    setSelectedPostDate(
                      post.published ? new Date(post.published).toISOString().slice(0, 16) : ''
                    );
                  }}
                  className="text-blue-600 hover:text-blue-800 flex items-center text-sm"
                >
                  Reorder
                </button>
                <button
                  onClick={() => handleDeletePost(post.id)}
                  className="text-red-600 hover:text-red-800 flex items-center text-sm"
                >
                  <Trash2 className="h-4 w-4 mr-1" /> Delete
                </button>
              </div>
              {showDatePicker === post.id && (
                <div className="mt-2">
                  <input
                    type="datetime-local"
                    value={selectedPostDate}
                    onChange={e => setSelectedPostDate(e.target.value)}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                  />
                  <button
                    onClick={() => handleUpdatePublishDate(post.id, selectedPostDate)}
                    className="mt-2 bg-blue-500 hover:bg-blue-700 text-white font-bold py-1 px-3 rounded text-sm"
                  >
                    Set Date
                  </button>
                  <button
                    onClick={() => setShowDatePicker(null)}
                    className="mt-2 ml-2 bg-gray-500 hover:bg-gray-700 text-white font-bold py-1 px-3 rounded text-sm"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* AI Operations Sidebar */}
      {selectedPosts.length > 0 && (
        <div className="w-80 flex-shrink-0">
          <div className="sticky top-4">
            <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-6 shadow-lg">
              <div className="flex items-center mb-4">
                <div className="bg-purple-600 rounded-lg p-2 mr-3">
                  <svg
                    className="w-6 h-6 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                    />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-purple-800">
                    AI-Powered Bulk Operations
                  </h3>
                  <p className="text-sm text-purple-600">Intelligent automation for your content</p>
                </div>
              </div>

              {/* AI Model Selection */}
              <div className="mb-4">
                <AIModelSelector
                  onModelChange={model => {
                    setSelectedModel(model);
                    aiService.setSelectedModel(model);
                  }}
                  className="w-full"
                />
              </div>

              <div className="space-y-4">
                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <button
                    className="w-full flex items-center justify-center px-4 py-3 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 transition-all duration-200"
                    onClick={handleAIBulkLabelUpdate}
                    disabled={aiUpdatingLabels}
                  >
                    {aiUpdatingLabels ? (
                      <>
                        <svg
                          className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        AI Updating Labels...
                      </>
                    ) : (
                      <>
                        <span className="mr-2">🏷️</span>
                        AI Bulk Label Update
                      </>
                    )}
                  </button>
                  <p className="text-xs text-gray-600 mt-2">
                    Analyze content and optimize labels for SEO and website structure
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <button
                    className="w-full flex items-center justify-center px-4 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 transition-all duration-200"
                    onClick={handleAIBulkLocationUpdate}
                    disabled={aiUpdatingLocation}
                  >
                    {aiUpdatingLocation ? (
                      <>
                        <svg
                          className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        AI Detecting Locations...
                      </>
                    ) : (
                      <>
                        <span className="mr-2">📍</span>
                        AI Bulk Location Update
                      </>
                    )}
                  </button>
                  <p className="text-xs text-gray-600 mt-2">
                    Analyze content and detect relevant geographic locations
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 shadow-sm">
                  <button
                    className="w-full flex items-center justify-center px-4 py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-medium rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 transition-all duration-200"
                    onClick={handleAIBulkDescriptionGeneration}
                    disabled={aiGeneratingDescriptions}
                  >
                    {aiGeneratingDescriptions ? (
                      <>
                        <svg
                          className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
                        </svg>
                        AI Generating Descriptions...
                      </>
                    ) : (
                      <>
                        <span className="mr-2">📝</span>
                        AI Bulk Description Generator
                      </>
                    )}
                  </button>
                  <p className="text-xs text-gray-600 mt-2">
                    Generate SEO-friendly meta descriptions for enhanced visibility
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-purple-200">
                <p className="text-xs text-gray-600 text-center">
                  AI operations analyze post content and apply intelligent optimizations for SEO and
                  website structure.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
