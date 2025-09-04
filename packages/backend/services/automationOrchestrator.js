const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

// Import all automation services
const aiOrchestrationService = require('./aiOrchestrationService');
const intelligentSchedulingService = require('./intelligentSchedulingService');
const seoMonitoringService = require('./seoMonitoringService');
const selfLearningService = require('./selfLearningService');
const systemMonitoringService = require('./systemMonitoringService');
const automationConfigService = require('./automationConfigService');

/**
 * Master Automation Orchestrator
 * Coordinates all automation services for fully autonomous blogging
 */
class AutomationOrchestrator {
  constructor() {
    this.services = {
      aiOrchestration: aiOrchestrationService,
      intelligentScheduling: intelligentSchedulingService,
      seoMonitoring: seoMonitoringService,
      selfLearning: selfLearningService,
      systemMonitoring: systemMonitoringService,
      config: automationConfigService
    };

    this.isRunning = false;
    this.cronJobs = {};
    this.logFile = path.join(__dirname, '../../logs/automation-orchestrator.log');
    this.statusFile = path.join(__dirname, '../../automation-status.json');
    
    this.ensureLogFile();
    this.initializeConfiguration();
    this.setupEventListeners();
  }

  ensureLogFile() {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    if (!fs.existsSync(this.logFile)) {
      fs.writeFileSync(this.logFile, '');
    }
  }

  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [ORCHESTRATOR] [${level.toUpperCase()}] ${message}\n`;
    
    try {
      fs.appendFileSync(this.logFile, logEntry);
    } catch (err) {
      console.error('Failed to write to log file:', err);
    }
    
    console.log(logEntry.trim());
  }

  async initializeConfiguration() {
    try {
      // Load or create default automation configuration
      let config = await this.services.config.getConfiguration('default', 'production');
      
      if (!config) {
        this.log('Creating default automation configuration');
        config = await this.services.config.createConfiguration({
          environment: 'production',
          profile: 'default',
          configuration: {
            contentGeneration: {
              enabled: true,
              frequency: '0 9 * * *', // Daily at 9 AM
              topicsPerDay: 2,
              minQualityScore: 70,
              useMultipleAI: true,
              fallbackEnabled: true
            },
            intelligentScheduling: {
              enabled: true,
              optimizeForTimezones: true,
              enableTrendBasedAdjustments: true,
              maxPostsPerDay: 3
            },
            seoMonitoring: {
              enabled: true,
              monitorTrends: true,
              keywordTracking: true,
              competitorAnalysis: true,
              reportFrequency: '0 18 * * *' // Daily at 6 PM
            },
            selfLearning: {
              enabled: true,
              performanceTracking: true,
              autoOptimization: true,
              abTestingEnabled: true
            },
            systemMonitoring: {
              enabled: true,
              healthCheckInterval: 300, // 5 minutes
              alertOnFailures: true,
              autoRecovery: true
            },
            safety: {
              maxDailyPosts: 5,
              humanApprovalThreshold: 90,
              blacklistedTopics: [],
              emergencyStop: false
            }
          }
        });
      }

      this.config = config.configuration;
      this.log('Automation configuration initialized');
    } catch (error) {
      this.log(`Failed to initialize configuration: ${error.message}`, 'error');
      throw error;
    }
  }

  setupEventListeners() {
    // Listen for configuration changes
    this.services.config.on('configurationUpdated', (changeEvent) => {
      this.log(`Configuration updated: ${changeEvent.change}`);
      this.handleConfigurationChange(changeEvent);
    });

    // Listen for system monitoring alerts
    this.services.systemMonitoring.on('systemAlert', (alert) => {
      this.log(`System alert: ${alert.message}`, alert.severity);
      this.handleSystemAlert(alert);
    });
  }

  async handleConfigurationChange(changeEvent) {
    try {
      if (changeEvent.configuration) {
        this.config = changeEvent.configuration;
        
        // Restart services if running
        if (this.isRunning) {
          this.log('Restarting automation due to configuration change');
          await this.stop();
          await this.start();
        }
      }
    } catch (error) {
      this.log(`Error handling configuration change: ${error.message}`, 'error');
    }
  }

  async handleSystemAlert(alert) {
    if (alert.severity === 'critical' && this.config.safety.emergencyStop) {
      this.log('CRITICAL ALERT: Initiating emergency stop', 'error');
      await this.emergencyStop();
    }
  }

  async start() {
    try {
      if (this.isRunning) {
        this.log('Automation already running');
        return { success: true, message: 'Already running' };
      }

      this.log('🚀 Starting Full Automation System...');

      // 1. Initialize all services
      await this.initializeServices();

      // 2. Setup cron jobs for automation tasks
      await this.setupCronJobs();

      // 3. Start system monitoring
      await this.services.systemMonitoring.startMonitoring();

      // 4. Update status
      this.isRunning = true;
      await this.updateStatus({
        status: 'running',
        startedAt: new Date().toISOString(),
        services: Object.keys(this.services).length,
        cronJobs: Object.keys(this.cronJobs).length
      });

      this.log('✅ Full Automation System started successfully');
      return { success: true, message: 'Automation started successfully' };

    } catch (error) {
      this.log(`❌ Failed to start automation: ${error.message}`, 'error');
      throw error;
    }
  }

  async initializeServices() {
    // Initialize each service with configuration
    const servicePromises = [];

    if (this.config.intelligentScheduling?.enabled) {
      servicePromises.push(this.services.intelligentScheduling.initialize());
    }

    if (this.config.seoMonitoring?.enabled) {
      servicePromises.push(this.services.seoMonitoring.initialize());
    }

    if (this.config.selfLearning?.enabled) {
      servicePromises.push(this.services.selfLearning.initialize());
    }

    await Promise.all(servicePromises);
    this.log('All services initialized');
  }

  async setupCronJobs() {
    // Content Generation Job
    if (this.config.contentGeneration?.enabled) {
      this.cronJobs.contentGeneration = cron.schedule(
        this.config.contentGeneration.frequency,
        () => this.runContentGenerationPipeline(),
        { scheduled: false }
      );
    }

    // SEO Monitoring Job
    if (this.config.seoMonitoring?.enabled && this.config.seoMonitoring.reportFrequency) {
      this.cronJobs.seoMonitoring = cron.schedule(
        this.config.seoMonitoring.reportFrequency,
        () => this.runSEOAnalysis(),
        { scheduled: false }
      );
    }

    // Self-Learning Job (runs every 6 hours)
    if (this.config.selfLearning?.enabled) {
      this.cronJobs.selfLearning = cron.schedule(
        '0 */6 * * *',
        () => this.runSelfLearningCycle(),
        { scheduled: false }
      );
    }

    // Trend Monitoring (runs every 2 hours)
    this.cronJobs.trendMonitoring = cron.schedule(
      '0 */2 * * *',
      () => this.monitorTrendsAndAdjust(),
      { scheduled: false }
    );

    // Start all cron jobs
    Object.values(this.cronJobs).forEach(job => job.start());
    this.log(`Set up ${Object.keys(this.cronJobs).length} cron jobs`);
  }

  async runContentGenerationPipeline() {
    try {
      this.log('🎯 Running Content Generation Pipeline...');
      
      // 1. Get trending topics from SEO monitoring
      const trendingTopics = await this.services.seoMonitoring.getTrendingTopics(5);
      
      // 2. Get optimal posting schedule from intelligent scheduling
      const optimalTimes = await this.services.intelligentScheduling.getOptimalSchedule({
        timeframe: 'today',
        contentType: 'blog_post'
      });

      // 3. Generate content for each topic
      const contentResults = [];
      for (const topic of trendingTopics.slice(0, this.config.contentGeneration.topicsPerDay)) {
        try {
          const content = await this.services.aiOrchestration.generateComprehensiveContent(topic, {
            minWords: 1500,
            tone: 'professional',
            seoOptimized: true
          });

          if (content.metadata.qualityScore >= this.config.contentGeneration.minQualityScore) {
            contentResults.push({
              topic,
              content,
              scheduledTime: optimalTimes.recommendedTimes[0] // Use best time
            });
          }
        } catch (error) {
          this.log(`Failed to generate content for topic '${topic}': ${error.message}`, 'warn');
        }
      }

      // 4. Schedule or publish content
      for (const result of contentResults) {
        if (this.config.safety.humanApprovalThreshold && 
            result.content.metadata.qualityScore < this.config.safety.humanApprovalThreshold) {
          // Schedule as draft for human review
          await this.scheduleForReview(result);
        } else {
          // Auto-publish
          await this.publishContent(result);
        }
      }

      // 5. Update self-learning with results
      await this.services.selfLearning.recordContentGeneration({
        topics: trendingTopics,
        results: contentResults,
        timestamp: new Date().toISOString()
      });

      this.log(`✅ Content generation pipeline completed. Generated ${contentResults.length} pieces of content`);

    } catch (error) {
      this.log(`❌ Content generation pipeline failed: ${error.message}`, 'error');
    }
  }

  async runSEOAnalysis() {
    try {
      this.log('🔍 Running SEO Analysis...');
      
      const analysis = await this.services.seoMonitoring.performComprehensiveAnalysis();
      
      // Store results for self-learning
      await this.services.selfLearning.recordSEOAnalysis(analysis);
      
      this.log('✅ SEO analysis completed');
    } catch (error) {
      this.log(`❌ SEO analysis failed: ${error.message}`, 'error');
    }
  }

  async runSelfLearningCycle() {
    try {
      this.log('🧠 Running Self-Learning Cycle...');
      
      await this.services.selfLearning.performLearningCycle();
      
      this.log('✅ Self-learning cycle completed');
    } catch (error) {
      this.log(`❌ Self-learning cycle failed: ${error.message}`, 'error');
    }
  }

  async monitorTrendsAndAdjust() {
    try {
      this.log('📈 Monitoring trends and adjusting schedule...');
      
      // Check for breaking news or viral trends
      const urgentTrends = await this.services.seoMonitoring.getUrgentTrends();
      
      if (urgentTrends.length > 0) {
        // Trigger immediate content generation for urgent trends
        this.log(`Found ${urgentTrends.length} urgent trends, triggering immediate content generation`);
        
        for (const trend of urgentTrends.slice(0, 2)) { // Limit to 2 urgent trends
          try {
            const content = await this.services.aiOrchestration.generateComprehensiveContent(trend.topic, {
              urgent: true,
              tone: 'engaging',
              minWords: 800 // Shorter for urgent content
            });

            await this.publishContent({
              topic: trend.topic,
              content,
              urgent: true
            });
          } catch (error) {
            this.log(`Failed to generate urgent content for ${trend.topic}: ${error.message}`, 'warn');
          }
        }
      }
      
      this.log('✅ Trend monitoring completed');
    } catch (error) {
      this.log(`❌ Trend monitoring failed: ${error.message}`, 'error');
    }
  }

  async scheduleForReview(contentResult) {
    // Implementation for scheduling content for human review
    this.log(`Scheduling content for review: ${contentResult.topic}`);
  }

  async publishContent(contentResult) {
    // Implementation for auto-publishing content
    this.log(`Auto-publishing content: ${contentResult.topic}`);
  }

  async stop() {
    try {
      this.log('🛑 Stopping Full Automation System...');

      // Stop all cron jobs
      Object.values(this.cronJobs).forEach(job => job.destroy());
      this.cronJobs = {};

      // Stop system monitoring
      await this.services.systemMonitoring.stopMonitoring();

      // Update status
      this.isRunning = false;
      await this.updateStatus({
        status: 'stopped',
        stoppedAt: new Date().toISOString()
      });

      this.log('✅ Full Automation System stopped');
      return { success: true, message: 'Automation stopped successfully' };

    } catch (error) {
      this.log(`❌ Failed to stop automation: ${error.message}`, 'error');
      throw error;
    }
  }

  async emergencyStop() {
    try {
      this.log('🚨 EMERGENCY STOP INITIATED', 'error');
      
      // Immediate shutdown without cleanup
      Object.values(this.cronJobs).forEach(job => {
        try { job.destroy(); } catch (e) { /* ignore */ }
      });
      
      this.cronJobs = {};
      this.isRunning = false;
      
      await this.updateStatus({
        status: 'emergency_stopped',
        emergencyStoppedAt: new Date().toISOString(),
        reason: 'System alert triggered emergency stop'
      });
      
      this.log('🚨 EMERGENCY STOP COMPLETED', 'error');
    } catch (error) {
      this.log(`❌ Emergency stop failed: ${error.message}`, 'error');
    }
  }

  async updateStatus(statusUpdate) {
    try {
      const currentStatus = this.getStatus();
      const newStatus = { ...currentStatus, ...statusUpdate, lastUpdated: new Date().toISOString() };
      
      fs.writeFileSync(this.statusFile, JSON.stringify(newStatus, null, 2));
    } catch (error) {
      this.log(`Failed to update status: ${error.message}`, 'error');
    }
  }

  getStatus() {
    try {
      if (fs.existsSync(this.statusFile)) {
        return JSON.parse(fs.readFileSync(this.statusFile, 'utf8'));
      }
    } catch (error) {
      this.log(`Failed to read status: ${error.message}`, 'error');
    }
    
    return {
      status: 'stopped',
      isRunning: this.isRunning,
      services: Object.keys(this.services).map(key => ({
        name: key,
        status: 'unknown'
      }))
    };
  }

  // API methods for external control
  async getSystemOverview() {
    const status = this.getStatus();
    const orchestrationStatus = this.services.aiOrchestration.getOrchestrationStatus();
    const monitoringStatus = this.services.systemMonitoring.getSystemHealthStatus();

    return {
      orchestrator: status,
      aiOrchestration: orchestrationStatus,
      systemMonitoring: monitoringStatus,
      configuration: this.config,
      totalServices: Object.keys(this.services).length,
      activeCronJobs: Object.keys(this.cronJobs).length
    };
  }

  async runManualContentGeneration(topic, options = {}) {
    try {
      this.log(`Manual content generation requested for: ${topic}`);
      
      const content = await this.services.aiOrchestration.generateComprehensiveContent(topic, options);
      
      await this.services.selfLearning.recordContentGeneration({
        topics: [topic],
        results: [{ topic, content }],
        manual: true,
        timestamp: new Date().toISOString()
      });
      
      return content;
    } catch (error) {
      this.log(`Manual content generation failed: ${error.message}`, 'error');
      throw error;
    }
  }
}

module.exports = new AutomationOrchestrator();