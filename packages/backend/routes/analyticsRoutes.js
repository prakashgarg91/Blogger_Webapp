const express = require('express');
const router = express.Router();
const analyticsService = require('../services/analyticsService');
const { body, param, query, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

// Rate limiting for analytics endpoints
const analyticsRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many analytics requests, please try again later'
});

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

// Authentication middleware (placeholder - replace with real auth)
const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  next();
};

// Real-time engagement tracking
router.post('/track-engagement',
  analyticsRateLimit,
  requireAuth,
  [
    body('userId').notEmpty().withMessage('User ID is required'),
    body('blogId').notEmpty().withMessage('Blog ID is required'),
    body('eventType').isIn(['page_view', 'click', 'share', 'scroll', 'time_on_page'])
      .withMessage('Invalid event type'),
    body('duration').optional().isNumeric().withMessage('Duration must be a number'),
    body('metadata').optional().isObject().withMessage('Metadata must be an object')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      await analyticsService.trackEngagement(req.body);
      res.json({ 
        success: true, 
        message: 'Engagement tracked successfully' 
      });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get real-time engagement metrics
router.get('/real-time/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    query('timeframe').optional().isIn(['hour', 'day', 'week'])
      .withMessage('Invalid timeframe')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { timeframe = 'hour' } = req.query;
      
      const data = await analyticsService.getRealTimeEngagement(blogId, timeframe);
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get engagement by hour
router.get('/engagement-by-hour/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    query('startDate').optional().isISO8601().withMessage('Invalid start date'),
    query('endDate').optional().isISO8601().withMessage('Invalid end date')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { startDate, endDate } = req.query;
      
      const data = await analyticsService.getEngagementByHour(
        blogId,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined
      );
      
      res.json({ success: true, data });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get user behavior analysis
router.get('/user-behavior/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    query('days').optional().isInt({ min: 1, max: 365 })
      .withMessage('Days must be between 1 and 365')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { days = 30 } = req.query;
      
      const insights = await analyticsService.analyzeUserBehavior(
        blogId, 
        parseInt(days)
      );
      
      res.json({ success: true, insights });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Track content performance
router.post('/content-performance',
  analyticsRateLimit,
  requireAuth,
  [
    body('postId').notEmpty().withMessage('Post ID is required'),
    body('views').optional().isNumeric().withMessage('Views must be a number'),
    body('bounceRate').optional().isFloat({ min: 0, max: 1 })
      .withMessage('Bounce rate must be between 0 and 1'),
    body('avgTimeOnPage').optional().isNumeric()
      .withMessage('Average time on page must be a number'),
    body('socialShares').optional().isNumeric()
      .withMessage('Social shares must be a number')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      await analyticsService.trackContentPerformance(req.body.postId, req.body);
      res.json({ 
        success: true, 
        message: 'Content performance tracked successfully' 
      });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get social media analytics
router.get('/social-media/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    query('platform').optional().isIn(['facebook', 'twitter', 'linkedin', 'instagram', 'all'])
      .withMessage('Invalid platform')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { platform = 'all' } = req.query;
      
      const analytics = await analyticsService.getSocialMediaAnalytics(blogId, platform);
      res.json({ success: true, analytics });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get comprehensive dashboard data
router.get('/dashboard/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    query('timeframe').optional().isIn(['hour', 'day', 'week', 'month', 'quarter', 'year'])
      .withMessage('Invalid timeframe')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { timeframe = 'week' } = req.query;
      
      const dashboard = await analyticsService.getDashboardData(blogId, timeframe);
      res.json({ success: true, dashboard });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Check traffic decline for a post
router.get('/traffic-decline/:postId',
  requireAuth,
  [
    param('postId').notEmpty().withMessage('Post ID is required'),
    query('threshold').optional().isFloat({ min: 1, max: 100 })
      .withMessage('Threshold must be between 1 and 100')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { postId } = req.params;
      const { threshold = 30 } = req.query;
      
      const hasDecline = await analyticsService.checkTrafficDecline(
        postId, 
        parseFloat(threshold)
      );
      
      res.json({ 
        success: true, 
        postId,
        hasTrafficDecline: hasDecline,
        threshold: parseFloat(threshold)
      });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get SEO metrics for a URL
router.get('/seo-metrics',
  requireAuth,
  [
    query('url').isURL().withMessage('Valid URL is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { url } = req.query;
      const metrics = await analyticsService.getSeoMetrics(url);
      res.json({ success: true, url, metrics });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get top performing content
router.get('/top-content/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    query('timeframe').optional().isIn(['day', 'week', 'month', 'quarter', 'year'])
      .withMessage('Invalid timeframe'),
    query('limit').optional().isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { timeframe = 'week', limit = 10 } = req.query;
      
      const content = await analyticsService.getTopPerformingContent(blogId, timeframe);
      const limitedContent = content.slice(0, parseInt(limit));
      
      res.json({ 
        success: true, 
        content: limitedContent,
        timeframe,
        totalFound: content.length
      });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Get audience insights
router.get('/audience/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    query('timeframe').optional().isIn(['week', 'month', 'quarter', 'year'])
      .withMessage('Invalid timeframe')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { timeframe = 'month' } = req.query;
      
      const insights = await analyticsService.getAudienceInsights(blogId, timeframe);
      res.json({ success: true, insights, timeframe });
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

// Bulk analytics data export
router.post('/export/:blogId',
  requireAuth,
  [
    param('blogId').notEmpty().withMessage('Blog ID is required'),
    body('startDate').isISO8601().withMessage('Valid start date is required'),
    body('endDate').isISO8601().withMessage('Valid end date is required'),
    body('metrics').isArray().withMessage('Metrics array is required'),
    body('format').optional().isIn(['json', 'csv']).withMessage('Format must be json or csv')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { blogId } = req.params;
      const { startDate, endDate, metrics, format = 'json' } = req.body;
      
      // Implement bulk export functionality
      const exportData = {
        blogId,
        period: { startDate, endDate },
        requestedMetrics: metrics,
        exportedAt: new Date(),
        data: {} // Populate with requested metrics
      };
      
      // Add requested metrics data
      for (const metric of metrics) {
        switch (metric) {
          case 'engagement':
            exportData.data.engagement = await analyticsService.getEngagementByHour(
              blogId, new Date(startDate), new Date(endDate)
            );
            break;
          case 'userBehavior':
            const days = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
            exportData.data.userBehavior = await analyticsService.analyzeUserBehavior(blogId, days);
            break;
          case 'socialMedia':
            exportData.data.socialMedia = await analyticsService.getSocialMediaAnalytics(blogId);
            break;
        }
      }
      
      if (format === 'csv') {
        // Convert to CSV format
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=analytics-${blogId}-${Date.now()}.csv`);
        // Implement CSV conversion
        res.send('CSV export not yet implemented');
      } else {
        res.json({ success: true, export: exportData });
      }
    } catch (error) {
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  }
);

module.exports = router;