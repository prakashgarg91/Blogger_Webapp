
import React, { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'

import BlogList from './components/BlogList'
import PostList from './components/PostList'
import PostEditor from './components/PostEditor'
import BlogSettings from './components/BlogSettings'
import CommentModeration from './components/CommentModeration'
import PageList from './components/PageList'
import PageEditor from './components/PageEditor'
import HealthCheck from './components/HealthCheck'
import Login from './components/Login'
import AutoBlogDashboard from './components/AutoBlogDashboard'
import AutoBlogConfig from './components/AutoBlogConfig'
import AutomationDashboard from './components/AutomationDashboard'
import AutomationConfigManager from './components/AutomationConfigManager'
import ButtonTest from './components/ButtonTest'
import UserProfile from './components/UserProfile'
import AdminDashboard from './components/AdminDashboard'
import ContentCalendar from './components/ContentCalendar'

// New Enterprise Features
import AnalyticsDashboard from './components/analytics/AnalyticsDashboard'
import SEOAnalyzer from './components/seo/SEOAnalyzer'
import OnboardingFlow from './components/onboarding/OnboardingFlow'
import AdvancedSearch from './components/search/AdvancedSearch'
import TeamManagement from './components/collaboration/TeamManagement'
import MonetizationDashboard from './components/monetization/MonetizationDashboard'

import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/ui/Toast'
import { useAuth } from './hooks/useAuth'
import './App.css'

function AppContent() {
  const { user } = useAuth()
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    // Check if user has completed onboarding
    const onboardingComplete = localStorage.getItem('onboardingComplete')
    if (user && !onboardingComplete) {
      setShowOnboarding(true)
    }
  }, [user])

  const handleOnboardingComplete = (userData) => {
    setShowOnboarding(false)
    // Save user preferences and redirect to dashboard
    console.log('Onboarding completed:', userData)
  }

  if (!user) {
    return <Login />
  }

  if (showOnboarding) {
    return <OnboardingFlow onComplete={handleOnboardingComplete} />
  }

  return (
    <div className="min-h-screen bg-surface">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="animate-fade-in">
          <Routes>
            <Route path="/" element={<BlogList />} />
            
            {/* Blog Management Routes */}
            <Route path="/blog/:blogId/posts" element={<PostList />} />
            <Route path="/blog/:blogId/post/new" element={<PostEditor />} />
            <Route path="/blog/:blogId/post/:postId/edit" element={<PostEditor />} />
            <Route path="/blog/:blogId/settings" element={<BlogSettings />} />
            <Route path="/blog/:blogId/post/:postId/comments" element={<CommentModeration />} />
            <Route path="/blog/:blogId/pages" element={<PageList />} />
            <Route path="/blog/:blogId/page/new" element={<PageEditor />} />
            <Route path="/blog/:blogId/page/:pageId/edit" element={<PageEditor />} />
            
            {/* Analytics & SEO Routes */}
            <Route path="/analytics" element={<AnalyticsDashboard />} />
            <Route path="/seo" element={<SEOAnalyzer />} />
            <Route path="/search" element={<AdvancedSearch />} />
            
            {/* Team Collaboration Routes */}
            <Route path="/team" element={<TeamManagement />} />
            
            {/* Monetization Routes */}
            <Route path="/monetization" element={<MonetizationDashboard />} />
            
            {/* Existing Routes */}
            <Route path="/health-check" element={<HealthCheck />} />
            <Route path="/auto-blog" element={<AutoBlogDashboard />} />
            <Route path="/auto-blog/config" element={<AutoBlogConfig />} />
            <Route path="/automation" element={<AutomationDashboard />} />
            <Route path="/automation-config" element={<AutomationConfigManager />} />
            <Route path="/button-test" element={<ButtonTest />} />
            <Route path="/profile" element={<UserProfile />} />
            <Route path="/calendar" element={<ContentCalendar />} />
            
            {/* Admin Routes */}
            {user.role === 'admin' && <Route path="/admin" element={<AdminDashboard />} />}
            
            {/* Onboarding Route (accessible anytime) */}
            <Route path="/onboarding" element={<OnboardingFlow onComplete={handleOnboardingComplete} />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}

function App() {
  
  return (
    <AuthProvider>
      <ToastProvider>
        <AppContent />
      </ToastProvider>
    </AuthProvider>
  )
}

export default App
