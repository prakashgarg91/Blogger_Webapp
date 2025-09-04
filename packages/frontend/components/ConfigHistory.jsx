import React, { useState } from 'react';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { EmptyState } from './ui/EmptyState';
import { LoadingState } from './ui/LoadingState';

const ConfigHistory = ({ history, environment, onRollback, onRefresh, loading }) => {
  const [selectedConfig, setSelectedConfig] = useState(null);
  const [showRollbackModal, setShowRollbackModal] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState(null);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getVersionStatus = (config, index) => {
    if (index === 0) return 'current';
    if (config.active) return 'active';
    return 'historical';
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'current':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'active':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const handleRollback = (config) => {
    setSelectedVersion(config);
    setShowRollbackModal(true);
  };

  const confirmRollback = async () => {
    if (selectedVersion && onRollback) {
      await onRollback(selectedVersion.version);
      setShowRollbackModal(false);
      setSelectedVersion(null);
    }
  };

  if (loading && !history?.length) {
    return <LoadingState message="Loading configuration history..." />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Configuration History
          </h2>
          <p className="text-gray-600 mt-1">
            View and manage configuration versions for <span className="font-medium">{environment}</span>
          </p>
        </div>

        <Button
          onClick={onRefresh}
          variant="outline"
          size="sm"
          disabled={loading}
        >
          Refresh
        </Button>
      </div>

      {/* History List */}
      {!history?.length ? (
        <EmptyState
          title="No configuration history"
          description="Configuration history will appear here as you make changes."
        />
      ) : (
        <div className="bg-white border border-gray-200 rounded-lg">
          <div className="divide-y divide-gray-200">
            {history.map((config, index) => {
              const status = getVersionStatus(config, index);
              const createdAt = config.created_at || config.createdAt;
              const profileName = config.profile_name || config.profileId?.name;
              
              return (
                <div key={config.version} className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-lg font-medium text-gray-900">
                          Version {config.version}
                        </h3>
                        
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(status)}`}>
                          {status === 'current' ? 'Current Version' : 
                           status === 'active' ? 'Active' : 'Historical'}
                        </span>

                        {profileName && (
                          <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-medium">
                            Profile: {profileName}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center space-x-6 text-sm text-gray-500">
                        <span>
                          Created by: <span className="font-medium">{config.created_by || config.createdBy}</span>
                        </span>
                        <span>
                          Date: <span className="font-medium">{formatDate(createdAt)}</span>
                        </span>
                        {config.checksum && (
                          <span>
                            Checksum: <span className="font-mono text-xs">{config.checksum.substring(0, 8)}...</span>
                          </span>
                        )}
                      </div>

                      {config.description && (
                        <p className="text-gray-600 text-sm mt-2">{config.description}</p>
                      )}

                      {config.tags && config.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {config.tags.map((tag, tagIndex) => (
                            <span
                              key={tagIndex}
                              className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 ml-4">
                      <Button
                        onClick={() => setSelectedConfig(config)}
                        variant="outline"
                        size="sm"
                      >
                        View Details
                      </Button>
                      
                      {status !== 'current' && (
                        <Button
                          onClick={() => handleRollback(config)}
                          variant="primary"
                          size="sm"
                        >
                          Rollback
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Configuration Summary */}
                  {config.configuration && (
                    <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Configuration Summary</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                        {config.configuration.automation && (
                          <div>
                            <span className="text-gray-500">Automation:</span>
                            <div className="font-medium">
                              {config.configuration.automation.enabled ? 'Enabled' : 'Disabled'} 
                              {config.configuration.automation.mode && ` (${config.configuration.automation.mode})`}
                            </div>
                          </div>
                        )}
                        
                        {config.configuration.contentGeneration && (
                          <div>
                            <span className="text-gray-500">AI Provider:</span>
                            <div className="font-medium">
                              {config.configuration.contentGeneration.aiProvider || 'Not specified'}
                            </div>
                          </div>
                        )}
                        
                        {config.configuration.scheduling && (
                          <div>
                            <span className="text-gray-500">Scheduling:</span>
                            <div className="font-medium">
                              {config.configuration.scheduling.strategy || 'Not specified'}
                            </div>
                          </div>
                        )}
                        
                        {config.configuration.automation?.safetyChecks && (
                          <div>
                            <span className="text-gray-500">Safety Checks:</span>
                            <div className="font-medium">
                              {config.configuration.automation.safetyChecks.enabled ? 'Enabled' : 'Disabled'}
                            </div>
                          </div>
                        )}
                        
                        {config.configuration.seo && (
                          <div>
                            <span className="text-gray-500">SEO:</span>
                            <div className="font-medium">
                              {config.configuration.seo.enabled ? 'Enabled' : 'Disabled'}
                            </div>
                          </div>
                        )}
                        
                        {config.configuration.monitoring && (
                          <div>
                            <span className="text-gray-500">Monitoring:</span>
                            <div className="font-medium">
                              {config.configuration.monitoring.performanceTracking ? 'Active' : 'Inactive'}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Configuration Details Modal */}
      {selectedConfig && (
        <ConfigurationDetailsModal
          config={selectedConfig}
          onClose={() => setSelectedConfig(null)}
          onRollback={handleRollback}
        />
      )}

      {/* Rollback Confirmation Modal */}
      {showRollbackModal && selectedVersion && (
        <RollbackConfirmationModal
          config={selectedVersion}
          onClose={() => {
            setShowRollbackModal(false);
            setSelectedVersion(null);
          }}
          onConfirm={confirmRollback}
        />
      )}
    </div>
  );
};

// Configuration Details Modal
const ConfigurationDetailsModal = ({ config, onClose, onRollback }) => {
  const createdAt = config.created_at || config.createdAt;
  const profileName = config.profile_name || config.profileId?.name;
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'configuration', label: 'Full Configuration' },
    { id: 'metadata', label: 'Metadata' }
  ];

  const formatJsonSection = (obj, title) => {
    if (!obj) return null;
    
    return (
      <div className="mb-6">
        <h4 className="text-md font-medium text-gray-900 mb-3">{title}</h4>
        <pre className="bg-gray-50 p-4 rounded-md overflow-x-auto text-sm">
          {JSON.stringify(obj, null, 2)}
        </pre>
      </div>
    );
  };

  return (
    <Modal onClose={onClose} title={`Configuration Version ${config.version}`} size="xl">
      <div className="space-y-6">
        {/* Header Info */}
        <div className="border-b border-gray-200 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <h3 className="text-lg font-medium text-gray-900">
                  Version {config.version}
                </h3>
                {profileName && (
                  <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm font-medium">
                    Profile: {profileName}
                  </span>
                )}
              </div>
              
              <div className="flex items-center space-x-6 text-sm text-gray-500">
                <span>Created by: <span className="font-medium">{config.created_by || config.createdBy}</span></span>
                <span>Date: <span className="font-medium">{new Date(createdAt).toLocaleString()}</span></span>
              </div>
            </div>
            
            <Button
              onClick={() => onRollback(config)}
              variant="primary"
              size="sm"
            >
              Rollback to This Version
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="max-h-96 overflow-y-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {config.description && (
                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-2">Description</h4>
                  <p className="text-gray-600">{config.description}</p>
                </div>
              )}

              {config.tags && config.tags.length > 0 && (
                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-2">Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {config.tags.map((tag, index) => (
                      <span key={index} className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {config.configuration?.automation && formatJsonSection(config.configuration.automation, 'Automation Settings')}
                {config.configuration?.contentGeneration && formatJsonSection(config.configuration.contentGeneration, 'Content Generation')}
                {config.configuration?.scheduling && formatJsonSection(config.configuration.scheduling, 'Scheduling')}
                {config.configuration?.seo && formatJsonSection(config.configuration.seo, 'SEO Settings')}
              </div>
            </div>
          )}

          {activeTab === 'configuration' && (
            <div>
              <h4 className="text-md font-medium text-gray-900 mb-3">Full Configuration</h4>
              <pre className="bg-gray-50 p-4 rounded-md overflow-x-auto text-sm">
                {JSON.stringify(config.configuration, null, 2)}
              </pre>
            </div>
          )}

          {activeTab === 'metadata' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-2">Basic Information</h4>
                  <dl className="space-y-2 text-sm">
                    <div>
                      <dt className="text-gray-500">Version:</dt>
                      <dd className="font-medium">{config.version}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Environment:</dt>
                      <dd className="font-medium">{config.environment}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Created By:</dt>
                      <dd className="font-medium">{config.created_by || config.createdBy}</dd>
                    </div>
                    <div>
                      <dt className="text-gray-500">Created At:</dt>
                      <dd className="font-medium">{new Date(createdAt).toLocaleString()}</dd>
                    </div>
                  </dl>
                </div>

                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-2">Technical Details</h4>
                  <dl className="space-y-2 text-sm">
                    {config.checksum && (
                      <div>
                        <dt className="text-gray-500">Checksum:</dt>
                        <dd className="font-mono text-xs">{config.checksum}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-gray-500">Active:</dt>
                      <dd className="font-medium">{config.active ? 'Yes' : 'No'}</dd>
                    </div>
                    {config.deactivated_at && (
                      <div>
                        <dt className="text-gray-500">Deactivated At:</dt>
                        <dd className="font-medium">{new Date(config.deactivated_at).toLocaleString()}</dd>
                      </div>
                    )}
                    <div>
                      <dt className="text-gray-500">Source:</dt>
                      <dd className="font-medium">{config.source || 'manual'}</dd>
                    </div>
                  </dl>
                </div>
              </div>

              {config.metadata && (
                <div>
                  <h4 className="text-md font-medium text-gray-900 mb-2">Additional Metadata</h4>
                  <pre className="bg-gray-50 p-4 rounded-md overflow-x-auto text-sm">
                    {JSON.stringify(config.metadata, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 border-t border-gray-200 pt-4">
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
          <Button
            onClick={() => onRollback(config)}
            variant="primary"
          >
            Rollback to This Version
          </Button>
        </div>
      </div>
    </Modal>
  );
};

// Rollback Confirmation Modal
const RollbackConfirmationModal = ({ config, onClose, onConfirm }) => {
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    try {
      setLoading(true);
      await onConfirm();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Confirm Rollback" size="md">
      <div className="space-y-6">
        <div className="flex items-start space-x-3">
          <div className="flex-shrink-0">
            <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Rollback to Version {config.version}?
            </h3>
            <div className="text-gray-600 space-y-2">
              <p>
                This will create a new configuration version using the settings from Version {config.version}.
              </p>
              <p>
                Created by <strong>{config.created_by || config.createdBy}</strong> on{' '}
                <strong>{new Date(config.created_at || config.createdAt).toLocaleString()}</strong>
              </p>
              <p className="text-sm text-yellow-700 bg-yellow-50 p-3 rounded-lg">
                <strong>Note:</strong> This action will not delete any existing configurations. 
                It will create a new version that you can rollback from if needed.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3">
          <Button onClick={onClose} variant="outline" disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleConfirm} variant="primary" disabled={loading}>
            {loading ? 'Rolling back...' : 'Confirm Rollback'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfigHistory;