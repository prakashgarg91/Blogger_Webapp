import React, { useState, useEffect } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import { Modal } from './ui/Modal';
import { EmptyState } from './ui/EmptyState';
import { LoadingState } from './ui/LoadingState';

const TemplateManager = ({ templates, onGenerate, onRefresh, loading }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [showOfficial, setShowOfficial] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showCustomizeModal, setShowCustomizeModal] = useState(false);
  const [filteredTemplates, setFilteredTemplates] = useState([]);

  useEffect(() => {
    filterTemplates();
  }, [templates, searchTerm, selectedCategory, selectedType, selectedDifficulty, showOfficial]);

  const filterTemplates = () => {
    let filtered = templates || [];

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(template =>
        template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (template.tags && template.tags.some(tag => 
          tag.toLowerCase().includes(searchTerm.toLowerCase())
        ))
      );
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(template => template.category === selectedCategory);
    }

    // Filter by type
    if (selectedType !== 'all') {
      filtered = filtered.filter(template => template.type === selectedType);
    }

    // Filter by difficulty
    if (selectedDifficulty !== 'all') {
      filtered = filtered.filter(template => template.difficulty === selectedDifficulty);
    }

    // Filter by official status
    if (showOfficial) {
      filtered = filtered.filter(template => template.is_official || template.isOfficial);
    }

    // Sort by rating and usage
    filtered.sort((a, b) => {
      const aRating = a.average_rating || a.usage?.averageRating || 0;
      const bRating = b.average_rating || b.usage?.averageRating || 0;
      const aUsage = a.times_used || a.usage?.timesUsed || 0;
      const bUsage = b.times_used || b.usage?.timesUsed || 0;
      
      // Sort by rating first, then usage
      if (bRating !== aRating) return bRating - aRating;
      return bUsage - aUsage;
    });

    setFilteredTemplates(filtered);
  };

  const handleGenerateFromTemplate = async (templateId, customizations = {}) => {
    if (onGenerate) {
      const configuration = await onGenerate(templateId, customizations);
      return configuration;
    }
  };

  const handleRateTemplate = async (templateId, rating, comment = '') => {
    try {
      const response = await fetch(`/api/automation-config/templates/${templateId}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({ rating, comment })
      });

      if (response.ok) {
        onRefresh(); // Refresh to show updated rating
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error);
      }
    } catch (error) {
      alert(`Failed to rate template: ${error.message}`);
    }
  };

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'starter', label: 'Starter' },
    { value: 'blogging', label: 'Blogging' },
    { value: 'social-media', label: 'Social Media' },
    { value: 'news', label: 'News' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'educational', label: 'Educational' },
    { value: 'entertainment', label: 'Entertainment' },
    { value: 'business', label: 'Business' },
    { value: 'technology', label: 'Technology' },
    { value: 'lifestyle', label: 'Lifestyle' },
    { value: 'seo-focused', label: 'SEO Focused' },
    { value: 'high-volume', label: 'High Volume' },
    { value: 'quality-focused', label: 'Quality Focused' },
    { value: 'experimental', label: 'Experimental' },
    { value: 'custom', label: 'Custom' }
  ];

  const types = [
    { value: 'all', label: 'All Types' },
    { value: 'full', label: 'Full Configuration' },
    { value: 'partial', label: 'Partial Template' },
    { value: 'preset', label: 'Quick Preset' }
  ];

  const difficulties = [
    { value: 'all', label: 'All Levels' },
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
    { value: 'expert', label: 'Expert' }
  ];

  if (loading && !templates?.length) {
    return <LoadingState message="Loading templates..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Configuration Templates
          </h2>
          <p className="text-gray-600 mt-1">
            Ready-to-use templates and presets for quick configuration setup
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Button
            onClick={onRefresh}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            Refresh
          </Button>
          
          <Button
            onClick={() => setShowCreateModal(true)}
            variant="primary"
            size="sm"
          >
            Create Template
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
          <div>
            <Input
              placeholder="Search templates..."
              value={searchTerm}
              onChange={setSearchTerm}
              className="w-full"
            />
          </div>

          <div>
            <Select
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={categories}
            />
          </div>

          <div>
            <Select
              value={selectedType}
              onChange={setSelectedType}
              options={types}
            />
          </div>

          <div>
            <Select
              value={selectedDifficulty}
              onChange={setSelectedDifficulty}
              options={difficulties}
            />
          </div>

          <div className="flex items-end">
            <Button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
                setSelectedType('all');
                setSelectedDifficulty('all');
                setShowOfficial(false);
              }}
              variant="outline"
              size="sm"
              className="w-full"
            >
              Clear Filters
            </Button>
          </div>
        </div>

        <div className="flex items-center">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={showOfficial}
              onChange={(e) => setShowOfficial(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">Show only official templates</span>
          </label>
        </div>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <EmptyState
          title="No templates found"
          description="Try adjusting your filters or create a new template."
          actionLabel="Create Template"
          onAction={() => setShowCreateModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <TemplateCard
              key={template.id || template._id}
              template={template}
              onGenerate={handleGenerateFromTemplate}
              onView={setSelectedTemplate}
              onCustomize={(template) => {
                setSelectedTemplate(template);
                setShowCustomizeModal(true);
              }}
              onRate={handleRateTemplate}
            />
          ))}
        </div>
      )}

      {/* Create Template Modal */}
      {showCreateModal && (
        <CreateTemplateModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            onRefresh();
          }}
        />
      )}

      {/* Template Details Modal */}
      {selectedTemplate && !showCustomizeModal && (
        <TemplateDetailsModal
          template={selectedTemplate}
          onClose={() => setSelectedTemplate(null)}
          onGenerate={handleGenerateFromTemplate}
          onCustomize={() => setShowCustomizeModal(true)}
        />
      )}

      {/* Template Customization Modal */}
      {selectedTemplate && showCustomizeModal && (
        <TemplateCustomizationModal
          template={selectedTemplate}
          onClose={() => {
            setSelectedTemplate(null);
            setShowCustomizeModal(false);
          }}
          onGenerate={handleGenerateFromTemplate}
        />
      )}
    </div>
  );
};

// Template Card Component
const TemplateCard = ({ template, onGenerate, onView, onCustomize, onRate }) => {
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(0);

  const usageCount = template.times_used || template.usage?.timesUsed || 0;
  const averageRating = template.average_rating || template.usage?.averageRating || 0;
  const totalRatings = template.total_ratings || template.usage?.totalRatings || 0;
  const successRate = template.success_rate || template.usage?.successRate || 0;

  const getDifficultyColor = (difficulty) => {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-orange-100 text-orange-800',
      expert: 'bg-red-100 text-red-800'
    };
    return colors[difficulty] || 'bg-gray-100 text-gray-800';
  };

  const getTypeColor = (type) => {
    const colors = {
      full: 'bg-blue-100 text-blue-800',
      partial: 'bg-purple-100 text-purple-800',
      preset: 'bg-green-100 text-green-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const handleQuickGenerate = async () => {
    try {
      await onGenerate(template.id || template._id, {});
      alert('Configuration generated successfully!');
    } catch (error) {
      console.error('Generation failed:', error);
    }
  };

  const handleRate = async () => {
    if (rating > 0) {
      await onRate(template.id || template._id, rating);
      setShowRating(false);
      setRating(0);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <h3 className="text-lg font-medium text-gray-900">
              {template.name}
            </h3>
            {(template.is_official || template.isOfficial) && (
              <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium">
                Official
              </span>
            )}
          </div>
          <p className="text-gray-600 text-sm line-clamp-2">
            {template.description}
          </p>
        </div>
      </div>

      {/* Tags and Metadata */}
      <div className="flex flex-wrap gap-2 mb-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(template.type)}`}>
          {template.type}
        </span>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(template.difficulty)}`}>
          {template.difficulty}
        </span>
        {template.tags && template.tags.slice(0, 2).map((tag, index) => (
          <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
            {tag}
          </span>
        ))}
        {template.tags && template.tags.length > 2 && (
          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
            +{template.tags.length - 2}
          </span>
        )}
      </div>

      {/* Rating and Stats */}
      <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <div className="flex space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <svg
                  key={star}
                  className={`w-4 h-4 ${star <= Math.round(averageRating) ? 'text-yellow-400' : 'text-gray-300'}`}
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              ))}
            </div>
            <span className="ml-1">
              {averageRating.toFixed(1)} ({totalRatings})
            </span>
          </div>
          <span>Used {usageCount}x</span>
        </div>
        
        {successRate > 0 && (
          <span className={`px-2 py-1 rounded-full text-xs ${
            successRate > 0.8 ? 'bg-green-100 text-green-800' : 
            successRate > 0.6 ? 'bg-yellow-100 text-yellow-800' : 
            'bg-red-100 text-red-800'
          }`}>
            {(successRate * 100).toFixed(0)}% success
          </span>
        )}
      </div>

      {/* Rating Interface */}
      {showRating && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-sm font-medium">Rate this template:</span>
            <div className="flex space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className={`w-5 h-5 ${star <= rating ? 'text-yellow-400' : 'text-gray-300'} hover:text-yellow-400`}
                >
                  <svg fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
          <div className="flex space-x-2">
            <Button onClick={handleRate} size="xs" disabled={rating === 0}>
              Submit
            </Button>
            <Button onClick={() => setShowRating(false)} variant="outline" size="xs">
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="space-y-2">
        <div className="flex space-x-2">
          <Button
            onClick={handleQuickGenerate}
            variant="primary"
            size="sm"
            className="flex-1"
          >
            Quick Generate
          </Button>
          <Button
            onClick={() => onCustomize(template)}
            variant="outline"
            size="sm"
            className="flex-1"
          >
            Customize
          </Button>
        </div>
        
        <div className="flex space-x-2">
          <Button
            onClick={() => onView(template)}
            variant="ghost"
            size="sm"
            className="flex-1"
          >
            View Details
          </Button>
          <Button
            onClick={() => setShowRating(!showRating)}
            variant="ghost"
            size="sm"
            className="flex-1"
          >
            Rate Template
          </Button>
        </div>
      </div>
    </div>
  );
};

// Create Template Modal
const CreateTemplateModal = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'custom',
    type: 'partial',
    difficulty: 'intermediate',
    tags: '',
    template: {}
  });
  const [loading, setLoading] = useState(false);
  const [templateJson, setTemplateJson] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    let template = {};
    if (templateJson.trim()) {
      try {
        template = JSON.parse(templateJson);
      } catch (error) {
        alert('Invalid JSON in template');
        return;
      }
    } else {
      // Default template structure
      template = {
        automation: {
          enabled: true,
          mode: '{{mode}}',
          safetyChecks: {
            enabled: true,
            maxPostsPerHour: '{{maxPostsPerHour}}',
            maxPostsPerDay: '{{maxPostsPerDay}}'
          }
        }
      };
    }

    try {
      setLoading(true);

      const response = await fetch('/api/automation-config/templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim(),
          category: formData.category,
          type: formData.type,
          difficulty: formData.difficulty,
          tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
          template
        })
      });

      if (response.ok) {
        onSuccess();
      } else {
        const errorData = await response.json();
        alert(`Failed to create template: ${errorData.error}`);
      }
    } catch (error) {
      alert(`Failed to create template: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Create New Template" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Input
              label="Template Name"
              value={formData.name}
              onChange={(value) => setFormData({ ...formData, name: value })}
              placeholder="Enter template name"
              required
            />
          </div>

          <div>
            <Select
              label="Category"
              value={formData.category}
              onChange={(value) => setFormData({ ...formData, category: value })}
              options={[
                { value: 'starter', label: 'Starter' },
                { value: 'blogging', label: 'Blogging' },
                { value: 'social-media', label: 'Social Media' },
                { value: 'news', label: 'News' },
                { value: 'marketing', label: 'Marketing' },
                { value: 'educational', label: 'Educational' },
                { value: 'entertainment', label: 'Entertainment' },
                { value: 'business', label: 'Business' },
                { value: 'technology', label: 'Technology' },
                { value: 'lifestyle', label: 'Lifestyle' },
                { value: 'custom', label: 'Custom' }
              ]}
            />
          </div>
        </div>

        <div>
          <Textarea
            label="Description"
            value={formData.description}
            onChange={(value) => setFormData({ ...formData, description: value })}
            placeholder="Describe what this template is designed for..."
            rows={3}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Select
              label="Type"
              value={formData.type}
              onChange={(value) => setFormData({ ...formData, type: value })}
              options={[
                { value: 'full', label: 'Full Configuration' },
                { value: 'partial', label: 'Partial Template' },
                { value: 'preset', label: 'Quick Preset' }
              ]}
            />
          </div>

          <div>
            <Select
              label="Difficulty Level"
              value={formData.difficulty}
              onChange={(value) => setFormData({ ...formData, difficulty: value })}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
                { value: 'expert', label: 'Expert' }
              ]}
            />
          </div>

          <div>
            <Input
              label="Tags (comma-separated)"
              value={formData.tags}
              onChange={(value) => setFormData({ ...formData, tags: value })}
              placeholder="e.g., quick, seo, social"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Template JSON
          </label>
          <textarea
            value={templateJson}
            onChange={(e) => setTemplateJson(e.target.value)}
            className="w-full h-48 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            placeholder="Enter template JSON with variables like {{variableName}}..."
          />
          <p className="text-xs text-gray-500 mt-1">
            Use {`{{variableName}}`} for customizable values
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <Button type="button" onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Template'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// Template Details Modal
const TemplateDetailsModal = ({ template, onClose, onGenerate, onCustomize }) => {
  const usageCount = template.times_used || template.usage?.timesUsed || 0;
  const averageRating = template.average_rating || template.usage?.averageRating || 0;
  const totalRatings = template.total_ratings || template.usage?.totalRatings || 0;
  const successRate = template.success_rate || template.usage?.successRate || 0;

  return (
    <Modal onClose={onClose} title={template.name} size="lg">
      <div className="space-y-6">
        {/* Basic Info */}
        <div>
          <p className="text-gray-600 mb-4">{template.description}</p>
          
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
              {template.type}
            </span>
            <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
              {template.difficulty}
            </span>
            <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
              {template.category}
            </span>
            {template.tags && template.tags.map((tag, index) => (
              <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Usage Stats */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Usage Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Times Used:</span>
              <div className="text-lg font-semibold text-gray-900">{usageCount}</div>
            </div>
            <div>
              <span className="text-gray-500">Average Rating:</span>
              <div className="text-lg font-semibold text-gray-900">
                {averageRating.toFixed(1)} / 5 ({totalRatings} ratings)
              </div>
            </div>
            {successRate > 0 && (
              <div>
                <span className="text-gray-500">Success Rate:</span>
                <div className="text-lg font-semibold text-gray-900">
                  {(successRate * 100).toFixed(0)}%
                </div>
              </div>
            )}
            <div>
              <span className="text-gray-500">Type:</span>
              <div className="text-lg font-semibold text-gray-900">{template.type}</div>
            </div>
          </div>
        </div>

        {/* Template Preview */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Template Preview</h3>
          <pre className="bg-gray-50 p-4 rounded-md overflow-x-auto text-sm">
            {JSON.stringify(template.template, null, 2)}
          </pre>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3">
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
          <Button onClick={onCustomize} variant="outline">
            Customize
          </Button>
          <Button
            onClick={async () => {
              await onGenerate(template.id || template._id, {});
              onClose();
            }}
            variant="primary"
          >
            Generate Configuration
          </Button>
        </div>
      </div>
    </Modal>
  );
};

// Template Customization Modal
const TemplateCustomizationModal = ({ template, onClose, onGenerate }) => {
  const [customizations, setCustomizations] = useState({});
  const [loading, setLoading] = useState(false);

  // Extract variables from template
  const extractVariables = (obj, path = '') => {
    const variables = [];
    
    const traverse = (current, currentPath) => {
      if (typeof current === 'string' && current.includes('{{') && current.includes('}}')) {
        const matches = current.match(/\{\{([^}]+)\}\}/g);
        if (matches) {
          matches.forEach(match => {
            const variable = match.replace(/\{\{|\}\}/g, '');
            if (!variables.some(v => v.name === variable)) {
              variables.push({
                name: variable,
                path: currentPath,
                example: current
              });
            }
          });
        }
      } else if (typeof current === 'object' && current !== null) {
        Object.keys(current).forEach(key => {
          const newPath = currentPath ? `${currentPath}.${key}` : key;
          traverse(current[key], newPath);
        });
      }
    };

    traverse(obj, path);
    return variables;
  };

  const variables = extractVariables(template.template);

  const handleGenerate = async () => {
    try {
      setLoading(true);
      const configuration = await onGenerate(template.id || template._id, customizations);
      alert('Configuration generated successfully!');
      onClose();
    } catch (error) {
      alert(`Generation failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} title={`Customize ${template.name}`} size="lg">
      <div className="space-y-6">
        <div>
          <p className="text-gray-600 mb-4">{template.description}</p>
        </div>

        {variables.length > 0 ? (
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Customizable Variables</h3>
            <div className="space-y-4">
              {variables.map((variable, index) => (
                <div key={index}>
                  <Input
                    label={variable.name}
                    value={customizations[variable.name] || ''}
                    onChange={(value) => setCustomizations({
                      ...customizations,
                      [variable.name]: value
                    })}
                    placeholder={`Enter value for ${variable.name}`}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Used in: {variable.path}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-gray-500">This template has no customizable variables.</p>
          </div>
        )}

        <div className="flex justify-end space-x-3">
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button
            onClick={handleGenerate}
            variant="primary"
            disabled={loading}
          >
            {loading ? 'Generating...' : 'Generate Configuration'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default TemplateManager;