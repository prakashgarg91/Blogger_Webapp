const mongoose = require('mongoose');

const engagementMetricsSchema = new mongoose.Schema({
  blogId: {
    type: String,
    required: true,
    index: true
  },
  postId: {
    type: String,
    required: true,
    index: true
  },
  publishedAt: {
    type: Date,
    required: true,
    index: true
  },
  metrics: {
    views: {
      type: Number,
      default: 0
    },
    comments: {
      type: Number,
      default: 0
    },
    shares: {
      type: Number,
      default: 0
    },
    likes: {
      type: Number,
      default: 0
    },
    engagementRate: {
      type: Number,
      default: 0
    },
    timeOnPage: {
      type: Number,
      default: 0
    },
    bounceRate: {
      type: Number,
      default: 0
    }
  },
  hourOfDay: {
    type: Number,
    required: true,
    min: 0,
    max: 23,
    index: true
  },
  dayOfWeek: {
    type: Number,
    required: true,
    min: 0,
    max: 6,
    index: true
  },
  timezone: {
    type: String,
    required: true
  },
  audienceLocation: {
    country: String,
    region: String,
    city: String
  },
  contentCategory: {
    type: String,
    index: true
  },
  tags: [{
    type: String,
    index: true
  }],
  socialMetrics: {
    facebook: {
      shares: { type: Number, default: 0 },
      comments: { type: Number, default: 0 }
    },
    twitter: {
      retweets: { type: Number, default: 0 },
      likes: { type: Number, default: 0 }
    },
    linkedin: {
      shares: { type: Number, default: 0 }
    }
  },
  trafficSource: {
    organic: { type: Number, default: 0 },
    social: { type: Number, default: 0 },
    direct: { type: Number, default: 0 },
    referral: { type: Number, default: 0 }
  }
}, {
  timestamps: true
});

// Compound indexes for efficient querying
engagementMetricsSchema.index({ blogId: 1, hourOfDay: 1, dayOfWeek: 1 });
engagementMetricsSchema.index({ blogId: 1, publishedAt: -1 });
engagementMetricsSchema.index({ contentCategory: 1, hourOfDay: 1 });

module.exports = mongoose.model('EngagementMetrics', engagementMetricsSchema);