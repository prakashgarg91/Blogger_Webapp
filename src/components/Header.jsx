import React from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { LogOut, Home, FileText, Settings, BarChart3, ChevronRight, Menu } from 'lucide-react'

export default function Header() {
  const { user, setAccessToken } = useAuth()
  const { blogId } = useParams()
  const location = useLocation()

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      setAccessToken(null)
    }
  }

  // Generate breadcrumb navigation
  const getBreadcrumbs = () => {
    const breadcrumbs = [
      { label: 'Dashboard', path: '/', icon: <Home className="w-4 h-4" /> }
    ]

    if (blogId) {
      breadcrumbs.push({
        label: 'Blog',
        path: `/blog/${blogId}/posts`,
        icon: <FileText className="w-4 h-4" />
      })

      if (location.pathname.includes('/settings')) {
        breadcrumbs.push({
          label: 'Settings',
          path: `/blog/${blogId}/settings`,
          icon: <Settings className="w-4 h-4" />
        })
      } else if (location.pathname.includes('/pages')) {
        breadcrumbs.push({
          label: 'Pages',
          path: `/blog/${blogId}/pages`,
          icon: <FileText className="w-4 h-4" />
        })
      } else if (location.pathname.includes('/post')) {
        breadcrumbs.push({
          label: 'Posts',
          path: `/blog/${blogId}/posts`,
          icon: <FileText className="w-4 h-4" />
        })
      }
    }

    return breadcrumbs
  }

  const breadcrumbs = getBreadcrumbs()

  return (
    <header className="bg-white border-b border-secondary-200 shadow-sm sticky top-0 z-50">
      <div className="container mx-auto px-4">
        {/* Main header */}
        <div className="flex items-center justify-between h-16">
          {/* Logo and brand */}
          <div className="flex items-center space-x-4">
            <Link to="/" className="flex items-center space-x-2 group">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-600 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-heading group-hover:text-primary-600 transition-colors duration-200">
                  Blogger Platform
                </h1>
                <p className="text-xs text-caption hidden sm:block">
                  Professional Content Management
                </p>
              </div>
            </Link>
          </div>

          {/* User menu */}
          <div className="flex items-center space-x-4">
            {user && (
              <>
                {/* User info */}
                <div className="hidden md:flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-heading">
                      {user.displayName || user.name}
                    </p>
                    <p className="text-xs text-caption">
                      {user.email}
                    </p>
                  </div>
                  {user.picture && (
                    <img
                      src={user.picture}
                      alt={user.displayName || user.name}
                      className="w-8 h-8 rounded-full border border-secondary-200"
                    />
                  )}
                </div>

                {/* Logout button */}
                <button
                  onClick={handleLogout}
                  className="btn-ghost p-2 text-accent-600 hover:text-accent-700 hover:bg-accent-50"
                  title="Logout"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Navigation and breadcrumbs */}
        {user && (
          <div className="py-3 border-t border-secondary-100">
            <div className="flex items-center justify-between">
              {/* Breadcrumbs */}
              <nav className="breadcrumb">
                {breadcrumbs.map((crumb, index) => (
                  <React.Fragment key={crumb.path}>
                    <Link
                      to={crumb.path}
                      className="breadcrumb-item flex items-center space-x-1 hover:text-primary-600"
                    >
                      {crumb.icon}
                      <span>{crumb.label}</span>
                    </Link>
                    {index < breadcrumbs.length - 1 && (
                      <ChevronRight className="w-4 h-4 breadcrumb-separator" />
                    )}
                  </React.Fragment>
                ))}
              </nav>

              {/* Quick actions */}
              {blogId && (
                <div className="flex items-center space-x-2">
                  <Link
                    to={`/blog/${blogId}/posts`}
                    className={`btn-sm ${
                      location.pathname.includes('/posts') 
                        ? 'btn-primary' 
                        : 'btn-ghost'
                    }`}
                  >
                    <FileText className="w-4 h-4 mr-1" />
                    Posts
                  </Link>
                  <Link
                    to={`/blog/${blogId}/pages`}
                    className={`btn-sm ${
                      location.pathname.includes('/pages') 
                        ? 'btn-primary' 
                        : 'btn-ghost'
                    }`}
                  >
                    <FileText className="w-4 h-4 mr-1" />
                    Pages
                  </Link>
                  <Link
                    to={`/blog/${blogId}/settings`}
                    className={`btn-sm ${
                      location.pathname.includes('/settings') 
                        ? 'btn-primary' 
                        : 'btn-ghost'
                    }`}
                  >
                    <Settings className="w-4 h-4 mr-1" />
                    Settings
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
