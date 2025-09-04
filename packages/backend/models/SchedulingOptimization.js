const mongoose = require('mongoose');

const schedulingOptimizationSchema = new mongoose.Schema({
  blogId: {
    type: String,
    required: true,
    index: true
  },
  contentType: {
    type: String,
    required: true,
    index: true
  },
  category: {
    type: String,
    required: true,
    index: true
  },
  targetAudience: {
    primary: String,
    secondary: [String]
  },
  optimalTimes: [{
    timezone: {
      type: String,
      required: true
    },
    dayOfWeek: {
      type: Number,
      min: 0,
      max: 6,
      required: true
    },
    hour: {
      type: Number,
      min: 0,
      max: 23,
      required: true
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    }
  }],
  performanceMetrics: {
    averageEngagement: Number,
    bestPerformingTime: {
      hour: Number,
      dayOfWeek: Number,
      timezone: String,
      engagementRate: Number
    },
    worstPerformingTime: {
      hour: Number,
      dayOfWeek: Number,
      timezone: String,
      engagementRate: Number
    },
    improvementTrend: {
      type: String,
      enum: ['improving', 'stable', 'declining'],
      default: 'stable'
    }
  },
  mlModel: {
    version: {
      type: String,
      required: true
    },
    accuracy: {
      type: Number,
      min: 0,
      max: 1
    },
    features: [String],
    lastTrained: Date,
    predictionConfidence: Number
  },
  trendAnalysis: {
    seasonalFactors: [{
      month: Number,
      multiplier: Number,
      significance: Number
    }],
    weeklyPatterns: [{
      dayOfWeek: Number,
      multiplier: Number,
      confidence: Number
    }],
    hourlyPatterns: [{
      hour: Number,
      multiplier: Number,
      timezone: String
    }]
  },
  competitorAnalysis: {
    analysisDate: Date,
    competitorPostingTimes: [{
      hour: Number,
      dayOfWeek: Number,
      frequency: Number
    }],
    marketGaps: [{
      hour: Number,
      dayOfWeek: Number,
      opportunityScore: Number
    }]
  },
  adaptiveParameters: {
    learningRate: {
      type: Number,
      default: 0.1
    },
    adaptationThreshold: {
      type: Number,
      default: 0.15
    },
    retrainingFrequency: {
      type: String,
      enum: ['weekly', 'monthly', 'quarterly'],
      default: 'monthly'
    }
  },
  validationMetrics: {
    lastValidation: Date,
    mse: Number, // Mean Squared Error
    mae: Number, // Mean Absolute Error
    r2Score: Number, // R-squared score
    crossValidationScore: Number
  }
}, {
  timestamps: true
});

// Indexes for performance
schedulingOptimizationSchema.index({ blogId: 1, contentType: 1, category: 1 });
schedulingOptimizationSchema.index({ 'optimalTimes.timezone': 1, 'optimalTimes.dayOfWeek': 1 });
schedulingOptimizationSchema.index({ 'mlModel.lastTrained': 1 });

module.exports = mongoose.model('SchedulingOptimization', schedulingOptimizationSchema);