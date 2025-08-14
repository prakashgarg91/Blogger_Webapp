/**
 * Example service demonstrating how to integrate with the automation configuration system
 * This shows how services can watch for configuration changes and update without restart
 */

const automationConfigService = require('./automationConfigService');

class ConfigWatcherExample {
  constructor() {
    this.serviceName = 'ExampleService';
    this.currentConfig = null;
    this.isInitialized = false;
    
    // Initialize and register for config updates
    this.init();
  }

  async init() {
    try {
      // Load initial configuration
      await this.loadConfiguration();
      
      // Register for configuration changes
      this.registerForUpdates();
      
      this.isInitialized = true;
      console.log(`[${this.serviceName}] Initialized and watching for config changes`);
    } catch (error) {
      console.error(`[${this.serviceName}] Failed to initialize:`, error);
    }
  }

  async loadConfiguration(environment = 'production') {
    try {
      this.currentConfig = automationConfigService.getConfig(environment);
      console.log(`[${this.serviceName}] Configuration loaded for ${environment}`);
      
      // Apply configuration to service
      this.applyConfiguration(this.currentConfig);
    } catch (error) {
      console.error(`[${this.serviceName}] Failed to load configuration:`, error);
      // Use default configuration if loading fails
      this.useDefaultConfiguration();
    }
  }

  registerForUpdates() {
    // Register with the configuration service to receive updates
    automationConfigService.registerConfigWatcher(
      this.serviceName,
      this.handleConfigurationChange.bind(this)
    );

    // Also listen to EventEmitter events
    automationConfigService.on('configChanged', this.handleConfigurationChange.bind(this));
  }

  handleConfigurationChange(changeEvent) {
    console.log(`[${this.serviceName}] Configuration change detected:`, changeEvent);
    
    try {
      // Extract relevant configuration for this service
      const newConfig = changeEvent.configuration;
      
      // Check if this change affects our service
      if (this.isConfigChangeRelevant(this.currentConfig, newConfig)) {
        console.log(`[${this.serviceName}] Applying new configuration...`);
        
        // Apply the new configuration
        this.applyConfiguration(newConfig);
        
        // Update our current config
        this.currentConfig = newConfig;
        
        console.log(`[${this.serviceName}] Configuration updated successfully`);
      } else {
        console.log(`[${this.serviceName}] Configuration change not relevant to this service`);
      }
    } catch (error) {
      console.error(`[${this.serviceName}] Failed to apply configuration change:`, error);
      // Could implement rollback mechanism here
    }
  }

  isConfigChangeRelevant(oldConfig, newConfig) {
    // Check if changes affect this service
    // This example checks automation and monitoring settings
    
    if (!oldConfig || !newConfig) return true;
    
    // Check automation settings
    if (JSON.stringify(oldConfig.automation) !== JSON.stringify(newConfig.automation)) {
      return true;
    }
    
    // Check monitoring settings
    if (JSON.stringify(oldConfig.monitoring) !== JSON.stringify(newConfig.monitoring)) {
      return true;
    }
    
    // Check integration settings that might affect this service
    if (JSON.stringify(oldConfig.integrations) !== JSON.stringify(newConfig.integrations)) {
      return true;
    }
    
    return false;
  }

  applyConfiguration(config) {
    try {
      // Apply automation settings
      if (config.automation) {
        this.updateAutomationSettings(config.automation);
      }
      
      // Apply monitoring settings
      if (config.monitoring) {
        this.updateMonitoringSettings(config.monitoring);
      }
      
      // Apply integration settings
      if (config.integrations) {
        this.updateIntegrationSettings(config.integrations);
      }
      
      console.log(`[${this.serviceName}] Configuration applied successfully`);
    } catch (error) {
      console.error(`[${this.serviceName}] Failed to apply configuration:`, error);
      throw error;
    }
  }

  updateAutomationSettings(automationConfig) {
    // Example: Update automation behavior based on configuration
    this.automationEnabled = automationConfig.enabled || false;
    this.automationMode = automationConfig.mode || 'scheduled';
    
    // Apply safety checks
    if (automationConfig.safetyChecks) {
      this.maxPostsPerHour = automationConfig.safetyChecks.maxPostsPerHour || 2;
      this.maxPostsPerDay = automationConfig.safetyChecks.maxPostsPerDay || 12;
      this.safetyChecksEnabled = automationConfig.safetyChecks.enabled || false;
    }
    
    console.log(`[${this.serviceName}] Automation settings updated:`, {
      enabled: this.automationEnabled,
      mode: this.automationMode,
      safetyChecks: this.safetyChecksEnabled
    });
  }

  updateMonitoringSettings(monitoringConfig) {
    // Example: Update monitoring behavior
    this.performanceTracking = monitoringConfig.performanceTracking || false;
    this.errorReporting = monitoringConfig.errorReporting || false;
    
    // Update alert thresholds
    if (monitoringConfig.alertThresholds) {
      this.failureRateThreshold = monitoringConfig.alertThresholds.failureRate || 0.1;
      this.responseTimeThreshold = monitoringConfig.alertThresholds.avgResponseTime || 5000;
    }
    
    console.log(`[${this.serviceName}] Monitoring settings updated:`, {
      performanceTracking: this.performanceTracking,
      errorReporting: this.errorReporting,
      thresholds: {
        failureRate: this.failureRateThreshold,
        responseTime: this.responseTimeThreshold
      }
    });
  }

  updateIntegrationSettings(integrationConfig) {
    // Example: Update integration settings
    if (integrationConfig.blogger) {
      this.bloggerRateLimit = integrationConfig.blogger.rateLimiting?.requestsPerSecond || 2;
      this.bloggerBurstLimit = integrationConfig.blogger.rateLimiting?.burstLimit || 10;
    }
    
    if (integrationConfig.ai) {
      this.geminiConfig = integrationConfig.ai.gemini || {};
      this.perplexityConfig = integrationConfig.ai.perplexity || {};
    }
    
    console.log(`[${this.serviceName}] Integration settings updated`);
  }

  useDefaultConfiguration() {
    // Fallback to default configuration if loading fails
    const defaultConfig = {
      automation: {
        enabled: true,
        mode: 'scheduled',
        safetyChecks: {
          enabled: true,
          maxPostsPerHour: 1,
          maxPostsPerDay: 5
        }
      },
      monitoring: {
        performanceTracking: true,
        errorReporting: true,
        alertThresholds: {
          failureRate: 0.1,
          avgResponseTime: 5000
        }
      },
      integrations: {
        blogger: {
          rateLimiting: {
            requestsPerSecond: 1,
            burstLimit: 5
          }
        }
      }
    };
    
    this.applyConfiguration(defaultConfig);
    this.currentConfig = defaultConfig;
    
    console.log(`[${this.serviceName}] Using default configuration`);
  }

  // Example business logic methods that use the configuration
  async processAutomationTask() {
    if (!this.automationEnabled) {
      console.log(`[${this.serviceName}] Automation is disabled, skipping task`);
      return;
    }
    
    // Check safety limits
    if (this.safetyChecksEnabled && !this.canExecuteTask()) {
      console.log(`[${this.serviceName}] Safety limits reached, skipping task`);
      return;
    }
    
    console.log(`[${this.serviceName}] Processing automation task in ${this.automationMode} mode`);
    
    // Implement actual business logic here
    await this.simulateWork();
  }

  canExecuteTask() {
    // Example safety check implementation
    const now = new Date();
    const currentHour = now.getHours();
    
    // Check hourly limits (simplified example)
    // In real implementation, you'd track actual usage
    const hourlyTasks = this.getHourlyTaskCount(currentHour);
    if (hourlyTasks >= this.maxPostsPerHour) {
      return false;
    }
    
    // Check daily limits
    const dailyTasks = this.getDailyTaskCount(now.toDateString());
    if (dailyTasks >= this.maxPostsPerDay) {
      return false;
    }
    
    return true;
  }

  getHourlyTaskCount(hour) {
    // Simplified example - in real implementation, track actual usage
    return Math.floor(Math.random() * this.maxPostsPerHour);
  }

  getDailyTaskCount(date) {
    // Simplified example - in real implementation, track actual usage
    return Math.floor(Math.random() * this.maxPostsPerDay);
  }

  async simulateWork() {
    // Simulate some work
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Report performance if tracking enabled
    if (this.performanceTracking) {
      console.log(`[${this.serviceName}] Task completed - performance tracked`);
    }
  }

  // Health check method
  getHealthStatus() {
    return {
      serviceName: this.serviceName,
      initialized: this.isInitialized,
      configLoaded: this.currentConfig !== null,
      automationEnabled: this.automationEnabled,
      safetyChecksEnabled: this.safetyChecksEnabled,
      monitoringEnabled: this.performanceTracking,
      lastConfigUpdate: new Date().toISOString()
    };
  }

  // Graceful shutdown
  shutdown() {
    try {
      // Unregister from config updates
      automationConfigService.unregisterConfigWatcher(this.serviceName);
      
      // Clean up resources
      this.currentConfig = null;
      this.isInitialized = false;
      
      console.log(`[${this.serviceName}] Shutdown completed`);
    } catch (error) {
      console.error(`[${this.serviceName}] Error during shutdown:`, error);
    }
  }
}

// Example usage and testing
async function demonstrateConfigIntegration() {
  console.log('=== Automation Configuration Integration Demo ===');
  
  // Create service instance
  const exampleService = new ConfigWatcherExample();
  
  // Wait for initialization
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Demonstrate configuration usage
  console.log('\n--- Running automation task with current config ---');
  await exampleService.processAutomationTask();
  
  // Show health status
  console.log('\n--- Service Health Status ---');
  console.log(JSON.stringify(exampleService.getHealthStatus(), null, 2));
  
  // Simulate configuration change
  console.log('\n--- Simulating configuration change ---');
  const mockChangeEvent = {
    environment: 'production',
    configuration: {
      ...exampleService.currentConfig,
      automation: {
        ...exampleService.currentConfig.automation,
        mode: 'continuous',
        safetyChecks: {
          ...exampleService.currentConfig.automation.safetyChecks,
          maxPostsPerHour: 5
        }
      }
    },
    timestamp: new Date(),
    changeId: `demo-${Date.now()}`
  };
  
  exampleService.handleConfigurationChange(mockChangeEvent);
  
  // Run task again with new config
  console.log('\n--- Running automation task with updated config ---');
  await exampleService.processAutomationTask();
  
  // Cleanup
  exampleService.shutdown();
}

module.exports = {
  ConfigWatcherExample,
  demonstrateConfigIntegration
};

// Run demo if this file is executed directly
if (require.main === module) {
  demonstrateConfigIntegration().catch(console.error);
}