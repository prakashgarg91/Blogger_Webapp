import React, { useState, useEffect } from 'react';
import { Button } from './ui/Button';
import { LoadingState } from './ui/LoadingState';

const SystemStatus = ({ status, onRefresh, loading }) => {
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(false);

  useEffect(() => {
    if (status) {
      loadAuditLogs();
    }
  }, [status]);

  useEffect(() => {
    let interval;
    if (autoRefresh) {
      interval = setInterval(() => {
        onRefresh();
        loadAuditLogs();
      }, 30000); // Refresh every 30 seconds
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh, onRefresh]);

  const loadAuditLogs = async () => {
    try {
      setAuditLoading(true);
      const response = await fetch('/api/automation-config/system/audit?limit=10', {
        headers: { 'x-user-id': 'current-user' }
      });

      if (response.ok) {
        const data = await response.json();
        setAuditLogs(data.data || []);
      }
    } catch (error) {
      console.error('Failed to load audit logs:', error);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleCleanup = async () => {
    try {
      const response = await fetch('/api/automation-config/system/cleanup', {
        method: 'POST',
        headers: { 'x-user-id': 'current-user' }
      });

      if (response.ok) {
        alert('Database cleanup completed successfully');
        onRefresh();
      } else {
        const errorData = await response.json();
        alert(`Cleanup failed: ${errorData.error}`);
      }
    } catch (error) {
      alert(`Cleanup failed: ${error.message}`);
    }
  };

  const formatMemoryUsage = (bytes) => {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(2)} ${units[unitIndex]}`;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'healthy':
        return (
          <div className="w-3 h-3 bg-green-400 rounded-full"></div>
        );
      case 'unhealthy':
        return (
          <div className="w-3 h-3 bg-red-400 rounded-full"></div>
        );
      default:
        return (
          <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
        );
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy':
        return 'text-green-800 bg-green-100';
      case 'unhealthy':
        return 'text-red-800 bg-red-100';
      default:
        return 'text-yellow-800 bg-yellow-100';
    }
  };

  if (loading && !status) {
    return <LoadingState message="Loading system status..." />;
  }

  if (!status) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-500 text-lg mb-4">System status not available</div>
        <Button onClick={onRefresh} variant="primary">
          Retry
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
            System Status
          </h2>
          <p className="text-gray-600 mt-1">
            Monitor automation configuration system health and performance
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="ml-2 text-sm text-gray-700">Auto-refresh</span>
          </label>

          <Button
            onClick={onRefresh}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>

          <Button
            onClick={handleCleanup}
            variant="outline"
            size="sm"
            className="text-orange-600 border-orange-300 hover:bg-orange-50"
          >
            Cleanup
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Overview */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">System Overview</h3>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Active Environments:</span>
              <span className="font-medium">{status.activeEnvironments?.length || 0}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Configuration Watchers:</span>
              <span className="font-medium">{status.totalWatchers || 0}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Total Profiles:</span>
              <span className="font-medium">{status.totalProfiles || 0}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Total Templates:</span>
              <span className="font-medium">{status.totalTemplates || 0}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Last Update:</span>
              <span className="font-medium">
                {status.lastUpdate ? new Date(status.lastUpdate).toLocaleString() : 'Never'}
              </span>
            </div>
          </div>

          {status.activeEnvironments && status.activeEnvironments.length > 0 && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Active Environments</h4>
              <div className="flex flex-wrap gap-2">
                {status.activeEnvironments.map((env) => (
                  <span
                    key={env}
                    className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                  >
                    {env}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Database Status */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Database Status</h3>
          
          {status.database?.health && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Database Type:</span>
                <span className="font-medium capitalize">{status.database.health.database}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Status:</span>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(status.database.health.status)}
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(status.database.health.status)}`}>
                    {status.database.health.status}
                  </span>
                </div>
              </div>

              {status.database.health.path && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Database Path:</span>
                  <span className="font-mono text-sm text-gray-800 max-w-xs truncate">
                    {status.database.health.path}
                  </span>
                </div>
              )}

              {status.database.health.connection && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Connection:</span>
                  <span className="font-medium">{status.database.health.connection}</span>
                </div>
              )}
            </div>
          )}

          {status.database?.stats && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Database Statistics</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Total Configs:</span>
                  <div className="font-semibold text-lg">{status.database.stats.totalConfigs}</div>
                </div>
                <div>
                  <span className="text-gray-500">Active Profiles:</span>
                  <div className="font-semibold text-lg">{status.database.stats.activeProfiles}</div>
                </div>
                <div>
                  <span className="text-gray-500">Active Templates:</span>
                  <div className="font-semibold text-lg">{status.database.stats.activeTemplates}</div>
                </div>
                <div>
                  <span className="text-gray-500">Recent Logs:</span>
                  <div className="font-semibold text-lg">{status.database.stats.recentAuditLogs}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Memory Usage */}
        {status.memoryUsage && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Memory Usage</h3>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">RSS Memory:</span>
                <span className="font-medium">{formatMemoryUsage(status.memoryUsage.rss)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Heap Total:</span>
                <span className="font-medium">{formatMemoryUsage(status.memoryUsage.heapTotal)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Heap Used:</span>
                <span className="font-medium">{formatMemoryUsage(status.memoryUsage.heapUsed)}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-gray-600">External:</span>
                <span className="font-medium">{formatMemoryUsage(status.memoryUsage.external)}</span>
              </div>
            </div>

            {/* Memory Usage Bar */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                <span>Heap Usage</span>
                <span>{((status.memoryUsage.heapUsed / status.memoryUsage.heapTotal) * 100).toFixed(1)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{
                    width: `${(status.memoryUsage.heapUsed / status.memoryUsage.heapTotal) * 100}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Activity */}
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
            <Button
              onClick={loadAuditLogs}
              variant="ghost"
              size="sm"
              disabled={auditLoading}
            >
              {auditLoading ? 'Loading...' : 'Refresh'}
            </Button>
          </div>
          
          {auditLogs.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-gray-500">No recent activity</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {auditLogs.map((log, index) => (
                <div key={index} className="flex items-start space-x-3 py-2 border-b border-gray-100 last:border-b-0">
                  <div className="flex-shrink-0 w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-medium text-gray-900">{log.action}</span>
                      <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                        {log.resource_type || log.resourceType}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                      <span>By {log.user_id || log.userId}</span>
                      <span>•</span>
                      <span>{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <div className="text-xs text-gray-600 mt-1">
                        {log.metadata.environment && (
                          <span className="mr-2">Env: {log.metadata.environment}</span>
                        )}
                        {log.metadata.configId && (
                          <span>Config: {(log.metadata.configId).toString().substring(0, 8)}...</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* System Health Summary */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Health Summary</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium ${
              status.database?.health?.status === 'healthy' 
                ? 'text-green-800 bg-green-100' 
                : 'text-red-800 bg-red-100'
            }`}>
              {getStatusIcon(status.database?.health?.status)}
              <span className="ml-2">Database</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {status.database?.health?.status === 'healthy' ? 'All systems operational' : 'Issues detected'}
            </p>
          </div>
          
          <div className="text-center">
            <div className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium text-blue-800 bg-blue-100">
              <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
              <span className="ml-2">Configuration Service</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {status.totalWatchers > 0 ? `${status.totalWatchers} watchers active` : 'No active watchers'}
            </p>
          </div>
          
          <div className="text-center">
            <div className="inline-flex items-center px-4 py-2 rounded-full text-sm font-medium text-green-800 bg-green-100">
              <div className="w-3 h-3 bg-green-400 rounded-full"></div>
              <span className="ml-2">Template Engine</span>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {status.totalTemplates} templates available
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemStatus;