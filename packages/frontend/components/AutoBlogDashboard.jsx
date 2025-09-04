import React, { useState, useEffect } from 'react';
import { 
  startAutoBlogService, 
  stopAutoBlogService, 
  getAutoBlogStatus, 
  runAutoBlogNow 
} from '../services/bloggerApi';

const AutoBlogDashboard = () => {
  const [status, setStatus] = useState({
    running: false,
    lastRun: null,
    nextRun: null,
    config: {}
  });
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchStatus();
    // Refresh status every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchStatus = async () => {
    try {
      const response = await getAutoBlogStatus();
      setStatus(response.status);
    } catch (error) {
      console.error('Failed to fetch status:', error);
    }
  };

  const handleStart = async () => {
    setLoading(true);
    try {
      await startAutoBlogService();
      await fetchStatus();
      alert('Auto-blog service started successfully!');
    } catch (error) {
      console.error('Failed to start service:', error);
      alert('Failed to start service');
    }
    setLoading(false);
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      await stopAutoBlogService();
      await fetchStatus();
      alert('Auto-blog service stopped successfully!');
    } catch (error) {
      console.error('Failed to stop service:', error);
      alert('Failed to stop service');
    }
    setLoading(false);
  };

  const handleRunNow = async () => {
    setLoading(true);
    try {
      await runAutoBlogNow();
      alert('Manual blog generation started! Check logs for progress.');
      await fetchStatus();
    } catch (error) {
      console.error('Failed to run now:', error);
      alert('Failed to trigger manual run');
    }
    setLoading(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-6">Auto Blog Dashboard</h2>
      
      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-700">Service Status</h3>
          <div className="flex items-center mt-2">
            <div className={`w-3 h-3 rounded-full mr-2 ${
              status.running ? 'bg-green-500' : 'bg-red-500'
            }`}></div>
            <span className={`font-medium ${
              status.running ? 'text-green-700' : 'text-red-700'
            }`}>
              {status.running ? 'Running' : 'Stopped'}
            </span>
          </div>
        </div>
        
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-700">Last Run</h3>
          <p className="text-sm text-gray-600 mt-1">
            {formatDate(status.lastRun)}
          </p>
        </div>
        
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-700">Next Scheduled Run</h3>
          <p className="text-sm text-gray-600 mt-1">
            {formatDate(status.nextRun)}
          </p>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={status.running ? handleStop : handleStart}
          disabled={loading}
          className={`px-6 py-2 rounded font-medium ${
            status.running 
              ? 'bg-red-500 hover:bg-red-600 text-white' 
              : 'bg-green-500 hover:bg-green-600 text-white'
          } disabled:bg-gray-400`}
        >
          {loading ? 'Processing...' : (status.running ? 'Stop Service' : 'Start Service')}
        </button>
        
        <button
          onClick={handleRunNow}
          disabled={loading || !status.running}
          className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded font-medium disabled:bg-gray-400"
        >
          {loading ? 'Running...' : 'Run Now'}
        </button>
        
        <button
          onClick={fetchStatus}
          className="px-6 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded font-medium"
        >
          Refresh Status
        </button>
      </div>

      {/* Configuration Summary */}
      <div className="bg-gray-50 p-4 rounded-lg mb-6">
        <h3 className="font-semibold text-gray-700 mb-3">Current Configuration</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Schedule:</span>
            <p className="font-medium">{status.config.schedule || 'Daily 9 AM'}</p>
          </div>
          <div>
            <span className="text-gray-600">Tone:</span>
            <p className="font-medium capitalize">{status.config.tone || 'Professional'}</p>
          </div>
          <div>
            <span className="text-gray-600">Image Service:</span>
            <p className="font-medium capitalize">{status.config.imageService || 'Unsplash'}</p>
          </div>
          <div>
            <span className="text-gray-600">Approval Required:</span>
            <p className="font-medium">{status.config.approvalRequired ? 'Yes' : 'No'}</p>
          </div>
        </div>
        
        {status.config.topicBlacklist && status.config.topicBlacklist.length > 0 && (
          <div className="mt-3">
            <span className="text-gray-600">Blacklisted Topics:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {status.config.topicBlacklist.map(topic => (
                <span key={topic} className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs">
                  {topic}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="bg-blue-50 p-4 rounded-lg">
        <h3 className="font-semibold text-blue-800 mb-2">Service Information</h3>
        <div className="text-sm text-blue-700">
          <p>• Automated content generation using Perplexity API for research</p>
          <p>• AI-powered writing with DeepSeek for coherent, SEO-optimized posts</p>
          <p>• Automatic image enhancement with {status.config.imageService || 'Unsplash'}</p>
          <p>• Content validation before publishing to ensure quality</p>
          <p>• {status.config.approvalRequired ? 'Draft mode: Posts require manual approval' : 'Auto-publish: Posts go live automatically'}</p>
        </div>
      </div>
    </div>
  );
};

export default AutoBlogDashboard;