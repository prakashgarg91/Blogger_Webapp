import React from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LogOut } from 'lucide-react'

export default function Header() {
  const { user, setAccessToken } = useAuth()

  const handleLogout = () => {
    setAccessToken(null)
  }

  return (
    <header className="bg-gradient-to-r from-blue-600 to-blue-800 shadow-lg">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center text-white">
        <Link to="/" className="text-2xl font-extrabold tracking-tight">Blogger Manager</Link>
        <nav className="flex items-center">
          
          {user && (
            <button onClick={handleLogout} className="flex items-center text-red-600 hover:underline">
              <LogOut className="mr-1 h-5 w-5" />
              Logout
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}
