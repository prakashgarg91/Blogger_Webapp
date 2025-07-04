import React, { useState, useEffect } from 'react'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { bloggerApi } from '../services/bloggerApi'
import { geminiApi } from '../services/geminiApi'
import { perplexityApi } from '../services/perplexityApi'

export default function PostEditor() {
  const { blogId, postId } = useParams()
  const { accessToken } = useAuth()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(!!postId)
  const [geminiPrompt, setGeminiPrompt] = useState('')
  const [perplexityQuery, setPerplexityQuery] = useState('')
  const [generatingContent, setGeneratingContent] = useState(false)
  const [searchingContent, setSearchingContent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (postId) {
      bloggerApi.getPost(blogId, postId, accessToken).then(post => {
        setTitle(post.title)
        setContent(post.content)
        setLoading(false)
      })
    }
  }, [blogId, postId, accessToken])

  const handleGenerateContent = async () => {
    setGeneratingContent(true)
    try {
      const generatedText = await geminiApi.generateContent(geminiPrompt)
      setContent(prevContent => prevContent + generatedText)
    } catch (error) {
      console.error('Error generating content:', error)
      alert('Failed to generate content. Please check the console for details.')
    } finally {
      setGeneratingContent(false)
    }
  }

  const handleSearchContent = async () => {
    setSearchingContent(true)
    try {
      const searchResults = await perplexityApi.search(perplexityQuery)
      // Assuming searchResults is an object with a 'snippet' or 'text' property
      // You might need to adjust this based on the actual Perplexity API response structure
      setContent(prevContent => prevContent + '\n\n--- Search Results ---\n' + JSON.stringify(searchResults, null, 2))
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
    try {
      const post = { title, content }
      if (postId) {
        await bloggerApi.updatePost(blogId, postId, post, accessToken)
      } else {
        await bloggerApi.createPost(blogId, post, accessToken)
      }
      navigate(`/blog/${blogId}/posts`)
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
