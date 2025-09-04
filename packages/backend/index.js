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
import automationOrchestrator from './services/automationOrchestrator.js';
const app = express();
const PORT = process.env.PORT || 5000;

// Check if running as standalone executable
const isStandalone = process.pkg || process.env.STANDALONE_MODE;

function startStandalone() {
  // Use standalone server that serves both API and frontend
  const StandaloneServer = require('./standalone-server');
  const standaloneServer = new StandaloneServer();
  standaloneServer.start();
}

if (isStandalone) {
  startStandalone();
} else {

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
}

// Middleware