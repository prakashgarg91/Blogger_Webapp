import React, { useState } from 'react';
import UserManagement from './admin/UserManagement';
import BlogManagement from './admin/BlogManagement';
import AppSettings from './admin/AppSettings';

const tabs = [
  { id: 'users', label: 'User Management', component: UserManagement },
  { id: 'blogs', label: 'Blog Management', component: BlogManagement },
  { id: 'settings', label: 'Application Settings', component: AppSettings },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('users');

  const ActiveComponent = tabs.find(tab => tab.id === activeTab)?.component;

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

      <div className="flex border-b border-gray-200">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium ${
              activeTab === tab.id
                ? 'border-b-2 border-primary-600 text-primary-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {ActiveComponent && <ActiveComponent />}
      </div>
    </div>
  );
}
