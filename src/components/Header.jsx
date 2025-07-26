import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { LogOut, Settings, FileText, BookOpen, Activity } from 'lucide-react'

export default function Header() {
  const { user, setAccessToken } = useAuth()
  const { blogId } = useParams()

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      setAccessToken(null)
    }
  }

  return (
    <header className="professional-header">
      <div className="container mx-auto px-6 py-4">
        <div className="flex justify-between items-center">
          {/* Brand */}
          <Link 
            to="/" 
            className="navbar-brand text-white text-2xl font-bold tracking-tight hover:text-blue-100"
          >
            📝 Blogger Manager Pro
          </Link>

          {/* Navigation */}
          <nav className="flex items-center space-x-6">
            {blogId && (
              <>
                <Link 
                  to={`/blog/${blogId}/posts`} 
                  className="flex items-center text-white hover:text-blue-100 transition-colors duration-200 font-medium"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Posts
                </Link>
                <Link 
                  to={`/blog/${blogId}/pages`} 
                  className="flex items-center text-white hover:text-blue-100 transition-colors duration-200 font-medium"
                >
                  <BookOpen className="mr-2 h-4 w-4" />
                  Pages
                </Link>
                <Link 
                  to={`/blog/${blogId}/settings`} 
                  className="flex items-center text-white hover:text-blue-100 transition-colors duration-200 font-medium"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </Link>
              </>
            )}
            <Link 
              to="/health-check" 
              className="flex items-center text-white hover:text-blue-100 transition-colors duration-200 font-medium"
            >
              <Activity className="mr-2 h-4 w-4" />
              Health Check
            </Link>
          </nav>

          {/* User Info & Logout */}
          <div className="flex items-center space-x-4">
            {user && (
              <div className="flex items-center space-x-4">
                <div className="text-white text-sm">
                  <span className="text-blue-100">Welcome,</span>
                  <span className="font-semibold ml-1">{user.name || user.displayName}</span>
                </div>
                <button 
                  onClick={handleLogout} 
                  className="flex items-center bg-white bg-opacity-20 hover:bg-opacity-30 text-white px-3 py-2 rounded-lg transition-all duration-200 font-medium"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
