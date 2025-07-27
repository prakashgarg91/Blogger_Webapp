import React, { useState, useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { bloggerApi } from '../services/bloggerApi'
import aiService from '../services/aiService'

export default function HealthCheck() {
  const { accessToken } = useAuth()
  const [bloggerStatus, setBloggerStatus] = useState('Checking...')
  const [aiStatus, setAiStatus] = useState('Checking...')
  const [availableProviders, setAvailableProviders] = useState([])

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

      // Check AI Services
      try {
        const providers = aiService.getAvailableProviders()
        setAvailableProviders(providers)
        
        if (providers.length > 0) {
          // Test with current selected model
          await aiService.generateContent('health check test')
          setAiStatus('OK')
        } else {
          setAiStatus('No providers available')
        }
      } catch (error) {
        console.error('AI Service Health Check Failed:', error)
        setAiStatus('Failed')
      }
    }

    if (accessToken) {
      checkHealth()
    } else {
      setBloggerStatus('Authentication Required')
      setAiStatus('Authentication Required')
    }
  }, [accessToken])

  const getStatusColor = (status) => {
    if (status === 'OK') return 'text-green-600'
    if (status === 'Checking...') return 'text-yellow-600'
    return 'text-red-600'
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Application Health Check</h2>
      
      <div className="space-y-4">
        <div className="border rounded-lg p-4">
          <p className="text-lg">
            Blogger API Status: 
            <span className={`font-semibold ml-2 ${getStatusColor(bloggerStatus)}`}>
              {bloggerStatus}
            </span>
          </p>
        </div>
        
        <div className="border rounded-lg p-4">
          <p className="text-lg mb-2">
            AI Services Status: 
            <span className={`font-semibold ml-2 ${getStatusColor(aiStatus)}`}>
              {aiStatus}
            </span>
          </p>
          
          {availableProviders.length > 0 && (
            <div className="mt-2">
              <p className="text-sm text-gray-600 mb-1">Available AI Providers:</p>
              <div className="flex flex-wrap gap-2">
                {availableProviders.map(provider => (
                  <span 
                    key={provider} 
                    className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full capitalize"
                  >
                    {provider}
                  </span>
                ))}
              </div>
            </div>
          )}
          
          {availableProviders.length === 0 && (
            <p className="text-sm text-amber-600 mt-1">
              No AI providers configured. Please add API keys to .env file.
            </p>
          )}
        </div>
        
        <div className="border rounded-lg p-4">
          <p className="text-sm text-gray-600 mb-2">Current AI Model:</p>
          <div className="bg-blue-50 p-2 rounded">
            <span className="font-mono text-sm">{aiService.getCurrentModel().id}</span>
            <span className="text-xs text-gray-500 ml-2">
              ({aiService.getCurrentModel().category})
            </span>
          </div>
        </div>
      </div>
      
      {!accessToken && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">Please log in to perform a full health check.</p>
        </div>
      )}
    </div>
  )
}
