import React, { useState } from 'react';
import { Button, Input, Select } from '../ui';

export default function BulkSettingsUpdate({ blogs, onUpdate, onClose }) {
  const [settings, setSettings] = useState({
    language: '',
    timeZone: '',
  });

  const handleChange = (e) => {
    setSettings({ ...settings, [e.target.name]: e.target.value });
  };

  const handleSubmit = () => {
    // In a real app, this would make an API call to the backend
    // to update the settings for the selected blogs.
    onUpdate(settings);
    onClose();
  };

  return (
    <div>
      <h3 className="text-lg font-medium mb-4">Bulk Update Blog Settings</h3>
      <p className="text-sm text-gray-600 mb-4">
        Apply these settings to the {blogs.length} selected blogs. Leave fields blank to keep existing settings.
      </p>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
          <Input
            type="text"
            name="language"
            value={settings.language}
            onChange={handleChange}
            placeholder="e.g., en-US"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Time Zone</label>
          <Input
            type="text"
            name="timeZone"
            value={settings.timeZone}
            onChange={handleChange}
            placeholder="e.g., America/New_York"
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit}>Apply Settings</Button>
      </div>
    </div>
  );
}
