import React, { useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import bloggerApi from '../services/bloggerApi'
import axios from 'axios'
import { Link } from 'react-router-dom'
import {
  Globe,
  FileText,
  Calendar,
  TrendingUp,
  CheckSquare,
  Square,
  Download,
  Plus,
  BarChart3,
  Eye,
  ExternalLink,
  Settings,
} from 'lucide-react'
import { Button, IconButton, Modal } from './ui'
import BulkSettingsUpdate from './admin/BulkSettingsUpdate'
import BulkThemeApply from './admin/BulkThemeApply'

export default function BlogList() {
  const { accessToken } = useAuth()
  const [blogs, setBlogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState([])
  const [selectAll, setSelectAll] = useState(false)
  const [isBulkActionsModalOpen, setIsBulkActionsModalOpen] = useState(false)
  const [isBulkSettingsModalOpen, setIsBulkSettingsModalOpen] = useState(false)
  const [isBulkThemeModalOpen, setIsBulkThemeModalOpen] = useState(false)

  const handleBulkExport = async () => {
    try {
      const response = await axios.post('/api/admin/blogs/export', {
        blogIds: selected,
      }, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'blogs-export.zip');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert('Failed to export blogs.');
      console.error(err);
    }
  };

  const handleBulkThemeApply = async (themeName) => {
    try {
      await axios.put('/api/admin/blogs/theme', {
        blogIds: selected,
        themeName,
      });
      alert('Bulk theme apply successful!');
      setIsBulkThemeModalOpen(false);
    } catch (err) {
      alert('Failed to apply theme.');
      console.error(err);
    }
  };

  const handleBulkSettingsUpdate = async (settings) => {
    try {
      await axios.put('/api/admin/blogs/settings', {
        blogIds: selected,
        settings,
      });
      alert('Bulk settings update successful!');
      setIsBulkSettingsModalOpen(false);
    } catch (err) {
      alert('Failed to update blog settings.');
      console.error(err);
    }
  };

  useEffect(() => {
    async function fetchBlogs() {
      setLoading(true)
      
      // Demo mode - provide sample data if using demo token
      if (accessToken === 'demo-token') {
        const demoBlogs = [
          {
            id: 'demo-blog-1',
            name: 'Tech Insights Blog',
            description: 'A demo blog about technology and AI innovations, covering the latest trends in software development and machine learning.',
            url: 'https://demo-tech-blog.blogspot.com',
            posts: { totalItems: 15 },
            updated: '2024-01-15T10:30:00Z',
            locale: { language: 'en' }
          },
          {
            id: 'demo-blog-2', 
            name: 'Travel Adventures',
            description: 'Stories from around the world - exploring cultures, cuisines, and breathtaking destinations across continents.',
            url: 'https://demo-travel-blog.blogspot.com',
            posts: { totalItems: 8 },
            updated: '2024-01-10T14:22:00Z',
            locale: { language: 'en' }
          },
          {
            id: 'demo-blog-3',
            name: 'Culinary Delights',
            description: 'Recipes, cooking tips, and food photography from a passionate home chef discovering flavors worldwide.',
            url: 'https://demo-food-blog.blogspot.com',
            posts: { totalItems: 23 },
            updated: '2024-01-12T09:15:00Z',
            locale: { language: 'en' }
          }
        ]
        setBlogs(demoBlogs)
        setLoading(false)
        return
      }
      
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getStatsData = () => {
    const totalBlogs = blogs.length
    const totalPosts = blogs.reduce((sum, blog) => sum + (blog.posts?.totalItems || 0), 0)
    const avgPostsPerBlog = totalBlogs > 0 ? Math.round(totalPosts / totalBlogs) : 0
    
    return { totalBlogs, totalPosts, avgPostsPerBlog }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3">
          <div className="spinner w-6 h-6"></div>
          <span className="text-body text-lg">Loading your blogs...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card max-w-md mx-auto">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 bg-accent-100 rounded-lg flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-accent-600" />
          </div>
          <h3 className="text-heading text-lg mb-2">Unable to Load Blogs</h3>
          <p className="text-body mb-4">{error}</p>
          <Button
            onClick={() => window.location.reload()}
            variant="primary"
          >
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  const stats = getStatsData()

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-heading mb-2">
            Blog Dashboard
          </h1>
          <p className="text-body">
            Manage your blogs and content with powerful tools and insights
          </p>
        </div>
      </div>

      {/* Stats overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-caption">Total Blogs</p>
              <p className="text-2xl font-bold text-heading">{stats.totalBlogs}</p>
            </div>
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
              <Globe className="w-6 h-6 text-primary-600" />
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-caption">Total Posts</p>
              <p className="text-2xl font-bold text-heading">{stats.totalPosts}</p>
            </div>
            <div className="w-12 h-12 bg-success-100 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-success-600" />
            </div>
          </div>
        </div>
        
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-caption">Avg Posts/Blog</p>
              <p className="text-2xl font-bold text-heading">{stats.avgPostsPerBlog}</p>
            </div>
            <div className="w-12 h-12 bg-warning-100 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-6 h-6 text-warning-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Bulk actions */}
      {blogs.length > 0 && (
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <IconButton
                  onClick={handleSelectAll}
                  variant="ghost"
                  size="small"
                  className="hover:bg-secondary-100"
                >
                  {selectAll ? (
                    <CheckSquare className="w-5 h-5 text-primary-600" />
                  ) : (
                    <Square className="w-5 h-5 text-secondary-400" />
                  )}
                </IconButton>
                <span className="text-subheading">
                  {selected.length > 0 ? `${selected.length} selected` : 'Select all blogs'}
                </span>
              </label>
            </div>
            
            {selected.length > 0 && (
              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => setIsBulkActionsModalOpen(true)}
                  variant="primary"
                  icon={<Settings />}
                >
                  Bulk Actions
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Blog cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {blogs.map(blog => (
          <div key={blog.id} className="card group hover:shadow-medium transition-all duration-200">
            <div className="flex items-start space-x-4">
              {/* Selection checkbox */}
              <IconButton
                onClick={() => handleSelect(blog.id)}
                variant="ghost"
                size="small"
                className="hover:bg-secondary-100 mt-1"
              >
                {selected.includes(blog.id) ? (
                  <CheckSquare className="w-5 h-5 text-primary-600" />
                ) : (
                  <Square className="w-5 h-5 text-secondary-400" />
                )}
              </IconButton>

              {/* Blog info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <Link 
                    to={`/blog/${blog.id}/posts`}
                    className="text-heading font-semibold text-lg hover:text-primary-600 transition-colors duration-200 group-hover:text-primary-600"
                  >
                    {blog.name}
                  </Link>
                  <IconButton
                    as="a"
                    href={blog.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="ghost"
                    size="small"
                    tooltip="View blog"
                    className="text-secondary-400 hover:text-secondary-600"
                  >
                    <ExternalLink />
                  </IconButton>
                </div>

                <p className="text-body text-sm mb-4 line-clamp-2">
                  {blog.description || 'No description available for this blog.'}
                </p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1 text-caption">
                      <FileText className="w-4 h-4" />
                      <span>{blog.posts?.totalItems || 0} posts</span>
                    </div>
                    {blog.updated && (
                      <div className="flex items-center space-x-1 text-caption">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDate(blog.updated)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Button
                      as={Link}
                      to={`/blog/${blog.id}/posts`}
                      variant="primary"
                      size="small"
                      icon={<Eye />}
                    >
                      View
                    </Button>
                    <Button
                      as={Link}
                      to={`/blog/${blog.id}/settings`}
                      variant="ghost"
                      size="small"
                    >
                      Settings
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={isBulkActionsModalOpen}
        onClose={() => setIsBulkActionsModalOpen(false)}
        title="Bulk Actions"
      >
        <div className="space-y-6">
          <div>
            <h4 className="font-medium text-gray-800 mb-2">Export</h4>
            <p className="text-sm text-gray-600 mb-2">Export the content of the selected {selected.length} blog(s) as a zip archive.</p>
            <Button onClick={handleBulkExport} variant="outline">Export Content</Button>
          </div>
          <div>
            <h4 className="font-medium text-gray-800 mb-2">Settings</h4>
            <p className="text-sm text-gray-600 mb-2">Apply settings to the selected {selected.length} blog(s).</p>
            <Button onClick={() => setIsBulkSettingsModalOpen(true)} variant="outline">Update Settings</Button>
          </div>
          <div>
            <h4 className="font-medium text-gray-800 mb-2">Theme</h4>
            <p className="text-sm text-gray-600 mb-2">Apply a theme to the selected {selected.length} blog(s).</p>
            <Button onClick={() => setIsBulkThemeModalOpen(true)} variant="outline">Apply Theme</Button>
          </div>
        </div>
      </Modal>

      {isBulkSettingsModalOpen && (
        <Modal
          isOpen={isBulkSettingsModalOpen}
          onClose={() => setIsBulkSettingsModalOpen(false)}
          title="Bulk Update Settings"
        >
          <BulkSettingsUpdate
            blogs={selected}
            onUpdate={handleBulkSettingsUpdate}
            onClose={() => setIsBulkSettingsModalOpen(false)}
          />
        </Modal>
      )}

      {isBulkThemeModalOpen && (
        <Modal
          isOpen={isBulkThemeModalOpen}
          onClose={() => setIsBulkThemeModalOpen(false)}
          title="Bulk Apply Theme"
        >
          <BulkThemeApply
            blogs={selected}
            onApply={handleBulkThemeApply}
            onClose={() => setIsBulkThemeModalOpen(false)}
          />
        </Modal>
      )}

      {/* Empty state */}
      {blogs.length === 0 && (
        <div className="card max-w-md mx-auto">
          <div className="text-center">
            <div className="w-16 h-16 mx-auto mb-6 bg-primary-100 rounded-2xl flex items-center justify-center">
              <Globe className="w-8 h-8 text-primary-600" />
            </div>
            <h3 className="text-heading text-xl mb-2">No Blogs Found</h3>
            <p className="text-body mb-6">
              Get started by creating your first blog or connecting an existing one.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
