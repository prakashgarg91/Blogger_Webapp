const express = require('express');
const router = express.Router();
const AutomationConfigService = require('../services/automationConfigService');
const databaseAdapter = require('../database/databaseAdapter');

// Create singleton instance of the configuration service
const automationConfigService = new AutomationConfigService();

// Middleware to extract user from request (simplified for demo)
const extractUser = (req, res, next) => {
  req.user = req.headers['x-user-id'] || req.body.userId || 'anonymous';
  next();
};

// Apply user extraction middleware
router.use(extractUser);

// ===== CONFIGURATION ROUTES =====

/**
 * Get current configuration for environment
 * GET /api/automation-config/config/:environment?
 */
router.get('/config/:environment?', async (req, res) => {
  try {
    const environment = req.params.environment || 'production';
    const config = automationConfigService.getConfig(environment);
    
    res.json({
      success: true,
      data: {
        environment,
        configuration: config,
        lastUpdate: automationConfigService.lastUpdateTimestamp
      }
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get configuration with full metadata
 * GET /api/automation-config/config/:environment/metadata
 */
router.get('/config/:environment/metadata', async (req, res) => {
  try {
    const { environment } = req.params;
    const config = await automationConfigService.getConfigWithMetadata(environment);
    
    res.json({
      success: true,
      data: config
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Create new configuration
 * POST /api/automation-config/config
 */
router.post('/config', async (req, res) => {
  try {
    const { environment, configuration, profileId, description, tags } = req.body;
    
    if (!environment || !configuration) {
      return res.status(400).json({
        success: false,
        error: 'Environment and configuration are required'
      });
    }

    const config = await automationConfigService.createConfig(
      environment,
      configuration,
      req.user,
      profileId
    );

    res.status(201).json({
      success: true,
      data: config,
      message: 'Configuration created successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Update configuration
 * PUT /api/automation-config/config/:environment
 */
router.put('/config/:environment', async (req, res) => {
  try {
    const { environment } = req.params;
    const { updates, safetyCheck = true } = req.body;
    
    if (!updates) {
      return res.status(400).json({
        success: false,
        error: 'Configuration updates are required'
      });
    }

    const config = await automationConfigService.updateConfig(
      environment,
      updates,
      req.user,
      { safetyCheck }
    );

    res.json({
      success: true,
      data: config,
      message: 'Configuration updated successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get configuration history
 * GET /api/automation-config/config/:environment/history
 */
router.get('/config/:environment/history', async (req, res) => {
  try {
    const { environment } = req.params;
    const limit = parseInt(req.query.limit) || 20;
    
    const history = await automationConfigService.getConfigHistory(environment, limit);
    
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Rollback configuration
 * POST /api/automation-config/config/:environment/rollback
 */
router.post('/config/:environment/rollback', async (req, res) => {
  try {
    const { environment } = req.params;
    const { targetVersion } = req.body;
    
    if (!targetVersion) {
      return res.status(400).json({
        success: false,
        error: 'Target version is required'
      });
    }

    const config = await automationConfigService.rollbackConfig(
      environment,
      targetVersion,
      req.user
    );

    res.json({
      success: true,
      data: config,
      message: `Configuration rolled back to version ${targetVersion}`
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Validate configuration
 * POST /api/automation-config/config/validate
 */
router.post('/config/validate', async (req, res) => {
  try {
    const { configuration } = req.body;
    
    if (!configuration) {
      return res.status(400).json({
        success: false,
        error: 'Configuration is required'
      });
    }

    const validation = await automationConfigService.validateConfiguration(configuration);
    
    res.json({
      success: true,
      data: validation
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Export configuration
 * GET /api/automation-config/config/:environment/export
 */
router.get('/config/:environment/export', async (req, res) => {
  try {
    const { environment } = req.params;
    const includeHistory = req.query.includeHistory === 'true';
    
    const exportData = await automationConfigService.exportConfig(environment, includeHistory);
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${environment}-config.json"`);
    res.json(exportData);
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Import configuration
 * POST /api/automation-config/config/import
 */
router.post('/config/import', async (req, res) => {
  try {
    const { importData, validateOnly = false } = req.body;
    
    if (!importData) {
      return res.status(400).json({
        success: false,
        error: 'Import data is required'
      });
    }

    const result = await automationConfigService.importConfig(
      importData,
      req.user,
      { validateOnly }
    );

    res.json({
      success: true,
      data: result,
      message: validateOnly ? 'Configuration validation complete' : 'Configuration imported successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// ===== PROFILE ROUTES =====

/**
 * Get all profiles
 * GET /api/automation-config/profiles
 */
router.get('/profiles', async (req, res) => {
  try {
    const { category, difficulty, limit } = req.query;
    const filters = {};
    
    if (category) filters.category = category;
    if (difficulty) filters.difficulty = difficulty;
    if (limit) filters.limit = parseInt(limit);
    
    const profiles = await databaseAdapter.findProfiles(filters);
    
    res.json({
      success: true,
      data: profiles
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get profile by ID
 * GET /api/automation-config/profiles/:id
 */
router.get('/profiles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const profile = await databaseAdapter.getProfile(id);
    
    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Profile not found'
      });
    }

    res.json({
      success: true,
      data: profile
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Create new profile
 * POST /api/automation-config/profiles
 */
router.post('/profiles', async (req, res) => {
  try {
    const { name, description, configuration, category, tags, difficulty } = req.body;
    
    if (!name || !description || !configuration) {
      return res.status(400).json({
        success: false,
        error: 'Name, description, and configuration are required'
      });
    }

    const profile = await automationConfigService.createProfile(
      name,
      description,
      configuration,
      req.user,
      tags || [],
      category || 'custom'
    );

    res.status(201).json({
      success: true,
      data: profile,
      message: 'Profile created successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Apply profile to environment
 * POST /api/automation-config/profiles/:id/apply
 */
router.post('/profiles/:id/apply', async (req, res) => {
  try {
    const { id } = req.params;
    const { environment } = req.body;
    
    if (!environment) {
      return res.status(400).json({
        success: false,
        error: 'Environment is required'
      });
    }

    const config = await automationConfigService.applyProfile(id, environment, req.user);

    res.json({
      success: true,
      data: config,
      message: `Profile applied to ${environment} environment`
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// ===== TEMPLATE ROUTES =====

/**
 * Get all templates
 * GET /api/automation-config/templates
 */
router.get('/templates', async (req, res) => {
  try {
    const { category, type, difficulty, isOfficial, search, limit } = req.query;
    const filters = {};
    
    if (category) filters.category = category;
    if (type) filters.type = type;
    if (difficulty) filters.difficulty = difficulty;
    if (isOfficial !== undefined) filters.isOfficial = isOfficial === 'true';
    if (search) filters.search = search;
    if (limit) filters.limit = parseInt(limit);
    
    const templates = await databaseAdapter.findTemplates(filters);
    
    res.json({
      success: true,
      data: templates
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get template by ID
 * GET /api/automation-config/templates/:id
 */
router.get('/templates/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const template = await databaseAdapter.getTemplate(id);
    
    if (!template) {
      return res.status(404).json({
        success: false,
        error: 'Template not found'
      });
    }

    res.json({
      success: true,
      data: template
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Create new template
 * POST /api/automation-config/templates
 */
router.post('/templates', async (req, res) => {
  try {
    const { name, description, template, category, type, difficulty } = req.body;
    
    if (!name || !description || !template) {
      return res.status(400).json({
        success: false,
        error: 'Name, description, and template are required'
      });
    }

    const newTemplate = await automationConfigService.createTemplate(
      name,
      description,
      template,
      category || 'custom',
      req.user,
      type || 'partial'
    );

    res.status(201).json({
      success: true,
      data: newTemplate,
      message: 'Template created successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Generate configuration from template
 * POST /api/automation-config/templates/:id/generate
 */
router.post('/templates/:id/generate', async (req, res) => {
  try {
    const { id } = req.params;
    const { customizations = {} } = req.body;

    const configuration = await automationConfigService.generateFromTemplate(id, customizations);

    res.json({
      success: true,
      data: {
        configuration,
        templateId: id,
        customizations
      },
      message: 'Configuration generated from template'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Rate template
 * POST /api/automation-config/templates/:id/rate
 */
router.post('/templates/:id/rate', async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comment = '' } = req.body;
    
    if (rating === undefined || rating < 0 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Rating must be between 0 and 5'
      });
    }

    await databaseAdapter.addTemplateRating(id, rating, comment, req.user);

    res.json({
      success: true,
      message: 'Template rated successfully'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

// ===== SYSTEM ROUTES =====

/**
 * Get system status
 * GET /api/automation-config/system/status
 */
router.get('/system/status', async (req, res) => {
  try {
    const status = automationConfigService.getSystemStatus();
    const dbHealth = await databaseAdapter.healthCheck();
    const dbStats = await databaseAdapter.getStats();
    
    res.json({
      success: true,
      data: {
        ...status,
        database: {
          health: dbHealth,
          stats: dbStats
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Get audit logs
 * GET /api/automation-config/system/audit
 */
router.get('/system/audit', async (req, res) => {
  try {
    const { userId, action, resourceType, from, to, limit } = req.query;
    const filters = {};
    
    if (userId) filters.userId = userId;
    if (action) filters.action = action;
    if (resourceType) filters.resourceType = resourceType;
    if (from) filters.from = from;
    if (to) filters.to = to;
    if (limit) filters.limit = parseInt(limit);
    
    const auditLogs = await databaseAdapter.getAuditLogs(filters);
    
    res.json({
      success: true,
      data: auditLogs
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Register configuration watcher
 * POST /api/automation-config/system/watchers
 */
router.post('/system/watchers', async (req, res) => {
  try {
    const { serviceName } = req.body;
    
    if (!serviceName) {
      return res.status(400).json({
        success: false,
        error: 'Service name is required'
      });
    }

    // Create a simple callback for API-based watchers
    const callback = (changeEvent) => {
      console.log(`Configuration change for ${serviceName}:`, changeEvent);
      // In a real implementation, you might use WebSockets or webhooks to notify the service
    };

    automationConfigService.registerConfigWatcher(serviceName, callback);

    res.json({
      success: true,
      message: `Watcher registered for ${serviceName}`
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Health check endpoint
 * GET /api/automation-config/health
 */
router.get('/health', async (req, res) => {
  try {
    const health = await databaseAdapter.healthCheck();
    
    res.json({
      success: true,
      status: health.status,
      timestamp: new Date().toISOString(),
      database: health
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * Database cleanup
 * POST /api/automation-config/system/cleanup
 */
router.post('/system/cleanup', async (req, res) => {
  try {
    await databaseAdapter.cleanup();
    
    res.json({
      success: true,
      message: 'Database cleanup completed'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Error handling middleware
router.use((error, req, res, next) => {
  console.error('AutomationConfig API Error:', error);
  
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

module.exports = router;