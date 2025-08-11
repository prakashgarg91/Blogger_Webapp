const crypto = require('crypto');
const mongoose = require('mongoose');
const ConfigVersion = require('../models/ConfigVersion');

class VersioningService {
  constructor() {
    this.configVersions = new Map(); // In-memory cache
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;
    
    try {
      // Load existing versions from DB
      const versions = await ConfigVersion.find().sort({ timestamp: -1 });
      versions.forEach(version => {
        this.configVersions.set(version.versionId, version);
      });
      this.isInitialized = true;
    } catch (error) {
      console.error('VersioningService initialization failed:', error.message);
      // Continue without database versions for development
    }
  }

  generateVersionId(config) {
    const configString = JSON.stringify(config);
    return crypto.createHash('sha256').update(configString).digest('hex').substring(0, 12);
  }

  async commit(config, user) {
    await this.initialize(); // Ensure initialized
    
    const versionId = this.generateVersionId(config);
    
    if (this.configVersions.has(versionId)) {
      return versionId; // Already exists
    }

    const newVersion = new ConfigVersion({
      versionId,
      configData: config,
      createdBy: user.id || user.email,
      timestamp: new Date()
    });

    await newVersion.save();
    this.configVersions.set(versionId, newVersion);
    return versionId;
  }

  async getHistory(limit = 50) {
    await this.initialize(); // Ensure initialized
    
    return Array.from(this.configVersions.values())
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, limit);
  }

  async getVersion(versionId) {
    await this.initialize(); // Ensure initialized
    
    if (this.configVersions.has(versionId)) {
      return this.configVersions.get(versionId).configData;
    }
    
    // Check database if not in cache
    const version = await ConfigVersion.findOne({ versionId });
    if (version) {
      this.configVersions.set(versionId, version);
      return version.configData;
    }
    
    return null;
  }
}

module.exports = VersioningService;