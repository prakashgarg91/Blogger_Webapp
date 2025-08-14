const mongoose = require('mongoose');

const automationConfigSchema = new mongoose.Schema({
  environment: {
    type: String,
    required: true,
    enum: ['development', 'staging', 'production', 'testing'],
    index: true
  },
  
  configuration: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
    validate: {
      validator: function(config) {
        // Basic validation - ensure required sections exist
        return config && 
               typeof config === 'object' &&
               config.automation &&
               config.contentGeneration &&
               config.scheduling;
      },
      message: 'Configuration must include automation, contentGeneration, and scheduling sections'
    }
  },
  
  profileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AutomationProfile',
    default: null
  },
  
  version: {
    type: Number,
    required: true,
    min: 1
  },
  
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  
  createdBy: {
    type: String,
    required: true
  },
  
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  deactivatedAt: {
    type: Date,
    default: null
  },
  
  checksum: {
    type: String,
    required: false
  },
  
  tags: [{
    type: String,
    trim: true
  }],
  
  metadata: {
    description: String,
    source: {
      type: String,
      enum: ['manual', 'template', 'profile', 'import'],
      default: 'manual'
    },
    validatedAt: Date,
    lastAppliedAt: Date,
    rollbackCount: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: { updatedAt: true },
  versionKey: false
});

// Compound indexes for better query performance
automationConfigSchema.index({ environment: 1, active: 1 });
automationConfigSchema.index({ environment: 1, version: -1 });
automationConfigSchema.index({ profileId: 1, active: 1 });
automationConfigSchema.index({ createdBy: 1, createdAt: -1 });

// Pre-save middleware to calculate checksum
automationConfigSchema.pre('save', function(next) {
  if (this.isModified('configuration')) {
    const crypto = require('crypto');
    const configString = JSON.stringify(this.configuration);
    this.checksum = crypto.createHash('sha256').update(configString).digest('hex');
  }
  next();
});

// Virtual for configuration size
automationConfigSchema.virtual('configurationSize').get(function() {
  return JSON.stringify(this.configuration).length;
});

// Method to check if configuration is valid
automationConfigSchema.methods.isValidConfiguration = function() {
  const config = this.configuration;
  
  // Check required sections
  if (!config.automation || !config.contentGeneration || !config.scheduling) {
    return false;
  }
  
  // Check safety settings
  if (config.automation.safetyChecks) {
    const safety = config.automation.safetyChecks;
    if (safety.maxPostsPerHour > 24 || safety.maxPostsPerDay > 100) {
      return false;
    }
  }
  
  return true;
};

// Static method to find active config for environment
automationConfigSchema.statics.findActiveConfig = function(environment) {
  return this.findOne({ environment, active: true });
};

// Static method to get config history
automationConfigSchema.statics.getHistory = function(environment, limit = 20) {
  return this.find({ environment })
    .sort({ version: -1 })
    .limit(limit)
    .populate('profileId', 'name description');
};

module.exports = mongoose.model('AutomationConfig', automationConfigSchema);