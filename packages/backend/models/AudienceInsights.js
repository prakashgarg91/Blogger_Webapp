const mongoose = require('mongoose');

const audienceInsightsSchema = new mongoose.Schema({
  blogId: {
    type: String,
    required: true,
    index: true
  },
  audienceSegment: {
    type: String,
    required: true,
    enum: ['primary', 'secondary', 'emerging', 'global']
  },
  demographics: {
    ageGroups: [{
      range: String, // "18-24", "25-34", etc.
      percentage: Number
    }],
    genderDistribution: {
      male: Number,
      female: Number,
      other: Number
    },
    locations: [{
      country: String,
      region: String,
      percentage: Number,
      timezone: String
    }],
    languages: [{
      language: String,
      percentage: Number
    }]
  },
  behaviorPatterns: {
    activeHours: [{
      hour: {
        type: Number,
        min: 0,
        max: 23
      },
      timezone: String,
      engagementScore: Number,
      sampleSize: Number
    }],
    activeDays: [{
      day: {
        type: Number,
        min: 0,
        max: 6
      },
      engagementScore: Number,
      sampleSize: Number
    }],
    contentPreferences: [{
      category: String,
      engagementRate: Number,
      avgTimeOnPage: Number
    }],
    deviceUsage: {
      mobile: Number,
      desktop: Number,
      tablet: Number
    },
    sessionDuration: {
      average: Number,
      median: Number
    }
  },
  engagementPatterns: {
    peakEngagementTimes: [{
      hour: Number,
      timezone: String,
      score: Number,
      confidence: Number
    }],
    seasonalTrends: [{
      month: Number,
      engagementMultiplier: Number,
      topTopics: [String]
    }],
    contentTypePerformance: [{
      type: String, // 'how-to', 'listicle', 'news', etc.
      avgEngagement: Number,
      bestTimes: [Number]
    }]
  },
  socialBehavior: {
    sharePatterns: [{
      platform: String,
      peakHours: [Number],
      avgSharesPerPost: Number
    }],
    commentPatterns: {
      avgCommentsPerPost: Number,
      peakCommentHours: [Number],
      responseRate: Number
    }
  },
  trafficPatterns: {
    organicTraffic: {
      peakHours: [Number],
      growthTrend: String // 'increasing', 'stable', 'decreasing'
    },
    socialTraffic: {
      sources: [{
        platform: String,
        percentage: Number,
        peakHours: [Number]
      }]
    },
    referralTraffic: {
      topSources: [String],
      peakHours: [Number]
    }
  },
  confidence: {
    type: Number,
    default: 0.5,
    min: 0,
    max: 1
  },
  sampleSize: {
    type: Number,
    required: true
  },
  analysisDate: {
    type: Date,
    default: Date.now
  },
  validUntil: {
    type: Date,
    required: true
  }
}, {
  timestamps: true
});

// Indexes for performance
audienceInsightsSchema.index({ blogId: 1, audienceSegment: 1 });
audienceInsightsSchema.index({ blogId: 1, validUntil: 1 });
audienceInsightsSchema.index({ analysisDate: -1 });

module.exports = mongoose.model('AudienceInsights', audienceInsightsSchema);