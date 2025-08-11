const express = require('express');
const autoBlogService = require('../services/autoBlogService');
const { authenticate } = require('../middleware/authMiddleware');

const router = express.Router();

// Save configuration
router.post('/config', authenticate, async (req, res) => {
  try {
    await autoBlogService.updateConfig(req.body);
    res.json({ success: true, message: 'Configuration saved' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get configuration
router.get('/config', authenticate, async (req, res) => {
  try {
    const config = await autoBlogService.getConfig();
    res.json({ success: true, config });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Start auto-blog service
router.post('/start', authenticate, async (req, res) => {
  try {
    await autoBlogService.start();
    res.json({ success: true, message: 'Auto-blog service started' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Stop auto-blog service
router.post('/stop', authenticate, async (req, res) => {
  try {
    await autoBlogService.stop();
    res.json({ success: true, message: 'Auto-blog service stopped' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get service status
router.get('/status', authenticate, async (req, res) => {
  try {
    const status = await autoBlogService.getStatus();
    res.json({ success: true, status });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Run immediately
router.post('/run-now', authenticate, async (req, res) => {
  try {
    const result = await autoBlogService.runNow();
    res.json({ success: true, message: 'Blog post generation started', result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get logs
router.get('/logs', authenticate, async (req, res) => {
  try {
    const logs = await autoBlogService.getLogs();
    res.json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;