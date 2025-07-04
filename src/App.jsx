import { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'
import Dashboard from './components/Dashboard'
import BlogList from './components/BlogList'
import PostList from './components/PostList'
import PostEditor from './components/PostEditor'
import Login from './components/Login'
import { AuthProvider, useAuth } from './context/AuthContext'
import './App.css'

function AppContent() {
  const { user } = useAuth()
  console.log('AppContent rendered, user:', user)

  if (!user) {
    console.log('Rendering Login component')
    return <Login />
  }

  console.log('Rendering main app routes')
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/blogs" element={<BlogList />} />
          <Route path="/blog/:blogId/posts" element={<PostList />} />
          <Route path="/blog/:blogId/post/new" element={<PostEditor />} />
          <Route path="/blog/:blogId/post/:postId/edit" element={<PostEditor />} />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  console.log('App component loaded')
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
