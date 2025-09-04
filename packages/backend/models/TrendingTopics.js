const mongoose = require('mongoose');

const TrendingTopicsSchema = new mongoose.Schema({
  // Core topic data
  topic: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  keywords: [{
    keyword: { type: String, required: true, trim: true },
    relevanceScore: { type: Number, min: 0, max: 10 },
    searchVolume: { type: Number, default: 0 },
    competition: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
  }],
  
  // Category and niche classification
  category: {
    type: String,
    required: true,
    enum: ['technology', 'business', 'lifestyle', 'education', 'entertainment', 'science', 'general'],
    index: true
  },
  subCategories: [{
    type: String,
    trim: true
  }],
  niche: {
    type: String,
    trim: true,
    index: true
  },
  
  // Trending metrics
  trendingMetrics: {
    // Google Trends data
    searchInterest: { type: Number, min: 0, max: 100, default: 0 },
    searchTrend: { type: String, enum: ['rising', 'stable', 'declining'], default: 'stable' },
    peakDate: Date,
    
    // Social media metrics
    socialMentions: { type: Number, default: 0 },
    socialSentiment: { type: String, enum: ['positive', 'negative', 'neutral'], default: 'neutral' },
    
    // News and content metrics
    newsArticles: { type: Number, default: 0 },
    blogPosts: { type: Number, default: 0 },
    
    // Geographic data
    topRegions: [{
      region: String,
      interest: { type: Number, min: 0, max: 100 }
    }],
    
    // Related topics and queries
    relatedTopics: [String],
    relatedQueries: [String]
  },
  
  // SEO potential
  seoMetrics: {
    difficulty: { type: Number, min: 0, max: 100 },
    opportunity: { type: Number, min: 0, max: 100 },
    clickThroughRate: { type: Number, min: 0, max: 100 },
    averagePosition: { type: Number, default: 0 },
    monthlySearches: { type: Number, default: 0 }
  },
  
  // Content opportunities
  contentOpportunities: {
    suggestedFormats: [{
      type: String,
      enum: ['how-to', 'listicle', 'review', 'comparison', 'tutorial', 'news', 'opinion']
    }],
    suggestedAngles: [String],
    competitorGaps: [String],
    questionTopics: [String]
  },
  
  // Data sources and validation
  dataSources: [{
    source: { 
      type: String, 
      enum: ['google-trends', 'social-media', 'news-api', 'reddit', 'twitter', 'manual'],
      required: true 
    },
    lastUpdated: { type: Date, default: Date.now },
    confidence: { type: Number, min: 0, max: 1 },
    dataPoints: Number
  }],
  
  // Lifecycle management
  status: {
    type: String,
    enum: ['emerging', 'trending', 'peak', 'declining', 'evergreen'],
    default: 'emerging',
    index: true
  },
  lifecycleStage: {
    type: String,
    enum: ['discovery', 'growth', 'maturity', 'decline'],
    default: 'discovery'
  },
  
  // Usage tracking
  usageStats: {
    timesUsed: { type: Number, default: 0 },
    blogPostsGenerated: { type: Number, default: 0 },
    lastUsed: Date,
    averagePerformance: {
      views: { type: Number, default: 0 },
      engagement: { type: Number, default: 0 },
      shareRate: { type: Number, default: 0 }
    }
  },
  
  // Historical trend data
  historicalData: [{
    date: { type: Date, required: true },
    searchInterest: { type: Number, min: 0, max: 100 },
    socialMentions: { type: Number, default: 0 },
    newsVolume: { type: Number, default: 0 }
  }],
  
  // Prediction and forecasting
  predictions: {
    nextWeekTrend: { type: String, enum: ['up', 'down', 'stable'] },
    peakPrediction: Date,
    longevityScore: { type: Number, min: 0, max: 10 },
    seasonality: {
      isseasonal: { type: Boolean, default: false },
      peakMonths: [{ type: Number, min: 1, max: 12 }]
    }
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  expiresAt: { 
    type: Date, 
    default: function() {
      return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    },
    index: { expireAfterSeconds: 0 }
  }
}, {
  timestamps: true,
  collection: 'trendingTopics'
});

// Compound indexes for efficient querying
TrendingTopicsSchema.index({ category: 1, status: 1 });
TrendingTopicsSchema.index({ 'trendingMetrics.searchInterest': -1, createdAt: -1 });
TrendingTopicsSchema.index({ niche: 1, 'seoMetrics.opportunity': -1 });
TrendingTopicsSchema.index({ 'usageStats.averagePerformance.views': -1 });

// Virtual for overall trend score
TrendingTopicsSchema.virtual('trendScore').get(function() {
  const searchWeight = 0.4;
  const socialWeight = 0.3;
  const seoWeight = 0.3;
  
  const searchScore = this.trendingMetrics.searchInterest || 0;
  const socialScore = Math.min(100, (this.trendingMetrics.socialMentions || 0) / 10);
  const seoScore = this.seoMetrics.opportunity || 0;
  
  return (searchScore * searchWeight + socialScore * socialWeight + seoScore * seoWeight);
});

// Static method to get trending topics for a specific category
TrendingTopicsSchema.statics.getTrendingByCategory = function(category, limit = 10, minScore = 30) {
  return this.find({
    category,
    status: { $in: ['emerging', 'trending', 'peak'] },
    $expr: {
      $gte: [
        {
          $add: [
            { $multiply: [{ $ifNull: ['$trendingMetrics.searchInterest', 0] }, 0.4] },
            { $multiply: [{ $min: [100, { $divide: [{ $ifNull: ['$trendingMetrics.socialMentions', 0] }, 10] }] }, 0.3] },
            { $multiply: [{ $ifNull: ['$seoMetrics.opportunity', 0] }, 0.3] }
          ]
        },
        minScore
      ]
    }
  })
  .sort({ 'trendingMetrics.searchInterest': -1, updatedAt: -1 })
  .limit(limit);
};

// Static method to get topics by niche
TrendingTopicsSchema.statics.getByNiche = function(niche, limit = 5) {
  return this.find({
    niche,
    status: { $in: ['trending', 'peak', 'evergreen'] }
  })
  .sort({ 'trendingMetrics.searchInterest': -1 })
  .limit(limit);
};

// Static method to get emerging topics
TrendingTopicsSchema.statics.getEmergingTopics = function(category = null, limit = 10) {
  const query = { 
    status: 'emerging',
    'trendingMetrics.searchTrend': 'rising'
  };
  
  if (category) {
    query.category = category;
  }
  
  return this.find(query)
    .sort({ 'trendingMetrics.searchInterest': -1, createdAt: -1 })
    .limit(limit);
};

// Static method to get content opportunities
TrendingTopicsSchema.statics.getContentOpportunities = function(category, format = null) {
  const query = {
    category,
    'seoMetrics.opportunity': { $gte: 60 },
    'seoMetrics.difficulty': { $lte: 70 }
  };
  
  if (format) {
    query['contentOpportunities.suggestedFormats'] = format;
  }
  
  return this.find(query)
    .sort({ 'seoMetrics.opportunity': -1 })
    .limit(20);
};

// Instance method to update trending metrics
TrendingTopicsSchema.methods.updateTrendingMetrics = function(newMetrics) {
  // Store historical data
  this.historicalData.push({
    date: new Date(),
    searchInterest: this.trendingMetrics.searchInterest,
    socialMentions: this.trendingMetrics.socialMentions,
    newsVolume: this.trendingMetrics.newsArticles
  });
  
  // Keep only last 30 days of historical data
  this.historicalData = this.historicalData
    .sort((a, b) => b.date - a.date)
    .slice(0, 30);
  
  // Update current metrics
  Object.assign(this.trendingMetrics, newMetrics);
  
  // Update status based on trend
  this.updateStatus();
  
  this.updatedAt = new Date();
  return this.save();
};

// Instance method to update status based on metrics
TrendingTopicsSchema.methods.updateStatus = function() {
  const searchInterest = this.trendingMetrics.searchInterest;
  const trend = this.trendingMetrics.searchTrend;
  
  if (searchInterest >= 80 && trend === 'rising') {
    this.status = 'peak';
  } else if (searchInterest >= 50 && trend === 'rising') {
    this.status = 'trending';
  } else if (searchInterest >= 30 && trend === 'stable') {
    this.status = 'trending';
  } else if (trend === 'declining') {
    this.status = 'declining';
  } else {
    this.status = 'emerging';
  }
  
  // Update lifecycle stage
  if (this.status === 'emerging') {
    this.lifecycleStage = 'discovery';
  } else if (this.status === 'trending') {
    this.lifecycleStage = 'growth';
  } else if (this.status === 'peak') {
    this.lifecycleStage = 'maturity';
  } else if (this.status === 'declining') {
    this.lifecycleStage = 'decline';
  }
};

// Instance method to record usage
TrendingTopicsSchema.methods.recordUsage = function(performanceData = {}) {
  this.usageStats.timesUsed += 1;
  this.usageStats.lastUsed = new Date();
  
  if (performanceData.blogPost) {
    this.usageStats.blogPostsGenerated += 1;
  }
  
  // Update average performance
  if (performanceData.views || performanceData.engagement || performanceData.shareRate) {
    const current = this.usageStats.averagePerformance;
    const total = this.usageStats.timesUsed;
    
    current.views = ((current.views * (total - 1)) + (performanceData.views || 0)) / total;
    current.engagement = ((current.engagement * (total - 1)) + (performanceData.engagement || 0)) / total;
    current.shareRate = ((current.shareRate * (total - 1)) + (performanceData.shareRate || 0)) / total;
  }
  
  return this.save();
};

// Instance method to add keyword
TrendingTopicsSchema.methods.addKeyword = function(keyword, relevanceScore, searchVolume = 0, competition = 'medium') {
  const existing = this.keywords.find(k => k.keyword === keyword);
  
  if (existing) {
    existing.relevanceScore = relevanceScore;
    existing.searchVolume = searchVolume;
    existing.competition = competition;
  } else {
    this.keywords.push({
      keyword,
      relevanceScore,
      searchVolume,
      competition
    });
  }
  
  return this.save();
};

// Pre-save middleware to update timestamps and validate data
TrendingTopicsSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Ensure trending metrics are within valid ranges
  if (this.trendingMetrics.searchInterest > 100) {
    this.trendingMetrics.searchInterest = 100;
  }
  
  // Sort keywords by relevance score
  this.keywords.sort((a, b) => b.relevanceScore - a.relevanceScore);
  
  next();
});

module.exports = mongoose.model('TrendingTopics', TrendingTopicsSchema);