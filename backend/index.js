require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cron = require('node-cron');
const axios = require('axios');
const cors = require('cors');
const ScheduledPost = require('./models/ScheduledPost');
const configRoutes = require('./routes/configRoutes'); // Added config routes
const autoBlogRoutes = require('./routes/autoBlogRoutes'); // Auto blog routes
const smartLabelingRoutes = require('./routes/smartLabelingRoutes'); // Smart labeling routes
const imageRoutes = require('./routes/imageRoutes'); // Image automation routes
const intelligentSchedulingRoutes = require('./routes/intelligentSchedulingRoutes'); // Intelligent scheduling routes
const automationConfigRoutes = require('./routes/automationConfigRoutes'); // Automation config management routes
const adminRoutes = require('./routes/adminRoutes'); // Admin routes
const calendarRoutes = require('./routes/calendarRoutes'); // Calendar routes
const db = require('./models/db'); // Database connection helper
const analyticsService = require('./services/analyticsService');
const seoService = require('./services/seoService');
const automationOrchestrator = require('./services/automationOrchestrator');
const app = express();
const PORT = process.env.PORT || 5000;

// Check if running as standalone executable
const isStandalone = process.pkg || process.env.STANDALONE_MODE;

if (isStandalone) {
  // Use standalone server that serves both API and frontend
  const StandaloneServer = require('./standalone-server');
  const standaloneServer = new StandaloneServer();
  standaloneServer.start();
  return; // Exit early for standalone mode
}

// Middleware
app.use(cors());
app.use(express.json());

// Placeholder authentication middleware
app.use((req, res, next) => {
  // In a real app, this would verify JWT tokens
  req.user = {
    id: 'admin',
    email: 'admin@example.com',
    role: 'admin'
  };
  next();
});

// MongoDB connection using db helper
db.connect().catch(err => {
  console.error('Failed to connect to database:', err.message);
  console.log('Server will continue running without database connection for development purposes');
  console.log('Note: Database-dependent features will not work properly');
});

// Routes
app.use('/api/config', configRoutes); // Added config routes
app.use('/api/auto-blog', autoBlogRoutes); // Auto blog routes
console.log('Registering smart labeling routes...'); // Debug log
app.use('/api/labels', smartLabelingRoutes); // Smart labeling routes
console.log('Smart labeling routes registered successfully'); // Debug log
console.log('Registering image automation routes...'); // Debug log
app.use('/api/images', imageRoutes); // Image automation routes
console.log('Image automation routes registered successfully'); // Debug log
console.log('Registering intelligent scheduling routes...'); // Debug log
app.use('/api/intelligent-scheduling', intelligentSchedulingRoutes); // Intelligent scheduling routes
console.log('Intelligent scheduling routes registered successfully'); // Debug log
console.log('Registering automation config routes...'); // Debug log
app.use('/api/automation-config', automationConfigRoutes); // Automation config routes
console.log('Automation config routes registered successfully'); // Debug log
app.use('/api/admin', adminRoutes); // Admin routes
app.use('/api/calendar', calendarRoutes); // Calendar routes

// Full Automation Orchestrator endpoints
app.post('/api/automation/start', async (req, res) => {
  try {
    const result = await automationOrchestrator.start();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/automation/stop', async (req, res) => {
  try {
    const result = await automationOrchestrator.stop();
    res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/automation/status', async (req, res) => {
  try {
    const status = await automationOrchestrator.getSystemOverview();
    res.json(status);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/automation/generate-content', async (req, res) => {
  try {
    const { topic, options } = req.body;
    const content = await automationOrchestrator.runManualContentGeneration(topic, options);
    res.json({ success: true, content });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const dbHealth = await db.healthCheck();
    const serverHealth = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version
    };
    
    res.json({
      server: serverHealth,
      database: dbHealth,
      overall: dbHealth.status === 'healthy' ? 'healthy' : 'degraded'
    });
  } catch (error) {
    res.status(500).json({
      server: { status: 'error', error: error.message },
      database: { status: 'error', error: 'Health check failed' },
      overall: 'unhealthy'
    });
  }
});

// Analytics endpoints
app.get('/api/analytics/engagement', async (req, res) => {
  try {
    const data = await analyticsService.getEngagementByHour();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/analytics/seo/:url', async (req, res) => {
  try {
    const { url } = req.params;
    const score = await seoService.analyzeSeo(decodeURIComponent(url));
    res.json({ success: true, score });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/seo/keywords/:topic', async (req, res) => {
  try {
    const { topic } = req.params;
    const keywords = await seoService.findTrendingKeywords(topic);
    res.json({ success: true, keywords });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/schedule', async (req, res) => {
  try {
    const { blogId, post, publishDate, accessToken } = req.body;
    const scheduledPost = new ScheduledPost({
      blogId,
      post,
      publishDate: new Date(publishDate),
      accessToken
    });
    await scheduledPost.save();
    res.status(201).json(scheduledPost);
  } catch (error) {
    console.error('Error scheduling post:', error);
    res.status(400).json({ message: error.message });
  }
});

// Scheduled task to check for posts to publish
cron.schedule('* * * * *', async () => {
  try {
    const now = new Date();
    const postsToPublish = await ScheduledPost.find({
      publishDate: { $lte: now },
      status: 'scheduled'
    });
    
    for (const post of postsToPublish) {
      try {
        // Call Blogger API to publish the post
        const response = await axios.post(
          `https://www.googleapis.com/blogger/v3/blogs/${post.blogId}/posts`,
          post.post,
          { headers: { Authorization: `Bearer ${post.accessToken}` } }
        );
        
        post.status = 'published';
        await post.save();
      } catch (error) {
        console.error('Error publishing scheduled post:', error);
        post.status = 'failed';
        await post.save();
      }
    }
  } catch (error) {
    console.error('Error in scheduled task:', error);
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});