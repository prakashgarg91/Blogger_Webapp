const express = require('express');
const router = express.Router();
const seoService = require('../services/seoService');
const { body, param, query, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

// Rate limiting for SEO endpoints
const seoRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 requests per windowMs
  message: 'Too many SEO analysis requests, please try again later'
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

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  next();
};

// Comprehensive SEO analysis
router.post('/analyze',
  seoRateLimit,
  requireAuth,
  [
    body('url').isURL().withMessage('Valid URL is required'),
    body('targetKeyword').optional().isLength({ min: 1, max: 100 })
      .withMessage('Target keyword must be between 1-100 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { url, targetKeyword } = req.body;
      const analysis = await seoService.getComprehensiveSeoAnalysis(url);
      
      res.json({
        success: true,
        analysis,
        targetKeyword: targetKeyword || null,
        analyzedAt: new Date()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Quick SEO score
router.get('/score',
  requireAuth,
  [
    query('url').isURL().withMessage('Valid URL is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { url } = req.query;
      const score = await seoService.analyzeSeo(url);
      
      res.json({
        success: true,
        url,
        score,
        analyzedAt: new Date()
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Keyword research
router.get('/keywords/trending/:topic',
  requireAuth,
  [
    param('topic').isLength({ min: 2, max: 100 })
      .withMessage('Topic must be between 2-100 characters'),
    query('limit').optional().isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1-50')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { topic } = req.params;
      const { limit = 10 } = req.query;
      
      const keywords = await seoService.findTrendingKeywords(topic);
      const limitedKeywords = keywords.slice(0, parseInt(limit));
      
      res.json({
        success: true,
        topic,
        keywords: limitedKeywords,
        totalFound: keywords.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Keyword competition analysis
router.post('/keywords/analyze',
  requireAuth,
  [
    body('keyword').isLength({ min: 1, max: 100 })
      .withMessage('Keyword must be between 1-100 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { keyword } = req.body;
      const analysis = await seoService.analyzeKeywordCompetition(keyword);
      
      res.json({
        success: true,
        analysis
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Keyword strategy development
router.post('/keywords/strategy',
  requireAuth,
  [
    body('topic').isLength({ min: 2, max: 100 })
      .withMessage('Topic must be between 2-100 characters'),
    body('businessType').optional().isIn(['blog', 'ecommerce', 'service', 'local'])
      .withMessage('Invalid business type'),
    body('competitionLevel').optional().isIn(['low', 'medium', 'high'])
      .withMessage('Invalid competition level')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { topic, businessType, competitionLevel } = req.body;
      const strategy = await seoService.developKeywordStrategy(topic);
      
      res.json({
        success: true,
        topic,
        businessType: businessType || 'blog',
        competitionLevel: competitionLevel || 'medium',
        strategy
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Generate optimized meta tags
router.post('/meta-tags/generate',
  requireAuth,
  [
    body('content.title').isLength({ min: 10, max: 200 })
      .withMessage('Title must be between 10-200 characters'),
    body('content.description').optional().isLength({ max: 500 })
      .withMessage('Description must not exceed 500 characters'),
    body('content.body').isLength({ min: 100 })
      .withMessage('Content body must be at least 100 characters'),
    body('targetKeyword').isLength({ min: 1, max: 100 })
      .withMessage('Target keyword must be between 1-100 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { content, targetKeyword } = req.body;
      const metaTags = await seoService.generateOptimizedMetaTags(content, targetKeyword);
      
      res.json({
        success: true,
        metaTags,
        targetKeyword
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Batch SEO analysis
router.post('/analyze/batch',
  seoRateLimit,
  requireAuth,
  [
    body('urls').isArray({ min: 1, max: 10 })
      .withMessage('URLs must be an array with 1-10 items'),
    body('urls.*').isURL().withMessage('All URLs must be valid')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { urls } = req.body;
      const analyses = [];
      
      for (const url of urls) {
        try {
          const analysis = await seoService.getComprehensiveSeoAnalysis(url);
          analyses.push({
            url,
            success: true,
            analysis
          });
        } catch (error) {
          analyses.push({
            url,
            success: false,
            error: error.message
          });
        }
      }
      
      const successCount = analyses.filter(a => a.success).length;
      const failureCount = analyses.length - successCount;
      
      res.json({
        success: true,
        totalAnalyzed: urls.length,
        successCount,
        failureCount,
        analyses
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// SEO monitoring setup
router.post('/monitor/setup',
  requireAuth,
  [
    body('url').isURL().withMessage('Valid URL is required'),
    body('keywords').isArray({ min: 1, max: 20 })
      .withMessage('Keywords must be an array with 1-20 items'),
    body('frequency').isIn(['daily', 'weekly', 'monthly'])
      .withMessage('Frequency must be daily, weekly, or monthly'),
    body('alertThreshold').optional().isInt({ min: 1, max: 100 })
      .withMessage('Alert threshold must be between 1-100')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { url, keywords, frequency, alertThreshold = 10 } = req.body;
      
      // Create monitoring configuration
      const monitoringConfig = {
        id: `monitor_${Date.now()}`,
        url,
        keywords,
        frequency,
        alertThreshold,
        userId: req.user.id,
        createdAt: new Date(),
        isActive: true,
        lastCheck: null,
        nextCheck: this.calculateNextCheck(frequency)
      };
      
      // In a real implementation, save to database
      res.json({
        success: true,
        message: 'SEO monitoring setup successfully',
        config: monitoringConfig
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Get SEO monitoring status
router.get('/monitor/:monitorId/status',
  requireAuth,
  [
    param('monitorId').notEmpty().withMessage('Monitor ID is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { monitorId } = req.params;
      
      // Mock monitoring status - in real implementation, fetch from database
      const status = {
        id: monitorId,
        isActive: true,
        lastCheck: new Date(Date.now() - 24 * 60 * 60 * 1000),
        nextCheck: new Date(Date.now() + 24 * 60 * 60 * 1000),
        recentScores: [
          { date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), score: 82 },
          { date: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), score: 84 },
          { date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), score: 81 },
          { date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), score: 85 },
          { date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), score: 83 }
        ],
        alerts: []
      };
      
      res.json({
        success: true,
        status
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// SEO audit report
router.post('/audit/generate',
  seoRateLimit,
  requireAuth,
  [
    body('url').isURL().withMessage('Valid URL is required'),
    body('includeCompetitors').optional().isBoolean()
      .withMessage('includeCompetitors must be boolean'),
    body('reportFormat').optional().isIn(['detailed', 'summary'])
      .withMessage('Report format must be detailed or summary')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { url, includeCompetitors = false, reportFormat = 'detailed' } = req.body;
      
      const analysis = await seoService.getComprehensiveSeoAnalysis(url);
      
      const report = {
        url,
        generatedAt: new Date(),
        format: reportFormat,
        executiveSummary: {
          overallScore: analysis.overallScore,
          grade: this.getGrade(analysis.overallScore),
          topIssues: analysis.recommendations
            .filter(r => r.priority === 'high')
            .slice(0, 3)
            .map(r => r.issue),
          quickWins: analysis.recommendations
            .filter(r => r.impact === 'high' && r.priority === 'medium')
            .slice(0, 3)
            .map(r => r.recommendation)
        },
        detailedAnalysis: reportFormat === 'detailed' ? analysis.analyses : null,
        actionPlan: this.generateActionPlan(analysis.recommendations),
        competitorInsights: includeCompetitors ? analysis.competitorInsights : null
      };
      
      res.json({
        success: true,
        report
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// SEO content optimization suggestions
router.post('/content/optimize',
  requireAuth,
  [
    body('content').isLength({ min: 100 })
      .withMessage('Content must be at least 100 characters'),
    body('targetKeyword').isLength({ min: 1, max: 100 })
      .withMessage('Target keyword must be between 1-100 characters'),
    body('contentType').optional().isIn(['blog', 'product', 'landing', 'about'])
      .withMessage('Invalid content type')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { content, targetKeyword, contentType = 'blog' } = req.body;
      
      // Analyze content for SEO optimization
      const optimization = {
        currentKeywordDensity: this.calculateKeywordDensity(content, targetKeyword),
        recommendedDensity: { min: 0.5, max: 2.5 },
        suggestions: [],
        structureAnalysis: this.analyzeContentStructure(content),
        readabilityScore: this.calculateReadabilityScore(content)
      };
      
      // Generate specific suggestions
      if (optimization.currentKeywordDensity < 0.5) {
        optimization.suggestions.push({
          type: 'keyword_density',
          priority: 'medium',
          suggestion: `Increase keyword density. Target keyword "${targetKeyword}" appears ${optimization.currentKeywordDensity}% of the time. Aim for 0.5-2.5%.`
        });
      }
      
      if (optimization.structureAnalysis.headingCount < 3) {
        optimization.suggestions.push({
          type: 'structure',
          priority: 'high',
          suggestion: 'Add more headings to improve content structure and readability.'
        });
      }
      
      if (optimization.readabilityScore < 60) {
        optimization.suggestions.push({
          type: 'readability',
          priority: 'medium',
          suggestion: 'Improve readability by using shorter sentences and simpler words.'
        });
      }
      
      res.json({
        success: true,
        contentType,
        targetKeyword,
        optimization
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
);

// Helper methods
function calculateKeywordDensity(content, keyword) {
  const words = content.toLowerCase().split(/\s+/);
  const keywordCount = words.filter(word => word.includes(keyword.toLowerCase())).length;
  return ((keywordCount / words.length) * 100).toFixed(2);
}

function analyzeContentStructure(content) {
  const headingCount = (content.match(/#{1,6}\s/g) || []).length;
  const paragraphs = content.split('\n\n').length;
  const wordCount = content.split(/\s+/).length;
  
  return {
    wordCount,
    headingCount,
    paragraphs,
    avgWordsPerParagraph: Math.round(wordCount / paragraphs)
  };
}

function calculateReadabilityScore(content) {
  // Simplified readability calculation
  const sentences = content.split(/[.!?]+/).length - 1;
  const words = content.split(/\s+/).length;
  const avgWordsPerSentence = words / sentences;
  
  // Basic score calculation (simplified Flesch Reading Ease)
  let score = 206.835 - (1.015 * avgWordsPerSentence);
  return Math.max(0, Math.min(100, Math.round(score)));
}

function getGrade(score) {
  if (score >= 90) return 'A+';
  if (score >= 80) return 'A';
  if (score >= 70) return 'B';
  if (score >= 60) return 'C';
  if (score >= 50) return 'D';
  return 'F';
}

function generateActionPlan(recommendations) {
  const prioritized = recommendations.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
  
  return {
    immediate: prioritized.filter(r => r.priority === 'high').slice(0, 3),
    shortTerm: prioritized.filter(r => r.priority === 'medium').slice(0, 5),
    longTerm: prioritized.filter(r => r.priority === 'low').slice(0, 3)
  };
}

function calculateNextCheck(frequency) {
  const now = new Date();
  switch (frequency) {
    case 'daily':
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case 'weekly':
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case 'monthly':
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    default:
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
}

module.exports = router;