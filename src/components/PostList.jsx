import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { bloggerApi } from '../services/bloggerApi'

export default function PostList() {
  const { blogId } = useParams()
  const { accessToken } = useAuth()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedPosts, setSelectedPosts] = useState([])
  const [selectAll, setSelectAll] = useState(false)
  const [newLabel, setNewLabel] = useState('')
  const [updatingLabels, setUpdatingLabels] = useState(false)

  useEffect(() => {
    async function fetchPosts() {
      setLoading(true)
      try {
        const data = await bloggerApi.getBlogPosts(blogId, accessToken)
        setPosts(data)
      } catch (e) {
        console.error('Failed to fetch posts', e)
        setError('Failed to load posts. Please try again.')
      } finally {
        setLoading(false)
      }
    }
    fetchPosts()
  }, [blogId, accessToken])

  useEffect(() => {
    if (selectAll) {
      setSelectedPosts(posts.map(post => post.id))
    } else if (selectedPosts.length === posts.length && posts.length > 0) {
      setSelectAll(true)
    } else if (selectedPosts.length === 0) {
      setSelectAll(false)
    }
  }, [selectAll, posts])

  const handleSelectPost = (id) => {
    setSelectedPosts(prev => prev.includes(id) ? prev.filter(pid => pid !== id) : [...prev, id])
  }

  const handleSelectAllPosts = () => {
    setSelectAll(!selectAll)
    setSelectedPosts(!selectAll ? posts.map(post => post.id) : [])
  }

  const handleDeletePost = async (postId) => {
    if (window.confirm('Are you sure you want to delete this post?')) {
      try {
        await bloggerApi.deletePost(blogId, postId, accessToken)
        setPosts(posts.filter(post => post.id !== postId))
      } catch (e) {
        console.error('Failed to delete post', e)
        setError('Failed to delete post. Please try again.')
      }
    }
  }

  const handleBulkLabelUpdate = async () => {
    if (!newLabel.trim()) {
      alert('Please enter a label to apply.')
      return
    }
    if (!window.confirm(`Are you sure you want to add label "${newLabel}" to ${selectedPosts.length} post(s)?`)) {
      return
    }

    setUpdatingLabels(true)
    setError(null)
    const updatedPosts = [...posts]
    const failedUpdates = []

    for (const postId of selectedPosts) {
      try {
        const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken)
        const currentLabels = postToUpdate.labels || []
        const newLabels = Array.from(new Set([...currentLabels, newLabel.trim()]))
        
        await bloggerApi.updatePost(blogId, postId, { labels: newLabels }, accessToken)
        
        const index = updatedPosts.findIndex(p => p.id === postId)
        if (index !== -1) {
          updatedPosts[index] = { ...updatedPosts[index], labels: newLabels }
        }
      } catch (e) {
        console.error(`Failed to update labels for post ${postId}:`, e)
        failedUpdates.push(postId)
      }
    }

    setPosts(updatedPosts)
    setSelectedPosts([])
    setNewLabel('')
    setUpdatingLabels(false)

    if (failedUpdates.length > 0) {
      setError(`Failed to update labels for ${failedUpdates.length} post(s). Check console for details.`)
    } else {
      alert('Labels updated successfully!')
    }
  }

  if (loading) return <div className="text-center text-lg">Loading posts...</div>

  if (error) return <div className="text-center text-red-500 text-lg">Error: {error}</div>

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4">Posts</h2>
      <div className="flex justify-between items-center mb-4">
        <Link to={`/blog/${blogId}/post/new`} className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">New Post</Link>
        <label className="flex items-center">
          <input type="checkbox" checked={selectAll} onChange={handleSelectAllPosts} className="mr-2" /> Select All
        </label>
      </div>
      {selectedPosts.length > 0 && (
        <div className="mb-4 p-2 bg-blue-50 border rounded flex items-center justify-between">
          <div>
            <strong>{selectedPosts.length}</strong> post(s) selected for bulk actions.
          </div>
          <div className="flex items-center">
            <input
              type="text"
              placeholder="Add label (e.g., 'featured')"
              className="shadow appearance-none border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mr-2"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
            />
            <button
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
              onClick={handleBulkLabelUpdate}
              disabled={updatingLabels}
            >
              {updatingLabels ? 'Applying...' : 'Apply Label'}
            </button>
          </div>
          <div className="flex items-center mt-2">
            <input
              type="text"
              placeholder="Update location (e.g., 'New York')"
              className="shadow appearance-none border rounded py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mr-2"
            />
            <button
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
            >
              Update Location
            </button>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {posts.map(post => (
          <div key={post.id} className="bg-white p-4 rounded-lg shadow-md flex flex-col justify-between">
            <div className="flex items-start">
              <input
                type="checkbox"
                checked={selectedPosts.includes(post.id)}
                onChange={() => handleSelectPost(post.id)}
                className="mr-3 mt-1"
              />
              <div>
                <h3 className="text-xl font-semibold mb-2">
                  <Link to={`/blog/${blogId}/post/${post.id}/edit`} className="text-blue-600 hover:underline">
                    {post.title}
                  </Link>
                </h3>
                <p className="text-gray-600 text-sm mb-4 line-clamp-3">{post.content}</p>
              </div>
            </div>
            <button
              onClick={() => handleDeletePost(post.id)}
              className="self-end text-red-600 hover:text-red-800 flex items-center"
            >
              <Trash2 className="h-4 w-4 mr-1" /> Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
