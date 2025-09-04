const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class InHouseDatabase {
  constructor(dbPath = './database/automation_config.db') {
    this.dbPath = path.resolve(dbPath);
    this.db = null;
    this.isInitialized = false;
    
    // Ensure database directory exists
    const dbDir = path.dirname(this.dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    
    this.connect();
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) {
          console.error('Error connecting to SQLite database:', err);
          reject(err);
        } else {
          console.log('Connected to in-house SQLite database');
          this.initializeTables().then(() => {
            this.isInitialized = true;
            resolve();
          }).catch(reject);
        }
      });
    });
  }

  async initializeTables() {
    const tables = [
      // Automation Configurations Table
      `CREATE TABLE IF NOT EXISTS automation_configs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        environment TEXT NOT NULL,
        configuration TEXT NOT NULL,
        profile_id INTEGER,
        version INTEGER NOT NULL,
        active BOOLEAN DEFAULT 1,
        created_by TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        deactivated_at DATETIME,
        checksum TEXT,
        tags TEXT,
        description TEXT,
        source TEXT DEFAULT 'manual',
        validated_at DATETIME,
        last_applied_at DATETIME,
        rollback_count INTEGER DEFAULT 0,
        FOREIGN KEY (profile_id) REFERENCES automation_profiles (id)
      )`,
      
      // Automation Profiles Table
      `CREATE TABLE IF NOT EXISTS automation_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        description TEXT NOT NULL,
        configuration TEXT NOT NULL,
        category TEXT DEFAULT 'custom',
        tags TEXT,
        active BOOLEAN DEFAULT 1,
        is_default BOOLEAN DEFAULT 0,
        created_by TEXT NOT NULL,
        times_used INTEGER DEFAULT 0,
        last_used_at DATETIME,
        version TEXT DEFAULT '1.0.0',
        author TEXT,
        source TEXT DEFAULT 'manual',
        difficulty TEXT DEFAULT 'intermediate',
        is_valid BOOLEAN DEFAULT 1,
        last_validated_at DATETIME,
        validation_errors TEXT,
        validation_warnings TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Configuration Templates Table
      `CREATE TABLE IF NOT EXISTS config_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT NOT NULL,
        template TEXT NOT NULL,
        category TEXT DEFAULT 'custom',
        type TEXT DEFAULT 'partial',
        tags TEXT,
        difficulty TEXT DEFAULT 'intermediate',
        active BOOLEAN DEFAULT 1,
        is_official BOOLEAN DEFAULT 0,
        created_by TEXT NOT NULL,
        times_used INTEGER DEFAULT 0,
        last_used_at DATETIME,
        success_rate REAL DEFAULT 0,
        average_rating REAL DEFAULT 0,
        total_ratings INTEGER DEFAULT 0,
        version TEXT DEFAULT '1.0.0',
        author TEXT,
        documentation TEXT,
        requirements TEXT,
        customization_variables TEXT,
        is_valid BOOLEAN DEFAULT 1,
        last_validated_at DATETIME,
        validation_errors TEXT,
        validation_warnings TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      // Profile Usage History
      `CREATE TABLE IF NOT EXISTS profile_usage_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        profile_id INTEGER NOT NULL,
        environment TEXT NOT NULL,
        used_by TEXT NOT NULL,
        used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (profile_id) REFERENCES automation_profiles (id)
      )`,
      
      // Template Usage History
      `CREATE TABLE IF NOT EXISTS template_usage_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id INTEGER NOT NULL,
        used_by TEXT NOT NULL,
        successful BOOLEAN DEFAULT 1,
        customizations TEXT,
        used_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (template_id) REFERENCES config_templates (id)
      )`,
      
      // Template Ratings
      `CREATE TABLE IF NOT EXISTS template_ratings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        template_id INTEGER NOT NULL,
        rating INTEGER NOT NULL CHECK (rating >= 0 AND rating <= 5),
        comment TEXT,
        rated_by TEXT NOT NULL,
        rated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (template_id) REFERENCES config_templates (id)
      )`,
      
      // Audit Log
      `CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        action TEXT NOT NULL,
        resource_type TEXT NOT NULL,
        resource_id TEXT,
        metadata TEXT,
        ip_address TEXT,
        user_agent TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    ];

    const indexes = [
      'CREATE INDEX IF NOT EXISTS idx_automation_configs_env_active ON automation_configs (environment, active)',
      'CREATE INDEX IF NOT EXISTS idx_automation_configs_version ON automation_configs (environment, version)',
      'CREATE INDEX IF NOT EXISTS idx_automation_profiles_category ON automation_profiles (category, active)',
      'CREATE INDEX IF NOT EXISTS idx_automation_profiles_name ON automation_profiles (name)',
      'CREATE INDEX IF NOT EXISTS idx_config_templates_category ON config_templates (category, active)',
      'CREATE INDEX IF NOT EXISTS idx_config_templates_type ON config_templates (type, active)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_user_action ON audit_logs (user_id, action)',
      'CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs (timestamp)'
    ];

    try {
      // Create tables
      for (const table of tables) {
        await this.run(table);
      }
      
      // Create indexes
      for (const index of indexes) {
        await this.run(index);
      }
      
      console.log('Database tables and indexes created successfully');
      
      // Initialize with default data
      await this.insertDefaultData();
      
    } catch (error) {
      console.error('Error initializing database tables:', error);
      throw error;
    }
  }

  async insertDefaultData() {
    // Insert default configuration templates
    const defaultTemplates = [
      {
        name: 'Basic Blog Automation',
        description: 'Simple automation setup for regular blog posting',
        template: JSON.stringify({
          automation: {
            enabled: true,
            mode: 'scheduled',
            safetyChecks: {
              enabled: true,
              maxPostsPerHour: 1,
              maxPostsPerDay: 3
            }
          },
          contentGeneration: {
            aiProvider: 'gemini',
            qualityThreshold: 0.8,
            lengthRange: { min: 500, max: 1500 }
          },
          scheduling: {
            strategy: 'fixed',
            timeZone: 'America/New_York',
            optimalTimes: [{ day: 'monday', hours: [9] }]
          }
        }),
        category: 'starter',
        type: 'full',
        difficulty: 'beginner',
        is_official: 1,
        created_by: 'system'
      },
      {
        name: 'High Volume Content',
        description: 'High-frequency posting with quality controls',
        template: JSON.stringify({
          automation: {
            enabled: true,
            mode: 'continuous',
            safetyChecks: {
              enabled: true,
              maxPostsPerHour: 3,
              maxPostsPerDay: 15
            }
          },
          contentGeneration: {
            aiProvider: 'mixed',
            qualityThreshold: 0.7,
            lengthRange: { min: 800, max: 2000 }
          },
          scheduling: {
            strategy: 'intelligent',
            batchSize: 8
          }
        }),
        category: 'high-volume',
        type: 'full',
        difficulty: 'advanced',
        is_official: 1,
        created_by: 'system'
      }
    ];

    // Check if templates already exist
    const existingCount = await this.get('SELECT COUNT(*) as count FROM config_templates WHERE is_official = 1');
    
    if (existingCount.count === 0) {
      for (const template of defaultTemplates) {
        await this.run(`
          INSERT INTO config_templates 
          (name, description, template, category, type, difficulty, is_official, created_by)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          template.name,
          template.description,
          template.template,
          template.category,
          template.type,
          template.difficulty,
          template.is_official,
          template.created_by
        ]);
      }
      console.log('Default templates inserted');
    }
  }

  // Wrapper methods for database operations
  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          console.error('Database run error:', err);
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          console.error('Database get error:', err);
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          console.error('Database all error:', err);
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  // AutomationConfig methods
  async createAutomationConfig(data) {
    const {
      environment,
      configuration,
      profileId,
      version,
      createdBy,
      tags = [],
      description = '',
      source = 'manual'
    } = data;

    const configJson = JSON.stringify(configuration);
    const tagsJson = JSON.stringify(tags);
    const crypto = require('crypto');
    const checksum = crypto.createHash('sha256').update(configJson).digest('hex');

    // Deactivate previous configs for this environment
    await this.run(
      'UPDATE automation_configs SET active = 0, deactivated_at = CURRENT_TIMESTAMP WHERE environment = ? AND active = 1',
      [environment]
    );

    const result = await this.run(`
      INSERT INTO automation_configs 
      (environment, configuration, profile_id, version, created_by, checksum, tags, description, source, validated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [environment, configJson, profileId, version, createdBy, checksum, tagsJson, description, source]);

    return { id: result.id, ...data };
  }

  async findActiveAutomationConfig(environment) {
    const config = await this.get(
      'SELECT * FROM automation_configs WHERE environment = ? AND active = 1',
      [environment]
    );

    if (config) {
      config.configuration = JSON.parse(config.configuration);
      config.tags = config.tags ? JSON.parse(config.tags) : [];
    }

    return config;
  }

  async getAutomationConfigHistory(environment, limit = 20) {
    const configs = await this.all(`
      SELECT ac.*, ap.name as profile_name, ap.description as profile_description
      FROM automation_configs ac
      LEFT JOIN automation_profiles ap ON ac.profile_id = ap.id
      WHERE ac.environment = ?
      ORDER BY ac.version DESC
      LIMIT ?
    `, [environment, limit]);

    return configs.map(config => {
      config.configuration = JSON.parse(config.configuration);
      config.tags = config.tags ? JSON.parse(config.tags) : [];
      return config;
    });
  }

  async getNextConfigVersion(environment) {
    const result = await this.get(
      'SELECT MAX(version) as max_version FROM automation_configs WHERE environment = ?',
      [environment]
    );
    return (result?.max_version || 0) + 1;
  }

  // AutomationProfile methods
  async createAutomationProfile(data) {
    const {
      name,
      description,
      configuration,
      category = 'custom',
      tags = [],
      createdBy,
      version = '1.0.0',
      author = '',
      difficulty = 'intermediate'
    } = data;

    const configJson = JSON.stringify(configuration);
    const tagsJson = JSON.stringify(tags);

    const result = await this.run(`
      INSERT INTO automation_profiles 
      (name, description, configuration, category, tags, created_by, version, author, difficulty, last_validated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [name, description, configJson, category, tagsJson, createdBy, version, author, difficulty]);

    return { id: result.id, ...data };
  }

  async findAutomationProfiles(filters = {}) {
    let sql = 'SELECT * FROM automation_profiles WHERE active = 1';
    const params = [];

    if (filters.category) {
      sql += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters.difficulty) {
      sql += ' AND difficulty = ?';
      params.push(filters.difficulty);
    }

    if (filters.createdBy) {
      sql += ' AND created_by = ?';
      params.push(filters.createdBy);
    }

    sql += ' ORDER BY times_used DESC, created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    const profiles = await this.all(sql, params);
    
    return profiles.map(profile => {
      profile.configuration = JSON.parse(profile.configuration);
      profile.tags = profile.tags ? JSON.parse(profile.tags) : [];
      return profile;
    });
  }

  async incrementProfileUsage(profileId, environment, usedBy) {
    await this.run(
      'UPDATE automation_profiles SET times_used = times_used + 1, last_used_at = CURRENT_TIMESTAMP WHERE id = ?',
      [profileId]
    );

    await this.run(`
      INSERT INTO profile_usage_history (profile_id, environment, used_by)
      VALUES (?, ?, ?)
    `, [profileId, environment, usedBy]);
  }

  // ConfigTemplate methods
  async createConfigTemplate(data) {
    const {
      name,
      description,
      template,
      category = 'custom',
      type = 'partial',
      difficulty = 'intermediate',
      createdBy,
      tags = [],
      isOfficial = false,
      version = '1.0.0',
      author = '',
      documentation = '',
      requirements = []
    } = data;

    const templateJson = JSON.stringify(template);
    const tagsJson = JSON.stringify(tags);
    const requirementsJson = JSON.stringify(requirements);

    const result = await this.run(`
      INSERT INTO config_templates 
      (name, description, template, category, type, difficulty, created_by, tags, is_official, version, author, documentation, requirements, last_validated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `, [name, description, templateJson, category, type, difficulty, createdBy, tagsJson, isOfficial ? 1 : 0, version, author, documentation, requirementsJson]);

    return { id: result.id, ...data };
  }

  async findConfigTemplates(filters = {}) {
    let sql = 'SELECT * FROM config_templates WHERE active = 1';
    const params = [];

    if (filters.category) {
      sql += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters.type) {
      sql += ' AND type = ?';
      params.push(filters.type);
    }

    if (filters.difficulty) {
      sql += ' AND difficulty = ?';
      params.push(filters.difficulty);
    }

    if (filters.isOfficial !== undefined) {
      sql += ' AND is_official = ?';
      params.push(filters.isOfficial ? 1 : 0);
    }

    if (filters.search) {
      sql += ' AND (name LIKE ? OR description LIKE ? OR tags LIKE ?)';
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    sql += ' ORDER BY average_rating DESC, times_used DESC, created_at DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    const templates = await this.all(sql, params);
    
    return templates.map(template => {
      template.template = JSON.parse(template.template);
      template.tags = template.tags ? JSON.parse(template.tags) : [];
      template.requirements = template.requirements ? JSON.parse(template.requirements) : [];
      return template;
    });
  }

  async incrementTemplateUsage(templateId, successful = true, customizations = {}) {
    const template = await this.get('SELECT times_used, success_rate FROM config_templates WHERE id = ?', [templateId]);
    
    if (template) {
      const newTimesUsed = template.times_used + 1;
      const currentSuccesses = Math.round(template.success_rate * template.times_used);
      const newSuccesses = currentSuccesses + (successful ? 1 : 0);
      const newSuccessRate = newSuccesses / newTimesUsed;

      await this.run(`
        UPDATE config_templates 
        SET times_used = ?, success_rate = ?, last_used_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `, [newTimesUsed, newSuccessRate, templateId]);

      // Record usage history
      await this.run(`
        INSERT INTO template_usage_history (template_id, successful, customizations)
        VALUES (?, ?, ?)
      `, [templateId, successful ? 1 : 0, JSON.stringify(customizations)]);
    }
  }

  async addTemplateRating(templateId, rating, comment = '', ratedBy = '') {
    if (rating < 0 || rating > 5) {
      throw new Error('Rating must be between 0 and 5');
    }

    // Add the rating
    await this.run(`
      INSERT INTO template_ratings (template_id, rating, comment, rated_by)
      VALUES (?, ?, ?, ?)
    `, [templateId, rating, comment, ratedBy]);

    // Update average rating
    const stats = await this.get(`
      SELECT AVG(rating) as avg_rating, COUNT(*) as total_ratings
      FROM template_ratings
      WHERE template_id = ?
    `, [templateId]);

    await this.run(`
      UPDATE config_templates 
      SET average_rating = ?, total_ratings = ?
      WHERE id = ?
    `, [stats.avg_rating, stats.total_ratings, templateId]);
  }

  // Audit log methods
  async logAudit(userId, action, resourceType, metadata = {}) {
    await this.run(`
      INSERT INTO audit_logs (user_id, action, resource_type, metadata)
      VALUES (?, ?, ?, ?)
    `, [userId, action, resourceType, JSON.stringify(metadata)]);
  }

  async getAuditLogs(filters = {}) {
    let sql = 'SELECT * FROM audit_logs WHERE 1=1';
    const params = [];

    if (filters.userId) {
      sql += ' AND user_id = ?';
      params.push(filters.userId);
    }

    if (filters.action) {
      sql += ' AND action = ?';
      params.push(filters.action);
    }

    if (filters.resourceType) {
      sql += ' AND resource_type = ?';
      params.push(filters.resourceType);
    }

    if (filters.from) {
      sql += ' AND timestamp >= ?';
      params.push(filters.from);
    }

    if (filters.to) {
      sql += ' AND timestamp <= ?';
      params.push(filters.to);
    }

    sql += ' ORDER BY timestamp DESC';

    if (filters.limit) {
      sql += ' LIMIT ?';
      params.push(filters.limit);
    }

    const logs = await this.all(sql, params);
    
    return logs.map(log => {
      log.metadata = log.metadata ? JSON.parse(log.metadata) : {};
      return log;
    });
  }

  // Cleanup and maintenance
  async cleanup() {
    // Clean up old audit logs (keep last 30 days)
    await this.run(`
      DELETE FROM audit_logs 
      WHERE timestamp < datetime('now', '-30 days')
    `);

    // Clean up old usage history
    await this.run(`
      DELETE FROM profile_usage_history 
      WHERE used_at < datetime('now', '-90 days')
    `);

    await this.run(`
      DELETE FROM template_usage_history 
      WHERE used_at < datetime('now', '-90 days')
    `);

    console.log('Database cleanup completed');
  }

  async close() {
    return new Promise((resolve) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) {
            console.error('Error closing database:', err);
          } else {
            console.log('Database connection closed');
          }
          resolve();
        });
      } else {
        resolve();
      }
    });
  }

  // Health check
  async healthCheck() {
    try {
      await this.get('SELECT 1');
      return {
        status: 'healthy',
        database: 'sqlite',
        path: this.dbPath,
        initialized: this.isInitialized
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        database: 'sqlite',
        error: error.message
      };
    }
  }
}

module.exports = InHouseDatabase;