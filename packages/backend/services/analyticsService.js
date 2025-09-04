const db = require('../models/db');
const EngagementMetrics = require('../models/EngagementMetrics');
const ContentPerformance = require('../models/ContentPerformance');
const AudienceInsights = require('../models/AudienceInsights');
const winston = require('winston');
const EventEmitter = require('events');

// Configure logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/analytics.log' }),
    new winston.transports.Console()
  ]
});

class AnalyticsService extends EventEmitter {
  constructor() {
    super();
    this.realTimeData = new Map();
    this.aggregationInterval = null;
    this.startRealTimeProcessing();
  }

  /**
   * Start real-time data processing
   */
  startRealTimeProcessing() {
    this.aggregationInterval = setInterval(async () => {
      try {
        await this.processRealTimeMetrics();
      } catch (error) {
        logger.error('Error processing real-time metrics:', error);
      }
    }, 30000); // Process every 30 seconds
  }

  /**
   * Stop real-time processing
   */
  stopRealTimeProcessing() {
    if (this.aggregationInterval) {
      clearInterval(this.aggregationInterval);
      this.aggregationInterval = null;
    }
  }

  /**
   * Track user engagement event
   * @param {Object} event - Engagement event data
   */
  async trackEngagement(event) {
    try {
      const { 
        userId, 
        blogId, 
        postId, 
        eventType, 
        duration, 
        metadata = {} 
      } = event;

      const engagementData = {
        userId,
        blogId,
        postId,
        eventType,
        duration,
        timestamp: new Date(),
        userAgent: metadata.userAgent,
        referrer: metadata.referrer,
        location: metadata.location,
        deviceType: this.detectDeviceType(metadata.userAgent)
      };

      // Store in real-time cache
      const key = `${blogId}_${postId}`;
      if (!this.realTimeData.has(key)) {
        this.realTimeData.set(key, []);
      }
      this.realTimeData.get(key).push(engagementData);

      // Persist to database
      const engagement = new EngagementMetrics(engagementData);
      await engagement.save();

      // Emit real-time event
      this.emit('engagement', engagementData);

      logger.info('Engagement tracked', { userId, blogId, postId, eventType });
    } catch (error) {
      logger.error('Error tracking engagement:', error);
      throw error;
    }
  }

  /**
   * Get real-time engagement metrics
   * @param {string} blogId - Blog ID to filter by
   * @param {string} timeframe - Time window ('hour', 'day', 'week')
   * @returns {Promise<Object>} Real-time engagement data
   */
  async getRealTimeEngagement(blogId, timeframe = 'hour') {
    try {
      const now = new Date();
      let startTime;
      
      switch (timeframe) {
        case 'hour':
          startTime = new Date(now.getTime() - 60 * 60 * 1000);
          break;
        case 'day':
          startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        default:
          startTime = new Date(now.getTime() - 60 * 60 * 1000);
      }

      const metrics = await EngagementMetrics.aggregate([
        {
          $match: {
            blogId,
            timestamp: { $gte: startTime, $lte: now }
          }
        },
        {
          $group: {
            _id: {
              hour: { $hour: '$timestamp' },
              eventType: '$eventType'
            },
            count: { $sum: 1 },
            totalDuration: { $sum: '$duration' },
            uniqueUsers: { $addToSet: '$userId' }
          }
        },
        {
          $project: {
            hour: '$_id.hour',
            eventType: '$_id.eventType',
            count: 1,
            avgDuration: { $divide: ['$totalDuration', '$count'] },
            uniqueUsers: { $size: '$uniqueUsers' }
          }
        },
        { $sort: { hour: 1 } }
      ]);

      return {
        timeframe,
        startTime,
        endTime: now,
        metrics,
        summary: this.calculateEngagementSummary(metrics)
      };
    } catch (error) {
      logger.error('Error getting real-time engagement:', error);
      throw error;
    }
  }

  /**
   * Get engagement metrics grouped by hour
   * @param {string} blogId - Blog ID to filter by
   * @param {Date} startDate - Start date for analysis
   * @param {Date} endDate - End date for analysis
   * @returns {Promise<Array>} Engagement data by hour
   */
  async getEngagementByHour(blogId, startDate, endDate) {
    try {
      if (!startDate) startDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
      if (!endDate) endDate = new Date();

      const pipeline = [
        {
          $match: {
            ...(blogId && { blogId }),
            timestamp: { $gte: startDate, $lte: endDate }
          }
        },
        {
          $group: {
            _id: { $hour: '$timestamp' },
            totalEngagement: { $sum: 1 },
            uniqueUsers: { $addToSet: '$userId' },
            avgDuration: { $avg: '$duration' },
            pageViews: {
              $sum: { $cond: [{ $eq: ['$eventType', 'page_view'] }, 1, 0] }
            },
            clicks: {
              $sum: { $cond: [{ $eq: ['$eventType', 'click'] }, 1, 0] }
            },
            shares: {
              $sum: { $cond: [{ $eq: ['$eventType', 'share'] }, 1, 0] }
            }
          }
        },
        {
          $project: {
            hour: '$_id',
            totalEngagement: 1,
            uniqueUsers: { $size: '$uniqueUsers' },
            avgDuration: { $round: ['$avgDuration', 2] },
            pageViews: 1,
            clicks: 1,
            shares: 1,
            engagementRate: {
              $round: [
                { $divide: ['$totalEngagement', '$pageViews'] },
                4
              ]
            }
          }
        },
        { $sort: { hour: 1 } }
      ];

      const results = await EngagementMetrics.aggregate(pipeline);
      return results;
    } catch (error) {
      logger.error('Error getting engagement by hour:', error);
      throw error;
    }
  }

  /**
   * Analyze user behavior patterns
   * @param {string} blogId - Blog ID to analyze
   * @param {number} days - Number of days to analyze
   * @returns {Promise<Object>} User behavior insights
   */
  async analyzeUserBehavior(blogId, days = 30) {
    try {
      const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const endDate = new Date();

      const [deviceStats, locationStats, timeStats, contentStats] = await Promise.all([
        this.getDeviceStatistics(blogId, startDate, endDate),
        this.getLocationStatistics(blogId, startDate, endDate),
        this.getTimeBasedStatistics(blogId, startDate, endDate),
        this.getContentPerformanceStats(blogId, startDate, endDate)
      ]);

      return {
        period: { startDate, endDate, days },
        deviceBreakdown: deviceStats,
        locationInsights: locationStats,
        timePatterns: timeStats,
        contentPreferences: contentStats,
        recommendations: this.generateUserBehaviorRecommendations({
          deviceStats,
          locationStats,
          timeStats,
          contentStats
        })
      };
    } catch (error) {
      logger.error('Error analyzing user behavior:', error);
      throw error;
    }
  }

  /**
   * Track content performance over time
   * @param {string} postId - Post ID to track
   * @param {Object} metrics - Performance metrics
   */
  async trackContentPerformance(postId, metrics) {
    try {
      const performance = new ContentPerformance({
        postId,
        timestamp: new Date(),
        ...metrics
      });
      
      await performance.save();
      
      // Check for performance alerts
      await this.checkPerformanceAlerts(postId, metrics);
      
      logger.info('Content performance tracked', { postId });
    } catch (error) {
      logger.error('Error tracking content performance:', error);
      throw error;
    }
  }

  /**
   * Get social media analytics
   * @param {string} blogId - Blog ID
   * @param {string} platform - Social media platform
   * @returns {Promise<Object>} Social media metrics
   */
  async getSocialMediaAnalytics(blogId, platform = 'all') {
    try {
      const pipeline = [
        {
          $match: {
            blogId,
            eventType: 'social_share',
            ...(platform !== 'all' && { 'metadata.platform': platform })
          }
        },
        {
          $group: {
            _id: '$metadata.platform',
            shares: { $sum: 1 },
            uniqueUsers: { $addToSet: '$userId' },
            posts: { $addToSet: '$postId' }
          }
        },
        {
          $project: {
            platform: '$_id',
            shares: 1,
            uniqueUsers: { $size: '$uniqueUsers' },
            postsShared: { $size: '$posts' },
            avgSharesPerPost: { $divide: ['$shares', { $size: '$posts' }] }
          }
        },
        { $sort: { shares: -1 } }
      ];

      const results = await EngagementMetrics.aggregate(pipeline);
      return results;
    } catch (error) {
      logger.error('Error getting social media analytics:', error);
      throw error;
    }
  }

  /**
   * Generate comprehensive analytics dashboard data
   * @param {string} blogId - Blog ID
   * @param {string} timeframe - Time period for analysis
   * @returns {Promise<Object>} Dashboard data
   */
  async getDashboardData(blogId, timeframe = 'week') {
    try {
      const [
        realTimeEngagement,
        userBehavior,
        contentPerformance,
        socialMediaStats,
        audienceInsights
      ] = await Promise.all([
        this.getRealTimeEngagement(blogId, timeframe),
        this.analyzeUserBehavior(blogId, this.getTimeframeDays(timeframe)),
        this.getTopPerformingContent(blogId, timeframe),
        this.getSocialMediaAnalytics(blogId),
        this.getAudienceInsights(blogId, timeframe)
      ]);

      return {
        timestamp: new Date(),
        blogId,
        timeframe,
        realTimeEngagement,
        userBehavior,
        contentPerformance,
        socialMediaStats,
        audienceInsights,
        alerts: await this.getActiveAlerts(blogId)
      };
    } catch (error) {
      logger.error('Error generating dashboard data:', error);
      throw error;
    }
  }

  // Helper methods
  detectDeviceType(userAgent) {
    if (!userAgent) return 'unknown';
    if (/Mobile|Android|iPhone|iPad/.test(userAgent)) return 'mobile';
    if (/Tablet/.test(userAgent)) return 'tablet';
    return 'desktop';
  }

  calculateEngagementSummary(metrics) {
    const totalEvents = metrics.reduce((sum, m) => sum + m.count, 0);
    const totalUsers = new Set(metrics.flatMap(m => m.uniqueUsers)).size;
    const avgDuration = metrics.reduce((sum, m) => sum + (m.avgDuration || 0), 0) / metrics.length;

    return {
      totalEvents,
      totalUsers,
      avgDuration: Math.round(avgDuration * 100) / 100,
      eventsPerUser: Math.round((totalEvents / totalUsers) * 100) / 100
    };
  }

  getTimeframeDays(timeframe) {
    const timeframes = {
      'hour': 1,
      'day': 1,
      'week': 7,
      'month': 30,
      'quarter': 90,
      'year': 365
    };
    return timeframes[timeframe] || 7;
  }

  async processRealTimeMetrics() {
    // Process accumulated real-time data
    for (const [key, events] of this.realTimeData.entries()) {
      if (events.length > 0) {
        // Aggregate and process events
        const aggregated = this.aggregateEvents(events);
        
        // Store aggregated data
        await this.storeAggregatedMetrics(key, aggregated);
        
        // Clear processed events
        this.realTimeData.set(key, []);
      }
    }
  }

  aggregateEvents(events) {
    // Implement event aggregation logic
    return {
      count: events.length,
      uniqueUsers: new Set(events.map(e => e.userId)).size,
      avgDuration: events.reduce((sum, e) => sum + (e.duration || 0), 0) / events.length,
      eventTypes: events.reduce((acc, e) => {
        acc[e.eventType] = (acc[e.eventType] || 0) + 1;
        return acc;
      }, {})
    };
  }

  async storeAggregatedMetrics(key, data) {
    // Store aggregated metrics for dashboard updates
    logger.info('Stored aggregated metrics', { key, data });
  }

  // Additional helper methods for comprehensive analytics
  async getDeviceStatistics(blogId, startDate, endDate) {
    return await EngagementMetrics.aggregate([
      {
        $match: {
          blogId,
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$deviceType',
          count: { $sum: 1 },
          uniqueUsers: { $addToSet: '$userId' }
        }
      },
      {
        $project: {
          deviceType: '$_id',
          sessions: '$count',
          uniqueUsers: { $size: '$uniqueUsers' }
        }
      }
    ]);
  }

  async getLocationStatistics(blogId, startDate, endDate) {
    return await EngagementMetrics.aggregate([
      {
        $match: {
          blogId,
          timestamp: { $gte: startDate, $lte: endDate },
          location: { $exists: true, $ne: null }
        }
      },
      {
        $group: {
          _id: '$location',
          count: { $sum: 1 },
          uniqueUsers: { $addToSet: '$userId' }
        }
      },
      {
        $project: {
          location: '$_id',
          sessions: '$count',
          uniqueUsers: { $size: '$uniqueUsers' }
        }
      },
      { $sort: { sessions: -1 } },
      { $limit: 10 }
    ]);
  }

  async getTimeBasedStatistics(blogId, startDate, endDate) {
    return await EngagementMetrics.aggregate([
      {
        $match: {
          blogId,
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: {
            hour: { $hour: '$timestamp' },
            dayOfWeek: { $dayOfWeek: '$timestamp' }
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: null,
          hourlyPattern: {
            $push: {
              hour: '$_id.hour',
              count: '$count'
            }
          },
          dailyPattern: {
            $push: {
              day: '$_id.dayOfWeek',
              count: '$count'
            }
          }
        }
      }
    ]);
  }

  async getContentPerformanceStats(blogId, startDate, endDate) {
    return await EngagementMetrics.aggregate([
      {
        $match: {
          blogId,
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$postId',
          views: { $sum: 1 },
          uniqueUsers: { $addToSet: '$userId' },
          avgDuration: { $avg: '$duration' },
          shares: {
            $sum: { $cond: [{ $eq: ['$eventType', 'share'] }, 1, 0] }
          }
        }
      },
      {
        $project: {
          postId: '$_id',
          views: 1,
          uniqueUsers: { $size: '$uniqueUsers' },
          avgDuration: { $round: ['$avgDuration', 2] },
          shares: 1,
          engagementScore: {
            $add: [
              { $multiply: ['$views', 1] },
              { $multiply: ['$shares', 5] },
              { $multiply: [{ $divide: ['$avgDuration', 60] }, 2] }
            ]
          }
        }
      },
      { $sort: { engagementScore: -1 } },
      { $limit: 10 }
    ]);
  }

  generateUserBehaviorRecommendations(data) {
    const recommendations = [];
    
    // Device-based recommendations
    const mobileUsage = data.deviceStats.find(d => d.deviceType === 'mobile')?.sessions || 0;
    const desktopUsage = data.deviceStats.find(d => d.deviceType === 'desktop')?.sessions || 0;
    
    if (mobileUsage > desktopUsage * 1.5) {
      recommendations.push({
        type: 'optimization',
        priority: 'high',
        message: 'Mobile traffic dominates. Optimize for mobile-first design and faster loading times.'
      });
    }
    
    return recommendations;
  }

  async getTopPerformingContent(blogId, timeframe) {
    const days = this.getTimeframeDays(timeframe);
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    
    return await this.getContentPerformanceStats(blogId, startDate, new Date());
  }

  async getAudienceInsights(blogId, timeframe) {
    const days = this.getTimeframeDays(timeframe);
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const endDate = new Date();

    return await AudienceInsights.aggregate([
      {
        $match: {
          blogId,
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: null,
          totalUsers: { $addToSet: '$userId' },
          newUsers: {
            $addToSet: {
              $cond: [{ $eq: ['$userType', 'new'] }, '$userId', null]
            }
          },
          returningUsers: {
            $addToSet: {
              $cond: [{ $eq: ['$userType', 'returning'] }, '$userId', null]
            }
          }
        }
      },
      {
        $project: {
          totalUsers: { $size: '$totalUsers' },
          newUsers: { $size: '$newUsers' },
          returningUsers: { $size: '$returningUsers' }
        }
      }
    ]);
  }

  async checkPerformanceAlerts(postId, metrics) {
    // Implement performance alerting logic
    const alerts = [];
    
    if (metrics.bounceRate > 0.8) {
      alerts.push({
        type: 'performance',
        severity: 'warning',
        postId,
        message: 'High bounce rate detected',
        value: metrics.bounceRate
      });
    }
    
    return alerts;
  }

  async getActiveAlerts(blogId) {
    // Return active performance and engagement alerts
    return [];
  }

  /**
   * Legacy methods for backward compatibility
   */
  async checkTrafficDecline(postId, threshold = 30) {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const fifteenDaysAgo = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000);
      const now = new Date();

      const [previousPeriod, currentPeriod] = await Promise.all([
        EngagementMetrics.countDocuments({
          postId,
          eventType: 'page_view',
          timestamp: { $gte: thirtyDaysAgo, $lt: fifteenDaysAgo }
        }),
        EngagementMetrics.countDocuments({
          postId,
          eventType: 'page_view',
          timestamp: { $gte: fifteenDaysAgo, $lte: now }
        })
      ]);

      if (previousPeriod === 0) return false;
      
      const declinePercentage = ((previousPeriod - currentPeriod) / previousPeriod) * 100;
      return declinePercentage > threshold;
    } catch (error) {
      logger.error('Error checking traffic decline:', error);
      return false;
    }
  }

  async getSeoMetrics(url) {
    // This method integrates with the enhanced SEO service
    const seoService = require('./seoService');
    return await seoService.getComprehensiveSeoAnalysis(url);
  }
}

module.exports = new AnalyticsService();