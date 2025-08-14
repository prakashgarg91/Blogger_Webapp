import React, { useState, useEffect } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Textarea } from './ui/Textarea';
import { Modal } from './ui/Modal';
import { EmptyState } from './ui/EmptyState';
import { LoadingState } from './ui/LoadingState';

const ProfileManager = ({ profiles, onApply, onRefresh, loading }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [filteredProfiles, setFilteredProfiles] = useState([]);

  useEffect(() => {
    filterProfiles();
  }, [profiles, searchTerm, selectedCategory, selectedDifficulty]);

  const filterProfiles = () => {
    let filtered = profiles || [];

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(profile =>
        profile.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        profile.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (profile.tags && profile.tags.some(tag => 
          tag.toLowerCase().includes(searchTerm.toLowerCase())
        ))
      );
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(profile => profile.category === selectedCategory);
    }

    // Filter by difficulty
    if (selectedDifficulty !== 'all') {
      filtered = filtered.filter(profile => profile.difficulty === selectedDifficulty);
    }

    // Sort by usage
    filtered.sort((a, b) => (b.times_used || b.usage?.timesUsed || 0) - (a.times_used || a.usage?.timesUsed || 0));

    setFilteredProfiles(filtered);
  };

  const handleApplyProfile = async (profileId) => {
    if (onApply) {
      await onApply(profileId);
    }
  };

  const categories = [
    { value: 'all', label: 'All Categories' },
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
  ];

  const difficulties = [
    { value: 'all', label: 'All Levels' },
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
    { value: 'expert', label: 'Expert' }
  ];

  if (loading && !profiles?.length) {
    return <LoadingState message="Loading profiles..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Configuration Profiles
          </h2>
          <p className="text-gray-600 mt-1">
            Pre-configured automation settings for different use cases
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
            Create Profile
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <Input
              placeholder="Search profiles..."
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
                setSelectedDifficulty('all');
              }}
              variant="outline"
              size="sm"
              className="w-full"
            >
              Clear Filters
            </Button>
          </div>
        </div>
      </div>

      {/* Profiles Grid */}
      {filteredProfiles.length === 0 ? (
        <EmptyState
          title="No profiles found"
          description="Try adjusting your filters or create a new profile."
          actionLabel="Create Profile"
          onAction={() => setShowCreateModal(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProfiles.map((profile) => (
            <ProfileCard
              key={profile.id || profile._id}
              profile={profile}
              onApply={handleApplyProfile}
              onView={setSelectedProfile}
            />
          ))}
        </div>
      )}

      {/* Create Profile Modal */}
      {showCreateModal && (
        <CreateProfileModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            onRefresh();
          }}
        />
      )}

      {/* Profile Details Modal */}
      {selectedProfile && (
        <ProfileDetailsModal
          profile={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onApply={handleApplyProfile}
        />
      )}
    </div>
  );
};

// Profile Card Component
const ProfileCard = ({ profile, onApply, onView }) => {
  const usageCount = profile.times_used || profile.usage?.timesUsed || 0;
  const lastUsed = profile.last_used_at || profile.usage?.lastUsedAt;

  const getDifficultyColor = (difficulty) => {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-orange-100 text-orange-800',
      expert: 'bg-red-100 text-red-800'
    };
    return colors[difficulty] || 'bg-gray-100 text-gray-800';
  };

  const getCategoryColor = (category) => {
    const colors = {
      blogging: 'bg-blue-100 text-blue-800',
      'social-media': 'bg-pink-100 text-pink-800',
      news: 'bg-indigo-100 text-indigo-800',
      marketing: 'bg-purple-100 text-purple-800',
      educational: 'bg-green-100 text-green-800',
      entertainment: 'bg-yellow-100 text-yellow-800',
      business: 'bg-gray-100 text-gray-800',
      technology: 'bg-blue-100 text-blue-800',
      lifestyle: 'bg-pink-100 text-pink-800',
      custom: 'bg-gray-100 text-gray-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-medium text-gray-900 mb-1">
            {profile.name}
          </h3>
          <p className="text-gray-600 text-sm line-clamp-2">
            {profile.description}
          </p>
        </div>
      </div>

      {/* Tags and Metadata */}
      <div className="flex flex-wrap gap-2 mb-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(profile.category)}`}>
          {profile.category}
        </span>
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(profile.difficulty)}`}>
          {profile.difficulty}
        </span>
        {profile.tags && profile.tags.slice(0, 2).map((tag, index) => (
          <span key={index} className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
            {tag}
          </span>
        ))}
        {profile.tags && profile.tags.length > 2 && (
          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs">
            +{profile.tags.length - 2}
          </span>
        )}
      </div>

      {/* Usage Stats */}
      <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
        <span>Used {usageCount} times</span>
        {lastUsed && (
          <span>
            Last used {new Date(lastUsed).toLocaleDateString()}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex space-x-2">
        <Button
          onClick={() => onView(profile)}
          variant="outline"
          size="sm"
          className="flex-1"
        >
          View Details
        </Button>
        <Button
          onClick={() => onApply(profile.id || profile._id)}
          variant="primary"
          size="sm"
          className="flex-1"
        >
          Apply Profile
        </Button>
      </div>
    </div>
  );
};

// Create Profile Modal
const CreateProfileModal = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'custom',
    difficulty: 'intermediate',
    tags: '',
    configuration: {}
  });
  const [loading, setLoading] = useState(false);
  const [configJson, setConfigJson] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.description.trim()) {
      alert('Please fill in all required fields');
      return;
    }

    let configuration = {};
    if (configJson.trim()) {
      try {
        configuration = JSON.parse(configJson);
      } catch (error) {
        alert('Invalid JSON in configuration');
        return;
      }
    } else {
      // Default configuration
      configuration = {
        automation: {
          enabled: true,
          mode: 'scheduled',
          safetyChecks: {
            enabled: true,
            maxPostsPerHour: 2,
            maxPostsPerDay: 10
          }
        },
        contentGeneration: {
          aiProvider: 'gemini',
          qualityThreshold: 0.8,
          lengthRange: { min: 800, max: 2000 }
        },
        scheduling: {
          strategy: 'intelligent',
          timeZone: 'America/New_York',
          batchSize: 5
        }
      };
    }

    try {
      setLoading(true);

      const response = await fetch('/api/automation-config/profiles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim(),
          category: formData.category,
          difficulty: formData.difficulty,
          tags: formData.tags.split(',').map(tag => tag.trim()).filter(Boolean),
          configuration
        })
      });

      if (response.ok) {
        onSuccess();
      } else {
        const errorData = await response.json();
        alert(`Failed to create profile: ${errorData.error}`);
      }
    } catch (error) {
      alert(`Failed to create profile: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Create New Profile" size="lg">
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Input
              label="Profile Name"
              value={formData.name}
              onChange={(value) => setFormData({ ...formData, name: value })}
              placeholder="Enter profile name"
              required
            />
          </div>

          <div>
            <Select
              label="Category"
              value={formData.category}
              onChange={(value) => setFormData({ ...formData, category: value })}
              options={[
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
            placeholder="Describe what this profile is designed for..."
            rows={3}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
              placeholder="e.g., automated, seo, social"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Configuration JSON (optional)
          </label>
          <textarea
            value={configJson}
            onChange={(e) => setConfigJson(e.target.value)}
            className="w-full h-48 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            placeholder="Leave empty to use default configuration, or paste custom JSON here..."
          />
          <p className="text-xs text-gray-500 mt-1">
            If empty, a default configuration will be used
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <Button type="button" onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? 'Creating...' : 'Create Profile'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// Profile Details Modal
const ProfileDetailsModal = ({ profile, onClose, onApply }) => {
  const usageCount = profile.times_used || profile.usage?.timesUsed || 0;
  const lastUsed = profile.last_used_at || profile.usage?.lastUsedAt;
  const createdAt = profile.created_at || profile.createdAt;

  return (
    <Modal onClose={onClose} title={profile.name} size="lg">
      <div className="space-y-6">
        {/* Basic Info */}
        <div>
          <p className="text-gray-600 mb-4">{profile.description}</p>
          
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
              {profile.category}
            </span>
            <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
              {profile.difficulty}
            </span>
            {profile.tags && profile.tags.map((tag, index) => (
              <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Usage Stats */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Usage Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Times Used:</span>
              <div className="text-lg font-semibold text-gray-900">{usageCount}</div>
            </div>
            {lastUsed && (
              <div>
                <span className="text-gray-500">Last Used:</span>
                <div className="text-lg font-semibold text-gray-900">
                  {new Date(lastUsed).toLocaleDateString()}
                </div>
              </div>
            )}
            {createdAt && (
              <div>
                <span className="text-gray-500">Created:</span>
                <div className="text-lg font-semibold text-gray-900">
                  {new Date(createdAt).toLocaleDateString()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Configuration Preview */}
        <div className="border border-gray-200 rounded-lg p-4">
          <h3 className="text-lg font-medium text-gray-900 mb-3">Configuration Preview</h3>
          <pre className="bg-gray-50 p-4 rounded-md overflow-x-auto text-sm">
            {JSON.stringify(profile.configuration, null, 2)}
          </pre>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3">
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
          <Button
            onClick={() => {
              onApply(profile.id || profile._id);
              onClose();
            }}
            variant="primary"
          >
            Apply This Profile
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ProfileManager;