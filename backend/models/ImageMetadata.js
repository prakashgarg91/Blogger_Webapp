const mongoose = require('mongoose');

const ImageMetadataSchema = new mongoose.Schema({
  imageId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  source: {
    type: String,
    required: true,
    enum: ['unsplash', 'pexels', 'pixabay', 'dall-e-3', 'uploaded', 'optimized'],
    index: true
  },
  originalUrl: {
    type: String,
    required: true
  },
  optimizedPath: {
    type: String,
    sparse: true // Only for optimized images
  },
  width: {
    type: Number,
    required: true,
    min: 1
  },
  height: {
    type: Number,
    required: true,
    min: 1
  },
  format: {
    type: String,
    required: true,
    enum: ['jpeg', 'jpg', 'png', 'webp', 'gif', 'avif'],
    lowercase: true
  },
  fileSize: {
    type: Number,
    min: 0
  },
  altText: {
    type: String,
    required: true,
    maxlength: 500
  },
  description: {
    type: String,
    maxlength: 1000
  },
  tags: [{
    type: String,
    maxlength: 50
  }],
  author: {
    type: String,
    maxlength: 100
  },
  authorUrl: {
    type: String,
    maxlength: 500
  },
  license: {
    type: String,
    maxlength: 100
  },
  
  // Source-specific data
  sourceData: {
    // Unsplash specific
    downloadLocation: String,
    
    // Common fields
    sourceId: String,
    sourceUrl: String,
    
    // Any additional source-specific metadata
    extra: mongoose.Schema.Types.Mixed
  },

  // AI Generation data (for DALL-E images)
  generationData: {
    prompt: {
      type: String,
      maxlength: 1000
    },
    revisedPrompt: {
      type: String,
      maxlength: 1000
    },
    size: String,
    quality: String,
    style: String,
    model: {
      type: String,
      default: 'dall-e-3'
    }
  },

  // Image optimization data
  optimization: {
    originalSize: Number,
    optimizedSize: Number,
    compressionRatio: Number,
    savings: Number,
    optimizedAt: Date,
    optimizationSettings: {
      quality: Number,
      format: String,
      progressive: Boolean,
      removeMetadata: Boolean
    }
  },

  // AI Analysis data (Google Vision API results)
  analysisData: {
    labels: [{
      description: String,
      score: Number,
      confidence: {
        type: String,
        enum: ['high', 'medium', 'low']
      }
    }],
    detectedText: [String],
    objects: [{
      name: String,
      score: Number,
      boundingBox: mongoose.Schema.Types.Mixed
    }],
    dominantColors: [{
      rgb: String,
      score: Number,
      pixelFraction: Number
    }],
    safeSearch: {
      adult: String,
      medical: String,
      violence: String,
      racy: String,
      isSafe: Boolean
    },
    seoRecommendations: [String],
    analyzedAt: Date
  },

  // Usage tracking
  usage: {
    downloadCount: {
      type: Number,
      default: 0
    },
    lastUsed: Date,
    usedInPosts: [{
      postId: String,
      blogId: String,
      usedAt: Date,
      position: String // 'hero', 'inline', 'thumbnail'
    }]
  },

  // Performance metrics
  performance: {
    qualityScore: {
      type: Number,
      min: 0,
      max: 100
    },
    seoScore: {
      type: Number,
      min: 0,
      max: 100
    },
    loadTime: Number, // In milliseconds
    cacheHits: {
      type: Number,
      default: 0
    }
  },

  // User and access control
  userId: {
    type: String,
    required: true,
    index: true
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  accessLevel: {
    type: String,
    enum: ['private', 'shared', 'public'],
    default: 'private'
  },

  // Status and validation
  status: {
    type: String,
    enum: ['active', 'processing', 'failed', 'deleted', 'archived'],
    default: 'active',
    index: true
  },
  validationStatus: {
    isValid: {
      type: Boolean,
      default: true
    },
    validatedAt: Date,
    validationErrors: [String]
  },

  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  lastAccessedAt: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
ImageMetadataSchema.index({ userId: 1, createdAt: -1 });
ImageMetadataSchema.index({ source: 1, status: 1 });
ImageMetadataSchema.index({ 'tags': 1 });
ImageMetadataSchema.index({ 'performance.qualityScore': -1 });
ImageMetadataSchema.index({ 'performance.seoScore': -1 });
ImageMetadataSchema.index({ 'usage.lastUsed': -1 });

// Virtuals
ImageMetadataSchema.virtual('aspectRatio').get(function() {
  return this.width / this.height;
});

ImageMetadataSchema.virtual('resolution').get(function() {
  return this.width * this.height;
});

ImageMetadataSchema.virtual('isHighQuality').get(function() {
  return this.performance.qualityScore >= 80;
});

ImageMetadataSchema.virtual('isOptimized').get(function() {
  return !!this.optimization && !!this.optimization.optimizedSize;
});

ImageMetadataSchema.virtual('compressionEfficiency').get(function() {
  if (!this.optimization) return 0;
  return this.optimization.compressionRatio || 0;
});

// Instance methods
ImageMetadataSchema.methods.recordUsage = function(postId, blogId, position) {
  this.usage.downloadCount += 1;
  this.usage.lastUsed = new Date();
  this.lastAccessedAt = new Date();
  
  if (postId && blogId) {
    this.usage.usedInPosts.push({
      postId,
      blogId,
      usedAt: new Date(),
      position: position || 'inline'
    });
  }
  
  return this.save();
};

ImageMetadataSchema.methods.updatePerformanceMetrics = function(qualityScore, seoScore, loadTime) {
  this.performance.qualityScore = qualityScore;
  this.performance.seoScore = seoScore;
  if (loadTime) this.performance.loadTime = loadTime;
  
  return this.save();
};

ImageMetadataSchema.methods.addAnalysisData = function(analysisResults) {
  this.analysisData = {
    ...analysisResults,
    analyzedAt: new Date()
  };
  
  // Update alt text if analysis provided a better one
  if (analysisResults.altText && analysisResults.altText.length > this.altText.length) {
    this.altText = analysisResults.altText;
  }
  
  return this.save();
};

ImageMetadataSchema.methods.markAsDeleted = function() {
  this.status = 'deleted';
  this.updatedAt = new Date();
  return this.save();
};

// Static methods
ImageMetadataSchema.statics.findByUser = function(userId, options = {}) {
  const query = { userId, status: { $ne: 'deleted' } };
  
  if (options.source) query.source = options.source;
  if (options.tags && options.tags.length > 0) {
    query.tags = { $in: options.tags };
  }
  if (options.minQuality) {
    query['performance.qualityScore'] = { $gte: options.minQuality };
  }
  
  return this.find(query)
    .sort(options.sort || { createdAt: -1 })
    .limit(options.limit || 50);
};

ImageMetadataSchema.statics.findSimilar = function(tags, excludeId) {
  return this.find({
    imageId: { $ne: excludeId },
    tags: { $in: tags },
    status: 'active'
  })
  .sort({ 'performance.qualityScore': -1 })
  .limit(10);
};

ImageMetadataSchema.statics.getUsageStats = function(userId, startDate, endDate) {
  const match = { userId };
  
  if (startDate && endDate) {
    match.createdAt = { $gte: startDate, $lte: endDate };
  }
  
  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$source',
        count: { $sum: 1 },
        totalDownloads: { $sum: '$usage.downloadCount' },
        avgQualityScore: { $avg: '$performance.qualityScore' },
        avgSeoScore: { $avg: '$performance.seoScore' }
      }
    },
    { $sort: { count: -1 } }
  ]);
};

// Middleware
ImageMetadataSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  
  // Validate image dimensions
  if (this.width <= 0 || this.height <= 0) {
    return next(new Error('Invalid image dimensions'));
  }
  
  // Ensure alt text is provided
  if (!this.altText || this.altText.trim().length === 0) {
    this.altText = this.description || this.tags.join(', ') || 'Image';
  }
  
  next();
});

ImageMetadataSchema.pre('findOneAndUpdate', function(next) {
  this.set({ updatedAt: new Date() });
  next();
});

// Validation
ImageMetadataSchema.path('altText').validate(function(value) {
  return value && value.trim().length > 0;
}, 'Alt text is required for accessibility');

ImageMetadataSchema.path('tags').validate(function(tags) {
  return tags.length <= 20; // Maximum 20 tags
}, 'Maximum 20 tags allowed');

module.exports = mongoose.model('ImageMetadata', ImageMetadataSchema);