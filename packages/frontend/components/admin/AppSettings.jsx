import React, { useState, useEffect } from 'react';
import { Button, Input } from '../ui';
import axios from 'axios';

export default function AppSettings() {
  const [settings, setSettings] = useState({
    defaultAiModel: '',
    globalApiKeys: { gemini: '' },
    maintenanceMode: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchSettings() {
      try {
        const response = await axios.get('/api/admin/settings');
        setSettings(response.data);
      } catch (err) {
        setError('Failed to fetch settings.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name.startsWith('globalApiKeys.')) {
      const keyName = name.split('.')[1];
      setSettings(prev => ({
        ...prev,
        globalApiKeys: { ...prev.globalApiKeys, [keyName]: value },
      }));
    } else {
      setSettings(prev => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      }));
    }
  };

  const handleSaveSettings = async () => {
    try {
      await axios.put('/api/admin/settings', settings);
      alert('Settings saved successfully!');
    } catch (err) {
      alert('Failed to save settings.');
      console.error(err);
    }
  };

  if (loading) return <p>Loading settings...</p>;
  if (error) return <p className="text-danger-600">{error}</p>;

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Application Settings</h2>
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Default AI Model</label>
          <select
            name="defaultAiModel"
            value={settings.defaultAiModel}
            onChange={handleChange}
            className="input"
          >
            <option value="gemini">Gemini</option>
            <option value="perplexity">Perplexity</option>
            <option value="openai">OpenAI</option>
            <option value="claude">Claude</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Global Gemini API Key</label>
          <Input
            type="password"
            name="globalApiKeys.gemini"
            value={settings.globalApiKeys.gemini}
            onChange={handleChange}
            placeholder="Enter global Gemini API Key"
          />
        </div>

        <div>
          <label className="flex items-center">
            <input
              type="checkbox"
              name="maintenanceMode"
              checked={settings.maintenanceMode}
              onChange={handleChange}
              className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">Enable Maintenance Mode</span>
          </label>
        </div>

        <Button onClick={handleSaveSettings}>Save Settings</Button>
      </div>
    </div>
  );
}
