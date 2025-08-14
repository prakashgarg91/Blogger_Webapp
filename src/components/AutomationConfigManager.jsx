import React, { useState, useEffect } from 'react';
import { Tabs } from './ui/Tabs';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { Toast } from './ui/Toast';
import { LoadingState } from './ui/LoadingState';
import { EmptyState } from './ui/EmptyState';
import ConfigurationEditor from './ConfigurationEditor';
import ProfileManager from './ProfileManager';
import TemplateManager from './TemplateManager';
import ConfigHistory from './ConfigHistory';
import SystemStatus from './SystemStatus';

const AutomationConfigManager = () => {
  const [activeTab, setActiveTab] = useState('configuration');
  const [currentConfig, setCurrentConfig] = useState(null);
  const [environments, setEnvironments] = useState(['development', 'staging', 'production']);
  const [selectedEnvironment, setSelectedEnvironment] = useState('production');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [systemStatus, setSystemStatus] = useState(null);

  // Configuration state
  const [configHistory, setConfigHistory] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [templates, setTemplates] = useState([]);

  // Modals
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showRollbackModal, setShowRollbackModal] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, [selectedEnvironment]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadCurrentConfiguration(),
        loadConfigHistory(),
        loadSystemStatus(),
        loadProfiles(),
        loadTemplates()
      ]);
    } catch (error) {
      setError(`Failed to load initial data: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadCurrentConfiguration = async () => {
    try {
      const response = await fetch(`/api/automation-config/config/${selectedEnvironment}`, {
        headers: { 'x-user-id': 'current-user' }
      });
      
      if (response.ok) {
        const data = await response.json();
        setCurrentConfig(data.data);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to load configuration');
      }
    } catch (error) {
      console.error('Failed to load configuration:', error);
      throw error;
    }
  };

  const loadConfigHistory = async () => {
    try {
      const response = await fetch(`/api/automation-config/config/${selectedEnvironment}/history?limit=20`, {
        headers: { 'x-user-id': 'current-user' }
      });
      
      if (response.ok) {
        const data = await response.json();
        setConfigHistory(data.data || []);
      }
    } catch (error) {
      console.error('Failed to load configuration history:', error);
    }
  };

  const loadSystemStatus = async () => {
    try {
      const response = await fetch('/api/automation-config/system/status', {
        headers: { 'x-user-id': 'current-user' }
      });
      
      if (response.ok) {
        const data = await response.json();
        setSystemStatus(data.data);
      }
    } catch (error) {
      console.error('Failed to load system status:', error);
    }
  };

  const loadProfiles = async () => {
    try {
      const response = await fetch('/api/automation-config/profiles?limit=50', {
        headers: { 'x-user-id': 'current-user' }
      });
      
      if (response.ok) {
        const data = await response.json();
        setProfiles(data.data || []);
      }
    } catch (error) {
      console.error('Failed to load profiles:', error);
    }
  };

  const loadTemplates = async () => {
    try {
      const response = await fetch('/api/automation-config/templates?limit=50', {
        headers: { 'x-user-id': 'current-user' }
      });
      
      if (response.ok) {
        const data = await response.json();
        setTemplates(data.data || []);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  };

  const saveConfiguration = async (configuration, safetyCheck = true) => {
    try {
      setLoading(true);

      const response = await fetch(`/api/automation-config/config/${selectedEnvironment}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({
          updates: configuration,
          safetyCheck
        })
      });

      if (response.ok) {
        const data = await response.json();
        setCurrentConfig(prev => ({
          ...prev,
          configuration: data.data.configuration
        }));
        
        showToast('Configuration saved successfully', 'success');
        await loadConfigHistory(); // Reload history
        return data.data;
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save configuration');
      }
    } catch (error) {
      showToast(`Failed to save configuration: ${error.message}`, 'error');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const validateConfiguration = async (configuration) => {
    try {
      const response = await fetch('/api/automation-config/config/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({ configuration })
      });

      if (response.ok) {
        const data = await response.json();
        return data.data;
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Validation failed');
      }
    } catch (error) {
      console.error('Validation error:', error);
      return { valid: false, errors: [error.message], warnings: [] };
    }
  };

  const rollbackConfiguration = async (targetVersion) => {
    try {
      setLoading(true);

      const response = await fetch(`/api/automation-config/config/${selectedEnvironment}/rollback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({ targetVersion })
      });

      if (response.ok) {
        const data = await response.json();
        await loadCurrentConfiguration(); // Reload current config
        await loadConfigHistory(); // Reload history
        showToast(`Configuration rolled back to version ${targetVersion}`, 'success');
        setShowRollbackModal(false);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Rollback failed');
      }
    } catch (error) {
      showToast(`Rollback failed: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const exportConfiguration = async (includeHistory = false) => {
    try {
      const response = await fetch(
        `/api/automation-config/config/${selectedEnvironment}/export?includeHistory=${includeHistory}`,
        {
          headers: { 'x-user-id': 'current-user' }
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `${selectedEnvironment}-automation-config-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        showToast('Configuration exported successfully', 'success');
        setShowExportModal(false);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Export failed');
      }
    } catch (error) {
      showToast(`Export failed: ${error.message}`, 'error');
    }
  };

  const importConfiguration = async (importData, validateOnly = false) => {
    try {
      setLoading(true);

      const response = await fetch('/api/automation-config/config/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({ importData, validateOnly })
      });

      if (response.ok) {
        const data = await response.json();
        
        if (!validateOnly) {
          await loadCurrentConfiguration();
          await loadConfigHistory();
        }
        
        showToast(
          validateOnly ? 'Configuration validation complete' : 'Configuration imported successfully',
          'success'
        );
        setShowImportModal(false);
        return data.data;
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Import failed');
      }
    } catch (error) {
      showToast(`Import failed: ${error.message}`, 'error');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const applyProfile = async (profileId) => {
    try {
      setLoading(true);

      const response = await fetch(`/api/automation-config/profiles/${profileId}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({ environment: selectedEnvironment })
      });

      if (response.ok) {
        await loadCurrentConfiguration();
        await loadConfigHistory();
        showToast('Profile applied successfully', 'success');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to apply profile');
      }
    } catch (error) {
      showToast(`Failed to apply profile: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const generateFromTemplate = async (templateId, customizations = {}) => {
    try {
      setLoading(true);

      const response = await fetch(`/api/automation-config/templates/${templateId}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': 'current-user'
        },
        body: JSON.stringify({ customizations })
      });

      if (response.ok) {
        const data = await response.json();
        return data.data.configuration;
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate from template');
      }
    } catch (error) {
      showToast(`Failed to generate from template: ${error.message}`, 'error');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const tabs = [
    {
      id: 'configuration',
      label: 'Configuration',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    },
    {
      id: 'profiles',
      label: 'Profiles',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      )
    },
    {
      id: 'templates',
      label: 'Templates',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
        </svg>
      )
    },
    {
      id: 'history',
      label: 'History',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      id: 'system',
      label: 'System',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      )
    }
  ];

  if (loading && !currentConfig) {
    return <LoadingState message="Loading configuration management system..." />;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-6 text-center">
          <div className="w-12 h-12 mx-auto mb-4 text-red-500">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 18.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Configuration Error</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} variant="primary">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm mb-8">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Automation Configuration Manager
                </h1>
                <p className="text-gray-600 mt-1">
                  Manage automation settings, profiles, and templates across environments
                </p>
              </div>
              
              {/* Environment Selector */}
              <div className="flex items-center space-x-4">
                <label className="text-sm font-medium text-gray-700">Environment:</label>
                <select
                  value={selectedEnvironment}
                  onChange={(e) => setSelectedEnvironment(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {environments.map(env => (
                    <option key={env} value={env}>
                      {env.charAt(0).toUpperCase() + env.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="px-6 py-4">
            <div className="flex items-center space-x-4">
              <Button
                onClick={() => setShowImportModal(true)}
                variant="outline"
                size="sm"
              >
                Import Config
              </Button>
              <Button
                onClick={() => setShowExportModal(true)}
                variant="outline"
                size="sm"
              >
                Export Config
              </Button>
              <Button
                onClick={() => setShowRollbackModal(true)}
                variant="outline"
                size="sm"
                disabled={!configHistory.length}
              >
                Rollback
              </Button>
              <div className="flex-1" />
              {systemStatus?.database?.health?.status && (
                <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${
                  systemStatus.database.health.status === 'healthy' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  <div className={`w-2 h-2 rounded-full ${
                    systemStatus.database.health.status === 'healthy' 
                      ? 'bg-green-400' 
                      : 'bg-red-400'
                  }`} />
                  <span>
                    {systemStatus.database.health.database} {systemStatus.database.health.status}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-lg shadow-sm">
          <Tabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            className="border-b border-gray-200"
          />

          <div className="p-6">
            {activeTab === 'configuration' && (
              <ConfigurationEditor
                configuration={currentConfig?.configuration}
                environment={selectedEnvironment}
                onSave={saveConfiguration}
                onValidate={validateConfiguration}
                loading={loading}
              />
            )}

            {activeTab === 'profiles' && (
              <ProfileManager
                profiles={profiles}
                onApply={applyProfile}
                onRefresh={loadProfiles}
                loading={loading}
              />
            )}

            {activeTab === 'templates' && (
              <TemplateManager
                templates={templates}
                onGenerate={generateFromTemplate}
                onRefresh={loadTemplates}
                loading={loading}
              />
            )}

            {activeTab === 'history' && (
              <ConfigHistory
                history={configHistory}
                environment={selectedEnvironment}
                onRollback={rollbackConfiguration}
                onRefresh={loadConfigHistory}
                loading={loading}
              />
            )}

            {activeTab === 'system' && (
              <SystemStatus
                status={systemStatus}
                onRefresh={loadSystemStatus}
                loading={loading}
              />
            )}
          </div>
        </div>

        {/* Modals */}
        {showImportModal && (
          <ImportModal
            onClose={() => setShowImportModal(false)}
            onImport={importConfiguration}
          />
        )}

        {showExportModal && (
          <ExportModal
            onClose={() => setShowExportModal(false)}
            onExport={exportConfiguration}
            environment={selectedEnvironment}
          />
        )}

        {showRollbackModal && (
          <RollbackModal
            onClose={() => setShowRollbackModal(false)}
            onRollback={rollbackConfiguration}
            history={configHistory}
          />
        )}

        {/* Toast Notifications */}
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
          />
        )}
      </div>
    </div>
  );
};

// Import Modal Component
const ImportModal = ({ onClose, onImport }) => {
  const [importData, setImportData] = useState('');
  const [validateOnly, setValidateOnly] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleImport = async () => {
    try {
      setLoading(true);
      const data = JSON.parse(importData);
      await onImport(data, validateOnly);
      onClose();
    } catch (error) {
      alert(`Import error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Import Configuration">
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Configuration JSON
          </label>
          <textarea
            value={importData}
            onChange={(e) => setImportData(e.target.value)}
            className="w-full h-64 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Paste your configuration JSON here..."
          />
        </div>
        
        <div className="flex items-center">
          <input
            type="checkbox"
            id="validateOnly"
            checked={validateOnly}
            onChange={(e) => setValidateOnly(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="validateOnly" className="ml-2 text-sm text-gray-700">
            Validate only (don't apply changes)
          </label>
        </div>

        <div className="flex justify-end space-x-3">
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            variant="primary"
            disabled={!importData.trim() || loading}
          >
            {loading ? 'Processing...' : (validateOnly ? 'Validate' : 'Import')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

// Export Modal Component
const ExportModal = ({ onClose, onExport, environment }) => {
  const [includeHistory, setIncludeHistory] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    try {
      setLoading(true);
      await onExport(includeHistory);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Export Configuration">
      <div className="space-y-4">
        <p className="text-gray-600">
          Export the current configuration for <strong>{environment}</strong> environment.
        </p>
        
        <div className="flex items-center">
          <input
            type="checkbox"
            id="includeHistory"
            checked={includeHistory}
            onChange={(e) => setIncludeHistory(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <label htmlFor="includeHistory" className="ml-2 text-sm text-gray-700">
            Include configuration history
          </label>
        </div>

        <div className="flex justify-end space-x-3">
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button
            onClick={handleExport}
            variant="primary"
            disabled={loading}
          >
            {loading ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

// Rollback Modal Component
const RollbackModal = ({ onClose, onRollback, history }) => {
  const [selectedVersion, setSelectedVersion] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRollback = async () => {
    if (!selectedVersion) return;
    
    try {
      setLoading(true);
      await onRollback(parseInt(selectedVersion));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal onClose={onClose} title="Rollback Configuration">
      <div className="space-y-4">
        <p className="text-gray-600">
          Select a previous version to rollback to. This will create a new configuration version.
        </p>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Version
          </label>
          <select
            value={selectedVersion}
            onChange={(e) => setSelectedVersion(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select a version...</option>
            {history.slice(1).map((config) => (
              <option key={config.version} value={config.version}>
                Version {config.version} - {new Date(config.created_at || config.createdAt).toLocaleString()}
                {config.profile_name && ` (${config.profile_name})`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end space-x-3">
          <Button onClick={onClose} variant="outline">
            Cancel
          </Button>
          <Button
            onClick={handleRollback}
            variant="primary"
            disabled={!selectedVersion || loading}
          >
            {loading ? 'Rolling back...' : 'Rollback'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default AutomationConfigManager;