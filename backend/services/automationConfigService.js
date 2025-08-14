const EventEmitter = require('events');
const databaseAdapter = require('../database/databaseAdapter');
const ValidationEngine = require('./validationEngine');

class AutomationConfigService extends EventEmitter {
  constructor() {
    super();
    this.activeConfigs = new Map(); // Environment-specific configs
    this.profiles = new Map(); // Configuration profiles
    this.templates = new Map(); // Configuration templates
    this.validationEngine = new ValidationEngine();
    this.configWatchers = new Set(); // Services watching for config changes
    this.lastUpdateTimestamp = new Date();
    
    this.initializeDefaults();
  }

  /**
   * Initialize default configuration structure
   */
  async initializeDefaults() {
    const defaultConfig = {
      automation: {
        enabled: true,
        mode: 'scheduled', // 'scheduled', 'continuous', 'on-demand'
        safetyChecks: {
          enabled: true,
          maxPostsPerHour: 2,
          maxPostsPerDay: 12,
          duplicateContentThreshold: 0.85,
          minContentQuality: 0.7
        }
      },
      contentGeneration: {
        aiProvider: 'gemini', // 'gemini', 'perplexity', 'mixed'
        fallbackProvider: 'perplexity',
        retryAttempts: 3,
        qualityThreshold: 0.8,
        creativity: 0.7,
        lengthRange: {
          min: 800,
          max: 2500
        },
        includeImages: true,
        seoOptimized: true
      },
      scheduling: {
        strategy: 'intelligent', // 'intelligent', 'fixed', 'random'
        timeZone: 'America/New_York',
        optimalTimes: [
          { day: 'monday', hours: [9, 14, 18] },
          { day: 'tuesday', hours: [10, 15, 19] },
          { day: 'wednesday', hours: [9, 13, 17] },
          { day: 'thursday', hours: [10, 14, 18] },
          { day: 'friday', hours: [9, 15, 17] }
        ],
        batchSize: 5,
        advanceScheduling: '7d'
      },
      seo: {
        enabled: true,
        keywordDensity: {
          min: 0.01,
          max: 0.03
        },
        metaOptimization: true,
        internalLinking: true,
        imageAlt: true,
        structuredData: true
      },
      monitoring: {
        performanceTracking: true,
        errorReporting: true,
        alertThresholds: {
          failureRate: 0.1,
          avgResponseTime: 5000,
          queueBacklog: 50
        },
        healthChecks: {
          interval: '5m',
          timeout: 30000
        }
      },
      integrations: {
        blogger: {
          rateLimiting: {
            requestsPerSecond: 2,
            burstLimit: 10
          },
          retryPolicy: {
            maxRetries: 3,
            backoffMultiplier: 2
          }
        },
        ai: {
          gemini: {
            model: 'gemini-pro',
            temperature: 0.7,
            maxTokens: 2048
          },
          perplexity: {
            model: 'llama-3.1-sonar-small-128k-online',
            temperature: 0.6,
            maxTokens: 1500
          }
        }
      }
    };

    await this.loadOrCreateConfig('production', defaultConfig);
  }

  /**
   * Load or create configuration for environment
   */
  async loadOrCreateConfig(environment, defaultConfig = null) {
    try {
      let config = await databaseAdapter.getActiveConfig(environment);
      
      if (!config && defaultConfig) {
        config = await this.createConfig(environment, defaultConfig, 'system');
      }
      
      if (config) {
        this.activeConfigs.set(environment, config.configuration);
        this.emit('configLoaded', { environment, config: config.configuration });
      }
      
      return config;
    } catch (error) {
      console.error(`Failed to load config for ${environment}:`, error);
      throw error;
    }
  }

  /**
   * Create new configuration
   */
  async createConfig(environment, configuration, createdBy, profileId = null) {
    try {
      // Validate configuration
      const validation = await this.validateConfiguration(configuration);
      if (!validation.valid) {
        throw new Error(`Configuration validation failed: ${validation.errors.join(', ')}`);
      }

      // Create new config using database adapter
      const config = await databaseAdapter.createConfig(environment, configuration, createdBy, profileId);

      // Update active configs cache
      this.activeConfigs.set(environment, configuration);
      this.lastUpdateTimestamp = new Date();

      // Log audit
      await this.logAudit('CONFIG_CREATED', createdBy, {
        environment,
        configId: config.id || config._id,
        profileId
      });

      // Notify watchers
      this.notifyConfigChange(environment, configuration);

      return config;
    } catch (error) {
      console.error('Failed to create config:', error);
      throw error;
    }
  }

  /**
   * Update configuration
   */
  async updateConfig(environment, updates, updatedBy, options = {}) {
    try {
      const currentConfig = this.activeConfigs.get(environment);
      if (!currentConfig) {
        throw new Error(`No active configuration found for environment: ${environment}`);
      }

      // Merge updates with current config
      const newConfiguration = this.mergeConfig(currentConfig, updates);

      // Validate merged configuration
      const validation = await this.validateConfiguration(newConfiguration);
      if (!validation.valid) {
        throw new Error(`Configuration validation failed: ${validation.errors.join(', ')}`);
      }

      // Check safety constraints if requested
      if (options.safetyCheck) {
        const safetyCheck = await this.performSafetyCheck(currentConfig, newConfiguration);
        if (!safetyCheck.safe) {
          throw new Error(`Safety check failed: ${safetyCheck.warnings.join(', ')}`);
        }
      }

      // Create new config version
      const config = await this.createConfig(environment, newConfiguration, updatedBy);

      // Log specific changes
      await this.logAudit('CONFIG_UPDATED', updatedBy, {
        environment,
        changes: this.getConfigDiff(currentConfig, newConfiguration),
        configId: config._id
      });

      return config;
    } catch (error) {
      console.error('Failed to update config:', error);
      throw error;
    }
  }

  /**
   * Get configuration for environment
   */
  getConfig(environment = 'production') {
    const config = this.activeConfigs.get(environment);
    if (!config) {
      throw new Error(`No configuration found for environment: ${environment}`);
    }
    return { ...config }; // Return copy
  }

  /**
   * Get configuration with metadata
   */
  async getConfigWithMetadata(environment = 'production') {
    const config = await databaseAdapter.getActiveConfig(environment);
    if (!config) {
      throw new Error(`No configuration found for environment: ${environment}`);
    }
    return config;
  }

  /**
   * Create configuration profile
   */
  async createProfile(name, description, baseConfiguration, createdBy, tags = [], category = 'custom') {
    try {
      // Validate base configuration
      const validation = await this.validateConfiguration(baseConfiguration);
      if (!validation.valid) {
        throw new Error(`Profile configuration validation failed: ${validation.errors.join(', ')}`);
      }

      const profile = await databaseAdapter.createProfile({
        name,
        description,
        configuration: baseConfiguration,
        category,
        tags,
        createdBy
      });

      this.profiles.set((profile.id || profile._id).toString(), profile);

      await this.logAudit('PROFILE_CREATED', createdBy, {
        profileId: profile.id || profile._id,
        name,
        tags
      });

      return profile;
    } catch (error) {
      console.error('Failed to create profile:', error);
      throw error;
    }
  }

  /**
   * Apply profile to environment
   */
  async applyProfile(profileId, environment, appliedBy) {
    try {
      const profile = await databaseAdapter.getProfile(profileId);
      if (!profile) {
        throw new Error(`Profile not found: ${profileId}`);
      }

      const config = await this.createConfig(
        environment,
        profile.configuration,
        appliedBy,
        profileId
      );

      // Update profile usage
      await databaseAdapter.incrementProfileUsage(profileId, environment, appliedBy);

      await this.logAudit('PROFILE_APPLIED', appliedBy, {
        profileId,
        environment,
        configId: config.id || config._id
      });

      return config;
    } catch (error) {
      console.error('Failed to apply profile:', error);
      throw error;
    }
  }

  /**
   * Create configuration template
   */
  async createTemplate(name, description, templateConfig, category, createdBy, type = 'partial') {
    try {
      const template = await databaseAdapter.createTemplate({
        name,
        description,
        template: templateConfig,
        category,
        type,
        createdBy
      });

      this.templates.set((template.id || template._id).toString(), template);

      await this.logAudit('TEMPLATE_CREATED', createdBy, {
        templateId: template.id || template._id,
        name,
        category
      });

      return template;
    } catch (error) {
      console.error('Failed to create template:', error);
      throw error;
    }
  }

  /**
   * Get configuration templates by category
   */
  async getTemplates(category = null) {
    const filters = {};
    if (category) {
      filters.category = category;
    }
    return await databaseAdapter.findTemplates(filters);
  }

  /**
   * Generate configuration from template
   */
  async generateFromTemplate(templateId, customizations = {}) {
    try {
      const template = await databaseAdapter.getTemplate(templateId);
      if (!template) {
        throw new Error(`Template not found: ${templateId}`);
      }

      // Generate configuration using template method or merge
      let configuration;
      if (template.generateConfiguration && typeof template.generateConfiguration === 'function') {
        configuration = template.generateConfiguration(customizations);
      } else {
        configuration = this.mergeConfig(template.template, customizations);
      }
      
      // Validate the generated configuration
      const validation = await this.validateConfiguration(configuration);
      if (!validation.valid) {
        throw new Error(`Generated configuration validation failed: ${validation.errors.join(', ')}`);
      }

      // Update template usage
      await databaseAdapter.incrementTemplateUsage(templateId, true, customizations);

      return configuration;
    } catch (error) {
      console.error('Failed to generate from template:', error);
      // Update template usage with failure
      await databaseAdapter.incrementTemplateUsage(templateId, false, customizations);
      throw error;
    }
  }

  /**
   * Get configuration history
   */
  async getConfigHistory(environment, limit = 50) {
    return await databaseAdapter.getConfigHistory(environment, limit);
  }

  /**
   * Rollback to previous configuration
   */
  async rollbackConfig(environment, targetVersion, rolledBackBy) {
    try {
      // Get the configuration history to find the target version
      const history = await this.getConfigHistory(environment, 100);
      const targetConfig = history.find(config => config.version === targetVersion);

      if (!targetConfig) {
        throw new Error(`Configuration version ${targetVersion} not found for ${environment}`);
      }

      // Create new config with the target configuration
      const config = await this.createConfig(
        environment,
        targetConfig.configuration,
        rolledBackBy
      );

      await this.logAudit('CONFIG_ROLLBACK', rolledBackBy, {
        environment,
        fromVersion: this.activeConfigs.get(environment)?.version,
        toVersion: targetVersion,
        configId: config.id || config._id
      });

      return config;
    } catch (error) {
      console.error('Failed to rollback config:', error);
      throw error;
    }
  }

  /**
   * Validate configuration
   */
  async validateConfiguration(configuration) {
    const errors = [];
    const warnings = [];

    try {
      // Basic structure validation
      if (!configuration.automation) {
        errors.push('automation section is required');
      }

      if (!configuration.contentGeneration) {
        errors.push('contentGeneration section is required');
      }

      if (!configuration.scheduling) {
        errors.push('scheduling section is required');
      }

      // Safety checks validation
      if (configuration.automation?.safetyChecks) {
        const safety = configuration.automation.safetyChecks;
        
        if (safety.maxPostsPerHour > 10) {
          warnings.push('maxPostsPerHour is very high (>10), consider reducing');
        }

        if (safety.maxPostsPerDay > 50) {
          warnings.push('maxPostsPerDay is very high (>50), consider reducing');
        }

        if (safety.duplicateContentThreshold < 0.5) {
          warnings.push('duplicateContentThreshold is low (<0.5), may allow similar content');
        }
      }

      // Content generation validation
      if (configuration.contentGeneration) {
        const content = configuration.contentGeneration;
        
        if (content.lengthRange?.max > 5000) {
          warnings.push('Content length maximum is very high (>5000 words)');
        }

        if (!['gemini', 'perplexity', 'mixed'].includes(content.aiProvider)) {
          errors.push('Invalid AI provider specified');
        }
      }

      // Scheduling validation
      if (configuration.scheduling) {
        const scheduling = configuration.scheduling;
        
        if (!['intelligent', 'fixed', 'random'].includes(scheduling.strategy)) {
          errors.push('Invalid scheduling strategy');
        }

        if (scheduling.batchSize > 20) {
          warnings.push('Batch size is very high (>20)');
        }
      }

      return {
        valid: errors.length === 0,
        errors,
        warnings
      };
    } catch (error) {
      return {
        valid: false,
        errors: [`Validation error: ${error.message}`],
        warnings
      };
    }
  }

  /**
   * Perform safety check before applying configuration
   */
  async performSafetyCheck(currentConfig, newConfig) {
    const warnings = [];
    const critical = [];

    try {
      // Check for significant changes in posting frequency
      const currentRate = currentConfig.automation?.safetyChecks?.maxPostsPerHour || 2;
      const newRate = newConfig.automation?.safetyChecks?.maxPostsPerHour || 2;
      
      if (newRate > currentRate * 3) {
        warnings.push(`Posting rate increased significantly from ${currentRate} to ${newRate} per hour`);
      }

      // Check for disabled safety features
      if (currentConfig.automation?.safetyChecks?.enabled && !newConfig.automation?.safetyChecks?.enabled) {
        critical.push('Safety checks are being disabled');
      }

      // Check for quality threshold reductions
      const currentQuality = currentConfig.contentGeneration?.qualityThreshold || 0.8;
      const newQuality = newConfig.contentGeneration?.qualityThreshold || 0.8;
      
      if (newQuality < currentQuality - 0.2) {
        warnings.push(`Content quality threshold reduced significantly from ${currentQuality} to ${newQuality}`);
      }

      return {
        safe: critical.length === 0,
        warnings: [...warnings, ...critical],
        critical
      };
    } catch (error) {
      return {
        safe: false,
        warnings: [`Safety check error: ${error.message}`],
        critical: [`Safety check failed: ${error.message}`]
      };
    }
  }

  /**
   * Register service for configuration updates
   */
  registerConfigWatcher(serviceName, callback) {
    this.configWatchers.add({ serviceName, callback });
    console.log(`Registered config watcher: ${serviceName}`);
  }

  /**
   * Unregister service from configuration updates
   */
  unregisterConfigWatcher(serviceName) {
    this.configWatchers = new Set(
      Array.from(this.configWatchers).filter(w => w.serviceName !== serviceName)
    );
    console.log(`Unregistered config watcher: ${serviceName}`);
  }

  /**
   * Notify all watchers of configuration changes
   */
  notifyConfigChange(environment, configuration) {
    const changeEvent = {
      environment,
      configuration,
      timestamp: new Date(),
      changeId: `${environment}-${Date.now()}`
    };

    // Emit event
    this.emit('configChanged', changeEvent);

    // Notify registered watchers
    this.configWatchers.forEach(watcher => {
      try {
        watcher.callback(changeEvent);
      } catch (error) {
        console.error(`Failed to notify watcher ${watcher.serviceName}:`, error);
      }
    });

    this.lastUpdateTimestamp = new Date();
    console.log(`Configuration update broadcast for ${environment}`);
  }

  /**
   * Deep merge configurations
   */
  mergeConfig(base, updates) {
    const merged = JSON.parse(JSON.stringify(base)); // Deep clone
    
    const deepMerge = (target, source) => {
      for (const key in source) {
        if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
          if (!target[key]) target[key] = {};
          deepMerge(target[key], source[key]);
        } else {
          target[key] = source[key];
        }
      }
    };

    deepMerge(merged, updates);
    return merged;
  }

  /**
   * Get configuration differences
   */
  getConfigDiff(oldConfig, newConfig) {
    const changes = [];
    
    const findDifferences = (obj1, obj2, path = '') => {
      const keys = new Set([...Object.keys(obj1 || {}), ...Object.keys(obj2 || {})]);
      
      keys.forEach(key => {
        const currentPath = path ? `${path}.${key}` : key;
        const val1 = obj1?.[key];
        const val2 = obj2?.[key];
        
        if (val1 !== val2) {
          if (typeof val1 === 'object' && typeof val2 === 'object' && val1 && val2) {
            findDifferences(val1, val2, currentPath);
          } else {
            changes.push({
              path: currentPath,
              old: val1,
              new: val2,
              type: val1 === undefined ? 'added' : val2 === undefined ? 'removed' : 'modified'
            });
          }
        }
      });
    };

    findDifferences(oldConfig, newConfig);
    return changes;
  }

  /**
   * Get next version number for environment
   */
  async getNextVersion(environment) {
    return await databaseAdapter.getNextConfigVersion(environment);
  }

  /**
   * Log audit trail
   */
  async logAudit(action, user, metadata = {}) {
    try {
      await databaseAdapter.logAudit(user, action, 'automation_config', metadata);
    } catch (error) {
      console.error('Failed to log audit:', error);
    }
  }

  /**
   * Get system status
   */
  getSystemStatus() {
    return {
      activeEnvironments: Array.from(this.activeConfigs.keys()),
      totalProfiles: this.profiles.size,
      totalTemplates: this.templates.size,
      totalWatchers: this.configWatchers.size,
      lastUpdate: this.lastUpdateTimestamp,
      memoryUsage: process.memoryUsage()
    };
  }

  /**
   * Export configuration
   */
  async exportConfig(environment, includeHistory = false) {
    const config = await this.getConfigWithMetadata(environment);
    const exportData = {
      environment,
      configuration: config.configuration,
      version: config.version,
      createdAt: config.createdAt,
      createdBy: config.createdBy,
      exportedAt: new Date(),
      exportedBy: 'system'
    };

    if (includeHistory) {
      exportData.history = await this.getConfigHistory(environment);
    }

    return exportData;
  }

  /**
   * Import configuration
   */
  async importConfig(importData, importedBy, options = {}) {
    try {
      const { environment, configuration } = importData;
      
      if (options.validateOnly) {
        return await this.validateConfiguration(configuration);
      }

      const config = await this.createConfig(
        environment,
        configuration,
        importedBy
      );

      await this.logAudit('CONFIG_IMPORTED', importedBy, {
        environment,
        importSource: importData.exportedBy || 'unknown',
        configId: config._id
      });

      return config;
    } catch (error) {
      console.error('Failed to import config:', error);
      throw error;
    }
  }
}

module.exports = AutomationConfigService;