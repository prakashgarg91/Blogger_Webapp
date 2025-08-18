import React, { useState } from 'react';
import { Button } from './ui';
import AIModelSelector from './AIModelSelector';
import aiService from '../services/aiService';

const actions = [
  { value: 'label', label: 'Add Label' },
  { value: 'location', label: 'Update Location' },
  { value: 'description', label: 'Update Meta Description' },
  { value: 'publish', label: 'Publish/Unpublish' },
  { value: 'delete', label: 'Delete' },
  { value: 'ai_label', label: 'AI: Update Labels' },
  { value: 'ai_location', label: 'AI: Update Location' },
  { value: 'ai_description', label: 'AI: Generate Meta Description' },
];

export default function BulkActionsPanel({
  selectedPosts,
  onClearSelection,
  onBulkLabelUpdate,
  onBulkLocationUpdate,
  onBulkDescriptionUpdate,
  onBulkPublish,
  onBulkDelete,
  onAIBulkLabelUpdate,
  onAIBulkLocationUpdate,
  onAIBulkDescriptionGeneration,
}) {
  const [selectedAction, setSelectedAction] = useState('label');
  const [inputValue, setInputValue] = useState('');
  const [selectedModel, setSelectedModel] = useState(aiService.getSelectedModel());

  const handleExecute = () => {
    switch (selectedAction) {
      case 'label':
        onBulkLabelUpdate(inputValue);
        break;
      case 'location':
        onBulkLocationUpdate(inputValue);
        break;
      case 'description':
        onBulkDescriptionUpdate(inputValue);
        break;
      case 'ai_label':
        onAIBulkLabelUpdate(selectedModel);
        break;
      case 'ai_location':
        onAIBulkLocationUpdate(selectedModel);
        break;
      case 'ai_description':
        onAIBulkDescriptionGeneration(selectedModel);
        break;
      default:
        break;
    }
    setInputValue('');
  };

  const renderActionControls = () => {
    switch (selectedAction) {
      case 'label':
      case 'location':
      case 'description':
        return (
          <input
            type="text"
            placeholder={`Enter ${selectedAction}...`}
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
          />
        );
      case 'publish':
        return (
          <div className="flex gap-2">
            <Button variant="success" onClick={() => onBulkPublish(true)}>Publish</Button>
            <Button variant="warning" onClick={() => onBulkPublish(false)}>Unpublish</Button>
          </div>
        );
      case 'delete':
        return <Button variant="danger" onClick={onBulkDelete}>Delete Selected</Button>;
      case 'ai_label':
      case 'ai_location':
      case 'ai_description':
        return (
          <AIModelSelector
            onModelChange={(model) => {
              setSelectedModel(model)
              aiService.setSelectedModel(model)
            }}
            className="w-full"
          />
        );
      default:
        return null;
    }
  };

  const isInputAction = ['label', 'location', 'description', 'ai_label', 'ai_location', 'ai_description'].includes(selectedAction);

  return (
    <div className="mb-4 p-4 bg-gray-50 border rounded-lg shadow-md">
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-600">
          <strong>{selectedPosts.length}</strong> post(s) selected.
        </div>
        <Button variant="ghost" size="small" onClick={onClearSelection}>
          Clear Selection
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-2">
        <select
          value={selectedAction}
          onChange={(e) => setSelectedAction(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {actions.map(action => (
            <option key={action.value} value={action.value}>{action.label}</option>
          ))}
        </select>

        {renderActionControls()}

        {isInputAction && (
          <Button onClick={handleExecute} variant="primary">Execute</Button>
        )}
      </div>
    </div>
  );
}
