import React, { useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { getGoogleOAuthUrl } from '../utils/googleOAuth'

export default function Login() {
  const { setUser, setAccessToken } = useAuth()

  // Handle the OAuth2 redirect
  useEffect(() => {
    const hash = window.location.hash
    if (hash.includes('access_token')) {
      const params = new URLSearchParams(hash.replace('#', ''))
      const accessToken = params.get('access_token')
      setAccessToken(accessToken)
      // Optionally fetch user info here and setUser
      setUser({ name: 'Google User' })
      window.location.hash = ''
    }
  }, [setUser, setAccessToken])

  const handleDemoLogin = () => {
    // Demo login for testing purposes
    setUser({ 
      name: 'Demo User', 
      email: 'demo@example.com',
      picture: 'https://via.placeholder.com/40'
    })
    setAccessToken('demo-token')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50">
      <div className="card max-w-md w-full mx-4">
        <div className="text-center p-8">
          {/* Logo and Branding */}
          <div className="mb-8">
            <div className="text-6xl mb-4">📝</div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Blogger Manager Pro</h1>
            <p className="text-gray-600 text-lg">Professional Blog Management Platform</p>
          </div>

          {/* Features Preview */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-700 mb-2 font-medium">✨ What's included:</p>
            <div className="text-xs text-gray-600 space-y-1">
              <div>🤖 AI-Powered Content Generation</div>
              <div>📊 Analytics & Performance Tracking</div>
              <div>🎨 Professional Design Tools</div>
              <div>🔗 Perplexity AI Integration</div>
            </div>
          </div>
        
          {/* Demo Login Button for Testing */}
          <button 
            onClick={handleDemoLogin}
            className="w-full mb-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
          >
            🚀 Try Demo Mode (No Login Required)
          </button>

          <div className="relative mb-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">or continue with</span>
            </div>
          </div>
          
          {/* Google Login */}
          <a
            href={getGoogleOAuthUrl()}
            className="w-full bg-white hover:bg-gray-50 text-gray-900 font-semibold py-3 px-6 rounded-lg border-2 border-gray-300 hover:border-gray-400 transition-all duration-200 shadow-sm hover:shadow-md flex items-center justify-center"
          >
            <img src="/google-logo.svg" alt="Google logo" className="w-5 h-5 mr-3" />
            Sign in with Google
          </a>

          {/* Additional Info */}
          <div className="mt-6 text-xs text-gray-500">
            <p>By signing in, you agree to our terms of service.</p>
            <p className="mt-1">Demo mode provides full functionality with sample data.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
