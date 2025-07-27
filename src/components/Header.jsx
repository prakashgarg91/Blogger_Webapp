import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { LogOut } from 'lucide-react';

export default function Header() {
  const { user, setAccessToken } = useAuth();
  const { blogId } = useParams();

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      setAccessToken(null);
    }
  };

  return (
    <header className="bg-gradient-to-r from-blue-600 to-blue-800 shadow-lg">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center text-white">
        <Link to="/" className="text-2xl font-extrabold tracking-tight">
          Blogger Manager
        </Link>
        <nav className="flex items-center">
          {blogId ? (
            <>
              <Link to={`/blog/${blogId}/posts`} className="text-white hover:underline mr-4">
                Posts
              </Link>
              <Link to={`/blog/${blogId}/pages`} className="text-white hover:underline mr-4">
                Pages
              </Link>
              <Link to={`/blog/${blogId}/settings`} className="text-white hover:underline mr-4">
                Blog Settings
              </Link>
            </>
          ) : null}
          <Link to="/health-check" className="text-white hover:underline mr-4">
            Health Check
          </Link>
          {user ? <span className="mr-4">Welcome, {user.displayName}</span> : null}
          {user ? (
            <button
              onClick={handleLogout}
              className="flex items-center text-red-600 hover:underline"
            >
              <LogOut className="mr-1 h-5 w-5" />
              Logout
            </button>
          ) : null}
        </nav>
      </div>
    </header>
  );
}
