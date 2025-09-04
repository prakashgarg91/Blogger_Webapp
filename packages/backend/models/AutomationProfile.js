const mongoose = require('mongoose');

const automationProfileSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
    index: true
  },
  
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  
  configuration: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
    validate: {
      validator: function(config) {
        // Validate that it's a proper configuration object
        return config && 
               typeof config === 'object' &&
               config.automation &&
               config.contentGeneration &&
               config.scheduling;
      },
      message: 'Configuration must include automation, contentGeneration, and scheduling sections'
    }
  },
  
  category: {
    type: String,
    required: true,
    enum: [
      'blogging',
      'social-media',
      'news',
      'marketing',
      'educational',
      'entertainment',
      'business',
      'technology',
      'lifestyle',
      'custom'
    ],
    default: 'custom',
    index: true
  },
  
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
    maxlength: 30
  }],
  
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  
  isDefault: {
    type: Boolean,
    default: false,
    index: true
  },
  
  createdBy: {
    type: String,
    required: true,
    index: true
  },
  
  usage: {
    timesUsed: {
      type: Number,
      default: 0
    },
    lastUsedAt: {
      type: Date,
      default: null
    },
    environments: [{
      environment: String,
      usedAt: Date,
      usedBy: String
    }]
  },
  
  validation: {
    isValid: {
      type: Boolean,
      default: true
    },
    lastValidatedAt: Date,
    validationErrors: [String],
    validationWarnings: [String]
  },
  
  metadata: {
    version: {
      type: String,
      default: '1.0.0'
    },
    author: String,
    source: {
      type: String,
      enum: ['manual', 'template', 'generated', 'imported'],
      default: 'manual'
    },
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate'
    },
    estimatedPerformance: {
      postsPerDay: Number,
      engagementRate: Number,
      seoScore: Number
    }
  }
}, {
  timestamps: true,
  versionKey: false
});

// Compound indexes
automationProfileSchema.index({ category: 1, active: 1 });
automationProfileSchema.index({ tags: 1, active: 1 });
automationProfileSchema.index({ createdBy: 1, createdAt: -1 });
automationProfileSchema.index({ 'usage.timesUsed': -1 });

// Virtual for popularity score
automationProfileSchema.virtual('popularityScore').get(function() {
  const timesUsed = this.usage?.timesUsed || 0;
  const daysSinceCreation = (Date.now() - this.createdAt) / (1000 * 60 * 60 * 24);
  return Math.round((timesUsed / Math.max(daysSinceCreation, 1)) * 100) / 100;
});

// Method to increment usage
automationProfileSchema.methods.incrementUsage = function(environment, usedBy) {
  this.usage.timesUsed += 1;
  this.usage.lastUsedAt = new Date();
  
  // Track environment usage
  const envUsage = {
    environment,
    usedAt: new Date(),
    usedBy
  };
  
  this.usage.environments.push(envUsage);
  
  // Keep only last 50 environment usage records
  if (this.usage.environments.length > 50) {
    this.usage.environments = this.usage.environments.slice(-50);
  }
  
  return this.save();
};

// Method to validate configuration
automationProfileSchema.methods.validateConfiguration = async function() {
  try {
    const config = this.configuration;
    const errors = [];
    const warnings = [];
    
    // Basic structure validation
    if (!config.automation) errors.push('Missing automation configuration');
    if (!config.contentGeneration) errors.push('Missing contentGeneration configuration');
    if (!config.scheduling) errors.push('Missing scheduling configuration');
    
    // Safety checks
    if (config.automation?.safetyChecks) {
      const safety = config.automation.safetyChecks;
      
      if (safety.maxPostsPerHour > 10) {
        warnings.push('High posting frequency detected (>10 per hour)');
      }
      
      if (!safety.enabled) {
        warnings.push('Safety checks are disabled');
      }
    }
    
    // Update validation status
    this.validation.isValid = errors.length === 0;
    this.validation.lastValidatedAt = new Date();
    this.validation.validationErrors = errors;
    this.validation.validationWarnings = warnings;
    
    await this.save();
    
    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  } catch (error) {
    this.validation.isValid = false;
    this.validation.validationErrors = [`Validation error: ${error.message}`];
    await this.save();
    
    return {
      valid: false,
      errors: [`Validation error: ${error.message}`],
      warnings: []
    };
  }
};

// Static method to find popular profiles
automationProfileSchema.statics.findPopular = function(limit = 10) {
  return this.find({ active: true })
    .sort({ 'usage.timesUsed': -1, createdAt: -1 })
    .limit(limit);
};

// Static method to find by category
automationProfileSchema.statics.findByCategory = function(category) {
  return this.find({ category, active: true })
    .sort({ 'usage.timesUsed': -1, createdAt: -1 });
};

// Static method to find by tags
automationProfileSchema.statics.findByTags = function(tags) {
  return this.find({ 
    tags: { $in: tags.map(tag => tag.toLowerCase()) }, 
    active: true 
  }).sort({ 'usage.timesUsed': -1, createdAt: -1 });
};

// Pre-save middleware to ensure unique names for active profiles
automationProfileSchema.pre('save', async function(next) {
  if (this.isModified('name') && this.active) {
    const existing = await this.constructor.findOne({
      name: this.name,
      active: true,
      _id: { $ne: this._id }
    });
    
    if (existing) {
      const error = new Error('Profile name must be unique among active profiles');
      error.name = 'ValidationError';
      return next(error);
    }
  }
  next();
});

module.exports = mongoose.model('AutomationProfile', automationProfileSchema);