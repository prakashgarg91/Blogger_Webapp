const express = require('express');
const router = express.Router();

// Add a simple test route to verify router works
router.get('/test', (req, res) => {
  res.json({ message: 'Smart labeling routes are working!', timestamp: new Date().toISOString() });
});

const SmartLabelingService = require('../services/smartLabelingService');
const LabelAnalytics = require('../models/LabelAnalytics');
const TrendingTopics = require('../models/TrendingTopics');

/**
 * @route POST /api/labels/analyze
 * @desc Analyze content and generate smart labels
 * @access Public
 */
router.post('/analyze', async (req, res) => {
  try {
    const { content, options = {} } = req.body;
    
    // Validate required content
    if (!content || (!content.title && !content.body && !content.content)) {
      return res.status(400).json({
        success: false,
        error: 'Content with title or body is required'
      });
    }
    
    // Set default options
    const analysisOptions = {
      targetAudience: options.targetAudience || 'general',
      blogNiche: options.blogNiche || 'general',
      seoFocus: options.seoFocus !== false, // Default to true
      ...options
    };
    
    console.log('Starting content analysis for smart labeling...');
    
    // Perform smart labeling analysis
    const analysis = await SmartLabelingService.analyzeContent(content, analysisOptions);
    
    if (!analysis.success) {
      return res.status(500).json(analysis);
    }
    
    // Store analytics if postId is provided
    if (options.postId && options.blogId) {
      try {
        await storeLabelAnalytics(content, analysis, options);
      } catch (analyticsError) {
        console.warn('Failed to store label analytics:', analyticsError.message);
        // Continue with response even if analytics storage fails
      }
    }
    
    res.json({
      success: true,
      data: analysis,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Smart labeling analysis error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze content for smart labeling',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route GET /api/labels/trending
 * @desc Get trending topics for a specific niche or category
 * @access Public
 */
router.get('/trending', async (req, res) => {
  try {
    const { 
      category = 'general', 
      niche, 
      limit = 10, 
      format,
      minScore = 30
    } = req.query;
    
    let trendingTopics;
    
    if (niche) {
      // Get trending topics for specific niche
      trendingTopics = await TrendingTopics.getByNiche(niche, parseInt(limit));
    } else {
      // Get trending topics by category
      trendingTopics = await TrendingTopics.getTrendingByCategory(
        category, 
        parseInt(limit), 
        parseInt(minScore)
      );
    }
    
    // If we have very few topics, get emerging topics as backup
    if (trendingTopics.length < 5) {
      const emergingTopics = await TrendingTopics.getEmergingTopics(category, 5);
      trendingTopics = [...trendingTopics, ...emergingTopics];
    }
    
    // Get content opportunities if format is specified
    let contentOpportunities = [];
    if (format) {
      contentOpportunities = await TrendingTopics.getContentOpportunities(category, format);
    }
    
    res.json({
      success: true,
      data: {
        trending: trendingTopics.map(topic => ({
          topic: topic.topic,
          category: topic.category,
          niche: topic.niche,
          trendScore: topic.trendScore,
          searchInterest: topic.trendingMetrics.searchInterest,
          searchTrend: topic.trendingMetrics.searchTrend,
          keywords: topic.keywords.slice(0, 5), // Top 5 keywords
          seoOpportunity: topic.seoMetrics.opportunity,
          suggestedFormats: topic.contentOpportunities.suggestedFormats,
          relatedTopics: topic.trendingMetrics.relatedTopics.slice(0, 3)
        })),
        contentOpportunities: contentOpportunities.slice(0, 5),
        metadata: {
          category,
          niche,
          totalFound: trendingTopics.length,
          lastUpdated: new Date().toISOString()
        }
      }
    });
    
  } catch (error) {
    console.error('Trending topics fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending topics',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route POST /api/labels/optimize
 * @desc Optimize existing labels for better SEO
 * @access Public
 */
router.post('/optimize', async (req, res) => {
  try {
    const { existingLabels, content, options = {} } = req.body;
    
    // Validate required data
    if (!existingLabels || !Array.isArray(existingLabels)) {
      return res.status(400).json({
        success: false,
        error: 'existingLabels array is required'
      });
    }
    
    if (!content || (!content.title && !content.body && !content.content)) {
      return res.status(400).json({
        success: false,
        error: 'Content with title or body is required'
      });
    }
    
    console.log('Optimizing existing labels...');
    
    // Perform label optimization
    const optimization = await SmartLabelingService.optimizeLabels(
      existingLabels, 
      content, 
      options
    );
    
    if (!optimization.success) {
      return res.status(500).json(optimization);
    }
    
    // Store optimization history if postId is provided
    if (options.postId && options.blogId) {
      try {
        await storeOptimizationHistory(existingLabels, optimization, options);
      } catch (historyError) {
        console.warn('Failed to store optimization history:', historyError.message);
      }
    }
    
    res.json({
      success: true,
      data: {
        original: existingLabels,
        optimized: optimization.optimizedLabels,
        analysis: optimization.analysis,
        recommendations: optimization.recommendations,
        summary: {
          totalOriginal: existingLabels.length,
          totalOptimized: optimization.optimizedLabels.length,
          labelsKept: optimization.optimizedLabels.filter(l => l.status === 'kept').length,
          labelsAdded: optimization.optimizedLabels.filter(l => l.status === 'added').length,
          avgScore: optimization.optimizedLabels.reduce((sum, l) => sum + l.score, 0) / optimization.optimizedLabels.length
        }
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Label optimization error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to optimize labels',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route GET /api/labels/analytics/:blogId
 * @desc Get label analytics for a blog
 * @access Public
 */
router.get('/analytics/:blogId', async (req, res) => {
  try {
    const { blogId } = req.params;
    const { days = 30, postId } = req.query;
    
    let analytics;
    
    if (postId) {
      // Get analytics for specific post
      analytics = await LabelAnalytics.findOne({ postId, blogId });
      if (!analytics) {
        return res.status(404).json({
          success: false,
          error: 'Analytics not found for this post'
        });
      }
    } else {
      // Get performance summary for the blog
      const summary = await LabelAnalytics.getPerformanceSummary(blogId, parseInt(days));
      const topLabels = await LabelAnalytics.getTopPerformingLabels(blogId, 20);
      
      analytics = {
        summary: summary[0] || {},
        topPerformingLabels: topLabels,
        period: `${days} days`
      };
    }
    
    res.json({
      success: true,
      data: analytics,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch label analytics',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route POST /api/labels/feedback
 * @desc Submit user feedback on generated labels
 * @access Public
 */
router.post('/feedback', async (req, res) => {
  try {
    const { postId, blogId, feedback } = req.body;
    
    if (!postId || !blogId || !feedback) {
      return res.status(400).json({
        success: false,
        error: 'postId, blogId, and feedback are required'
      });
    }
    
    // Find and update analytics record
    const analytics = await LabelAnalytics.findOne({ postId, blogId });
    if (!analytics) {
      return res.status(404).json({
        success: false,
        error: 'Analytics record not found'
      });
    }
    
    // Update user feedback
    analytics.userFeedback = {
      ...analytics.userFeedback,
      ...feedback,
      updatedAt: new Date()
    };
    
    await analytics.save();
    
    res.json({
      success: true,
      message: 'Feedback submitted successfully',
      data: analytics.userFeedback
    });
    
  } catch (error) {
    console.error('Feedback submission error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to submit feedback',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route PUT /api/labels/performance/:postId
 * @desc Update performance metrics for a post
 * @access Public
 */
router.put('/performance/:postId', async (req, res) => {
  try {
    const { postId } = req.params;
    const { blogId, metrics } = req.body;
    
    if (!blogId || !metrics) {
      return res.status(400).json({
        success: false,
        error: 'blogId and metrics are required'
      });
    }
    
    // Find analytics record
    const analytics = await LabelAnalytics.findOne({ postId, blogId });
    if (!analytics) {
      return res.status(404).json({
        success: false,
        error: 'Analytics record not found'
      });
    }
    
    // Update performance metrics
    await analytics.updatePerformanceMetrics(metrics);
    
    res.json({
      success: true,
      message: 'Performance metrics updated successfully',
      data: {
        improvement: analytics.performance.improvement,
        overallImprovement: analytics.overallImprovement
      }
    });
    
  } catch (error) {
    console.error('Performance update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update performance metrics',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * @route GET /api/labels/suggestions
 * @desc Get label suggestions based on content snippet
 * @access Public
 */
router.get('/suggestions', async (req, res) => {
  try {
    const { query, category = 'general', limit = 10 } = req.query;
    
    if (!query || query.length < 3) {
      return res.status(400).json({
        success: false,
        error: 'Query must be at least 3 characters long'
      });
    }
    
    // Search trending topics that match the query
    const matchingTopics = await TrendingTopics.find({
      $or: [
        { topic: { $regex: query, $options: 'i' } },
        { 'keywords.keyword': { $regex: query, $options: 'i' } },
        { 'trendingMetrics.relatedTopics': { $regex: query, $options: 'i' } }
      ],
      category: category === 'general' ? { $exists: true } : category,
      status: { $in: ['trending', 'peak', 'evergreen'] }
    })
    .limit(parseInt(limit))
    .sort({ 'trendingMetrics.searchInterest': -1 });
    
    // Generate suggestions
    const suggestions = matchingTopics.map(topic => ({
      label: topic.topic,
      category: topic.category,
      relevance: topic.trendingMetrics.searchInterest,
      keywords: topic.keywords.slice(0, 3).map(k => k.keyword),
      trendStatus: topic.status
    }));
    
    res.json({
      success: true,
      data: {
        suggestions,
        query,
        category,
        totalFound: suggestions.length
      }
    });
    
  } catch (error) {
    console.error('Label suggestions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get label suggestions',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Helper function to store label analytics
async function storeLabelAnalytics(content, analysis, options) {
  try {
    const analyticsData = {
      postId: options.postId,
      blogId: options.blogId,
      originalLabels: options.originalLabels || [],
      generatedLabels: analysis.labels.primary.concat(analysis.labels.secondary).map(label => ({
        label: typeof label === 'string' ? label : label.label,
        score: typeof label === 'object' ? label.score : 5,
        type: 'ai',
        source: 'ai'
      })),
      finalLabels: [], // Will be updated when user confirms
      contentAnalysis: analysis.analysis,
      aiAnalysis: {
        modelUsed: 'gemini',
        analysisTime: new Date(),
        confidence: 0.8, // Default confidence
        recommendations: analysis.recommendations
      }
    };
    
    // Try to update existing record or create new one
    await LabelAnalytics.findOneAndUpdate(
      { postId: options.postId, blogId: options.blogId },
      analyticsData,
      { upsert: true, new: true }
    );
    
  } catch (error) {
    console.warn('Failed to store label analytics (database may not be available):', error.message);
    // Don't throw error - this is not critical for the main functionality
  }
}

// Helper function to store optimization history
async function storeOptimizationHistory(originalLabels, optimization, options) {
  try {
    const analytics = await LabelAnalytics.findOne({ 
      postId: options.postId, 
      blogId: options.blogId 
    });
    
    if (analytics) {
      const newLabels = optimization.optimizedLabels.map(l => l.label);
      await analytics.addOptimization(
        originalLabels,
        newLabels,
        'Smart labeling optimization'
      );
    }
    
  } catch (error) {
    console.warn('Failed to store optimization history (database may not be available):', error.message);
    // Don't throw error - this is not critical for the main functionality
  }
}

module.exports = router;