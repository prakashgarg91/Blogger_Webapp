import React, { useState, useEffect } from 'react';
import { Tabs, TabList, TabTrigger, TabContent } from './ui/Tabs';
import { Button } from './ui/Button';
import { LoadingState } from './ui/LoadingState';
import { Toast, useToast } from './ui/Toast';
import { Modal, ModalHeader, ModalBody, ModalFooter } from './ui/Modal';
import AutomationConfigManager from './AutomationConfigManager';

const AutomationDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [systemStatus, setSystemStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [automationRunning, setAutomationRunning] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    loadSystemStatus();
    const interval = setInterval(loadSystemStatus, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadSystemStatus = async () => {
    try {
      // Load various system statuses
      const [healthStatus, orchestrationStatus, schedulingStatus, seoStatus] = await Promise.all([
        fetch('/api/health').then(res => res.json()),
        fetch('/api/automation-config/system/status').then(res => res.json()),
        fetch('/api/intelligent-scheduling/status').then(res => res.json()),
        fetch('/api/seo/status').then(res => res.json()).catch(() => ({ status: 'unknown' }))
      ]);

      setSystemStatus({
        health: healthStatus,
        orchestration: orchestrationStatus,
        scheduling: schedulingStatus,
        seo: seoStatus,
        overall: determineOverallStatus([healthStatus, orchestrationStatus, schedulingStatus])
      });

      setLastUpdate(new Date().toISOString());
    } catch (error) {
      console.error('Failed to load system status:', error);
      addToast('Failed to load system status', 'error');
    } finally {
      setLoading(false);
    }
  };

  const determineOverallStatus = (statuses) => {
    const healthStatuses = statuses.map(s => s.overall || s.status || 'unknown');
    
    if (healthStatuses.includes('unhealthy') || healthStatuses.includes('error')) {
      return 'unhealthy';
    }
    if (healthStatuses.includes('degraded') || healthStatuses.includes('warning')) {
      return 'degraded';
    }
    if (healthStatuses.every(s => s === 'healthy' || s === 'running')) {
      return 'healthy';
    }
    return 'unknown';
  };

  const startFullAutomation = async () => {
    try {
      setAutomationRunning(true);
      const response = await fetch('/api/auto-blog/run-now', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          useOrchestration: true,
          useIntelligentScheduling: true,
          enableSEOMonitoring: true,
          enableSelfLearning: true
        })
      });

      const result = await response.json();
      if (result.success) {
        addToast('Full automation pipeline started successfully!', 'success');
      } else {
        throw new Error(result.message || 'Failed to start automation');
      }
    } catch (error) {
      console.error('Failed to start automation:', error);
      addToast('Failed to start automation: ' + error.message, 'error');
    } finally {
      setAutomationRunning(false);
    }
  };

  const generateContentNow = async () => {
    try {
      const response = await fetch('/api/automation-config/system/generate-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          topic: 'trending technology topics',
          useAIOrchestration: true,
          optimizeForSEO: true
        })
      });

      const result = await response.json();
      if (result.success) {
        addToast('Content generated successfully!', 'success');
        loadSystemStatus(); // Refresh status
      } else {
        throw new Error(result.message || 'Failed to generate content');
      }
    } catch (error) {
      console.error('Failed to generate content:', error);
      addToast('Failed to generate content: ' + error.message, 'error');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': case 'running': return 'text-green-600 bg-green-100';
      case 'degraded': case 'warning': return 'text-yellow-600 bg-yellow-100';
      case 'unhealthy': case 'error': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'healthy': case 'running': return '✅';
      case 'degraded': case 'warning': return '⚠️';
      case 'unhealthy': case 'error': return '❌';
      default: return '❔';
    }
  };

  if (loading) {
    return <LoadingState message="Loading automation dashboard..." />;
  }

  return (
    <div className="automation-dashboard p-6 bg-white min-h-screen">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          🤖 Fully Automated Blogging System
        </h1>
        <p className="text-gray-600">
          Complete AI-powered automation with intelligent scheduling, SEO optimization, and self-learning capabilities.
        </p>
        {lastUpdate && (
          <p className="text-sm text-gray-500 mt-2">
            Last updated: {new Date(lastUpdate).toLocaleString()}
          </p>
        )}
      </div>

      {/* System Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className={`p-4 rounded-lg border-2 ${getStatusColor(systemStatus?.overall)}`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Overall System</h3>
              <p className="text-sm capitalize">{systemStatus?.overall || 'Unknown'}</p>
            </div>
            <span className="text-2xl">{getStatusIcon(systemStatus?.overall)}</span>
          </div>
        </div>

        <div className={`p-4 rounded-lg border-2 ${getStatusColor(systemStatus?.health?.overall)}`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Health Status</h3>
              <p className="text-sm capitalize">{systemStatus?.health?.overall || 'Unknown'}</p>
            </div>
            <span className="text-2xl">{getStatusIcon(systemStatus?.health?.overall)}</span>
          </div>
        </div>

        <div className={`p-4 rounded-lg border-2 ${getStatusColor(systemStatus?.orchestration?.status)}`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">AI Orchestration</h3>
              <p className="text-sm">{systemStatus?.orchestration?.availableProviders || 0} Providers</p>
            </div>
            <span className="text-2xl">🎭</span>
          </div>
        </div>

        <div className={`p-4 rounded-lg border-2 ${getStatusColor(systemStatus?.scheduling?.status)}`}>
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">Intelligent Scheduling</h3>
              <p className="text-sm">
                {systemStatus?.scheduling?.totalProviders || 0} ML Models
              </p>
            </div>
            <span className="text-2xl">📅</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gray-50 p-6 rounded-lg mb-8">
        <h2 className="text-xl font-bold mb-4">🚀 Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button
            onClick={startFullAutomation}
            disabled={automationRunning}
            className="bg-blue-600 hover:bg-blue-700 text-white h-16"
          >
            {automationRunning ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Running Automation...
              </>
            ) : (
              <>
                ▶️ Start Full Automation
              </>
            )}
          </Button>

          <Button
            onClick={generateContentNow}
            variant="outline"
            className="h-16 border-green-300 text-green-700 hover:bg-green-50"
          >
            ✨ Generate Content Now
          </Button>

          <Button
            onClick={loadSystemStatus}
            variant="outline"
            className="h-16 border-purple-300 text-purple-700 hover:bg-purple-50"
          >
            🔄 Refresh Status
          </Button>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabList className="mb-6 bg-gray-100 p-1 rounded-lg">
          <TabTrigger value="overview" className="flex-1">
            📊 System Overview
          </TabTrigger>
          <TabTrigger value="content" className="flex-1">
            📝 Content Pipeline
          </TabTrigger>
          <TabTrigger value="scheduling" className="flex-1">
            ⏰ Smart Scheduling
          </TabTrigger>
          <TabTrigger value="seo" className="flex-1">
            🔍 SEO Monitoring
          </TabTrigger>
          <TabTrigger value="learning" className="flex-1">
            🧠 Self-Learning
          </TabTrigger>
          <TabTrigger value="config" className="flex-1">
            ⚙️ Configuration
          </TabTrigger>
        </TabList>

        <TabContent value="overview">
          <SystemOverview systemStatus={systemStatus} />
        </TabContent>

        <TabContent value="content">
          <ContentPipeline />
        </TabContent>

        <TabContent value="scheduling">
          <SmartScheduling />
        </TabContent>

        <TabContent value="seo">
          <SEOMonitoring />
        </TabContent>

        <TabContent value="learning">
          <SelfLearning />
        </TabContent>

        <TabContent value="config">
          <AutomationConfigManager />
        </TabContent>
      </Tabs>
    </div>
  );
};

// System Overview Component
const SystemOverview = ({ systemStatus }) => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Database Status */}
        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">💾 Database Status</h3>
          <div className="space-y-3">
            {systemStatus?.health?.database && (
              <div className="flex justify-between items-center">
                <span>Connection Status</span>
                <span className={`px-2 py-1 rounded text-sm ${
                  systemStatus.health.database.status === 'healthy' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {systemStatus.health.database.status}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* AI Providers Status */}
        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">🤖 AI Providers</h3>
          <div className="space-y-3">
            {systemStatus?.orchestration?.providers?.map((provider, index) => (
              <div key={index} className="flex justify-between items-center">
                <span className="capitalize">{provider}</span>
                <span className="px-2 py-1 rounded text-sm bg-green-100 text-green-800">
                  Available
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white border rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">📈 Performance Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-blue-50 rounded">
            <div className="text-2xl font-bold text-blue-600">
              {systemStatus?.orchestration?.totalProviders || 0}
            </div>
            <div className="text-sm text-gray-600">AI Providers Active</div>
          </div>
          
          <div className="text-center p-4 bg-green-50 rounded">
            <div className="text-2xl font-bold text-green-600">
              {systemStatus?.scheduling?.totalProviders || 0}
            </div>
            <div className="text-sm text-gray-600">ML Models Ready</div>
          </div>
          
          <div className="text-center p-4 bg-purple-50 rounded">
            <div className="text-2xl font-bold text-purple-600">
              {systemStatus?.health?.server?.uptime ? 
                Math.floor(systemStatus.health.server.uptime / 3600) : 0}h
            </div>
            <div className="text-sm text-gray-600">System Uptime</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Placeholder components for other tabs
const ContentPipeline = () => (
  <div className="bg-white border rounded-lg p-6">
    <h3 className="text-lg font-semibold mb-4">📝 AI Content Generation Pipeline</h3>
    <p className="text-gray-600">
      Multi-LLM content generation with research, writing, SEO optimization, and quality review phases.
    </p>
    <div className="mt-4 space-y-2">
      <div className="flex items-center p-3 bg-blue-50 rounded">
        <span className="mr-3">🔍</span>
        <span>Research Phase: Perplexity AI for current information</span>
      </div>
      <div className="flex items-center p-3 bg-green-50 rounded">
        <span className="mr-3">✍️</span>
        <span>Content Generation: Gemini/Claude/GPT for writing</span>
      </div>
      <div className="flex items-center p-3 bg-yellow-50 rounded">
        <span className="mr-3">🎯</span>
        <span>SEO Optimization: Gemini Flash for keywords</span>
      </div>
      <div className="flex items-center p-3 bg-purple-50 rounded">
        <span className="mr-3">✅</span>
        <span>Quality Review: Claude Opus for final polish</span>
      </div>
    </div>
  </div>
);

const SmartScheduling = () => (
  <div className="bg-white border rounded-lg p-6">
    <h3 className="text-lg font-semibold mb-4">⏰ Intelligent Scheduling System</h3>
    <p className="text-gray-600">
      ML-powered scheduling optimization based on audience engagement patterns and trending topics.
    </p>
  </div>
);

const SEOMonitoring = () => (
  <div className="bg-white border rounded-lg p-6">
    <h3 className="text-lg font-semibold mb-4">🔍 SEO & Trend Monitoring</h3>
    <p className="text-gray-600">
      Real-time monitoring of Google Trends, keyword performance, and SEO optimization recommendations.
    </p>
  </div>
);

const SelfLearning = () => (
  <div className="bg-white border rounded-lg p-6">
    <h3 className="text-lg font-semibold mb-4">🧠 Self-Learning System</h3>
    <p className="text-gray-600">
      Continuous improvement through performance analysis, A/B testing, and automated optimization.
    </p>
  </div>
);

export default AutomationDashboard;