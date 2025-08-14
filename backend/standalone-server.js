const express = require('express');
const path = require('path');
const fs = require('fs');

// Standalone server for the executable version
// This serves both the backend API and frontend static files

class StandaloneServer {
  constructor() {
    this.app = express();
    this.PORT = process.env.PORT || 5173; // Use 5173 to match Vite dev server
    this.config = this.loadConfig();
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupStaticFiles();
  }

  loadConfig() {
    try {
      const configPath = path.join(__dirname, '../config.json');
      if (fs.existsSync(configPath)) {
        const configData = fs.readFileSync(configPath, 'utf8');
        return JSON.parse(configData);
      }
    } catch (error) {
      console.warn('Could not load config.json, using defaults');
    }
    
    // Default configuration
    return {
      environment: 'production',
      database: {
        mongodb: {
          uri: 'mongodb://localhost:27017/blogger_automation',
          fallbackToSQLite: true
        },
        sqlite: {
          filename: 'blogger_automation.db'
        }
      }
    };
  }

  setupMiddleware() {
    // Basic middleware
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
    
    // CORS for development
    this.app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      if (req.method === 'OPTIONS') {
        res.sendStatus(200);
      } else {
        next();
      }
    });
  }

  setupRoutes() {
    // Import and setup all backend routes
    try {
      // Health check
      this.app.get('/api/health', (req, res) => {
        res.json({
          status: 'healthy',
          timestamp: new Date().toISOString(),
          version: '1.0.0',
          mode: 'standalone'
        });
      });

      // Try to import routes if they exist
      const routePaths = [
        './routes/autoBlogRoutes',
        './routes/smartLabelingRoutes', 
        './routes/imageRoutes',
        './routes/intelligentSchedulingRoutes',
        './routes/automationConfigRoutes'
      ];

      routePaths.forEach(routePath => {
        try {
          const route = require(routePath);
          const routeName = path.basename(routePath).replace('Routes', '').toLowerCase();
          this.app.use(`/api/${routeName}`, route);
          console.log(`✅ Loaded route: /api/${routeName}`);
        } catch (error) {
          console.warn(`⚠️ Could not load route ${routePath}:`, error.message);
        }
      });

      // Automation orchestrator endpoints
      try {
        const automationOrchestrator = require('./services/automationOrchestrator');
        
        this.app.post('/api/automation/start', async (req, res) => {
          try {
            const result = await automationOrchestrator.start();
            res.json(result);
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        });

        this.app.post('/api/automation/stop', async (req, res) => {
          try {
            const result = await automationOrchestrator.stop();
            res.json(result);
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        });

        this.app.get('/api/automation/status', async (req, res) => {
          try {
            const status = await automationOrchestrator.getSystemOverview();
            res.json(status);
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        });

        console.log('✅ Loaded automation orchestrator endpoints');
      } catch (error) {
        console.warn('⚠️ Could not load automation orchestrator:', error.message);
      }

    } catch (error) {
      console.warn('⚠️ Route setup encountered errors:', error.message);
    }
  }

  setupStaticFiles() {
    // Serve frontend static files
    const frontendPath = path.join(__dirname, '../dist');
    
    if (fs.existsSync(frontendPath)) {
      this.app.use(express.static(frontendPath));
      
      // Handle SPA routing - serve index.html for all non-API routes
      this.app.get('*', (req, res) => {
        if (!req.path.startsWith('/api')) {
          res.sendFile(path.join(frontendPath, 'index.html'));
        } else {
          res.status(404).json({ error: 'API endpoint not found' });
        }
      });
      
      console.log('✅ Frontend static files served from:', frontendPath);
    } else {
      console.warn('⚠️ Frontend build not found. Run "npm run build" first.');
      
      // Fallback route
      this.app.get('*', (req, res) => {
        if (!req.path.startsWith('/api')) {
          res.send(`
            <html>
              <head><title>Blogger Automation System</title></head>
              <body>
                <h1>🤖 Blogger Automation System</h1>
                <p>Frontend build not found. Please run "npm run build" first.</p>
                <p><a href="/api/health">API Health Check</a></p>
              </body>
            </html>
          `);
        } else {
          res.status(404).json({ error: 'API endpoint not found' });
        }
      });
    }
  }

  start() {
    return new Promise((resolve, reject) => {
      try {
        const server = this.app.listen(this.PORT, () => {
          console.log('\n╔══════════════════════════════════════════════════════════╗');
          console.log('║              Blogger Automation System                   ║');
          console.log('║         Fully Automated AI-Powered Blogging             ║');
          console.log('╚══════════════════════════════════════════════════════════╝');
          console.log('');
          console.log('🚀 System started successfully!');
          console.log('');
          console.log(`🌐 Frontend: http://localhost:${this.PORT}`);
          console.log(`🔧 API: http://localhost:${this.PORT}/api`);
          console.log(`🤖 Automation Dashboard: http://localhost:${this.PORT}/automation`);
          console.log(`❤️ Health Check: http://localhost:${this.PORT}/api/health`);
          console.log('');
          console.log('📝 To configure the system:');
          console.log('   1. Edit config.json with your API keys');
          console.log('   2. Visit the automation dashboard');
          console.log('   3. Click "Start Full Automation"');
          console.log('');
          console.log('⏹️  Press Ctrl+C to stop the system');
          console.log('');

          resolve(server);
        });

        server.on('error', (error) => {
          if (error.code === 'EADDRINUSE') {
            console.error(`❌ Port ${this.PORT} is already in use.`);
            console.log('💡 Try stopping other applications or use a different port:');
            console.log(`   SET PORT=8080 && blogger-automation-system.exe`);
          } else {
            console.error('❌ Server error:', error.message);
          }
          reject(error);
        });

      } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        reject(error);
      }
    });
  }
}

// If this file is run directly (standalone executable)
if (require.main === module) {
  const server = new StandaloneServer();
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down Blogger Automation System...');
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\n🛑 Shutting down Blogger Automation System...');
    process.exit(0);
  });

  // Start the server
  server.start().catch(error => {
    console.error('Failed to start:', error);
    process.exit(1);
  });
}

module.exports = StandaloneServer;