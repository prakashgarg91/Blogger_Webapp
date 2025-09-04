import React, { useState, useEffect } from 'react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Select } from './ui/Select';
import { Checkbox } from './ui/Checkbox';
import { Textarea } from './ui/Textarea';
import { Tabs } from './ui/Tabs';
import { LoadingState } from './ui/LoadingState';

const ConfigurationEditor = ({ 
  configuration, 
  environment, 
  onSave, 
  onValidate, 
  loading 
}) => {
  const [config, setConfig] = useState({});
  const [validationResult, setValidationResult] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [activeSection, setActiveSection] = useState('automation');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (configuration) {
      setConfig(configuration);
      setHasChanges(false);
    }
  }, [configuration]);

  const handleConfigChange = (section, key, value) => {
    const newConfig = {
      ...config,
      [section]: {
        ...config[section],
        [key]: value
      }
    };
    setConfig(newConfig);
    setHasChanges(true);
    setValidationResult(null); // Clear previous validation
  };

  const handleNestedConfigChange = (section, parentKey, key, value) => {
    const newConfig = {
      ...config,
      [section]: {
        ...config[section],
        [parentKey]: {
          ...config[section]?.[parentKey],
          [key]: value
        }
      }
    };
    setConfig(newConfig);
    setHasChanges(true);
    setValidationResult(null);
  };

  const handleArrayConfigChange = (section, key, index, field, value) => {
    const newConfig = { ...config };
    if (!newConfig[section]) newConfig[section] = {};
    if (!newConfig[section][key]) newConfig[section][key] = [];
    
    const newArray = [...newConfig[section][key]];
    if (!newArray[index]) newArray[index] = {};
    newArray[index][field] = value;
    
    newConfig[section][key] = newArray;
    setConfig(newConfig);
    setHasChanges(true);
  };

  const validateConfig = async () => {
    if (onValidate) {
      const result = await onValidate(config);
      setValidationResult(result);
      return result;
    }
    return { valid: true, errors: [], warnings: [] };
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      const validation = await validateConfig();
      if (!validation.valid) {
        alert(`Configuration validation failed:\n${validation.errors.join('\n')}`);
        return;
      }

      await onSave(config);
      setHasChanges(false);
    } catch (error) {
      console.error('Save error:', error);
    } finally {
      setSaving(false);
    }
  };

  const sections = [
    { id: 'automation', label: 'Automation', icon: '⚙️' },
    { id: 'contentGeneration', label: 'Content Generation', icon: '✍️' },
    { id: 'scheduling', label: 'Scheduling', icon: '📅' },
    { id: 'seo', label: 'SEO', icon: '🎯' },
    { id: 'monitoring', label: 'Monitoring', icon: '📊' },
    { id: 'integrations', label: 'Integrations', icon: '🔗' }
  ];

  if (loading && !config.automation) {
    return <LoadingState message="Loading configuration..." />;
  }

  if (!config.automation) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-500 text-lg mb-4">No configuration found</div>
        <Button onClick={() => window.location.reload()} variant="primary">
          Refresh
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Configuration Editor
          </h2>
          <p className="text-gray-600 mt-1">
            Environment: <span className="font-medium">{environment}</span>
          </p>
        </div>

        <div className="flex items-center space-x-4">
          <Button
            onClick={validateConfig}
            variant="outline"
            size="sm"
          >
            Validate
          </Button>
          
          <Button
            onClick={saveConfig}
            variant="primary"
            disabled={!hasChanges || saving}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Validation Results */}
      {validationResult && (
        <div className={`p-4 rounded-lg ${
          validationResult.valid 
            ? 'bg-green-50 border border-green-200' 
            : 'bg-red-50 border border-red-200'
        }`}>
          <div className="flex items-start">
            <div className={`flex-shrink-0 ${
              validationResult.valid ? 'text-green-500' : 'text-red-500'
            }`}>
              {validationResult.valid ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <div className="ml-3 flex-1">
              <h3 className={`text-sm font-medium ${
                validationResult.valid ? 'text-green-800' : 'text-red-800'
              }`}>
                {validationResult.valid ? 'Configuration Valid' : 'Configuration Invalid'}
              </h3>
              
              {validationResult.errors?.length > 0 && (
                <div className="mt-2">
                  <ul className="text-sm text-red-700 list-disc list-inside">
                    {validationResult.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {validationResult.warnings?.length > 0 && (
                <div className="mt-2">
                  <h4 className="text-sm font-medium text-yellow-800">Warnings:</h4>
                  <ul className="text-sm text-yellow-700 list-disc list-inside">
                    {validationResult.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Configuration Editor */}
      <div className="border border-gray-200 rounded-lg">
        <Tabs
          tabs={sections.map(section => ({
            id: section.id,
            label: section.label,
            icon: <span>{section.icon}</span>
          }))}
          activeTab={activeSection}
          onChange={setActiveSection}
          variant="pills"
          className="border-b border-gray-200"
        />

        <div className="p-6">
          {activeSection === 'automation' && (
            <AutomationSection 
              config={config.automation || {}}
              onChange={(key, value) => handleConfigChange('automation', key, value)}
              onNestedChange={(parentKey, key, value) => handleNestedConfigChange('automation', parentKey, key, value)}
            />
          )}

          {activeSection === 'contentGeneration' && (
            <ContentGenerationSection 
              config={config.contentGeneration || {}}
              onChange={(key, value) => handleConfigChange('contentGeneration', key, value)}
              onNestedChange={(parentKey, key, value) => handleNestedConfigChange('contentGeneration', parentKey, key, value)}
            />
          )}

          {activeSection === 'scheduling' && (
            <SchedulingSection 
              config={config.scheduling || {}}
              onChange={(key, value) => handleConfigChange('scheduling', key, value)}
              onNestedChange={(parentKey, key, value) => handleNestedConfigChange('scheduling', parentKey, key, value)}
              onArrayChange={(key, index, field, value) => handleArrayConfigChange('scheduling', key, index, field, value)}
            />
          )}

          {activeSection === 'seo' && (
            <SeoSection 
              config={config.seo || {}}
              onChange={(key, value) => handleConfigChange('seo', key, value)}
              onNestedChange={(parentKey, key, value) => handleNestedConfigChange('seo', parentKey, key, value)}
            />
          )}

          {activeSection === 'monitoring' && (
            <MonitoringSection 
              config={config.monitoring || {}}
              onChange={(key, value) => handleConfigChange('monitoring', key, value)}
              onNestedChange={(parentKey, key, value) => handleNestedConfigChange('monitoring', parentKey, key, value)}
            />
          )}

          {activeSection === 'integrations' && (
            <IntegrationsSection 
              config={config.integrations || {}}
              onChange={(key, value) => handleConfigChange('integrations', key, value)}
              onNestedChange={(parentKey, key, value) => handleNestedConfigChange('integrations', parentKey, key, value)}
            />
          )}
        </div>
      </div>
    </div>
  );
};

// Automation Section Component
const AutomationSection = ({ config, onChange, onNestedChange }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <Checkbox
          id="automation-enabled"
          label="Enable Automation"
          checked={config.enabled || false}
          onChange={(checked) => onChange('enabled', checked)}
        />
      </div>

      <div>
        <Select
          label="Automation Mode"
          value={config.mode || 'scheduled'}
          onChange={(value) => onChange('mode', value)}
          options={[
            { value: 'scheduled', label: 'Scheduled' },
            { value: 'continuous', label: 'Continuous' },
            { value: 'on-demand', label: 'On Demand' }
          ]}
        />
      </div>
    </div>

    {config.safetyChecks && (
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Safety Checks</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Checkbox
              id="safety-enabled"
              label="Enable Safety Checks"
              checked={config.safetyChecks.enabled || false}
              onChange={(checked) => onNestedChange('safetyChecks', 'enabled', checked)}
            />
          </div>

          <div>
            <Input
              type="number"
              label="Max Posts Per Hour"
              value={config.safetyChecks.maxPostsPerHour || 2}
              onChange={(value) => onNestedChange('safetyChecks', 'maxPostsPerHour', parseInt(value))}
              min="1"
              max="24"
            />
          </div>

          <div>
            <Input
              type="number"
              label="Max Posts Per Day"
              value={config.safetyChecks.maxPostsPerDay || 12}
              onChange={(value) => onNestedChange('safetyChecks', 'maxPostsPerDay', parseInt(value))}
              min="1"
              max="100"
            />
          </div>

          <div>
            <Input
              type="number"
              label="Duplicate Content Threshold"
              value={config.safetyChecks.duplicateContentThreshold || 0.85}
              onChange={(value) => onNestedChange('safetyChecks', 'duplicateContentThreshold', parseFloat(value))}
              min="0"
              max="1"
              step="0.05"
            />
          </div>
        </div>
      </div>
    )}
  </div>
);

// Content Generation Section Component
const ContentGenerationSection = ({ config, onChange, onNestedChange }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <Select
          label="AI Provider"
          value={config.aiProvider || 'gemini'}
          onChange={(value) => onChange('aiProvider', value)}
          options={[
            { value: 'gemini', label: 'Google Gemini' },
            { value: 'perplexity', label: 'Perplexity' },
            { value: 'mixed', label: 'Mixed (Rotating)' }
          ]}
        />
      </div>

      <div>
        <Select
          label="Fallback Provider"
          value={config.fallbackProvider || 'perplexity'}
          onChange={(value) => onChange('fallbackProvider', value)}
          options={[
            { value: 'gemini', label: 'Google Gemini' },
            { value: 'perplexity', label: 'Perplexity' }
          ]}
        />
      </div>

      <div>
        <Input
          type="number"
          label="Quality Threshold"
          value={config.qualityThreshold || 0.8}
          onChange={(value) => onChange('qualityThreshold', parseFloat(value))}
          min="0"
          max="1"
          step="0.1"
        />
      </div>

      <div>
        <Input
          type="number"
          label="Creativity Level"
          value={config.creativity || 0.7}
          onChange={(value) => onChange('creativity', parseFloat(value))}
          min="0"
          max="1"
          step="0.1"
        />
      </div>
    </div>

    {config.lengthRange && (
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Content Length</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Input
              type="number"
              label="Minimum Words"
              value={config.lengthRange.min || 800}
              onChange={(value) => onNestedChange('lengthRange', 'min', parseInt(value))}
              min="100"
            />
          </div>

          <div>
            <Input
              type="number"
              label="Maximum Words"
              value={config.lengthRange.max || 2500}
              onChange={(value) => onNestedChange('lengthRange', 'max', parseInt(value))}
              min="100"
            />
          </div>
        </div>
      </div>
    )}

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <Checkbox
          id="include-images"
          label="Include Images"
          checked={config.includeImages || false}
          onChange={(checked) => onChange('includeImages', checked)}
        />
      </div>

      <div>
        <Checkbox
          id="seo-optimized"
          label="SEO Optimized"
          checked={config.seoOptimized || false}
          onChange={(checked) => onChange('seoOptimized', checked)}
        />
      </div>
    </div>
  </div>
);

// Scheduling Section Component
const SchedulingSection = ({ config, onChange, onNestedChange, onArrayChange }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <Select
          label="Scheduling Strategy"
          value={config.strategy || 'intelligent'}
          onChange={(value) => onChange('strategy', value)}
          options={[
            { value: 'intelligent', label: 'Intelligent' },
            { value: 'fixed', label: 'Fixed Schedule' },
            { value: 'random', label: 'Random' }
          ]}
        />
      </div>

      <div>
        <Input
          label="Time Zone"
          value={config.timeZone || 'America/New_York'}
          onChange={(value) => onChange('timeZone', value)}
          placeholder="e.g., America/New_York"
        />
      </div>

      <div>
        <Input
          type="number"
          label="Batch Size"
          value={config.batchSize || 5}
          onChange={(value) => onChange('batchSize', parseInt(value))}
          min="1"
          max="20"
        />
      </div>

      <div>
        <Input
          label="Advance Scheduling"
          value={config.advanceScheduling || '7d'}
          onChange={(value) => onChange('advanceScheduling', value)}
          placeholder="e.g., 7d, 24h"
        />
      </div>
    </div>

    {config.optimalTimes && (
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Optimal Posting Times</h3>
        
        <div className="space-y-3">
          {config.optimalTimes.map((timeSlot, index) => (
            <div key={index} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Select
                  label="Day"
                  value={timeSlot.day}
                  onChange={(value) => onArrayChange('optimalTimes', index, 'day', value)}
                  options={[
                    { value: 'monday', label: 'Monday' },
                    { value: 'tuesday', label: 'Tuesday' },
                    { value: 'wednesday', label: 'Wednesday' },
                    { value: 'thursday', label: 'Thursday' },
                    { value: 'friday', label: 'Friday' },
                    { value: 'saturday', label: 'Saturday' },
                    { value: 'sunday', label: 'Sunday' }
                  ]}
                />
              </div>
              
              <div>
                <Input
                  label="Hours (comma-separated)"
                  value={timeSlot.hours?.join(', ') || ''}
                  onChange={(value) => {
                    const hours = value.split(',').map(h => parseInt(h.trim())).filter(h => !isNaN(h));
                    onArrayChange('optimalTimes', index, 'hours', hours);
                  }}
                  placeholder="e.g., 9, 14, 18"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
);

// SEO Section Component
const SeoSection = ({ config, onChange, onNestedChange }) => (
  <div className="space-y-6">
    <div>
      <Checkbox
        id="seo-enabled"
        label="Enable SEO Optimization"
        checked={config.enabled || false}
        onChange={(checked) => onChange('enabled', checked)}
      />
    </div>

    {config.keywordDensity && (
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Keyword Density</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Input
              type="number"
              label="Minimum Density"
              value={config.keywordDensity.min || 0.01}
              onChange={(value) => onNestedChange('keywordDensity', 'min', parseFloat(value))}
              min="0"
              max="1"
              step="0.001"
            />
          </div>

          <div>
            <Input
              type="number"
              label="Maximum Density"
              value={config.keywordDensity.max || 0.03}
              onChange={(value) => onNestedChange('keywordDensity', 'max', parseFloat(value))}
              min="0"
              max="1"
              step="0.001"
            />
          </div>
        </div>
      </div>
    )}

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <Checkbox
          id="meta-optimization"
          label="Meta Tag Optimization"
          checked={config.metaOptimization || false}
          onChange={(checked) => onChange('metaOptimization', checked)}
        />
      </div>

      <div>
        <Checkbox
          id="internal-linking"
          label="Internal Linking"
          checked={config.internalLinking || false}
          onChange={(checked) => onChange('internalLinking', checked)}
        />
      </div>

      <div>
        <Checkbox
          id="image-alt"
          label="Image Alt Tags"
          checked={config.imageAlt || false}
          onChange={(checked) => onChange('imageAlt', checked)}
        />
      </div>

      <div>
        <Checkbox
          id="structured-data"
          label="Structured Data"
          checked={config.structuredData || false}
          onChange={(checked) => onChange('structuredData', checked)}
        />
      </div>
    </div>
  </div>
);

// Monitoring Section Component
const MonitoringSection = ({ config, onChange, onNestedChange }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <Checkbox
          id="performance-tracking"
          label="Performance Tracking"
          checked={config.performanceTracking || false}
          onChange={(checked) => onChange('performanceTracking', checked)}
        />
      </div>

      <div>
        <Checkbox
          id="error-reporting"
          label="Error Reporting"
          checked={config.errorReporting || false}
          onChange={(checked) => onChange('errorReporting', checked)}
        />
      </div>
    </div>

    {config.alertThresholds && (
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Alert Thresholds</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Input
              type="number"
              label="Failure Rate"
              value={config.alertThresholds.failureRate || 0.1}
              onChange={(value) => onNestedChange('alertThresholds', 'failureRate', parseFloat(value))}
              min="0"
              max="1"
              step="0.01"
            />
          </div>

          <div>
            <Input
              type="number"
              label="Avg Response Time (ms)"
              value={config.alertThresholds.avgResponseTime || 5000}
              onChange={(value) => onNestedChange('alertThresholds', 'avgResponseTime', parseInt(value))}
              min="100"
            />
          </div>

          <div>
            <Input
              type="number"
              label="Queue Backlog"
              value={config.alertThresholds.queueBacklog || 50}
              onChange={(value) => onNestedChange('alertThresholds', 'queueBacklog', parseInt(value))}
              min="1"
            />
          </div>
        </div>
      </div>
    )}
  </div>
);

// Integrations Section Component
const IntegrationsSection = ({ config, onChange, onNestedChange }) => (
  <div className="space-y-6">
    {config.blogger && (
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Blogger API</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Input
              type="number"
              label="Requests Per Second"
              value={config.blogger.rateLimiting?.requestsPerSecond || 2}
              onChange={(value) => onNestedChange('blogger.rateLimiting', 'requestsPerSecond', parseInt(value))}
              min="1"
              max="10"
            />
          </div>

          <div>
            <Input
              type="number"
              label="Burst Limit"
              value={config.blogger.rateLimiting?.burstLimit || 10}
              onChange={(value) => onNestedChange('blogger.rateLimiting', 'burstLimit', parseInt(value))}
              min="1"
              max="50"
            />
          </div>
        </div>
      </div>
    )}

    {config.ai && (
      <div className="border border-gray-200 rounded-lg p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">AI Configuration</h3>
        
        <div className="space-y-4">
          {config.ai.gemini && (
            <div>
              <h4 className="text-md font-medium text-gray-800 mb-2">Gemini</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  label="Model"
                  value={config.ai.gemini.model || 'gemini-pro'}
                  onChange={(value) => onNestedChange('ai.gemini', 'model', value)}
                />
                <Input
                  type="number"
                  label="Temperature"
                  value={config.ai.gemini.temperature || 0.7}
                  onChange={(value) => onNestedChange('ai.gemini', 'temperature', parseFloat(value))}
                  min="0"
                  max="1"
                  step="0.1"
                />
                <Input
                  type="number"
                  label="Max Tokens"
                  value={config.ai.gemini.maxTokens || 2048}
                  onChange={(value) => onNestedChange('ai.gemini', 'maxTokens', parseInt(value))}
                  min="100"
                />
              </div>
            </div>
          )}

          {config.ai.perplexity && (
            <div>
              <h4 className="text-md font-medium text-gray-800 mb-2">Perplexity</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input
                  label="Model"
                  value={config.ai.perplexity.model || 'llama-3.1-sonar-small-128k-online'}
                  onChange={(value) => onNestedChange('ai.perplexity', 'model', value)}
                />
                <Input
                  type="number"
                  label="Temperature"
                  value={config.ai.perplexity.temperature || 0.6}
                  onChange={(value) => onNestedChange('ai.perplexity', 'temperature', parseFloat(value))}
                  min="0"
                  max="1"
                  step="0.1"
                />
                <Input
                  type="number"
                  label="Max Tokens"
                  value={config.ai.perplexity.maxTokens || 1500}
                  onChange={(value) => onNestedChange('ai.perplexity', 'maxTokens', parseInt(value))}
                  min="100"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    )}
  </div>
);

export default ConfigurationEditor;