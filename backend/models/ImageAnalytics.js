const mongoose = require('mongoose');

const ImageAnalyticsSchema = new mongoose.Schema({
  // User identification
  userId: {
    type: String,
    required: true,
    index: true
  },
  sessionId: {
    type: String,
    index: true
  },
  ipAddress: {
    type: String,
    maxlength: 45 // IPv6 max length
  },
  userAgent: {
    type: String,
    maxlength: 500
  },

  // Action tracking
  action: {
    type: String,
    required: true,
    enum: [
      'search',           // Stock photo search
      'generate',         // AI image generation
      'optimize',         // Image optimization
      'analyze',          // Image analysis/alt-text generation
      'suggest',          // Content-based suggestions
      'download',         // Image download
      'view',             // Image view/preview
      'select',           // Image selection for post
      'upload',           // Image upload
      'delete',           // Image deletion
      'share',            // Image sharing
      'cache_hit',        // Cache utilization
      'cache_miss',       // Cache miss
      'error'             // Error events
    ],
    index: true
  },
  subAction: {
    type: String,
    maxlength: 50
  },

  // Search and query data
  query: {
    type: String,
    maxlength: 500,
    index: true
  },
  searchFilters: {
    orientation: String,
    category: String,
    color: String,
    minWidth: Number,
    minHeight: Number,
    sources: [String],
    imageTypes: [String]
  },

  // Results and performance
  resultCount: {
    type: Number,
    default: 0,
    min: 0
  },
  responseTime: {
    type: Number, // milliseconds
    min: 0
  },
  success: {
    type: Boolean,
    default: true,
    index: true
  },
  errorMessage: {
    type: String,
    maxlength: 1000
  },
  errorCode: {
    type: String,
    maxlength: 50
  },

  // Image-specific data
  imageId: {
    type: String,
    index: true
  },
  imageSource: {
    type: String,
    enum: ['unsplash', 'pexels', 'pixabay', 'dall-e-3', 'uploaded', 'optimized']
  },
  imageMetrics: {
    width: Number,
    height: Number,
    fileSize: Number,
    format: String,
    qualityScore: Number,
    seoScore: Number,
    loadTime: Number
  },

  // API usage tracking
  apiCalls: [{
    service: {
      type: String,
      enum: ['unsplash', 'pexels', 'pixabay', 'openai', 'google_vision']
    },
    endpoint: String,
    responseTime: Number,
    statusCode: Number,
    rateLimitRemaining: Number,
    cost: Number // API call cost if applicable
  }],

  // Content analysis
  contentMetrics: {
    contentLength: Number,
    keywords: [String],
    topics: [String],
    sentiment: String,
    readabilityScore: Number
  },

  // User behavior
  userBehavior: {
    timeOnPage: Number, // seconds
    clickPosition: Number, // which result was clicked
    scrollDepth: Number, // percentage
    deviceType: {
      type: String,
      enum: ['desktop', 'tablet', 'mobile', 'unknown']
    },
    browserType: String,
    referrer: String
  },

  // Optimization metrics
  optimizationMetrics: {
    originalSize: Number,
    optimizedSize: Number,
    compressionRatio: Number,
    formatConversion: String, // e.g., "jpeg->webp"
    qualityReduction: Number,
    processingTime: Number
  },

  // AI generation metrics
  aiMetrics: {
    prompt: String,
    revisedPrompt: String,
    generationTime: Number,
    promptTokens: Number,
    model: String,
    style: String,
    quality: String
  },

  // Cache performance
  cacheMetrics: {
    hitRate: Number,
    source: {
      type: String,
      enum: ['memory', 'disk', 'cdn', 'miss']
    },
    retrievalTime: Number,
    cacheKey: String
  },

  // Geographic data
  location: {
    country: String,
    region: String,
    city: String,
    timezone: String,
    coordinates: {
      lat: Number,
      lon: Number
    }
  },

  // Additional metadata
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },

  // A/B testing
  experiment: {
    testId: String,
    variant: String,
    cohort: String
  },

  // Timestamps
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true,
  // Automatically delete documents older than 1 year
  expires: 365 * 24 * 60 * 60 // 1 year in seconds
});

// Compound indexes for efficient queries
ImageAnalyticsSchema.index({ userId: 1, action: 1, timestamp: -1 });
ImageAnalyticsSchema.index({ action: 1, success: 1, timestamp: -1 });
ImageAnalyticsSchema.index({ imageId: 1, timestamp: -1 });
ImageAnalyticsSchema.index({ query: 1, action: 1 });
ImageAnalyticsSchema.index({ timestamp: -1, userId: 1 });

// TTL index for automatic cleanup (backup - schema-level expires should handle this)
ImageAnalyticsSchema.index({ createdAt: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });

// Static methods for analytics queries
ImageAnalyticsSchema.statics.getUserStats = function(userId, startDate, endDate) {
  const match = { userId };
  
  if (startDate && endDate) {
    match.timestamp = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$action',
        count: { $sum: 1 },
        successCount: {
          $sum: { $cond: ['$success', 1, 0] }
        },
        avgResponseTime: { $avg: '$responseTime' },
        totalResults: { $sum: '$resultCount' }
      }
    },
    {
      $addFields: {
        successRate: {
          $multiply: [
            { $divide: ['$successCount', '$count'] },
            100
          ]
        }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

ImageAnalyticsSchema.statics.getPopularQueries = function(limit = 20, startDate, endDate) {
  const match = { 
    action: 'search',
    query: { $exists: true, $ne: '' }
  };
  
  if (startDate && endDate) {
    match.timestamp = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$query',
        count: { $sum: 1 },
        avgResults: { $avg: '$resultCount' },
        avgResponseTime: { $avg: '$responseTime' },
        successRate: {
          $avg: { $cond: ['$success', 1, 0] }
        },
        lastUsed: { $max: '$timestamp' }
      }
    },
    { $sort: { count: -1 } },
    { $limit: limit }
  ]);
};

ImageAnalyticsSchema.statics.getSourcePerformance = function(startDate, endDate) {
  const match = { 
    action: { $in: ['search', 'generate'] },
    imageSource: { $exists: true }
  };
  
  if (startDate && endDate) {
    match.timestamp = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$imageSource',
        totalRequests: { $sum: 1 },
        successfulRequests: {
          $sum: { $cond: ['$success', 1, 0] }
        },
        avgResponseTime: { $avg: '$responseTime' },
        totalResults: { $sum: '$resultCount' },
        avgResultsPerRequest: { $avg: '$resultCount' }
      }
    },
    {
      $addFields: {
        successRate: {
          $multiply: [
            { $divide: ['$successfulRequests', '$totalRequests'] },
            100
          ]
        }
      }
    },
    { $sort: { totalRequests: -1 } }
  ]);
};

ImageAnalyticsSchema.statics.getDailyUsage = function(days = 30, userId = null) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const match = { 
    timestamp: { $gte: startDate }
  };
  
  if (userId) match.userId = userId;
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          action: '$action'
        },
        count: { $sum: 1 },
        uniqueUsers: { $addToSet: '$userId' }
      }
    },
    {
      $group: {
        _id: '$_id.date',
        actions: {
          $push: {
            action: '$_id.action',
            count: '$count'
          }
        },
        totalActions: { $sum: '$count' },
        uniqueUserCount: { $sum: { $size: '$uniqueUsers' } }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};

ImageAnalyticsSchema.statics.getErrorAnalysis = function(startDate, endDate) {
  const match = { 
    success: false,
    errorMessage: { $exists: true }
  };
  
  if (startDate && endDate) {
    match.timestamp = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          action: '$action',
          errorMessage: '$errorMessage',
          errorCode: '$errorCode'
        },
        count: { $sum: 1 },
        lastOccurred: { $max: '$timestamp' },
        affectedUsers: { $addToSet: '$userId' }
      }
    },
    {
      $addFields: {
        affectedUserCount: { $size: '$affectedUsers' }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

ImageAnalyticsSchema.statics.getCachePerformance = function(startDate, endDate) {
  const match = { 
    'cacheMetrics.source': { $exists: true }
  };
  
  if (startDate && endDate) {
    match.timestamp = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$cacheMetrics.source',
        count: { $sum: 1 },
        avgRetrievalTime: { $avg: '$cacheMetrics.retrievalTime' }
      }
    },
    {
      $group: {
        _id: null,
        totalRequests: { $sum: '$count' },
        sources: {
          $push: {
            source: '$_id',
            count: '$count',
            avgRetrievalTime: '$avgRetrievalTime'
          }
        }
      }
    },
    {
      $addFields: {
        hitRate: {
          $multiply: [
            {
              $divide: [
                {
                  $sum: {
                    $map: {
                      input: '$sources',
                      as: 'source',
                      in: {
                        $cond: [
                          { $ne: ['$$source.source', 'miss'] },
                          '$$source.count',
                          0
                        ]
                      }
                    }
                  }
                },
                '$totalRequests'
              ]
            },
            100
          ]
        }
      }
    }
  ]);
};

// Instance methods
ImageAnalyticsSchema.methods.recordApiCall = function(service, endpoint, responseTime, statusCode, rateLimitRemaining, cost = 0) {
  this.apiCalls.push({
    service,
    endpoint,
    responseTime,
    statusCode,
    rateLimitRemaining,
    cost
  });
  
  return this.save();
};

ImageAnalyticsSchema.methods.updateUserBehavior = function(behaviorData) {
  this.userBehavior = { ...this.userBehavior, ...behaviorData };
  return this.save();
};

// Middleware
ImageAnalyticsSchema.pre('save', function(next) {
  // Ensure timestamp is set
  if (!this.timestamp) {
    this.timestamp = new Date();
  }
  
  // Calculate device type from user agent if not provided
  if (this.userAgent && !this.userBehavior.deviceType) {
    if (/Mobile|Android|iPhone|iPad/.test(this.userAgent)) {
      this.userBehavior.deviceType = 'mobile';
    } else if (/Tablet|iPad/.test(this.userAgent)) {
      this.userBehavior.deviceType = 'tablet';
    } else {
      this.userBehavior.deviceType = 'desktop';
    }
  }
  
  next();
});

module.exports = mongoose.model('ImageAnalytics', ImageAnalyticsSchema);