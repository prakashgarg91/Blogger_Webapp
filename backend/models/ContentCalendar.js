const mongoose = require('mongoose');

const contentCalendarSchema = new mongoose.Schema({
  blogId: {
    type: String,
    required: true,
    index: true
  },
  calendarYear: {
    type: Number,
    required: true,
    index: true
  },
  calendarMonth: {
    type: Number,
    required: true,
    min: 1,
    max: 12,
    index: true
  },
  scheduledItems: [{
    itemId: {
      type: String,
      required: true,
      unique: true
    },
    type: {
      type: String,
      enum: ['post', 'draft', 'placeholder', 'maintenance'],
      required: true
    },
    title: {
      type: String,
      required: true
    },
    content: {
      type: Object,
      required: false
    },
    scheduledTime: {
      type: Date,
      required: true,
      index: true
    },
    timezone: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['scheduled', 'published', 'failed', 'cancelled', 'rescheduled'],
      default: 'scheduled',
      index: true
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium'
    },
    contentType: {
      type: String,
      required: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    tags: [{
      type: String,
      index: true
    }],
    targetAudience: {
      primary: String,
      secondary: [String]
    },
    optimizationScore: {
      type: Number,
      min: 0,
      max: 100
    },
    conflictResolution: {
      hasConflict: {
        type: Boolean,
        default: false
      },
      conflictsWith: [String],
      resolutionStrategy: String,
      resolvedAt: Date,
      resolvedBy: String
    },
    trendAlignment: {
      alignedWithTrends: Boolean,
      trendingTopics: [String],
      trendScore: Number,
      lastTrendCheck: Date
    },
    performance: {
      estimatedEngagement: Number,
      actualEngagement: Number,
      performanceScore: Number,
      lastUpdated: Date
    },
    automation: {
      isAutomated: {
        type: Boolean,
        default: false
      },
      automationRules: [String],
      lastAutomatedChange: Date
    },
    dependencies: [{
      dependsOn: String,
      type: String, // 'prerequisite', 'sequence', 'category_spacing'
      status: String // 'pending', 'satisfied', 'failed'
    }],
    metadata: {
      createdBy: String,
      lastModifiedBy: String,
      source: String, // 'manual', 'ai_suggestion', 'trend_analysis'
      confidence: Number
    }
  }],
  calendarStats: {
    totalScheduled: {
      type: Number,
      default: 0
    },
    byStatus: {
      scheduled: { type: Number, default: 0 },
      published: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
      cancelled: { type: Number, default: 0 }
    },
    byCategory: [{
      category: String,
      count: Number
    }],
    byPriority: {
      low: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      high: { type: Number, default: 0 },
      urgent: { type: Number, default: 0 }
    },
    optimizationCoverage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    }
  },
  conflicts: [{
    conflictId: String,
    type: String, // 'time_overlap', 'category_saturation', 'resource_conflict'
    severity: String, // 'low', 'medium', 'high'
    description: String,
    affectedItems: [String],
    suggestedResolution: String,
    status: String, // 'detected', 'resolving', 'resolved', 'ignored'
    detectedAt: Date,
    resolvedAt: Date
  }],
  optimizationRules: [{
    ruleId: String,
    name: String,
    type: String, // 'spacing', 'timing', 'category_distribution', 'trend_alignment'
    parameters: Object,
    isActive: Boolean,
    priority: Number
  }],
  lastOptimization: {
    type: Date
  },
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Compound indexes for efficient querying
contentCalendarSchema.index({ blogId: 1, calendarYear: 1, calendarMonth: 1 });
contentCalendarSchema.index({ 'scheduledItems.scheduledTime': 1, 'scheduledItems.status': 1 });
contentCalendarSchema.index({ 'scheduledItems.category': 1, 'scheduledItems.scheduledTime': 1 });
contentCalendarSchema.index({ 'conflicts.status': 1, 'conflicts.severity': 1 });

module.exports = mongoose.model('ContentCalendar', contentCalendarSchema);