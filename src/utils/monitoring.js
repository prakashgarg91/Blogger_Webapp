/**
 * Enterprise-level monitoring and analytics system
 * Provides performance tracking, user behavior analytics, and system health monitoring
 */

import React from 'react';
import { getLoggingConfig, getFeatureFlags, isProduction, isDevelopment } from './config.js';
import { errorHandler } from './errorHandler.js';

// Event types for analytics
export const EVENT_TYPES = {
  PAGE_VIEW: 'page_view',
  USER_ACTION: 'user_action',
  API_CALL: 'api_call',
  ERROR: 'error',
  PERFORMANCE: 'performance',
  FEATURE_USAGE: 'feature_usage',
  SYSTEM_EVENT: 'system_event',
};

// Performance metrics to track
export const PERFORMANCE_METRICS = {
  PAGE_LOAD: 'page_load',
  API_RESPONSE: 'api_response',
  COMPONENT_RENDER: 'component_render',
  USER_INTERACTION: 'user_interaction',
  MEMORY_USAGE: 'memory_usage',
  BUNDLE_SIZE: 'bundle_size',
};

/**
 * Analytics and Monitoring Service
 */
export class MonitoringService {
  static #instance = null;
  #config = null;
  #featureFlags = null;
  #eventQueue = [];
  #performanceMetrics = new Map();
  #sessionId = null;
  #userId = null;

  constructor() {
    if (MonitoringService.#instance) {
      return MonitoringService.#instance;
    }

    MonitoringService.#instance = this;
    this.#config = getLoggingConfig();
    this.#featureFlags = getFeatureFlags();
    this.#sessionId = this.#generateSessionId();

    this.#initializeMonitoring();
  }

  /**
   * Initialize monitoring systems
   */
  #initializeMonitoring() {
    // Set up performance observers
    if (typeof window !== 'undefined' && this.#config.enablePerformance) {
      this.#setupPerformanceObservers();
    }

    // Set up periodic health checks
    this.#setupHealthChecks();

    // Flush events periodically
    setInterval(() => this.#flushEvents(), 30000); // Every 30 seconds
  }

  /**
   * Generate unique session ID
   */
  #generateSessionId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Set user ID for tracking
   */
  setUserId(userId) {
    this.#userId = userId;
  }

  /**
   * Track custom event
   */
  trackEvent(type, name, properties = {}, metrics = {}) {
    const event = {
      id: this.#generateEventId(),
      type,
      name,
      properties: {
        ...properties,
        sessionId: this.#sessionId,
        userId: this.#userId,
        timestamp: new Date().toISOString(),
        url: typeof window !== 'undefined' ? window.location.href : 'unknown',
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      },
      metrics,
    };

    this.#eventQueue.push(event);

    // Log in development
    if (isDevelopment()) {
      console.log(`📊 Event: ${type}/${name}`, event);
    }

    // Flush immediately for critical events
    if (type === EVENT_TYPES.ERROR || (metrics.urgent && isProduction())) {
      this.#flushEvents();
    }
  }

  /**
   * Track page view
   */
  trackPageView(pageName, properties = {}) {
    this.trackEvent(EVENT_TYPES.PAGE_VIEW, pageName, {
      ...properties,
      title: typeof document !== 'undefined' ? document.title : 'unknown',
      referrer: typeof document !== 'undefined' ? document.referrer : 'unknown',
    });
  }

  /**
   * Track user action
   */
  trackUserAction(action, target, properties = {}) {
    if (!this.#featureFlags.enableAnalytics) {
      return;
    }

    this.trackEvent(EVENT_TYPES.USER_ACTION, action, {
      target,
      ...properties,
    });
  }

  /**
   * Track API call performance
   */
  trackApiCall(endpoint, method, duration, status, properties = {}) {
    this.trackEvent(
      EVENT_TYPES.API_CALL,
      `${method} ${endpoint}`,
      {
        endpoint,
        method,
        status,
        ...properties,
      },
      {
        duration,
        success: status >= 200 && status < 300,
      }
    );
  }

  /**
   * Track feature usage
   */
  trackFeatureUsage(feature, action, properties = {}) {
    if (!this.#featureFlags.enableAnalytics) {
      return;
    }

    this.trackEvent(EVENT_TYPES.FEATURE_USAGE, `${feature}:${action}`, {
      feature,
      action,
      ...properties,
    });
  }

  /**
   * Track performance metric
   */
  trackPerformance(metric, value, properties = {}) {
    if (!this.#config.enablePerformance) {
      return;
    }

    this.#performanceMetrics.set(`${metric}_${Date.now()}`, {
      metric,
      value,
      timestamp: Date.now(),
      properties,
    });

    this.trackEvent(EVENT_TYPES.PERFORMANCE, metric, properties, { value });
  }

  /**
   * Start performance timing
   */
  startTiming(name) {
    const startTime = performance.now();
    return () => {
      const duration = performance.now() - startTime;
      this.trackPerformance(name, duration, { type: 'timing' });
      return duration;
    };
  }

  /**
   * Measure function performance
   */
  measurePerformance(name, fn) {
    const stopTiming = this.startTiming(name);

    if (fn.constructor.name === 'AsyncFunction') {
      return async (...args) => {
        try {
          const result = await fn(...args);
          stopTiming();
          return result;
        } catch (error) {
          stopTiming();
          throw error;
        }
      };
    } else {
      return (...args) => {
        try {
          const result = fn(...args);
          stopTiming();
          return result;
        } catch (error) {
          stopTiming();
          throw error;
        }
      };
    }
  }

  /**
   * Setup performance observers
   */
  #setupPerformanceObservers() {
    // Navigation timing
    if ('PerformanceObserver' in window) {
      try {
        const navObserver = new PerformanceObserver(list => {
          list.getEntries().forEach(entry => {
            if (entry.entryType === 'navigation') {
              this.trackPerformance(
                PERFORMANCE_METRICS.PAGE_LOAD,
                entry.loadEventEnd - entry.loadEventStart,
                {
                  dns: entry.domainLookupEnd - entry.domainLookupStart,
                  tcp: entry.connectEnd - entry.connectStart,
                  request: entry.responseStart - entry.requestStart,
                  response: entry.responseEnd - entry.responseStart,
                  dom: entry.domContentLoadedEventEnd - entry.domContentLoadedEventStart,
                }
              );
            }
          });
        });
        navObserver.observe({ entryTypes: ['navigation'] });

        // Resource timing
        const resourceObserver = new PerformanceObserver(list => {
          list.getEntries().forEach(entry => {
            if (entry.duration > 1000) {
              // Only track slow resources
              this.trackPerformance('slow_resource', entry.duration, {
                name: entry.name,
                type: entry.initiatorType,
                size: entry.transferSize,
              });
            }
          });
        });
        resourceObserver.observe({ entryTypes: ['resource'] });

        // Memory usage (if available)
        if ('memory' in performance) {
          setInterval(() => {
            const memory = performance.memory;
            this.trackPerformance(PERFORMANCE_METRICS.MEMORY_USAGE, memory.usedJSHeapSize, {
              total: memory.totalJSHeapSize,
              limit: memory.jsHeapSizeLimit,
            });
          }, 60000); // Every minute
        }
      } catch (error) {
        console.warn('Performance observer setup failed:', error);
      }
    }
  }

  /**
   * Setup health checks
   */
  #setupHealthChecks() {
    setInterval(() => {
      this.#performHealthCheck();
    }, 300000); // Every 5 minutes
  }

  /**
   * Perform system health check
   */
  #performHealthCheck() {
    const health = {
      timestamp: new Date().toISOString(),
      eventQueueSize: this.#eventQueue.length,
      performanceMetricsCount: this.#performanceMetrics.size,
      memoryUsage:
        typeof performance !== 'undefined' && performance.memory
          ? performance.memory.usedJSHeapSize
          : null,
      online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    };

    this.trackEvent(EVENT_TYPES.SYSTEM_EVENT, 'health_check', health);

    // Cleanup old performance metrics
    const cutoff = Date.now() - 3600000; // 1 hour ago
    for (const [key, metric] of this.#performanceMetrics.entries()) {
      if (metric.timestamp < cutoff) {
        this.#performanceMetrics.delete(key);
      }
    }
  }

  /**
   * Generate unique event ID
   */
  #generateEventId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Flush events to remote analytics service
   */
  #flushEvents() {
    if (this.#eventQueue.length === 0) {
      return;
    }

    const events = [...this.#eventQueue];
    this.#eventQueue = [];

    if (this.#config.enableRemote && isProduction()) {
      this.#sendToAnalyticsService(events);
    } else if (isDevelopment()) {
      console.log('📊 Would send events to analytics:', events);
    }
  }

  /**
   * Send events to remote analytics service
   */
  #sendToAnalyticsService(events) {
    // This would integrate with services like:
    // - Google Analytics 4
    // - Mixpanel
    // - Amplitude
    // - Custom analytics endpoint

    // Example implementation:
    // fetch('/api/analytics', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ events })
    // }).catch(error => {
    //   console.error('Failed to send analytics:', error);
    //   // Re-queue events for retry
    //   this.#eventQueue.unshift(...events);
    // });

    console.log('📊 Analytics events to be sent:', events);
  }

  /**
   * Get analytics summary
   */
  getAnalyticsSummary() {
    const summary = {
      sessionId: this.#sessionId,
      userId: this.#userId,
      eventQueueSize: this.#eventQueue.length,
      performanceMetricsCount: this.#performanceMetrics.size,
      recentEvents: this.#eventQueue.slice(-10),
      performanceAverages: this.#calculatePerformanceAverages(),
    };

    return summary;
  }

  /**
   * Calculate performance averages
   */
  #calculatePerformanceAverages() {
    const averages = {};
    const metricGroups = {};

    for (const metric of this.#performanceMetrics.values()) {
      if (!metricGroups[metric.metric]) {
        metricGroups[metric.metric] = [];
      }
      metricGroups[metric.metric].push(metric.value);
    }

    for (const [metric, values] of Object.entries(metricGroups)) {
      averages[metric] = {
        count: values.length,
        average: values.reduce((a, b) => a + b, 0) / values.length,
        min: Math.min(...values),
        max: Math.max(...values),
      };
    }

    return averages;
  }
}

// Export singleton instance
export const monitoring = new MonitoringService();

// Higher-order component for automatic component performance tracking
export const withPerformanceTracking = (Component, componentName) => {
  return function PerformanceTrackedComponent(props) {
    const stopTiming = monitoring.startTiming(`component_render:${componentName}`);

    React.useEffect(() => {
      stopTiming();
    });

    return React.createElement(Component, props);
  };
};

// Hook for tracking user interactions
export const useAnalytics = () => {
  const trackClick = (element, properties = {}) => {
    monitoring.trackUserAction('click', element, properties);
  };

  const trackFormSubmit = (formName, properties = {}) => {
    monitoring.trackUserAction('form_submit', formName, properties);
  };

  const trackFeature = (feature, action, properties = {}) => {
    monitoring.trackFeatureUsage(feature, action, properties);
  };

  return {
    trackClick,
    trackFormSubmit,
    trackFeature,
    trackEvent: monitoring.trackEvent.bind(monitoring),
    trackPageView: monitoring.trackPageView.bind(monitoring),
  };
};

// API wrapper for automatic performance tracking
export const withApiTracking = (apiFunction, endpoint) => {
  return async (...args) => {
    const startTime = performance.now();
    const method = args[1]?.method || 'GET';

    try {
      const result = await apiFunction(...args);
      const duration = performance.now() - startTime;

      monitoring.trackApiCall(endpoint, method, duration, 200, {
        success: true,
      });

      return result;
    } catch (error) {
      const duration = performance.now() - startTime;
      const status = error.response?.status || 0;

      monitoring.trackApiCall(endpoint, method, duration, status, {
        success: false,
        error: error.message,
      });

      throw error;
    }
  };
};

// Integration with error handler
errorHandler.addErrorListener(error => {
  monitoring.trackEvent(
    EVENT_TYPES.ERROR,
    'application_error',
    {
      type: error.type,
      severity: error.severity,
      message: error.message,
      context: error.context,
    },
    {
      urgent: error.severity === 'CRITICAL',
    }
  );
});

export default MonitoringService;
