import React, { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { bloggerApi } from '../services/bloggerApi'
import { Link } from 'react-router-dom'
import { ExternalLink, Users, FileText, Calendar, TrendingUp } from 'lucide-react'

export default function BlogList() {
  const { accessToken } = useAuth()
  const [blogs, setBlogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState([])
  const [selectAll, setSelectAll] = useState(false)
  const [fetchingPosts, setFetchingPosts] = useState(false)
  const [fetchedPosts, setFetchedPosts] = useState({})

  useEffect(() => {
    async function fetchBlogs() {
      setLoading(true)
      
      try {
        const data = await bloggerApi.getUserBlogs(accessToken)
        setBlogs(data)
      } catch (e) {
        console.error('Failed to fetch blogs', e)
        setError('Failed to load blogs. Please try again.')
      } finally {
        setLoading(false)
      }
    }
    fetchBlogs()
  }, [accessToken])

  useEffect(() => {
    if (selectAll) {
      setSelected(blogs.map(blog => blog.id))
    } else if (selected.length === blogs.length && blogs.length > 0) {
      setSelectAll(true)
    } else if (selected.length === 0) {
      setSelectAll(false)
    }
  }, [selectAll, blogs, selected.length])

  const handleSelect = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(bid => bid !== id) : [...prev, id])
  }

  const handleSelectAll = () => {
    setSelectAll(!selectAll)
    setSelected(!selectAll ? blogs.map(blog => blog.id) : [])
  }

  const handleFetchPosts = async () => {
    setFetchingPosts(true)
    const results = {}
    for (const blogId of selected) {
      try {
        const posts = await bloggerApi.getBlogPosts(blogId, accessToken)
        results[blogId] = posts
        
      } catch (e) {
        results[blogId] = { error: true, message: e.message }
        console.error(`Failed to fetch posts for blog ${blogId}`, e)
      }
    }
    setFetchedPosts(results)
    setFetchingPosts(false)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="content-area">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="loading-spinner mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading your blogs...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="content-area">
        <div className="alert alert-error">
          <div className="font-semibold">Error loading blogs</div>
          <div>{error}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="content-area">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Your Blog Portfolio</h1>
            <p className="text-gray-600 mt-2">Manage all your blogs from one professional dashboard</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-blue-600">{blogs.length}</div>
            <div className="text-sm text-gray-500">Active Blogs</div>
          </div>
        </div>

        {/* Bulk Actions */}
        {blogs.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <label className="flex items-center space-x-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={selectAll} 
                  onChange={handleSelectAll}
                  className="form-checkbox h-5 w-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <span className="font-medium text-gray-700">
                  Select All ({blogs.length} blogs)
                </span>
              </label>
              
              {selected.length > 0 && (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-blue-600 font-medium">
                    {selected.length} blog{selected.length > 1 ? 's' : ''} selected
                  </span>
                  <button
                    className="btn-primary"
                    onClick={handleFetchPosts}
                    disabled={fetchingPosts}
                  >
                    {fetchingPosts ? (
                      <>
                        <div className="loading-spinner mr-2"></div>
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <TrendingUp className="mr-2 h-4 w-4" />
                        Analyze Posts
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Blog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {blogs.map(blog => (
          <div key={blog.id} className="blog-card">
            <div className="flex items-start justify-between mb-4">
              <input
                type="checkbox"
                checked={selected.includes(blog.id)}
                onChange={() => handleSelect(blog.id)}
                className="form-checkbox h-5 w-5 text-blue-600 mt-1"
              />
              <a 
                href={blog.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-blue-600 transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            <div className="mb-4">
              <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-2">
                <Link 
                  to={`/blog/${blog.id}/posts`} 
                  className="hover:text-blue-600 transition-colors duration-200"
                >
                  {blog.name}
                </Link>
              </h3>
              <p className="text-gray-600 text-sm line-clamp-3 leading-relaxed">
                {blog.description || 'No description available'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
              <div className="flex items-center text-gray-600">
                <FileText className="h-4 w-4 mr-2 text-blue-500" />
                <span>{blog.posts?.totalItems || 0} posts</span>
              </div>
              <div className="flex items-center text-gray-600">
                <Users className="h-4 w-4 mr-2 text-green-500" />
                <span>{blog.pages?.totalItems || 0} pages</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
              <div className="flex items-center">
                <Calendar className="h-3 w-3 mr-1" />
                <span>Updated {formatDate(blog.updated)}</span>
              </div>
              <div className="status-live">
                Active
              </div>
            </div>

            <div className="flex space-x-2">
              <Link 
                to={`/blog/${blog.id}/posts`}
                className="flex-1 btn-primary text-center text-sm py-2"
              >
                Manage Posts
              </Link>
              <Link 
                to={`/blog/${blog.id}/settings`}
                className="btn-secondary text-sm py-2 px-3"
              >
                Settings
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Analysis Results */}
      {Object.keys(fetchedPosts).length > 0 && (
        <div className="content-area">
          <h3 className="text-xl font-bold text-gray-900 mb-4">📊 Blog Analysis Results</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(fetchedPosts).map(([blogId, posts]) => {
              const blog = blogs.find(b => b.id === blogId)
              return (
                <div key={blogId} className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 border border-blue-200">
                  <div className="font-semibold text-gray-900 mb-2">{blog?.name}</div>
                  <div className="text-2xl font-bold text-blue-600 mb-1">
                    {Array.isArray(posts) ? posts.length : '❌'}
                  </div>
                  <div className="text-sm text-gray-600">
                    {Array.isArray(posts) ? 'Posts analyzed' : 'Analysis failed'}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Empty State */}
      {blogs.length === 0 && (
        <div className="content-area text-center py-12">
          <div className="text-6xl mb-4">📝</div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No blogs found</h3>
          <p className="text-gray-600 mb-6">Get started by connecting your Google account or creating your first blog.</p>
          <button className="btn-primary">
            Create Your First Blog
          </button>
        </div>
      )}
    </div>
  )
}
