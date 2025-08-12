const mongoose = require('mongoose');

const LabelAnalyticsSchema = new mongoose.Schema({
  // Core identification
  postId: {
    type: String,
    required: true,
    index: true
  },
  blogId: {
    type: String,
    required: true,
    index: true
  },
  
  // Label data
  originalLabels: [{
    type: String,
    trim: true
  }],
  generatedLabels: [{
    label: {
      type: String,
      required: true,
      trim: true
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 10
    },
    type: {
      type: String,
      enum: ['primary', 'secondary', 'trending', 'seo'],
      required: true
    },
    source: {
      type: String,
      enum: ['ai', 'nlp', 'trending', 'manual'],
      required: true
    }
  }],
  finalLabels: [{
    type: String,
    trim: true
  }],
  
  // Performance metrics
  performance: {
    // Pre-labeling metrics
    beforeMetrics: {
      views: { type: Number, default: 0 },
      engagement: { type: Number, default: 0 },
      searchRanking: { type: Number, default: 0 },
      socialShares: { type: Number, default: 0 }
    },
    // Post-labeling metrics
    afterMetrics: {
      views: { type: Number, default: 0 },
      engagement: { type: Number, default: 0 },
      searchRanking: { type: Number, default: 0 },
      socialShares: { type: Number, default: 0 }
    },
    // Improvement calculations
    improvement: {
      viewsImprovement: { type: Number, default: 0 },
      engagementImprovement: { type: Number, default: 0 },
      rankingImprovement: { type: Number, default: 0 },
      sharesImprovement: { type: Number, default: 0 }
    }
  },
  
  // Content analysis results
  contentAnalysis: {
    contentScore: { type: Number, min: 0, max: 100 },
    sentimentScore: { 
      type: String, 
      enum: ['positive', 'negative', 'neutral'] 
    },
    readabilityScore: { type: Number, min: 0, max: 100 },
    topicRelevance: { type: Number, min: 0, max: 100 },
    categories: [{ type: String, trim: true }],
    seoKeywords: [{ type: String, trim: true }]
  },
  
  // AI analysis metadata
  aiAnalysis: {
    modelUsed: { type: String, default: 'gemini' },
    analysisTime: { type: Date, default: Date.now },
    confidence: { type: Number, min: 0, max: 1 },
    recommendations: [{
      type: {
        type: String,
        enum: ['labels', 'content', 'seo', 'trending']
      },
      message: String,
      priority: {
        type: String,
        enum: ['low', 'medium', 'high']
      }
    }]
  },
  
  // User interaction
  userFeedback: {
    acceptedLabels: [{ type: String, trim: true }],
    rejectedLabels: [{ type: String, trim: true }],
    manualLabels: [{ type: String, trim: true }],
    rating: { type: Number, min: 1, max: 5 },
    comments: String
  },
  
  // Timestamps and versioning
  createdAt: { type: Date, default: Date.now, index: true },
  updatedAt: { type: Date, default: Date.now },
  version: { type: Number, default: 1 },
  
  // Optimization history
  optimizationHistory: [{
    date: { type: Date, default: Date.now },
    previousLabels: [String],
    newLabels: [String],
    reason: String,
    performanceImpact: {
      views: Number,
      engagement: Number,
      searchRanking: Number
    }
  }]
}, {
  timestamps: true,
  collection: 'labelAnalytics'
});

// Indexes for efficient querying
LabelAnalyticsSchema.index({ postId: 1, blogId: 1 }, { unique: true });
LabelAnalyticsSchema.index({ createdAt: -1 });
LabelAnalyticsSchema.index({ 'performance.afterMetrics.views': -1 });
LabelAnalyticsSchema.index({ 'contentAnalysis.contentScore': -1 });
LabelAnalyticsSchema.index({ 'aiAnalysis.confidence': -1 });

// Virtual for calculating overall performance improvement
LabelAnalyticsSchema.virtual('overallImprovement').get(function() {
  const imp = this.performance.improvement;
  return (imp.viewsImprovement + imp.engagementImprovement + imp.rankingImprovement + imp.sharesImprovement) / 4;
});

// Static method to find top performing labels
LabelAnalyticsSchema.statics.getTopPerformingLabels = function(blogId, limit = 10) {
  return this.aggregate([
    { $match: { blogId } },
    { $unwind: '$finalLabels' },
    {
      $group: {
        _id: '$finalLabels',
        avgViews: { $avg: '$performance.afterMetrics.views' },
        avgEngagement: { $avg: '$performance.afterMetrics.engagement' },
        usageCount: { $sum: 1 }
      }
    },
    { $match: { usageCount: { $gte: 2 } } }, // Only labels used multiple times
    { $sort: { avgViews: -1, avgEngagement: -1 } },
    { $limit: limit }
  ]);
};

// Static method to get labeling performance summary
LabelAnalyticsSchema.statics.getPerformanceSummary = function(blogId, days = 30) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  return this.aggregate([
    { 
      $match: { 
        blogId, 
        createdAt: { $gte: cutoffDate } 
      } 
    },
    {
      $group: {
        _id: null,
        totalPosts: { $sum: 1 },
        avgContentScore: { $avg: '$contentAnalysis.contentScore' },
        avgConfidence: { $avg: '$aiAnalysis.confidence' },
        avgViewsImprovement: { $avg: '$performance.improvement.viewsImprovement' },
        avgEngagementImprovement: { $avg: '$performance.improvement.engagementImprovement' },
        totalRecommendations: { $sum: { $size: '$aiAnalysis.recommendations' } }
      }
    }
  ]);
};

// Instance method to update performance metrics
LabelAnalyticsSchema.methods.updatePerformanceMetrics = function(newMetrics) {
  const before = this.performance.beforeMetrics;
  this.performance.afterMetrics = newMetrics;
  
  // Calculate improvements
  this.performance.improvement = {
    viewsImprovement: ((newMetrics.views - before.views) / Math.max(before.views, 1)) * 100,
    engagementImprovement: ((newMetrics.engagement - before.engagement) / Math.max(before.engagement, 1)) * 100,
    rankingImprovement: before.searchRanking - newMetrics.searchRanking, // Lower is better for ranking
    sharesImprovement: ((newMetrics.socialShares - before.socialShares) / Math.max(before.socialShares, 1)) * 100
  };
  
  this.updatedAt = new Date();
  return this.save();
};

// Instance method to add optimization record
LabelAnalyticsSchema.methods.addOptimization = function(previousLabels, newLabels, reason) {
  this.optimizationHistory.push({
    date: new Date(),
    previousLabels,
    newLabels,
    reason,
    performanceImpact: {
      views: this.performance.afterMetrics.views,
      engagement: this.performance.afterMetrics.engagement,
      searchRanking: this.performance.afterMetrics.searchRanking
    }
  });
  
  this.version += 1;
  this.updatedAt = new Date();
  return this.save();
};

// Pre-save middleware to update timestamp
LabelAnalyticsSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('LabelAnalytics', LabelAnalyticsSchema);