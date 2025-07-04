import { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Header from './components/Header'

import BlogList from './components/BlogList'
import PostList from './components/PostList'
import PostEditor from './components/PostEditor'
import Login from './components/Login'
import { AuthProvider, useAuth } from './context/AuthContext'
import './App.css'

function AppContent() {
  const { user } = useAuth()
  

  if (!user) {
    
    return <Login />
  }

  
  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Routes>
          <Route path="/" element={<BlogList />} />
          
          <Route path="/blog/:blogId/posts" element={<PostList />} />
          <Route path="/blog/:blogId/post/new" element={<PostEditor />} />
          <Route path="/blog/:blogId/post/:postId/edit" element={<PostEditor />} />
        </Routes>
      </main>
    </div>
  )
}

function App() {
  
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App
