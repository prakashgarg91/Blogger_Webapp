import React, { useState } from 'react';
import { Button, Input } from '../ui';

export default function BulkThemeApply({ blogs, onApply, onClose }) {
  const [themeName, setThemeName] = useState('');

  const handleSubmit = () => {
    // In a real app, this would make an API call to the backend
    // to apply the theme to the selected blogs.
    onApply(themeName);
    onClose();
  };

  return (
    <div>
      <h3 className="text-lg font-medium mb-4">Bulk Apply Theme</h3>
      <p className="text-sm text-gray-600 mb-4">
        Apply a theme to the {blogs.length} selected blogs.
      </p>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Theme Name</label>
          <Input
            type="text"
            name="themeName"
            value={themeName}
            onChange={(e) => setThemeName(e.target.value)}
            placeholder="e.g., 'Soho', 'Emporio'"
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end space-x-2">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSubmit}>Apply Theme</Button>
      </div>
    </div>
  );
}
