const express = require('express');
const router = express.Router();

// Simple test route
router.get('/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Test labeling routes are working!', 
    timestamp: new Date().toISOString() 
  });
});

// Simple trending topics simulation without database
router.get('/trending', async (req, res) => {
  try {
    const { category = 'general', limit = 10 } = req.query;
    
    // Simulate trending topics without database
    const mockTrendingTopics = {
      'technology': [
        { topic: 'artificial intelligence', trendScore: 85, category: 'technology' },
        { topic: 'machine learning', trendScore: 78, category: 'technology' },
        { topic: 'cybersecurity', trendScore: 72, category: 'technology' },
        { topic: 'cloud computing', trendScore: 69, category: 'technology' }
      ],
      'business': [
        { topic: 'digital transformation', trendScore: 80, category: 'business' },
        { topic: 'remote work', trendScore: 75, category: 'business' },
        { topic: 'sustainability', trendScore: 70, category: 'business' },
        { topic: 'startup funding', trendScore: 65, category: 'business' }
      ],
      'general': [
        { topic: 'innovation', trendScore: 75, category: 'general' },
        { topic: 'technology', trendScore: 70, category: 'general' },
        { topic: 'sustainability', trendScore: 68, category: 'general' },
        { topic: 'health', trendScore: 65, category: 'general' }
      ]
    };

    const trending = mockTrendingTopics[category] || mockTrendingTopics['general'];
    
    res.json({
      success: true,
      data: {
        trending: trending.slice(0, parseInt(limit)),
        metadata: {
          category,
          totalFound: trending.length,
          lastUpdated: new Date().toISOString()
        }
      }
    });
    
  } catch (error) {
    console.error('Trending topics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trending topics',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Simple content analysis without AI
router.post('/analyze', async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content || (!content.title && !content.body && !content.content)) {
      return res.status(400).json({
        success: false,
        error: 'Content with title or body is required'
      });
    }

    // Simple mock analysis
    const mockLabels = {
      primary: ['technology', 'innovation', 'development'],
      secondary: ['programming', 'software', 'digital', 'modern', 'trends'],
      trending: ['AI', 'automation'],
      categories: ['technology'],
      seoKeywords: ['tech', 'innovation', 'digital']
    };

    const mockAnalysis = {
      contentScore: 75,
      sentimentScore: 'positive',
      readabilityScore: 68,
      topicRelevance: 72
    };

    const mockRecommendations = [
      {
        type: 'content',
        message: 'Consider adding more specific examples to improve content quality',
        priority: 'medium'
      }
    ];

    res.json({
      success: true,
      data: {
        labels: mockLabels,
        analysis: mockAnalysis,
        recommendations: mockRecommendations
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Content analysis error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze content',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;