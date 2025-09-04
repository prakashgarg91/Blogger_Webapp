const ValidationEngine = require('./validationEngine');
const VersioningService = require('./versioningService');
const AuditLogger = require('./auditLogger');

class ConfigurationService {
  constructor() {
    this.currentConfig = {};
    this.validationEngine = new ValidationEngine();
    this.versioningService = new VersioningService();
    this.auditLogger = new AuditLogger();
  }

  async updateConfig(newConfig, user) {
    // Validate configuration
    const validationResult = this.validationEngine.validateConfig(newConfig);
    if (!validationResult.valid) {
      throw new Error(`Validation failed: ${validationResult.errors.join(', ')}`);
    }

    // Create version snapshot
    const prevConfig = { ...this.currentConfig };
    const version = this.versioningService.commit(newConfig, user);

    // Apply changes
    this.currentConfig = newConfig;

    // Log audit trail
    this.auditLogger.logChange(
      user,
      'UPDATE_CONFIG',
      'global',
      prevConfig,
      newConfig
    );

    // Notify services (implementation would vary)
    this.notifyServices(newConfig);

    return {
      success: true,
      version,
      timestamp: new Date().toISOString()
    };
  }

  getCurrentConfig() {
    return { ...this.currentConfig };
  }

  getConfigHistory() {
    return this.versioningService.getHistory();
  }

  rollbackConfig(versionId, user) {
    const targetConfig = this.versioningService.getVersion(versionId);
    if (!targetConfig) throw new Error('Version not found');

    return this.updateConfig(targetConfig, user);
  }

  notifyServices(config) {
    // Implementation would use message queue or service discovery
    // to push updates to all backend services
    console.log(`[ConfigService] Broadcasting new configuration to services`);
  }
}

module.exports = ConfigurationService;