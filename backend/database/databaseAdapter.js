const InHouseDatabase = require('./inHouseDatabase');
const AutomationConfig = require('../models/AutomationConfig');
const AutomationProfile = require('../models/AutomationProfile');
const ConfigTemplate = require('../models/ConfigTemplate');
const AuditLog = require('../models/AuditLog');

class DatabaseAdapter {
  constructor() {
    this.useInHouse = false;
    this.inHouseDb = null;
    this.isInitialized = false;
    
    this.initializeDatabase();
  }

  async initializeDatabase() {
    try {
      // Try MongoDB first
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState === 1) {
        console.log('Using MongoDB database');
        this.useInHouse = false;
        this.isInitialized = true;
        return;
      }

      // Test MongoDB connection
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/blogger_webapp', {
        useNewUrlParser: true,
        useUnifiedTopology: true,
        serverSelectionTimeoutMS: 5000 // 5 second timeout
      });
      
      console.log('MongoDB connected successfully');
      this.useInHouse = false;
      this.isInitialized = true;
    } catch (error) {
      console.warn('MongoDB not available, falling back to in-house database:', error.message);
      
      // Initialize in-house database
      this.inHouseDb = new InHouseDatabase();
      await new Promise(resolve => setTimeout(resolve, 100)); // Small delay for initialization
      this.useInHouse = true;
      this.isInitialized = true;
    }
  }

  async waitForInitialization() {
    while (!this.isInitialized) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  // Configuration methods
  async createConfig(environment, configuration, createdBy, profileId = null) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      const version = await this.getNextConfigVersion(environment);
      return await this.inHouseDb.createAutomationConfig({
        environment,
        configuration,
        profileId,
        version,
        createdBy,
        source: profileId ? 'profile' : 'manual'
      });
    } else {
      // MongoDB implementation
      const version = await this.getNextConfigVersion(environment);
      
      // Deactivate current configs
      await AutomationConfig.updateMany(
        { environment, active: true },
        { active: false, deactivatedAt: new Date() }
      );

      const config = new AutomationConfig({
        environment,
        configuration,
        profileId,
        version,
        createdBy,
        active: true,
        metadata: {
          source: profileId ? 'profile' : 'manual',
          validatedAt: new Date()
        }
      });

      return await config.save();
    }
  }

  async getActiveConfig(environment) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.findActiveAutomationConfig(environment);
    } else {
      const config = await AutomationConfig.findOne({ environment, active: true })
        .populate('profileId', 'name description');
      return config;
    }
  }

  async getConfigHistory(environment, limit = 20) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.getAutomationConfigHistory(environment, limit);
    } else {
      return await AutomationConfig.find({ environment })
        .sort({ version: -1 })
        .limit(limit)
        .populate('profileId', 'name description');
    }
  }

  async getNextConfigVersion(environment) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.getNextConfigVersion(environment);
    } else {
      const latestConfig = await AutomationConfig.findOne({ environment })
        .sort({ version: -1 });
      return latestConfig ? latestConfig.version + 1 : 1;
    }
  }

  // Profile methods
  async createProfile(profileData) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.createAutomationProfile(profileData);
    } else {
      const profile = new AutomationProfile(profileData);
      return await profile.save();
    }
  }

  async findProfiles(filters = {}) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.findAutomationProfiles(filters);
    } else {
      let query = { active: true };
      
      if (filters.category) query.category = filters.category;
      if (filters.difficulty) query.difficulty = filters.difficulty;
      if (filters.createdBy) query.createdBy = filters.createdBy;

      let mongoQuery = AutomationProfile.find(query)
        .sort({ 'usage.timesUsed': -1, createdAt: -1 });

      if (filters.limit) mongoQuery = mongoQuery.limit(filters.limit);

      return await mongoQuery.exec();
    }
  }

  async getProfile(profileId) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      const profiles = await this.inHouseDb.findAutomationProfiles({ limit: 1 });
      return profiles.find(p => p.id == profileId);
    } else {
      return await AutomationProfile.findById(profileId);
    }
  }

  async incrementProfileUsage(profileId, environment, usedBy) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      await this.inHouseDb.incrementProfileUsage(profileId, environment, usedBy);
    } else {
      const profile = await AutomationProfile.findById(profileId);
      if (profile) {
        await profile.incrementUsage(environment, usedBy);
      }
    }
  }

  // Template methods
  async createTemplate(templateData) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.createConfigTemplate(templateData);
    } else {
      const template = new ConfigTemplate(templateData);
      return await template.save();
    }
  }

  async findTemplates(filters = {}) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.findConfigTemplates(filters);
    } else {
      let query = { active: true };
      
      if (filters.category) query.category = filters.category;
      if (filters.type) query.type = filters.type;
      if (filters.difficulty) query.difficulty = filters.difficulty;
      if (filters.isOfficial !== undefined) query.isOfficial = filters.isOfficial;
      
      if (filters.search) {
        query.$or = [
          { name: { $regex: filters.search, $options: 'i' } },
          { description: { $regex: filters.search, $options: 'i' } },
          { tags: { $in: [new RegExp(filters.search, 'i')] } }
        ];
      }

      let mongoQuery = ConfigTemplate.find(query)
        .sort({ 'usage.averageRating': -1, 'usage.timesUsed': -1 });

      if (filters.limit) mongoQuery = mongoQuery.limit(filters.limit);

      return await mongoQuery.exec();
    }
  }

  async getTemplate(templateId) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      const templates = await this.inHouseDb.findConfigTemplates({ limit: 1000 });
      const template = templates.find(t => t.id == templateId);
      
      if (template) {
        // Add methods for compatibility
        template.generateConfiguration = function(customizations = {}) {
          return this.template; // Simplified for in-house DB
        };
      }
      
      return template;
    } else {
      return await ConfigTemplate.findById(templateId);
    }
  }

  async incrementTemplateUsage(templateId, successful = true, customizations = {}) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      await this.inHouseDb.incrementTemplateUsage(templateId, successful, customizations);
    } else {
      const template = await ConfigTemplate.findById(templateId);
      if (template) {
        await template.incrementUsage(successful);
      }
    }
  }

  async addTemplateRating(templateId, rating, comment = '', ratedBy = '') {
    await this.waitForInitialization();

    if (this.useInHouse) {
      await this.inHouseDb.addTemplateRating(templateId, rating, comment, ratedBy);
    } else {
      const template = await ConfigTemplate.findById(templateId);
      if (template) {
        await template.addRating(rating);
      }
    }
  }

  // Audit log methods
  async logAudit(userId, action, resourceType, metadata = {}) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      await this.inHouseDb.logAudit(userId, action, resourceType, metadata);
    } else {
      const auditLog = new AuditLog({
        userId,
        action,
        resourceType,
        metadata,
        timestamp: new Date()
      });
      await auditLog.save();
    }
  }

  async getAuditLogs(filters = {}) {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.getAuditLogs(filters);
    } else {
      let query = {};
      
      if (filters.userId) query.userId = filters.userId;
      if (filters.action) query.action = filters.action;
      if (filters.resourceType) query.resourceType = filters.resourceType;
      if (filters.from) query.timestamp = { ...query.timestamp, $gte: new Date(filters.from) };
      if (filters.to) query.timestamp = { ...query.timestamp, $lte: new Date(filters.to) };

      let mongoQuery = AuditLog.find(query).sort({ timestamp: -1 });
      
      if (filters.limit) mongoQuery = mongoQuery.limit(filters.limit);

      return await mongoQuery.exec();
    }
  }

  // Utility methods
  async healthCheck() {
    await this.waitForInitialization();

    if (this.useInHouse) {
      return await this.inHouseDb.healthCheck();
    } else {
      try {
        const mongoose = require('mongoose');
        const isConnected = mongoose.connection.readyState === 1;
        
        if (isConnected) {
          // Try a simple query
          await AutomationConfig.findOne({}).limit(1);
          return {
            status: 'healthy',
            database: 'mongodb',
            connection: mongoose.connection.name
          };
        } else {
          return {
            status: 'unhealthy',
            database: 'mongodb',
            error: 'Not connected'
          };
        }
      } catch (error) {
        return {
          status: 'unhealthy',
          database: 'mongodb',
          error: error.message
        };
      }
    }
  }

  async cleanup() {
    await this.waitForInitialization();

    if (this.useInHouse) {
      await this.inHouseDb.cleanup();
    } else {
      // MongoDB cleanup
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      await AuditLog.deleteMany({ timestamp: { $lt: thirtyDaysAgo } });
      console.log('MongoDB cleanup completed');
    }
  }

  async close() {
    if (this.useInHouse && this.inHouseDb) {
      await this.inHouseDb.close();
    }
  }

  // Get database type for client info
  getDatabaseType() {
    return this.useInHouse ? 'sqlite' : 'mongodb';
  }

  async getStats() {
    await this.waitForInitialization();

    if (this.useInHouse) {
      const [configs, profiles, templates, auditLogs] = await Promise.all([
        this.inHouseDb.all('SELECT COUNT(*) as count FROM automation_configs'),
        this.inHouseDb.all('SELECT COUNT(*) as count FROM automation_profiles WHERE active = 1'),
        this.inHouseDb.all('SELECT COUNT(*) as count FROM config_templates WHERE active = 1'),
        this.inHouseDb.all('SELECT COUNT(*) as count FROM audit_logs WHERE timestamp >= datetime("now", "-7 days")')
      ]);

      return {
        database: 'sqlite',
        totalConfigs: configs[0].count,
        activeProfiles: profiles[0].count,
        activeTemplates: templates[0].count,
        recentAuditLogs: auditLogs[0].count
      };
    } else {
      const [totalConfigs, activeProfiles, activeTemplates, recentAuditLogs] = await Promise.all([
        AutomationConfig.countDocuments({}),
        AutomationProfile.countDocuments({ active: true }),
        ConfigTemplate.countDocuments({ active: true }),
        AuditLog.countDocuments({ 
          timestamp: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } 
        })
      ]);

      return {
        database: 'mongodb',
        totalConfigs,
        activeProfiles,
        activeTemplates,
        recentAuditLogs
      };
    }
  }
}

// Create singleton instance
const databaseAdapter = new DatabaseAdapter();

module.exports = databaseAdapter;