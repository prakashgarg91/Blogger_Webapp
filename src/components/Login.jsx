import React, { useEffect } from 'react'
import { useAuth } from '../hooks/useAuth'
import { getGoogleOAuthUrl } from '../utils/googleOAuth'
import { LogIn, Zap, Shield, BarChart3 } from 'lucide-react'
import { Button } from './ui'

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
      picture: 'https://via.placeholder.com/40',
      displayName: 'Demo User'
    })
    setAccessToken('demo-token')
  }

  const features = [
    {
      icon: <Zap className="w-5 h-5" />,
      title: "AI-Powered Writing",
      description: "Generate content with advanced AI assistance"
    },
    {
      icon: <Shield className="w-5 h-5" />,
      title: "Secure Management",
      description: "Enterprise-grade security for your content"
    },
    {
      icon: <BarChart3 className="w-5 h-5" />,
      title: "Analytics Dashboard",
      description: "Track performance with detailed insights"
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-600 rounded-2xl shadow-medium mb-6">
            <LogIn className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-heading mb-2">
            Welcome Back
          </h1>
          <p className="text-body text-lg">
            Sign in to your blogger management platform
          </p>
        </div>

        {/* Main Card */}
        <div className="card animate-slide-up">
          <div className="space-y-6">
            {/* Demo Login Button */}
            <Button
              onClick={handleDemoLogin}
              variant="outline"
              size="large"
              fullWidth
              icon={<Zap />}
              className="group"
            >
              Try Demo Version
            </Button>
            
            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-secondary-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-text-muted">Or continue with</span>
              </div>
            </div>

            {/* Google Login */}
            <Button
              as="a"
              href={getGoogleOAuthUrl()}
              variant="primary"
              size="large"
              fullWidth
              icon={
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
              }
              className="group"
            >
              Sign in with Google
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="mt-12 animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <h3 className="text-center text-heading font-semibold mb-6">
            Why choose our platform?
          </h3>
          <div className="space-y-4">
            {features.map((feature, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-white hover:shadow-soft transition-all duration-200">
                <div className="flex-shrink-0 w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center text-primary-600">
                  {feature.icon}
                </div>
                <div>
                  <h4 className="text-subheading text-sm font-medium">{feature.title}</h4>
                  <p className="text-caption">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-caption mt-8">
          By signing in, you agree to our{' '}
          <a href="#" className="text-primary-600 hover:text-primary-700 underline">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="#" className="text-primary-600 hover:text-primary-700 underline">
            Privacy Policy
          </a>
        </p>
      </div>
    </div>
  )
}
