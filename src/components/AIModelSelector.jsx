import React, { useState, useEffect } from 'react';
import { aiService, getModelsByCategory } from '../services/aiService';

const AIModelSelector = ({ onModelChange, showLabel = true, className = '' }) => {
  const [selectedModel, setSelectedModel] = useState('');
  const [modelsByCategory, setModelsByCategory] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      setIsLoading(true);
      const current = aiService.getSelectedModel();
      const categories = getModelsByCategory();
      
      setSelectedModel(current);
      setModelsByCategory(categories);
    } catch (error) {
      console.error('Error loading AI models:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleModelChange = (modelId) => {
    setSelectedModel(modelId);
    aiService.setSelectedModel(modelId);
    if (onModelChange) {
      onModelChange(modelId);
    }
  };

  if (isLoading) {
    return (
      <div className={`flex items-center space-x-2 ${className}`}>
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
        <span className="text-sm text-gray-600">Loading AI models...</span>
      </div>
    );
  }

  const hasModels = Object.keys(modelsByCategory).length > 0;

  if (!hasModels) {
    return (
      <div className={`text-sm text-amber-600 bg-amber-50 p-3 rounded-lg ${className}`}>
        <div className="flex items-center space-x-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span>No AI models available. Please configure API keys in .env file.</span>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {showLabel && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          AI Model Selection
        </label>
      )}
      
      <select
        value={selectedModel}
        onChange={(e) => handleModelChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
      >
        {Object.entries(modelsByCategory).map(([category, models]) => (
          <optgroup key={category} label={category}>
            {Object.entries(models).map(([modelId, model]) => (
              <option key={modelId} value={modelId}>
                {model.name} - {model.description}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      
      {selectedModel && (
        <div className="mt-2 text-xs text-gray-500">
          <div className="flex items-center justify-between">
            <span>Provider: {modelsByCategory[Object.entries(modelsByCategory).find(([cat, models]) => 
              Object.keys(models).includes(selectedModel))?.[0]]?.[selectedModel]?.category}</span>
            <span className="font-medium">{selectedModel}</span>
          </div>
        </div>
      )}
    </div>
  );
};

// Add prop types for better type checking
AIModelSelector.propTypes = {
  onModelChange: function(props, propName, componentName) {
    if (props[propName] && typeof props[propName] !== 'function') {
      return new Error(
        'Invalid prop `' + propName + '` of type `' + typeof props[propName] +
        '` supplied to `' + componentName + '`, expected `function`.'
      );
    }
  },
  showLabel: function(props, propName, componentName) {
    if (props[propName] !== undefined && typeof props[propName] !== 'boolean') {
      return new Error(
        'Invalid prop `' + propName + '` of type `' + typeof props[propName] +
        '` supplied to `' + componentName + '`, expected `boolean`.'
      );
    }
  },
  className: function(props, propName, componentName) {
    if (props[propName] !== undefined && typeof props[propName] !== 'string') {
      return new Error(
        'Invalid prop `' + propName + '` of type `' + typeof props[propName] +
        '` supplied to `' + componentName + '`, expected `string`.'
      );
    }
  }
};

export default AIModelSelector;