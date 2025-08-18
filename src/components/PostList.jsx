import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Trash2, Plus } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from './ui/Toast'
import bloggerApi from '../services/bloggerApi'
import aiService from '../services/aiService'
import BulkActionsPanel from './BulkActionsPanel'
import PostCard from './PostCard'
import { Button, IconButton } from './ui'

export default function PostList() {
  const { blogId } = useParams()
  const { accessToken } = useAuth()
  const { toast } = useToast()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null) // Keep for now, might be used for error boundary
  const [selectedPosts, setSelectedPosts] = useState([])
  const [selectAll, setSelectAll] = useState(false)
  const [updatingLabels, setUpdatingLabels] = useState(false)
  const [updatingLocation, setUpdatingLocation] = useState(false)
  const [updatingDescription, setUpdatingDescription] = useState(false)
  const [updatingPublishStatus, setUpdatingPublishStatus] = useState(false)
  const [deletingPosts, setDeletingPosts] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterLabel, setFilterLabel] = useState('')
  const [lastDeletedPosts, setLastDeletedPosts] = useState(null)
  const [showUndo, setShowUndo] = useState(false)
  
  // AI-powered bulk operations states
  const [aiUpdatingLabels, setAiUpdatingLabels] = useState(false)
  const [aiUpdatingLocation, setAiUpdatingLocation] = useState(false)
  const [aiGeneratingDescriptions, setAiGeneratingDescriptions] = useState(false)
  const [selectedModel, setSelectedModel] = useState(aiService.getSelectedModel())

  useEffect(() => {
    async function fetchPosts() {
      setLoading(true)
      
      // Demo mode - provide sample data if using demo token
      if (accessToken === 'demo-token') {
        const demoPosts = [
          {
            id: 'demo-post-1',
            title: 'The Future of Artificial Intelligence in Healthcare',
            content: 'AI is revolutionizing healthcare by improving diagnostics, treatment plans, and patient care. Machine learning algorithms can analyze medical images with unprecedented accuracy...',
            labels: ['AI', 'Healthcare', 'Technology', 'Innovation'],
            published: '2024-01-15T10:00:00.000Z',
            commentCount: 5,
            location: { name: 'San Francisco' }
          },
          {
            id: 'demo-post-2', 
            title: 'Best Practices for React Development',
            content: 'React has become the go-to library for building modern web applications. In this post, we explore the best practices that every React developer should know...',
            labels: ['React', 'JavaScript', 'Web Development', 'Frontend'],
            published: '2024-01-10T14:30:00.000Z',
            commentCount: 12,
            location: { name: 'Global' }
          },
          {
            id: 'demo-post-3',
            title: 'Exploring the Wonders of Machine Learning',
            content: 'Machine learning is transforming industries across the globe. From recommendation systems to autonomous vehicles, ML algorithms are...',
            labels: ['Machine Learning', 'Data Science', 'Technology', 'AI'],
            published: '2024-01-05T09:15:00.000Z',
            commentCount: 8,
            location: { name: 'New York' }
          }
        ]
        setPosts(demoPosts)
        setLoading(false)
        return
      }
      
      try {
        const data = await bloggerApi.getBlogPosts(blogId, accessToken)
        // Fetch comment counts for each post
        const postsWithComments = await Promise.all(data.map(async (post) => {
          try {
            const comments = await bloggerApi.getPostComments(blogId, post.id, accessToken)
            return { ...post, commentCount: comments ? comments.length : 0 }
          } catch (commentError) {
            console.error(`Error fetching comments for post ${post.id}:`, commentError)
            return { ...post, commentCount: 0 } // Return 0 if comments can't be fetched
          }
        }))
        setPosts(postsWithComments)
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
  }, [selectAll, posts, selectedPosts.length])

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

  const handleBulkLabelUpdate = async (label) => {
    if (!label.trim()) {
      toast.warning('Please enter a label to apply.')
      return
    }
    if (!window.confirm(`Are you sure you want to add label "${label}" to ${selectedPosts.length} post(s)?`)) {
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
        const newLabels = Array.from(new Set([...currentLabels, label.trim()]))
        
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
    setUpdatingLabels(false)

    if (failedUpdates.length > 0) {
      toast.error(`Failed to update labels for ${failedUpdates.length} post(s).`)
    } else {
      toast.success('Labels updated successfully!')
    }
  }

  const handleBulkLocationUpdate = async (location) => {
    if (!location.trim()) {
      toast.warning('Please enter a location to apply.')
      return
    }
    if (!window.confirm(`Are you sure you want to set location to "${location}" for ${selectedPosts.length} post(s)?`)) {
      return
    }

    setUpdatingLocation(true)
    setError(null)
    const updatedPosts = [...posts]
    const failedUpdates = []

    for (const postId of selectedPosts) {
      try {
        // Blogger API does not directly support updating location via a simple field.
        // It's usually part of the post's `location` object which includes lat, lng, name, etc.
        // For simplicity, we'll assume a basic update to the 'name' field of the location object.
        // A more robust solution would involve fetching the existing post and merging location data.
        await bloggerApi.updatePost(blogId, postId, { location: { name: location.trim() } }, accessToken)
        
        const index = updatedPosts.findIndex(p => p.id === postId)
        if (index !== -1) {
          updatedPosts[index] = { ...updatedPosts[index], location: { name: location.trim() } }
        }
      } catch (e) {
        console.error(`Failed to update location for post ${postId}:`, e)
        failedUpdates.push(postId)
      }
    }

    setPosts(updatedPosts)
    setSelectedPosts([])
    setUpdatingLocation(false)

    if (failedUpdates.length > 0) {
      toast.error(`Failed to update location for ${failedUpdates.length} post(s).`)
    } else {
      toast.success('Location updated successfully!')
    }
  }

  const handleBulkDescriptionUpdate = async (description) => {
    if (!description.trim()) {
      toast.warning('Please enter a meta description to apply.')
      return
    }
    if (!window.confirm(`Are you sure you want to set the meta description for ${selectedPosts.length} post(s)? This will be added as an HTML comment.`)) {
      return
    }

    setUpdatingDescription(true)
    setError(null)
    const updatedPosts = [...posts]
    const failedUpdates = []

    for (const postId of selectedPosts) {
      try {
        const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken)
        let updatedContent = postToUpdate.content
        const generatedDescription = description.trim()

        const existingDescMatch = updatedContent.match(/<!-- Description: .*? -->\n/)
        if (existingDescMatch) {
          updatedContent = updatedContent.replace(/<!-- Description: .*? -->\n/, `<!-- Description: ${generatedDescription} -->\n`)
        } else {
          updatedContent = `<!-- Description: ${generatedDescription} -->\n${updatedContent}`
        }

        await bloggerApi.updatePost(blogId, postId, { content: updatedContent }, accessToken)

        const index = updatedPosts.findIndex(p => p.id === postId)
        if (index !== -1) {
          updatedPosts[index] = { ...updatedPosts[index], content: updatedContent }
        }
      } catch (e) {
        console.error(`Failed to update meta description for post ${postId}:`, e)
        failedUpdates.push(postId)
      }
    }

    setPosts(updatedPosts)
    setSelectedPosts([])
    setUpdatingDescription(false)

    if (failedUpdates.length > 0) {
      toast.error(`Failed to update meta description for ${failedUpdates.length} post(s).`)
    } else {
      toast.success('Meta descriptions updated successfully!')
    }
  }

  const handleBulkPublish = async (publish) => {
    const action = publish ? 'publish' : 'unpublish'
    if (!window.confirm(`Are you sure you want to ${action} ${selectedPosts.length} post(s)?`)) {
      return
    }

    setUpdatingPublishStatus(true)
    setError(null)
    const updatedPosts = [...posts]
    const failedUpdates = []

    for (const postId of selectedPosts) {
      try {
        await bloggerApi.updatePost(blogId, postId, { published: publish ? new Date().toISOString() : null }, accessToken)
        
        const index = updatedPosts.findIndex(p => p.id === postId)
        if (index !== -1) {
          updatedPosts[index] = { ...updatedPosts[index], published: publish ? new Date().toISOString() : null }
        }
      } catch (e) {
        console.error(`Failed to ${action} post ${postId}:`, e)
        failedUpdates.push(postId)
      }
    }

    setPosts(updatedPosts)
    setSelectedPosts([])
    setUpdatingPublishStatus(false)

    if (failedUpdates.length > 0) {
      toast.error(`Failed to ${action} ${failedUpdates.length} post(s).`)
    } else {
      toast.success(`Post(s) ${action}ed successfully!`)
    }
  }

  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${selectedPosts.length} post(s)? This action cannot be undone.`)) {
      return
    }

    setDeletingPosts(true)
    setError(null)
    const failedDeletes = []
    const successfulDeletes = []

    for (const postId of selectedPosts) {
      try {
        await bloggerApi.deletePost(blogId, postId, accessToken)
        successfulDeletes.push(postId)
      } catch (e) {
        console.error(`Failed to delete post ${postId}:`, e)
        failedDeletes.push(postId)
      }
    }

    setPosts(prevPosts => prevPosts.filter(post => !successfulDeletes.includes(post.id)))
    setSelectedPosts([])
    setDeletingPosts(false)

    if (failedDeletes.length > 0) {
      toast.error(`Failed to delete ${failedDeletes.length} post(s).`)
    } else {
      toast.success('Post(s) deleted successfully!')
      setLastDeletedPosts(posts.filter(post => successfulDeletes.includes(post.id)))
      setShowUndo(true)
      setTimeout(() => setShowUndo(false), 5000) // Hide undo button after 5 seconds
    }
  }

  const handleUndoDelete = () => {
    setPosts(prevPosts => [...prevPosts, ...lastDeletedPosts])
    setLastDeletedPosts(null)
    setShowUndo(false)
    toast.info('Deletion undone!')
  }

  const handleUpdatePublishDate = async (postId, newDate) => {
    try {
      const updatedPost = await bloggerApi.updatePost(blogId, postId, { published: newDate ? new Date(newDate).toISOString() : null }, accessToken)
      setPosts(prevPosts => prevPosts.map(post => post.id === postId ? updatedPost : post))
      setShowDatePicker(null)
      toast.success('Post publish date updated successfully!')
    } catch (e) {
      console.error('Failed to update publish date:', e)
      toast.error('Failed to update publish date. Please try again.')
    }
  }


  const handleAIBulkLabelUpdate = async () => {
    if (!window.confirm(`Are you sure you want to use AI to analyze and update labels for ${selectedPosts.length} post(s)? This will optimize labels for SEO and website structure.`)) {
      return
    }

    setAiUpdatingLabels(true)
    setError(null)
    const updatedPosts = [...posts]
    const failedUpdates = []

    for (const postId of selectedPosts) {
      try {
        // Demo mode - simulate AI label generation
        if (accessToken === 'demo-token') {
          const postToUpdate = posts.find(p => p.id === postId)
          
          // Simulate AI-generated labels based on content
          const demoLabels = postToUpdate.title.includes('AI') || postToUpdate.title.includes('Artificial Intelligence') 
            ? ['AI', 'Technology', 'Innovation', 'Healthcare', 'Future', 'SEO-Optimized']
            : postToUpdate.title.includes('React')
            ? ['React', 'JavaScript', 'Web Development', 'Frontend', 'Best Practices', 'SEO-Optimized']
            : ['Technology', 'Innovation', 'Industry', 'Analysis', 'SEO-Optimized']
          
          // Merge with existing labels
          const currentLabels = postToUpdate.labels || []
          const mergedLabels = Array.from(new Set([...currentLabels, ...demoLabels]))
          
          const index = updatedPosts.findIndex(p => p.id === postId)
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], labels: mergedLabels }
          }
        } else {
          const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken)
          
          // Use AI to analyze and generate optimized labels
          const prompt = `Analyze the following blog post and generate 4-6 SEO-optimized labels/tags that would improve search visibility and website structure. Consider the content, keywords, categories, and target audience. Return only the labels separated by commas, no additional text:

Title: ${postToUpdate.title}
Content: ${postToUpdate.content.substring(0, 1500)}...`
          
          const aiLabels = await aiService.generateContent(prompt, selectedModel)
          const labelArray = aiLabels.split(',').map(label => label.trim()).filter(label => label.length > 0)
          
          // Merge with existing labels, keeping unique ones
          const currentLabels = postToUpdate.labels || []
          const mergedLabels = Array.from(new Set([...currentLabels, ...labelArray]))
          
          await bloggerApi.updatePost(blogId, postId, { labels: mergedLabels }, accessToken)
          
          const index = updatedPosts.findIndex(p => p.id === postId)
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], labels: mergedLabels }
          }
        }
      } catch (e) {
        console.error(`Failed to AI update labels for post ${postId}:`, e)
        failedUpdates.push(postId)
      }
    }

    setPosts(updatedPosts)
    setSelectedPosts([])
    setAiUpdatingLabels(false)

    if (failedUpdates.length > 0) {
      toast.error(`Failed to AI update labels for ${failedUpdates.length} post(s).`)
    } else {
      toast.success('AI label updates completed successfully!')
    }
  }

  const handleAIBulkLocationUpdate = async () => {
    if (!window.confirm(`Are you sure you want to use AI to analyze and update locations for ${selectedPosts.length} post(s)?`)) {
      return
    }

    setAiUpdatingLocation(true)
    setError(null)
    const updatedPosts = [...posts]
    const failedUpdates = []

    for (const postId of selectedPosts) {
      try {
        // Demo mode - simulate AI location detection
        if (accessToken === 'demo-token') {
          const postToUpdate = posts.find(p => p.id === postId)
          
          // Simulate AI-detected location based on content
          let detectedLocation = 'Global'
          if (postToUpdate.title.includes('Healthcare')) {
            detectedLocation = 'Silicon Valley'
          } else if (postToUpdate.title.includes('React') || postToUpdate.title.includes('Development')) {
            detectedLocation = 'Global'
          } else if (postToUpdate.title.includes('Machine Learning')) {
            detectedLocation = 'Boston'
          }
          
          const index = updatedPosts.findIndex(p => p.id === postId)
          if (index !== -1 && detectedLocation !== 'Global') {
            updatedPosts[index] = { ...updatedPosts[index], location: { name: detectedLocation } }
          }
        } else {
          const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken)
          
          // Use AI to analyze and detect relevant location
          const prompt = `Analyze the following blog post content and identify any geographic locations, places, cities, countries, or regions mentioned. If locations are found, return the most relevant primary location. If no specific location is mentioned, return "Global" or suggest a relevant location based on the content context. Return only the location name, no additional text:

Title: ${postToUpdate.title}
Content: ${postToUpdate.content.substring(0, 1500)}...`
          
          const aiLocation = await aiService.generateContent(prompt, selectedModel)
          const detectedLocation = aiLocation.trim()
          
          if (detectedLocation && detectedLocation !== 'Global') {
            await bloggerApi.updatePost(blogId, postId, { location: { name: detectedLocation } }, accessToken)
            
            const index = updatedPosts.findIndex(p => p.id === postId)
            if (index !== -1) {
              updatedPosts[index] = { ...updatedPosts[index], location: { name: detectedLocation } }
            }
          }
        }
      } catch (e) {
        console.error(`Failed to AI update location for post ${postId}:`, e)
        failedUpdates.push(postId)
      }
    }

    setPosts(updatedPosts)
    setSelectedPosts([])
    setAiUpdatingLocation(false)

    if (failedUpdates.length > 0) {
      toast.error(`Failed to AI update location for ${failedUpdates.length} post(s).`)
    } else {
      toast.success('AI location updates completed successfully!')
    }
  }

  const handleAIBulkDescriptionGeneration = async () => {
    if (!window.confirm(`Are you sure you want to use AI to generate SEO-friendly descriptions for ${selectedPosts.length} post(s)?`)) {
      return
    }

    setAiGeneratingDescriptions(true)
    setError(null)
    const updatedPosts = [...posts]
    const failedUpdates = []

    for (const postId of selectedPosts) {
      try {
        // Demo mode - simulate AI description generation
        if (accessToken === 'demo-token') {
          const postToUpdate = posts.find(p => p.id === postId)
          
          // Simulate AI-generated descriptions
          let generatedDescription = ''
          if (postToUpdate.title.includes('Healthcare')) {
            generatedDescription = 'Discover how AI is revolutionizing healthcare with advanced diagnostics, personalized treatment plans, and improved patient outcomes.'
          } else if (postToUpdate.title.includes('React')) {
            generatedDescription = 'Learn essential React best practices for building scalable, maintainable web applications with modern development techniques.'
          } else if (postToUpdate.title.includes('Machine Learning')) {
            generatedDescription = 'Explore the transformative power of machine learning across industries, from autonomous vehicles to recommendation systems.'
          } else {
            generatedDescription = `Comprehensive guide to ${postToUpdate.title} with expert insights, practical tips, and real-world applications.`
          }
          
          // Add description as HTML comment to content
          let updatedContent = postToUpdate.content
          const existingDescMatch = updatedContent.match(/<!-- Description: .*? -->\n/)
          if (existingDescMatch) {
            updatedContent = updatedContent.replace(/<!-- Description: .*? -->\n/, `<!-- Description: ${generatedDescription} -->\n`)
          } else {
            updatedContent = `<!-- Description: ${generatedDescription} -->\n${updatedContent}`
          }
          
          const index = updatedPosts.findIndex(p => p.id === postId)
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], content: updatedContent }
          }
        } else {
          const postToUpdate = await bloggerApi.getPost(blogId, postId, accessToken)
          
          // Use AI to generate SEO-friendly description
          const prompt = `Generate a compelling, SEO-friendly meta description (150-160 characters) for the following blog post. The description should be engaging, include relevant keywords, and encourage clicks. Return only the description text, no additional formatting:

Title: ${postToUpdate.title}
Content: ${postToUpdate.content.substring(0, 1000)}...`
          
          const aiDescription = await aiService.generateContent(prompt, selectedModel)
          const generatedDescription = aiDescription.trim()
          
          // Add description as HTML comment to content (since customMetaData is not supported)
          let updatedContent = postToUpdate.content
          const existingDescMatch = updatedContent.match(/<!-- Description: .*? -->\n/)
          if (existingDescMatch) {
            updatedContent = updatedContent.replace(/<!-- Description: .*? -->\n/, `<!-- Description: ${generatedDescription} -->\n`)
          } else {
            updatedContent = `<!-- Description: ${generatedDescription} -->\n${updatedContent}`
          }
          
          await bloggerApi.updatePost(blogId, postId, { content: updatedContent }, accessToken)
          
          const index = updatedPosts.findIndex(p => p.id === postId)
          if (index !== -1) {
            updatedPosts[index] = { ...updatedPosts[index], content: updatedContent }
          }
        }
      } catch (e) {
        console.error(`Failed to AI generate description for post ${postId}:`, e)
        failedUpdates.push(postId)
      }
    }

    setPosts(updatedPosts)
    setSelectedPosts([])
    setAiGeneratingDescriptions(false)

    if (failedUpdates.length > 0) {
      toast.error(`Failed to AI generate descriptions for ${failedUpdates.length} post(s).`)
    } else {
      toast.success('AI description generation completed successfully!')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center space-x-3">
          <div className="spinner w-6 h-6"></div>
          <span className="text-body text-lg">Loading posts...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card max-w-md mx-auto">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 bg-accent-100 rounded-lg flex items-center justify-center">
            <Trash2 className="w-6 h-6 text-accent-600" />
          </div>
          <h3 className="text-heading text-lg mb-2">Error Loading Posts</h3>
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

  const filteredPosts = posts.filter(post => {
    const matchesSearch = searchTerm === '' || 
                          post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (post.content && post.content.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesLabel = filterLabel === '' || 
                         (post.labels && post.labels.some(label => label.toLowerCase().includes(filterLabel.toLowerCase())))
    return matchesSearch && matchesLabel
  })

  return (
    <div className="flex gap-6">
      {/* Main Content */}
      <div className="flex-1">
        <h1 className="text-3xl font-bold text-heading mb-2">Posts</h1>
        <p className="text-body mb-4">Manage and organize your blog posts</p>
        <div className="flex justify-between items-center mb-4">
          <Button
            as={Link}
            to={`/blog/${blogId}/post/new`}
            variant="primary"
            icon={<Plus />}
          >
            New Post
          </Button>
          <div className="flex items-center space-x-4">
            <input
              type="text"
              placeholder="Search posts by title or content..."
              className="input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <input
              type="text"
              placeholder="Filter by label..."
              className="input"
              value={filterLabel}
              onChange={(e) => setFilterLabel(e.target.value)}
            />
            <label className="flex items-center">
              <input type="checkbox" checked={selectAll} onChange={handleSelectAllPosts} className="mr-2" /> Select All
            </label>
          </div>
        </div>
        {selectedPosts.length > 0 && (
          <BulkActionsPanel
            selectedPosts={selectedPosts}
            onClearSelection={() => setSelectedPosts([])}
            onBulkLabelUpdate={handleBulkLabelUpdate}
            onBulkLocationUpdate={handleBulkLocationUpdate}
            onBulkDescriptionUpdate={handleBulkDescriptionUpdate}
            onBulkPublish={handleBulkPublish}
            onBulkDelete={handleBulkDelete}
            onAIBulkLabelUpdate={handleAIBulkLabelUpdate}
            onAIBulkLocationUpdate={handleAIBulkLocationUpdate}
            onAIBulkDescriptionGeneration={handleAIBulkDescriptionGeneration}
          />
        )}
        {showUndo && (
          <div className="mb-4 p-2 bg-yellow-100 border border-yellow-400 rounded flex items-center justify-between">
            <span>Deletion successful.</span>
            <button
              className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-1 px-3 rounded text-sm"
              onClick={handleUndoDelete}
            >
              Undo
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPosts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              blogId={blogId}
              isSelected={selectedPosts.includes(post.id)}
              onSelectPost={handleSelectPost}
              onDeletePost={handleDeletePost}
              onUpdatePublishDate={handleUpdatePublishDate}
            />
          ))}
        </div>
      </div>

    </div>
  )
}
