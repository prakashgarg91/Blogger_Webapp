const axios = require('axios');
const { EventEmitter } = require('events');
const winston = require('winston');
const { performance } = require('perf_hooks');
const { sendSlackAlert, sendEmailAlert } = require('../utils/alertService');

class SystemMonitoringService {
  constructor() {
    // Event emitter for system-wide events
    this.eventBus = new EventEmitter();

    // Service health tracking
    this.serviceHealth = {
      geminiAI: { status: 'UNKNOWN', failCount: 0, lastFailure: null },
      perplexityAI: { status: 'UNKNOWN', failCount: 0, lastFailure: null },
      bloggerAPI: { status: 'UNKNOWN', failCount: 0, lastFailure: null },
      mongoDBConnection: { status: 'UNKNOWN', failCount: 0, lastFailure: null }
    };

    // Circuit breaker configuration
    this.circuitBreakers = {
      geminiAI: { isOpen: false, failureThreshold: 3, resetTimeout: 60000 },
      perplexityAI: { isOpen: false, failureThreshold: 3, resetTimeout: 60000 },
      bloggerAPI: { isOpen: false, failureThreshold: 3, resetTimeout: 60000 }
    };

    // Performance metrics
    this.performanceMetrics = {
      geminiAI: { responseTimes: [], successRate: 100 },
      perplexityAI: { responseTimes: [], successRate: 100 },
      bloggerAPI: { responseTimes: [], successRate: 100 }
    };

    // Configure logging
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({ filename: 'logs/system-monitor.log', maxsize: 10485760, maxFiles: 5 }),
        new winston.transports.Console()
      ]
    });

    // Start periodic health checks
    this.startHealthChecks();
  }

  // Centralized method for tracking service performance
  trackServicePerformance(serviceName, responseTime, isSuccess) {
    const metrics = this.performanceMetrics[serviceName];
    if (!metrics) return;

    // Track response times
    metrics.responseTimes.push(responseTime);
    
    // Keep only last 100 response times
    if (metrics.responseTimes.length > 100) {
      metrics.responseTimes.shift();
    }

    // Calculate success rate
    metrics.successRate = isSuccess 
      ? metrics.successRate * 0.9 + 10 
      : metrics.successRate * 0.9;
  }

  // Circuit breaker implementation
  isCircuitBreakerOpen(serviceName) {
    const breaker = this.circuitBreakers[serviceName];
    if (!breaker) return false;

    return breaker.isOpen;
  }

  // Trigger circuit breaker
  triggerCircuitBreaker(serviceName) {
    const breaker = this.circuitBreakers[serviceName];
    if (!breaker) return;

    breaker.isOpen = true;
    this.logger.warn(`Circuit breaker opened for ${serviceName}`);

    // Auto-reset after timeout
    setTimeout(() => {
      breaker.isOpen = false;
      this.logger.info(`Circuit breaker reset for ${serviceName}`);
    }, breaker.resetTimeout);
  }

  // Comprehensive health check for each service
  async performHealthCheck(serviceName, checkFunction) {
    const startTime = performance.now();
    let isHealthy = false;

    try {
      isHealthy = await checkFunction();
      
      // Update service health
      const serviceHealth = this.serviceHealth[serviceName];
      if (isHealthy) {
        serviceHealth.status = 'HEALTHY';
        serviceHealth.failCount = 0;
      } else {
        serviceHealth.status = 'UNHEALTHY';
        serviceHealth.failCount++;
        serviceHealth.lastFailure = new Date();
      }

      const responseTime = performance.now() - startTime;
      this.trackServicePerformance(serviceName, responseTime, isHealthy);

      // Trigger circuit breaker on repeated failures
      if (serviceHealth.failCount >= 3) {
        this.triggerCircuitBreaker(serviceName);
        this.sendEmergencyAlerts(serviceName);
      }

    } catch (error) {
      this.logger.error(`Health check failed for ${serviceName}`, { error });
      this.sendEmergencyAlerts(serviceName, error);
    }

    return isHealthy;
  }

  // Start periodic health checks
  startHealthChecks() {
    // Run health checks every 5 minutes
    setInterval(async () => {
      await this.checkAllServices();
    }, 5 * 60 * 1000);

    // Initial health check
    this.checkAllServices();
  }

  // Check all critical services
  async checkAllServices() {
    const serviceChecks = {
      geminiAI: this.checkGeminiAI.bind(this),
      perplexityAI: this.checkPerplexityAI.bind(this),
      bloggerAPI: this.checkBloggerAPI.bind(this),
      mongoDBConnection: this.checkMongoDBConnection.bind(this)
    };

    for (const [serviceName, checkFunction] of Object.entries(serviceChecks)) {
      await this.performHealthCheck(serviceName, checkFunction);
    }
  }

  // Individual service health checks
  async checkGeminiAI() {
    try {
      // Implement a lightweight health check for Gemini AI
      const response = await axios.post(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent',
        { contents: [{ parts: [{ text: 'Health check' }] }] },
        { timeout: 5000 }
      );
      return response.status === 200;
    } catch (error) {
      this.logger.error('Gemini AI health check failed', { error });
      return false;
    }
  }

  async checkPerplexityAI() {
    try {
      // Implement a lightweight health check for Perplexity AI
      const response = await axios.get('https://api.perplexity.ai/health', {
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      this.logger.error('Perplexity AI health check failed', { error });
      return false;
    }
  }

  async checkBloggerAPI() {
    try {
      // Implement a lightweight health check for Blogger API
      // This would use the Google OAuth token and make a minimal request
      const response = await axios.get('https://www.googleapis.com/blogger/v3/blogs/self', {
        headers: { Authorization: `Bearer ${this.getBloggerAccessToken()}` },
        timeout: 5000
      });
      return response.status === 200;
    } catch (error) {
      this.logger.error('Blogger API health check failed', { error });
      return false;
    }
  }

  async checkMongoDBConnection() {
    try {
      // Implement MongoDB connection health check
      const isConnected = await this.checkMongoConnection();
      return isConnected;
    } catch (error) {
      this.logger.error('MongoDB connection health check failed', { error });
      return false;
    }
  }

  // Automated failover mechanism
  async attemptAIServiceFailover(primaryService, secondaryService, request) {
    // First, check if primary service is available
    if (!this.isCircuitBreakerOpen(primaryService)) {
      try {
        return await this.executeAIRequest(primaryService, request);
      } catch (error) {
        this.logger.warn(`Primary service ${primaryService} failed. Attempting failover.`);
      }
    }

    // Attempt secondary service
    try {
      return await this.executeAIRequest(secondaryService, request);
    } catch (error) {
      this.logger.error(`Failover to ${secondaryService} also failed.`);
      throw new Error('All AI services are currently unavailable');
    }
  }

  // Emergency alert system
  sendEmergencyAlerts(serviceName, error = null) {
    const alertMessage = `CRITICAL: ${serviceName} is experiencing significant issues. ${
      error ? `Error: ${error.message}` : 'Service may be down.'
    }`;

    // Multiple alert channels
    sendSlackAlert(alertMessage);
    sendEmailAlert(alertMessage);

    // Log the critical event
    this.logger.error(alertMessage);

    // Emit system-wide alert event
    this.eventBus.emit('systemCriticalFailure', { 
      service: serviceName, 
      timestamp: new Date(),
      error 
    });
  }

  // Retrieve system health status
  getSystemHealthStatus() {
    return {
      serviceHealth: this.serviceHealth,
      performanceMetrics: this.performanceMetrics,
      circuitBreakers: Object.fromEntries(
        Object.entries(this.circuitBreakers).map(([key, value]) => [key, value.isOpen])
      )
    };
  }

  // Placeholder for getting Blogger access token
  getBloggerAccessToken() {
    // This should be implemented to securely retrieve the current access token
    // Typically from a secure token management service
    return process.env.BLOGGER_ACCESS_TOKEN;
  }

  // Placeholder for MongoDB connection check
  async checkMongoConnection() {
    // This should use the actual MongoDB connection
    // Example: return await mongoose.connection.readyState === 1;
    return true;
  }

  // Placeholder for executing AI requests
  async executeAIRequest(serviceName, request) {
    // This is a generic method that would be implemented with specific logic
    // for each AI service
    switch(serviceName) {
      case 'geminiAI':
        // Implement Gemini AI request logic
        break;
      case 'perplexityAI':
        // Implement Perplexity AI request logic
        break;
      default:
        throw new Error('Unknown AI service');
    }
  }
}

module.exports = new SystemMonitoringService();