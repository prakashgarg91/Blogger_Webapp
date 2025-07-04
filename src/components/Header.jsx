import React from 'react'
import { Link } from 'react-router-dom'

export default function Header() {
  return (
    <header className="bg-white shadow mb-6">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        <Link to="/" className="text-xl font-bold text-blue-700">Blogger Manager</Link>
        <nav>
          <Link to="/blogs" className="mr-4 text-blue-600 hover:underline">Blogs</Link>
        </nav>
      </div>
    </header>
  )
}
