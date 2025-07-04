import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { bloggerApi } from '../services/bloggerApi'
import { geminiApi } from '../services/geminiApi'
import { perplexityApi } from '../services/perplexityApi'

export default function HealthCheck() {
  const { accessToken } = useAuth()
  const [bloggerStatus, setBloggerStatus] = useState('Checking...')
  const [geminiStatus, setGeminiStatus] = useState('Checking...')
  const [perplexityStatus, setPerplexityStatus] = useState('Checking...')

  useEffect(() => {
    const checkHealth = async () => {
      // Check Blogger API
      try {
        await bloggerApi.getUserBlogs(accessToken)
        setBloggerStatus('OK')
      } catch (error) {
        console.error('Blogger API Health Check Failed:', error)
        setBloggerStatus('Failed')
      }

      // Check Gemini API
      try {
        await geminiApi.generateContent('test') // Dummy call
        setGeminiStatus('OK')
      } catch (error) {
        console.error('Gemini API Health Check Failed:', error)
        setGeminiStatus('Failed')
      }

      // Check Perplexity API
      try {
        await perplexityApi.search('test') // Dummy call
        setPerplexityStatus('OK')
      } catch (error) {
        console.error('Perplexity API Health Check Failed:', error)
        setPerplexityStatus('Failed')
      }
    }

    if (accessToken) {
      checkHealth()
    } else {
      setBloggerStatus('Authentication Required')
      setGeminiStatus('Authentication Required')
      setPerplexityStatus('Authentication Required')
    }
  }, [accessToken])

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Application Health Check</h2>
      <div className="mb-4">
        <p className="text-lg">Blogger API Status: <span className={`font-semibold ${bloggerStatus === 'OK' ? 'text-green-600' : 'text-red-600'}`}>{bloggerStatus}</span></p>
      </div>
      <div className="mb-4">
        <p className="text-lg">Gemini API Status: <span className={`font-semibold ${geminiStatus === 'OK' ? 'text-green-600' : 'text-red-600'}`}>{geminiStatus}</span></p>
      </div>
      <div className="mb-4">
        <p className="text-lg">Perplexity API Status: <span className={`font-semibold ${perplexityStatus === 'OK' ? 'text-green-600' : 'text-red-600'}`}>{perplexityStatus}</span></p>
      </div>
      {!accessToken && (
        <p className="text-red-500 text-sm">Please log in to perform a full health check.</p>
      )}
    </div>
  )
}
