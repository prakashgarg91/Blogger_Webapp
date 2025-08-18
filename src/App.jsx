
import React from 'react'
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
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './components/ui/Toast'
import { useAuth } from './hooks/useAuth'
import './App.css'

function AppContent() {
  const { user } = useAuth()
  

  if (!user) {
    
    return <Login />
  }

  
  return (
    <div className="min-h-screen bg-surface">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="animate-fade-in">
          <Routes>
            <Route path="/" element={<BlogList />} />
            
            <Route path="/blog/:blogId/posts" element={<PostList />} />
            <Route path="/blog/:blogId/post/new" element={<PostEditor />} />
            <Route path="/blog/:blogId/post/:postId/edit" element={<PostEditor />} />
            <Route path="/blog/:blogId/settings" element={<BlogSettings />} />
            <Route path="/blog/:blogId/post/:postId/comments" element={<CommentModeration />} />
            <Route path="/blog/:blogId/pages" element={<PageList />} />
            <Route path="/blog/:blogId/page/new" element={<PageEditor />} />
            <Route path="/blog/:blogId/page/:pageId/edit" element={<PageEditor />} />
            <Route path="/health-check" element={<HealthCheck />} />
            <Route path="/auto-blog" element={<AutoBlogDashboard />} />
            <Route path="/auto-blog/config" element={<AutoBlogConfig />} />
            <Route path="/automation" element={<AutomationDashboard />} />
            <Route path="/automation-config" element={<AutomationConfigManager />} />
            <Route path="/button-test" element={<ButtonTest />} />
            <Route path="/profile" element={<UserProfile />} />
            <Route path="/calendar" element={<ContentCalendar />} />
            {user.role === 'admin' && <Route path="/admin" element={<AdminDashboard />} />}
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
