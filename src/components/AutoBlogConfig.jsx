import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { saveAutoBlogConfig, getAutoBlogConfig } from '../services/bloggerApi';

const AutoBlogConfig = () => {
  const { user } = useAuth();
  const [config, setConfig] = useState({
    schedule: '0 9 * * *',
    topicBlacklist: [],
    tone: 'professional',
    minPostLength: 1000,
    approvalRequired: false,
    imageService: 'unsplash',
    maxPostsPerDay: 1
  });
  const [newBlacklistItem, setNewBlacklistItem] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const savedConfig = await getAutoBlogConfig();
        if (savedConfig) setConfig(savedConfig);
      } catch (error) {
        console.error('Failed to load config:', error);
      }
    };
    
    if (user) fetchConfig();
  }, [user]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveAutoBlogConfig(config);
      alert('Configuration saved successfully!');
    } catch (error) {
      console.error('Failed to save config:', error);
      alert('Failed to save configuration');
    }
    setIsSaving(false);
  };

  const addToBlacklist = () => {
    if (newBlacklistItem.trim() && !config.topicBlacklist.includes(newBlacklistItem.trim())) {
      setConfig({
        ...config,
        topicBlacklist: [...config.topicBlacklist, newBlacklistItem.trim()]
      });
      setNewBlacklistItem('');
    }
  };

  const removeFromBlacklist = (item) => {
    setConfig({
      ...config,
      topicBlacklist: config.topicBlacklist.filter(i => i !== item)
    });
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6">Auto Blog Configuration</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block mb-2 font-medium">Posting Schedule</label>
          <select 
            value={config.schedule}
            onChange={(e) => setConfig({...config, schedule: e.target.value})}
            className="w-full p-2 border rounded"
          >
            <option value="0 9 * * *">Daily (9 AM)</option>
            <option value="0 9 * * 1">Weekly (Monday 9 AM)</option>
            <option value="0 9 1 * *">Monthly (1st of month)</option>
            <option value="custom">Custom (cron expression)</option>
          </select>
          
          {config.schedule === 'custom' && (
            <input
              type="text"
              placeholder="Enter cron expression"
              value={config.customSchedule || ''}
              onChange={(e) => setConfig({...config, customSchedule: e.target.value})}
              className="w-full mt-2 p-2 border rounded"
            />
          )}
        </div>
        
        <div>
          <label className="block mb-2 font-medium">Content Tone</label>
          <select 
            value={config.tone}
            onChange={(e) => setConfig({...config, tone: e.target.value})}
            className="w-full p-2 border rounded"
          >
            <option value="professional">Professional</option>
            <option value="casual">Casual</option>
            <option value="humorous">Humorous</option>
            <option value="authoritative">Authoritative</option>
          </select>
        </div>
        
        <div>
          <label className="block mb-2 font-medium">Minimum Post Length</label>
          <input
            type="number"
            value={config.minPostLength}
            onChange={(e) => setConfig({...config, minPostLength: parseInt(e.target.value)})}
            className="w-full p-2 border rounded"
            min="500"
          />
        </div>
        
        <div>
          <label className="block mb-2 font-medium">Max Posts Per Day</label>
          <input
            type="number"
            value={config.maxPostsPerDay}
            onChange={(e) => setConfig({...config, maxPostsPerDay: parseInt(e.target.value)})}
            className="w-full p-2 border rounded"
            min="1"
            max="5"
          />
        </div>
        
        <div>
          <label className="block mb-2 font-medium">Image Service</label>
          <select 
            value={config.imageService}
            onChange={(e) => setConfig({...config, imageService: e.target.value})}
            className="w-full p-2 border rounded"
          >
            <option value="unsplash">Unsplash</option>
            <option value="dalle">DALL-E</option>
            <option value="midjourney">Midjourney (via API)</option>
            <option value="none">No Images</option>
          </select>
        </div>
        
        <div className="flex items-center mt-6">
          <input
            type="checkbox"
            id="approvalRequired"
            checked={config.approvalRequired}
            onChange={(e) => setConfig({...config, approvalRequired: e.target.checked})}
            className="mr-2"
          />
          <label htmlFor="approvalRequired">Require manual approval before publishing</label>
        </div>
      </div>
      
      <div className="mt-6">
        <label className="block mb-2 font-medium">Topic Blacklist</label>
        <div className="flex">
          <input
            type="text"
            value={newBlacklistItem}
            onChange={(e) => setNewBlacklistItem(e.target.value)}
            placeholder="Add topic to blacklist"
            className="flex-grow p-2 border rounded-l"
          />
          <button 
            onClick={addToBlacklist}
            className="bg-blue-500 text-white px-4 py-2 rounded-r hover:bg-blue-600"
          >
            Add
          </button>
        </div>
        
        <div className="mt-2 flex flex-wrap gap-2">
          {config.topicBlacklist.map(item => (
            <div key={item} className="bg-gray-100 px-3 py-1 rounded-full flex items-center">
              {item}
              <button 
                onClick={() => removeFromBlacklist(item)}
                className="ml-2 text-red-500 hover:text-red-700"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>
      
      <button 
        onClick={handleSave}
        disabled={isSaving}
        className="mt-6 bg-green-500 text-white px-6 py-2 rounded hover:bg-green-600 disabled:bg-gray-400"
      >
        {isSaving ? 'Saving...' : 'Save Configuration'}
      </button>
    </div>
  );
};

export default AutoBlogConfig;