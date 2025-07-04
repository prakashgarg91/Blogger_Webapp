import React, { useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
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
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md text-center">
        <h1 className="text-4xl font-extrabold text-gray-800 mb-6">Blogger Manager</h1>
        <p className="text-gray-600 mb-8">Sign in to manage your blogs and posts.</p>
      
      {/* Demo Login Button for Testing */}
      <button 
          onClick={handleDemoLogin}
          className="w-full mb-4 px-6 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-opacity-75"
        >
          Demo Login (Testing)
        </button>
        
        <a
          href={getGoogleOAuthUrl()}
          className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-300 ease-in-out flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75"
        >
          <img src="/google-logo.svg" alt="Google logo" className="w-5 h-5 mr-2" />
          Sign in with Google
        </a>
      </div>
    </div>
  )
}
