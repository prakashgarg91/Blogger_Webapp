import React, { useState, useEffect } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { bloggerApi } from '../services/bloggerApi'
import { geminiApi } from '../services/geminiApi'
import { perplexityApi } from '../services/perplexityApi'

export default function PostEditor() {
  const { blogId, postId } = useParams()
  const { accessToken } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [content, setContent] = useState('')
  const [published, setPublished] = useState('') // For scheduled posts
  const [loading, setLoading] = useState(!!postId)
  const [geminiPrompt, setGeminiPrompt] = useState('')
  const [perplexityQuery, setPerplexityQuery] = useState('')
  const [generatingContent, setGeneratingContent] = useState(false)
  const [searchingContent, setSearchingContent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)

  useEffect(() => {
    if (postId) {
      bloggerApi.getPost(blogId, postId, accessToken).then(post => {
        setTitle(post.title)
        setContent(post.content)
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
      const generatedText = await geminiApi.generateContent(geminiPrompt)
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
      const generatedTitle = await geminiApi.generateContent(`Generate a concise and engaging blog post title for the following content: ${content.substring(0, 500)}...`)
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
      const generatedSummary = await geminiApi.generateContent(`Generate a brief and SEO-friendly summary for the following blog post content: ${content.substring(0, 1000)}...`)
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
      const searchResults = await perplexityApi.search(perplexityQuery)
      setContent(prevContent => prevContent + '\n\n--- Search Results ---\n' + searchResults)
      setSuccessMessage('Content searched successfully!')
    } catch (error) {
      console.error('Error searching content:', error)
      alert('Failed to search content. Please check the console for details.')
    } finally {
      setSearchingContent(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    setSuccessMessage(null)
    try {
      const post = { title, content, labels: [], customMetaData: [] }
      if (published) {
        post.published = new Date(published).toISOString()
      }
      if (summary) {
        post.customMetaData.push({ key: 'summary', value: summary })
      }
      if (postId) {
        await bloggerApi.updatePost(blogId, postId, post, accessToken)
        setSuccessMessage('Post updated successfully!')
      } else {
        await bloggerApi.createPost(blogId, post, accessToken)
        setSuccessMessage('Post created successfully!')
      }
      // navigate(`/blog/${blogId}/posts`) // Consider if you want to navigate immediately or show success message
    } catch (err) {
      console.error('Error submitting post:', err)
      setError('Failed to save post. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="text-center text-lg">Loading post...</div>

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">{postId ? 'Edit Post' : 'New Post'}</h2>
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

      {/* Gemini API Integration */}
      <div className="mb-4">
        <label htmlFor="gemini-prompt" className="block text-gray-700 text-sm font-bold mb-2">Generate Content (Gemini)</label>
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

      <div className="mb-4">
        <label htmlFor="published" className="block text-gray-700 text-sm font-bold mb-2">Publish Date (Optional)</label>
        <input
          id="published"
          type="datetime-local"
          className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          value={published}
          onChange={e => setPublished(e.target.value)}
        />
      </div>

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
