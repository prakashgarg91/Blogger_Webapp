import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Button, Input } from './ui';

export default function UserProfile() {
  const { user, setAccessToken } = useAuth();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const [notifications, setNotifications] = useState({
    postPublished: true,
    newComment: true,
  });
  const [apiKeys, setApiKeys] = useState({
    gemini: '',
    perplexity: '',
  });

  useEffect(() => {
    // Apply theme
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const handleThemeChange = (e) => {
    setTheme(e.target.checked ? 'dark' : 'light');
  };

  const handleNotificationChange = (e) => {
    // Mock implementation
    setNotifications({
      ...notifications,
      [e.target.name]: e.target.checked,
    });
  };

  const handleApiKeyChange = (e) => {
    setApiKeys({
      ...apiKeys,
      [e.target.name]: e.target.value,
    });
  };

  const handleSaveApiKeys = () => {
    // In a real app, these would be encrypted and saved to a secure backend.
    // For this demo, we'll save them to local storage.
    localStorage.setItem('apiKeys', JSON.stringify(apiKeys));
    alert('API keys saved!');
  };

  const handleDeleteAccount = () => {
    // Mock implementation
    if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      alert('Account deleted (mock).');
      setAccessToken(null);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">User Profile</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Left Column */}
        <div className="md:col-span-1">
          <div className="bg-white p-6 rounded-lg shadow-md text-center">
            <img
              src={user.picture}
              alt={user.name}
              className="w-24 h-24 rounded-full mx-auto mb-4"
            />
            <h2 className="text-xl font-semibold">{user.name}</h2>
            <p className="text-gray-600">{user.email}</p>
          </div>
        </div>

        {/* Right Column */}
        <div className="md:col-span-2">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-xl font-semibold mb-4">Settings</h3>

            {/* Theme Settings */}
            <div className="mb-6">
              <h4 className="text-lg font-medium mb-2">Theme</h4>
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={theme === 'dark'}
                  onChange={handleThemeChange}
                  className="sr-only peer"
                />
                <div className="relative w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                <span className="ms-3 text-sm font-medium text-gray-900">Dark Mode</span>
              </label>
            </div>

            {/* Notification Preferences */}
            <div className="mb-6">
              <h4 className="text-lg font-medium mb-2">Notification Preferences (UI Only)</h4>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="postPublished"
                    checked={notifications.postPublished}
                    onChange={handleNotificationChange}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Email me when a scheduled post is published</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    name="newComment"
                    checked={notifications.newComment}
                    onChange={handleNotificationChange}
                    className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Email me when a post gets a new comment</span>
                </label>
              </div>
            </div>

            {/* API Keys */}
            <div className="mb-6">
              <h4 className="text-lg font-medium mb-2">API Keys</h4>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Gemini API Key</label>
                  <Input
                    type="password"
                    name="gemini"
                    value={apiKeys.gemini}
                    onChange={handleApiKeyChange}
                    placeholder="Enter your Gemini API Key"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Perplexity API Key</label>
                  <Input
                    type="password"
                    name="perplexity"
                    value={apiKeys.perplexity}
                    onChange={handleApiKeyChange}
                    placeholder="Enter your Perplexity API Key"
                  />
                </div>
                <Button onClick={handleSaveApiKeys}>Save API Keys</Button>
              </div>
            </div>

            {/* Account Actions */}
            <div>
              <h4 className="text-lg font-medium mb-2">Account Actions</h4>
              <div className="flex space-x-4">
                <Button variant="outline" onClick={() => setAccessToken(null)}>Logout</Button>
                <Button variant="danger" onClick={handleDeleteAccount}>Delete Account</Button>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
