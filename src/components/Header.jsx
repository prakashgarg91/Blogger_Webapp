import React, { useState } from 'react'
import { Link, useParams, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { LogOut, Home, FileText, Settings, ChevronRight, User as UserIcon, Calendar } from 'lucide-react'
import { IconButton, Button } from './ui'

export default function Header() {
  const { user, setAccessToken } = useAuth()
  const { blogId } = useParams()
  const location = useLocation()
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)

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
    <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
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
              <div className="relative" onMouseLeave={() => setIsUserMenuOpen(false)}>
                <button
                  onMouseEnter={() => setIsUserMenuOpen(true)}
                  className="flex items-center space-x-3 focus:outline-none"
                >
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
                        className="w-8 h-8 rounded-full border border-gray-200"
                      />
                    )}
                  </div>
                </button>
                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                    <Link
                      to="/profile"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      <UserIcon className="w-4 h-4 mr-2" />
                      Profile
                    </Link>
                    {user.role === 'admin' && (
                      <Link
                        to="/admin"
                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        onClick={() => setIsUserMenuOpen(false)}
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Admin
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left flex items-center px-4 py-2 text-sm text-danger-600 hover:bg-danger-50"
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Navigation and breadcrumbs */}
        {user && (
          <div className="py-3 border-t border-gray-100">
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
                  <Button
                    as={Link}
                    to={`/blog/${blogId}/posts`}
                    variant={location.pathname.includes('/posts') ? 'primary' : 'ghost'}
                    size="small"
                    icon={<FileText />}
                    className="transition-all duration-200"
                  >
                    Posts
                  </Button>
                  <Button
                    as={Link}
                    to={`/blog/${blogId}/pages`}
                    variant={location.pathname.includes('/pages') ? 'primary' : 'ghost'}
                    size="small"
                    icon={<FileText />}
                    className="transition-all duration-200"
                  >
                    Pages
                  </Button>
                  <Button
                    as={Link}
                    to={`/blog/${blogId}/settings`}
                    variant={location.pathname.includes('/settings') ? 'primary' : 'ghost'}
                    size="small"
                    icon={<Settings />}
                    className="transition-all duration-200"
                  >
                    Settings
                  </Button>
                  <Button
                    as={Link}
                    to={`/calendar`}
                    variant={location.pathname.includes('/calendar') ? 'primary' : 'ghost'}
                    size="small"
                    icon={<Calendar />}
                    className="transition-all duration-200"
                  >
                    Calendar
                  </Button>
                  <Button
                    as={Link}
                    to="/automation"
                    variant={location.pathname.includes('/automation') ? 'primary' : 'outline'}
                    size="small"
                    className="transition-all duration-200 ml-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700"
                  >
                    🤖 Full Automation
                  </Button>
                  <Button
                    as={Link}
                    to="/button-test"
                    variant="outline"
                    size="small"
                    className="transition-all duration-200 ml-1 border-dashed"
                  >
                    UI Test
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
