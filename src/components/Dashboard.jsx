import React from 'react'
import { useAuth } from '../context/AuthContext'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const { user } = useAuth()
  return (
    <div>
      <h1 className="text-3xl font-bold mb-4">Welcome to Blogger Manager</h1>
      <p className="mb-4">Manage all your blogs and posts in one place.</p>
      <Link to="/blogs" className="bg-blue-600 text-white px-4 py-2 rounded">View Blogs</Link>
    </div>
  )
}
