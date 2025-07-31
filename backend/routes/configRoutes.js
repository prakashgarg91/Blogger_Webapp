const express = require('express');
const router = express.Router();
const ConfigurationService = require('../services/configurationService');
const rbacMiddleware = require('../middleware/rbac');

// Initialize service
const configService = new ConfigurationService();

// Apply RBAC middleware to all config routes
router.use(rbacMiddleware);

// Get current configuration
router.get('/', async (req, res) => {
  try {
    const config = configService.getCurrentConfig();
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update configuration
router.post('/', async (req, res) => {
  try {
    const result = await configService.updateConfig(req.body, req.user);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get configuration history
router.get('/history', async (req, res) => {
  try {
    const history = await configService.getConfigHistory();
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Rollback to previous version
router.post('/rollback/:versionId', async (req, res) => {
  try {
    const result = await configService.rollbackConfig(req.params.versionId, req.user);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;