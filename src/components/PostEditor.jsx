import React, { useState, useEffect } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { bloggerApi } from '../services/bloggerApi'
import aiService from '../services/aiService'
import AIModelSelector from './AIModelSelector'

export default function PostEditor() {
  const { blogId, postId } = useParams()
  const { accessToken } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [content, setContent] = useState('')
  const [labels, setLabels] = useState([]) // Add labels state
  const [location, setLocation] = useState('') // Add location state
  const [published, setPublished] = useState('') // For scheduled posts
  const [isScheduled, setIsScheduled] = useState(false) // Add scheduling flag
  const [scheduleLoading, setScheduleLoading] = useState(false) // Add schedule loading state
  const [loading, setLoading] = useState(!!postId)
  const [geminiPrompt, setGeminiPrompt] = useState('')
  const [selectedModel, setSelectedModel] = useState(aiService.getSelectedModel()) // Add model selection state
  const [perplexityQuery, setPerplexityQuery] = useState('')
  const [generatingContent, setGeneratingContent] = useState(false)
  const [generatingLabels, setGeneratingLabels] = useState(false) // Add labels generation state
  const [generatingLocation, setGeneratingLocation] = useState(false) // Add location generation state
  const [searchingContent, setSearchingContent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [autoSaveStatus, setAutoSaveStatus] = useState('') // Add auto-save status
  
  // AI Blog Post Generator states
  const [blogTopic, setBlogTopic] = useState('')
  const [blogFormat, setBlogFormat] = useState('')
  const [blogInstructions, setBlogInstructions] = useState('')
  const [generatingBlogPost, setGeneratingBlogPost] = useState(false)

  useEffect(() => {
    if (postId) {
      bloggerApi.getPost(blogId, postId, accessToken).then(post => {
        setTitle(post.title)
        
        // Extract summary from HTML comment if exists
        let contentToSet = post.content
        const summaryMatch = post.content.match(/<!-- Summary: (.*?) -->\n/)
        if (summaryMatch) {
          setSummary(summaryMatch[1])
          contentToSet = post.content.replace(/<!-- Summary: .*? -->\n/, '')
        }
        setContent(contentToSet)
        
        // Extract location from labels and regular labels
        const allLabels = post.labels || []
        const locationLabels = allLabels.filter(label => label.startsWith('Location:'))
        const regularLabels = allLabels.filter(label => !label.startsWith('Location:'))
        
        setLabels(regularLabels)
        
        if (locationLabels.length > 0) {
          setLocation(locationLabels[0].replace('Location:', ''))
        }
        
        if (post.published) {
          // Convert ISO string to YYYY-MM-DDTHH:mm for datetime-local input
          setPublished(new Date(post.published).toISOString().slice(0, 16))
        }
        
        setLoading(false)
      })
    }
  }, [blogId, postId, accessToken])

  const handleGenerateContent = async () => {
    setGeneratingContent(true)
    try {
      const generatedText = await aiService.generateContent(geminiPrompt, selectedModel)
      setContent(prevContent => prevContent + generatedText)
      setSuccessMessage('Content generated successfully!')
    } catch (error) {
      console.error('Error generating content:', error)
      setError('Failed to generate content. Please check the console for details.')
    } finally {
      setGeneratingContent(false)
    }
  }

  const handleGenerateTitle = async () => {
    setGeneratingContent(true)
    try {
      const generatedTitle = await aiService.generateContent(`Generate a concise and engaging blog post title for the following content: ${content.substring(0, 500)}...`, selectedModel)
      setTitle(generatedTitle.replace(/"/g, '')) // Remove quotes if Gemini adds them
      setSuccessMessage('Title generated successfully!')
    } catch (error) {
      console.error('Error generating title:', error)
      setError('Failed to generate title. Please check the console for details.')
    } finally {
      setGeneratingContent(false)
    }
  }

  const handleGenerateSummary = async () => {
    setGeneratingContent(true)
    try {
      const generatedSummary = await aiService.generateContent(`Generate a brief and SEO-friendly summary for the following blog post content: ${content.substring(0, 1000)}...`, selectedModel)
      setSummary(generatedSummary.replace(/"/g, '')) // Remove quotes if Gemini adds them
      setSuccessMessage('Summary generated successfully!')
    } catch (error) {
      console.error('Error generating summary:', error)
      setError('Failed to generate summary. Please check the console for details.')
    } finally {
      setGeneratingContent(false)
    }
  }

  const handleSearchContent = async () => {
    setSearchingContent(true)
    try {
      const searchResults = await aiService.search(perplexityQuery, selectedModel)
      setContent(prevContent => prevContent + '\n\n--- Search Results ---\n' + searchResults)
      setSuccessMessage('Content searched successfully!')
    } catch (error) {
      console.error('Error searching content:', error)
      alert('Failed to search content. Please check the console for details.')
    } finally {
      setSearchingContent(false)
    }
  }

  const handleGenerateLabels = async () => {
    setGeneratingLabels(true)
    try {
      const prompt = `Analyze the following blog post content and generate 3-6 relevant tags/labels that would be appropriate for categorizing this content. Return only the labels separated by commas, no additional text:

Title: ${title}
Content: ${content.substring(0, 1500)}...`
      
      const generatedLabels = await aiService.generateContent(prompt, selectedModel)
      const labelArray = generatedLabels.split(',').map(label => label.trim()).filter(label => label.length > 0)
      setLabels(prevLabels => [...new Set([...prevLabels, ...labelArray])]) // Merge with existing, remove duplicates
      setSuccessMessage('Labels generated successfully!')
    } catch (error) {
      console.error('Error generating labels:', error)
      setError('Failed to generate labels. Please check the console for details.')
    } finally {
      setGeneratingLabels(false)
    }
  }

  const handleGenerateLocation = async () => {
    setGeneratingLocation(true)
    try {
      const prompt = `Analyze the following blog post content and identify any geographic locations, places, cities, countries, or regions mentioned. If locations are found, return the most relevant primary location. If no specific location is mentioned, return "Global" or suggest a relevant location based on the content context. Return only the location name, no additional text:

Title: ${title}
Content: ${content.substring(0, 1500)}...`
      
      const generatedLocation = await aiService.generateContent(prompt, selectedModel)
      setLocation(generatedLocation.trim())
      setSuccessMessage('Location detected successfully!')
    } catch (error) {
      console.error('Error generating location:', error)
      setError('Failed to generate location. Please check the console for details.')
    } finally {
      setGeneratingLocation(false)
    }
  }

  const handleGenerateCompleteBlogPost = async () => {
    if (!blogTopic.trim()) {
      setError('Please enter a topic for the blog post.')
      return
    }

    setGeneratingBlogPost(true)
    setError(null)
    try {
      // Demo mode - simulate AI blog post generation
      if (accessToken === 'demo-token') {
        // Simulate AI-generated blog post based on the topic
        const demoTitle = blogTopic.includes('Blockchain') && blogTopic.includes('Financial') 
          ? 'Revolutionizing Finance: How Blockchain Technology is Transforming Financial Services'
          : `${blogTopic}: A Comprehensive Guide`
        
        const demoSummary = 'Discover how cutting-edge technology is reshaping industries and creating new opportunities for innovation and growth.'
        
        const demoContent = `
<h2>Introduction</h2>
<p>The ${blogTopic.toLowerCase()} represents a paradigm shift in how we approach modern challenges. This comprehensive analysis explores the key aspects and implications of this transformative topic.</p>

<h2>Current Landscape</h2>
<p>Today's technological environment presents both opportunities and challenges. Industry experts estimate that organizations adopting innovative solutions see 40% improvement in efficiency metrics.</p>

<h2>Key Benefits and Advantages</h2>
<ul>
<li>Enhanced security and transparency</li>
<li>Improved operational efficiency</li>
<li>Cost reduction and scalability</li>
<li>Better user experience and accessibility</li>
</ul>

<h2>Real-World Applications</h2>
<p>Leading companies across various sectors have successfully implemented these solutions, demonstrating measurable results and ROI improvements of up to 60%.</p>

<h2>Future Outlook</h2>
<p>Market research indicates significant growth potential, with projections showing 250% market expansion over the next five years. Organizations that embrace these innovations early will have competitive advantages.</p>

<h2>Conclusion</h2>
<p>The ${blogTopic.toLowerCase()} continues to evolve, offering unprecedented opportunities for organizations willing to invest in innovation and transformation.</p>
        `
        
        const demoLabels = blogTopic.includes('Blockchain') 
          ? ['Blockchain', 'FinTech', 'Innovation', 'Finance', 'Technology', 'Cryptocurrency']
          : ['Technology', 'Innovation', 'Digital Transformation', 'Business Strategy', 'Future Trends']
        
        const demoLocation = blogTopic.includes('Financial') ? 'New York' : 'Global'
        
        // Populate the form fields
        setTitle(demoTitle)
        setSummary(demoSummary)
        setContent(demoContent)
        setLabels(demoLabels)
        
        if (demoLocation !== 'Global') {
          setLocation(demoLocation)
        }
        
        setBlogTopic('')
        setBlogFormat('')
        setBlogInstructions('')
        setSuccessMessage('Complete blog post generated successfully!')
        
      } else {
        // Real AI generation for production use
        // Create a comprehensive prompt for complete blog post generation
        let prompt = `Create a complete, high-quality blog post about "${blogTopic}". `
        
        if (blogFormat.trim()) {
          prompt += `Follow this format/structure: ${blogFormat}. `
        } else {
          prompt += `Use a professional blog structure with: compelling title, engaging introduction, well-organized main content with subheadings, and a strong conclusion. `
        }
        
        if (blogInstructions.trim()) {
          prompt += `Additional instructions: ${blogInstructions}. `
        }
        
        prompt += `

Please structure your response as follows:
TITLE: [Generated title here]
SUMMARY: [Brief SEO-friendly summary in 1-2 sentences]
CONTENT: [Main blog post content with proper HTML formatting and structure]
LABELS: [Comma-separated relevant tags/labels]
LOCATION: [Relevant location if applicable, or "Global"]

Make sure the content is:
- SEO-optimized with relevant keywords
- Well-structured with proper headings (H2, H3)
- Engaging and informative
- Original and high-quality
- Appropriate length (500-1500 words)
- Include relevant examples or insights`

        const response = await aiService.generateContent(prompt, selectedModel)
        
        // Parse the structured response
        const titleMatch = response.match(/TITLE:\s*(.+?)(?=\n|SUMMARY:)/s)
        const summaryMatch = response.match(/SUMMARY:\s*(.+?)(?=\n|CONTENT:)/s)
        const contentMatch = response.match(/CONTENT:\s*(.+?)(?=\n|LABELS:)/s)
        const labelsMatch = response.match(/LABELS:\s*(.+?)(?=\n|LOCATION:)/s)
        const locationMatch = response.match(/LOCATION:\s*(.+?)(?=\n|$)/s)
        
        if (titleMatch) {
          setTitle(titleMatch[1].trim())
        }
        
        if (summaryMatch) {
          setSummary(summaryMatch[1].trim())
        }
        
        if (contentMatch) {
          setContent(contentMatch[1].trim())
        }
        
        if (labelsMatch) {
          const generatedLabels = labelsMatch[1].split(',').map(label => label.trim()).filter(label => label.length > 0)
          setLabels(generatedLabels)
        }
        
        if (locationMatch) {
          const generatedLocation = locationMatch[1].trim()
          if (generatedLocation && generatedLocation !== 'Global') {
            setLocation(generatedLocation)
          }
        }
        
        setBlogTopic('')
        setBlogFormat('')
        setBlogInstructions('')
        setSuccessMessage('Complete blog post generated successfully!')
      }
    } catch (error) {
      console.error('Error generating blog post:', error)
      setError('Failed to generate blog post. Please check the console for details.')
    } finally {
      setGeneratingBlogPost(false)
    }
  }
      
  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccessMessage(null)
    try {
      if (isScheduled && published) {
        // Schedule the post via backend
        setScheduleLoading(true)
        try {
          const postData = {
            title,
            content,
            labels: labels,
            accessToken
          }
          
          if (summary) {
            postData.content = `<!-- Summary: ${summary} -->\n${content}`
          }
          
          if (location) {
            postData.labels = [...labels, `Location:${location}`]
          }
          
          const response = await axios.post('/api/schedule', {
            blogId,
            post: postData,
            publishDate: published
          })
          
          setSuccessMessage(`Post scheduled for ${new Date(published).toLocaleString()}!`)
          // Clear the draft after successful scheduling
          if (!postId) {
            localStorage.removeItem(`draft_${blogId}_new`)
          }
        } catch (err) {
          console.error('Error scheduling post:', err)
          setError('Failed to schedule post. Please check the console for details.')
        } finally {
          setScheduleLoading(false)
        }
      } else {
        // Immediate publish
        const post = {
          title,
          content,
          labels: labels
        }
        
        if (summary) {
          post.content = `<!-- Summary: ${summary} -->\n${content}`
        }
        
        if (location) {
          post.labels = [...labels, `Location:${location}`]
        }
        
        if (postId) {
          await bloggerApi.updatePost(blogId, postId, post, accessToken)
          setSuccessMessage('Post updated successfully!')
        } else {
          await bloggerApi.createPost(blogId, post, accessToken)
          setSuccessMessage('Post created successfully!')
          localStorage.removeItem(`draft_${blogId}_new`)
        }
      }
    } catch (err) {
      console.error('Error submitting post:', err)
      let errorMessage = 'Failed to save post. Please try again.'
      
      // Provide more specific error messages
      if (err.response) {
        if (err.response.status === 401) {
          errorMessage = 'Authentication failed. Please log in again.'
        } else if (err.response.status === 403) {
          errorMessage = 'You do not have permission to perform this action.'
        } else if (err.response.status === 404) {
          errorMessage = 'Blog or post not found. Please check your URL.'
        } else if (err.response.data && err.response.data.error) {
          errorMessage = `Error: ${err.response.data.error.message}`
        }
      } else if (err.message) {
        errorMessage = `Network error: ${err.message}`
      }
      
      setError(errorMessage)
    } finally {
      setSubmitting(false)
    }
  }

  // Auto-save functionality
  useEffect(() => {
    if (!title && !content) return // Don't auto-save empty forms
    
    const autoSaveTimer = setTimeout(() => {
      if (title || content || blogTopic) {
        setAutoSaveStatus('Auto-saving...')
        // Save to localStorage as draft
        const draftData = {
          title,
          summary,
          content,
          labels,
          location,
          published,
          blogTopic,
          blogFormat,
          blogInstructions,
          timestamp: Date.now()
        }
        localStorage.setItem(`draft_${blogId}_${postId || 'new'}`, JSON.stringify(draftData))
        setAutoSaveStatus('Draft saved')
        setTimeout(() => setAutoSaveStatus(''), 2000)
      }
    }, 3000) // Auto-save after 3 seconds of inactivity

    return () => clearTimeout(autoSaveTimer)
  }, [title, summary, content, labels, location, published, blogTopic, blogFormat, blogInstructions, blogId, postId])

  // Load draft on component mount
  useEffect(() => {
    if (!postId) { // Only load draft for new posts
      const draftKey = `draft_${blogId}_new`
      const savedDraft = localStorage.getItem(draftKey)
      if (savedDraft) {
        try {
          const draftData = JSON.parse(savedDraft)
          const shouldLoadDraft = window.confirm(
            'A draft was found for this post. Would you like to restore it?'
          )
          if (shouldLoadDraft) {
            setTitle(draftData.title || '')
            setSummary(draftData.summary || '')
            setContent(draftData.content || '')
            setLabels(draftData.labels || [])
            setLocation(draftData.location || '')
            setPublished(draftData.published || '')
            setBlogTopic(draftData.blogTopic || '')
            setBlogFormat(draftData.blogFormat || '')
            setBlogInstructions(draftData.blogInstructions || '')
          }
        } catch (error) {
          console.error('Error loading draft:', error)
        }
      }
    }
  }, [blogId, postId])

  if (loading) return <div className="text-center text-lg">Loading post...</div>

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-3xl font-bold text-gray-800">{postId ? 'Edit Post' : 'New Post'}</h2>
        {autoSaveStatus && (
          <span className="text-sm text-gray-500 italic">{autoSaveStatus}</span>
        )}
      </div>
      {successMessage && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4" role="alert">
          {successMessage}
        </div>
      )}
      {error && <p className="text-red-500 text-xs italic mb-4">{error}</p>}
      <div className="mb-4">
        <label htmlFor="title" className="block text-gray-700 text-sm font-bold mb-2">Title</label>
        <input
          id="title"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          placeholder="Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />
        <button
          type="button"
          onClick={handleGenerateTitle}
          className="mt-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={generatingContent}
        >
          {generatingContent ? 'Generating...' : 'Generate Title (AI)'}
        </button>
      </div>

      <div className="mb-4">
        <label htmlFor="summary" className="block text-gray-700 text-sm font-bold mb-2">Summary (Optional)</label>
        <textarea
          id="summary"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          placeholder="Post Summary"
          value={summary}
          onChange={e => setSummary(e.target.value)}
        />
        <button
          type="button"
          onClick={handleGenerateSummary}
          className="mt-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={generatingContent}
        >
          {generatingContent ? 'Generating...' : 'Generate Summary (AI)'}
        </button>
      </div>

      {/* Labels Management */}
      <div className="mb-4">
        <label htmlFor="labels" className="block text-gray-700 text-sm font-bold mb-2">Labels/Tags</label>
        <div className="flex flex-wrap gap-2 mb-2">
          {labels.map((label, index) => (
            <span
              key={index}
              className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800"
            >
              {label}
              <button
                type="button"
                onClick={() => setLabels(labels.filter((_, i) => i !== index))}
                className="ml-2 text-blue-600 hover:text-blue-800"
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <input
          id="labels"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          placeholder="Add a label and press Enter"
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              const newLabel = e.target.value.trim()
              if (newLabel && !labels.includes(newLabel)) {
                setLabels([...labels, newLabel])
                e.target.value = ''
              }
            }
          }}
        />
        <button
          type="button"
          onClick={handleGenerateLabels}
          className="mt-2 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline mr-2"
          disabled={generatingLabels}
        >
          {generatingLabels ? 'Generating...' : 'Generate Labels (AI)'}
        </button>
        <span className="text-xs text-gray-600">Press Enter to add manual labels, or use AI to generate relevant tags</span>
      </div>

      {/* Location Management */}
      <div className="mb-4">
        <label htmlFor="location" className="block text-gray-700 text-sm font-bold mb-2">Location (Optional)</label>
        <input
          id="location"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          placeholder="Location (e.g., New York, Paris, etc.)"
          value={location}
          onChange={e => setLocation(e.target.value)}
        />
        <button
          type="button"
          onClick={handleGenerateLocation}
          className="mt-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={generatingLocation}
        >
          {generatingLocation ? 'Detecting...' : 'Detect Location (AI)'}
        </button>
      </div>

      {/* Gemini API Integration */}
      <div className="mb-4">
        <label htmlFor="gemini-prompt" className="block text-gray-700 text-sm font-bold mb-2">Generate Content (Gemini)</label>
        
        {/* Model Selection */}
        <div className="mb-3">
          <label htmlFor="gemini-model" className="block text-gray-600 text-xs font-medium mb-1">AI Model</label>
          <AIModelSelector 
            onModelChange={setSelectedModel}
            showLabel={false}
            className="w-full"
          />
        </div>

        <input
          id="gemini-prompt"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mb-2"
          placeholder="Enter prompt for Gemini"
          value={geminiPrompt}
          onChange={e => setGeminiPrompt(e.target.value)}
        />
        <button
          type="button"
          onClick={handleGenerateContent}
          className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={generatingContent}
        >
          {generatingContent ? 'Generating...' : 'Generate Content'}
        </button>
        {/* Ensure generated content is SEO-friendly and up-to-date by refining prompts and reviewing output. */}
      </div>

      {/* Perplexity API Integration */}
      <div className="mb-4">
        <label htmlFor="perplexity-query" className="block text-gray-700 text-sm font-bold mb-2">Search Content (Perplexity)</label>
        <input
          id="perplexity-query"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline mb-2"
          placeholder="Enter query for Perplexity"
          value={perplexityQuery}
          onChange={e => setPerplexityQuery(e.target.value)}
        />
        <button
          type="button"
          onClick={handleSearchContent}
          className="bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={searchingContent}
        >
          {searchingContent ? 'Searching...' : 'Search Content'}
        </button>
      </div>

      {/* AI Blog Post Generator */}
      <div className="mb-6 p-4 border-2 border-dashed border-blue-300 rounded-lg bg-blue-50">
        <h3 className="text-lg font-semibold text-blue-800 mb-4">🤖 AI Blog Post Generator</h3>
        <p className="text-sm text-blue-600 mb-4">Let AI create a complete blog post with title, content, labels, and more based on your topic and preferences.</p>
        
        <div className="mb-3">
          <label htmlFor="blog-topic" className="block text-gray-700 text-sm font-bold mb-2">Blog Topic/Subject *</label>
          <input
            id="blog-topic"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            placeholder="E.g., 'The Future of Artificial Intelligence in Healthcare'"
            value={blogTopic}
            onChange={e => setBlogTopic(e.target.value)}
          />
        </div>

        <div className="mb-3">
          <label htmlFor="blog-format" className="block text-gray-700 text-sm font-bold mb-2">Blog Format/Structure (Optional)</label>
          <textarea
            id="blog-format"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            placeholder="E.g., 'Introduction, Problem Statement, Solution Overview, Benefits, Implementation Steps, Conclusion'"
            value={blogFormat}
            onChange={e => setBlogFormat(e.target.value)}
            rows="2"
          />
        </div>

        <div className="mb-4">
          <label htmlFor="blog-instructions" className="block text-gray-700 text-sm font-bold mb-2">Additional Instructions (Optional)</label>
          <textarea
            id="blog-instructions"
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
            placeholder="E.g., 'Write in a professional tone, include statistics, target audience: healthcare professionals'"
            value={blogInstructions}
            onChange={e => setBlogInstructions(e.target.value)}
            rows="2"
          />
        </div>

        <button
          type="button"
          onClick={handleGenerateCompleteBlogPost}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded focus:outline-none focus:shadow-outline w-full"
          disabled={generatingBlogPost || !blogTopic.trim()}
        >
          {generatingBlogPost ? '🔄 Creating Blog Post...' : '✨ Generate Complete Blog Post'}
        </button>
        
        <p className="text-xs text-gray-600 mt-2">
          This will automatically populate title, content, summary, labels, and location fields below.
        </p>
      </div>

      <div className="mb-4">
        <label className="flex items-center mb-2">
          <input
            type="checkbox"
            checked={isScheduled}
            onChange={(e) => setIsScheduled(e.target.checked)}
            className="form-checkbox h-5 w-5 text-blue-600"
          />
          <span className="ml-2 text-gray-700 font-bold">Schedule this post</span>
        </label>
        
        {isScheduled && (
          <div className="mt-2">
            <label htmlFor="published" className="block text-gray-700 text-sm font-bold mb-2">Publish Date & Time</label>
            <input
              id="published"
              type="datetime-local"
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              value={published}
              onChange={e => setPublished(e.target.value)}
              min={new Date().toISOString().slice(0, 16)}
              required
            />
          </div>
        )}
      </div>

      <AIModelSelector 
        onModelChange={(model) => {
          setSelectedModel(model)
          aiService.setSelectedModel(model)
        }}
        className="mb-4"
      />

      <div className="mb-6">
        <label htmlFor="content" className="block text-gray-700 text-sm font-bold mb-2">Content</label>
        <ReactQuill
          theme="snow"
          value={content}
          onChange={setContent}
          className="h-48 mb-4"
        />
      </div>
      {error && <p className="text-red-500 text-xs italic mb-4">{error}</p>}
      <div className="flex items-center justify-between">
        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={submitting || generatingContent || searchingContent}
        >
          {submitting ? 'Saving...' : (postId ? 'Update Post' : 'Create Post')}
        </button>
        <button
          type="button"
          onClick={() => navigate(`/blog/${blogId}/posts`)}
          className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline"
          disabled={submitting}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}
