const mongoose = require('mongoose');

const configTemplateSchema = new mongoose.Schema({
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
    maxlength: 1000
  },
  
  template: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
    validate: {
      validator: function(template) {
        // Template can be a partial configuration or full configuration
        return template && typeof template === 'object';
      },
      message: 'Template must be a valid configuration object'
    }
  },
  
  category: {
    type: String,
    required: true,
    enum: [
      'starter',
      'blogging',
      'social-media',
      'news',
      'marketing',
      'educational',
      'entertainment',
      'business',
      'technology',
      'lifestyle',
      'seo-focused',
      'high-volume',
      'quality-focused',
      'experimental',
      'custom'
    ],
    default: 'custom',
    index: true
  },
  
  type: {
    type: String,
    required: true,
    enum: ['full', 'partial', 'preset'],
    default: 'partial',
    index: true
  },
  
  tags: [{
    type: String,
    trim: true,
    lowercase: true,
    maxlength: 30
  }],
  
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'expert'],
    default: 'intermediate',
    index: true
  },
  
  active: {
    type: Boolean,
    default: true,
    index: true
  },
  
  isOfficial: {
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
    successRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 1
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    totalRatings: {
      type: Number,
      default: 0
    }
  },
  
  customization: {
    variables: [{
      name: {
        type: String,
        required: true
      },
      type: {
        type: String,
        enum: ['string', 'number', 'boolean', 'array', 'object'],
        required: true
      },
      description: String,
      defaultValue: mongoose.Schema.Types.Mixed,
      required: {
        type: Boolean,
        default: false
      },
      validation: {
        min: Number,
        max: Number,
        pattern: String,
        enum: [String]
      }
    }],
    sections: [{
      name: String,
      description: String,
      required: {
        type: Boolean,
        default: true
      },
      customizable: {
        type: Boolean,
        default: true
      }
    }]
  },
  
  metadata: {
    version: {
      type: String,
      default: '1.0.0'
    },
    author: String,
    documentation: String,
    examples: [String],
    changelog: [{
      version: String,
      date: Date,
      changes: [String]
    }],
    requirements: [String],
    compatibility: {
      minVersion: String,
      maxVersion: String
    },
    estimatedPerformance: {
      postsPerDay: {
        type: Number,
        min: 0
      },
      resourceUsage: {
        type: String,
        enum: ['low', 'medium', 'high', 'very-high']
      },
      complexity: {
        type: String,
        enum: ['simple', 'moderate', 'complex', 'advanced']
      }
    }
  },
  
  validation: {
    isValid: {
      type: Boolean,
      default: true
    },
    lastValidatedAt: Date,
    validationErrors: [String],
    validationWarnings: [String]
  }
}, {
  timestamps: true,
  versionKey: false
});

// Compound indexes for better query performance
configTemplateSchema.index({ category: 1, active: 1 });
configTemplateSchema.index({ type: 1, active: 1 });
configTemplateSchema.index({ difficulty: 1, active: 1 });
configTemplateSchema.index({ tags: 1, active: 1 });
configTemplateSchema.index({ isOfficial: 1, active: 1 });
configTemplateSchema.index({ 'usage.timesUsed': -1 });
configTemplateSchema.index({ 'usage.averageRating': -1 });

// Virtual for popularity score
configTemplateSchema.virtual('popularityScore').get(function() {
  const timesUsed = this.usage?.timesUsed || 0;
  const rating = this.usage?.averageRating || 0;
  const daysSinceCreation = (Date.now() - this.createdAt) / (1000 * 60 * 60 * 24);
  
  // Combine usage frequency and rating, adjusted for age
  const usageScore = timesUsed / Math.max(daysSinceCreation, 1);
  const ratingScore = rating / 5;
  
  return Math.round((usageScore + ratingScore) * 50) / 50;
});

// Method to increment usage
configTemplateSchema.methods.incrementUsage = function(successful = true) {
  this.usage.timesUsed += 1;
  this.usage.lastUsedAt = new Date();
  
  // Update success rate
  if (this.usage.timesUsed === 1) {
    this.usage.successRate = successful ? 1 : 0;
  } else {
    const currentSuccesses = Math.round(this.usage.successRate * (this.usage.timesUsed - 1));
    const newSuccesses = currentSuccesses + (successful ? 1 : 0);
    this.usage.successRate = newSuccesses / this.usage.timesUsed;
  }
  
  return this.save();
};

// Method to add rating
configTemplateSchema.methods.addRating = function(rating) {
  if (rating < 0 || rating > 5) {
    throw new Error('Rating must be between 0 and 5');
  }
  
  const currentTotal = this.usage.averageRating * this.usage.totalRatings;
  this.usage.totalRatings += 1;
  this.usage.averageRating = (currentTotal + rating) / this.usage.totalRatings;
  
  return this.save();
};

// Method to generate configuration from template
configTemplateSchema.methods.generateConfiguration = function(customizations = {}) {
  try {
    const template = JSON.parse(JSON.stringify(this.template)); // Deep clone
    
    // Apply customizations based on variables
    if (this.customization?.variables?.length > 0) {
      this.customization.variables.forEach(variable => {
        if (customizations[variable.name] !== undefined) {
          // Apply the customization to the template
          this.applyCustomization(template, variable.name, customizations[variable.name]);
        } else if (variable.defaultValue !== undefined) {
          // Use default value
          this.applyCustomization(template, variable.name, variable.defaultValue);
        } else if (variable.required) {
          throw new Error(`Required variable '${variable.name}' is missing`);
        }
      });
    }
    
    // Apply direct customizations
    Object.keys(customizations).forEach(key => {
      if (!this.customization?.variables?.find(v => v.name === key)) {
        // Direct object merge for non-variable customizations
        this.deepMerge(template, { [key]: customizations[key] });
      }
    });
    
    return template;
  } catch (error) {
    throw new Error(`Failed to generate configuration: ${error.message}`);
  }
};

// Helper method to apply customization
configTemplateSchema.methods.applyCustomization = function(template, variableName, value) {
  // This is a simplified implementation - in practice, you might use
  // a more sophisticated template engine like Handlebars or Mustache
  const templateStr = JSON.stringify(template);
  const customizedStr = templateStr.replace(
    new RegExp(`\\{\\{${variableName}\\}\\}`, 'g'),
    JSON.stringify(value)
  );
  
  try {
    const customized = JSON.parse(customizedStr);
    Object.assign(template, customized);
  } catch (error) {
    // If JSON parsing fails, try simple string replacement
    const simpleCustomized = templateStr.replace(
      new RegExp(`\\{\\{${variableName}\\}\\}`, 'g'),
      String(value)
    );
    Object.assign(template, JSON.parse(simpleCustomized));
  }
};

// Helper method for deep merge
configTemplateSchema.methods.deepMerge = function(target, source) {
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      if (!target[key]) target[key] = {};
      this.deepMerge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
};

// Method to validate template
configTemplateSchema.methods.validateTemplate = async function() {
  try {
    const errors = [];
    const warnings = [];
    
    // Check if template can generate a valid configuration
    try {
      const testConfig = this.generateConfiguration({});
      
      // Basic structure validation for full templates
      if (this.type === 'full') {
        if (!testConfig.automation) errors.push('Full template missing automation section');
        if (!testConfig.contentGeneration) errors.push('Full template missing contentGeneration section');
        if (!testConfig.scheduling) errors.push('Full template missing scheduling section');
      }
      
      // Check for template variables in output (indicates missing customization)
      const configStr = JSON.stringify(testConfig);
      const variableMatches = configStr.match(/\{\{[^}]+\}\}/g);
      if (variableMatches) {
        warnings.push(`Unresolved template variables: ${variableMatches.join(', ')}`);
      }
      
    } catch (error) {
      errors.push(`Template generation failed: ${error.message}`);
    }
    
    // Validate customization variables
    if (this.customization?.variables) {
      this.customization.variables.forEach(variable => {
        if (!variable.name) errors.push('Template variable missing name');
        if (!variable.type) errors.push(`Variable '${variable.name}' missing type`);
        
        // Validate default value type
        if (variable.defaultValue !== undefined) {
          const actualType = Array.isArray(variable.defaultValue) ? 'array' : typeof variable.defaultValue;
          if (actualType !== variable.type && variable.type !== 'object') {
            warnings.push(`Variable '${variable.name}' default value type mismatch`);
          }
        }
      });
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

// Static method to find popular templates
configTemplateSchema.statics.findPopular = function(limit = 10) {
  return this.find({ active: true })
    .sort({ 'usage.averageRating': -1, 'usage.timesUsed': -1 })
    .limit(limit);
};

// Static method to find by category and type
configTemplateSchema.statics.findByCategoryAndType = function(category, type = null) {
  const query = { category, active: true };
  if (type) query.type = type;
  
  return this.find(query)
    .sort({ 'usage.averageRating': -1, 'usage.timesUsed': -1 });
};

// Static method to search templates
configTemplateSchema.statics.search = function(searchTerm, options = {}) {
  const query = {
    active: true,
    $or: [
      { name: { $regex: searchTerm, $options: 'i' } },
      { description: { $regex: searchTerm, $options: 'i' } },
      { tags: { $in: [new RegExp(searchTerm, 'i')] } }
    ]
  };
  
  if (options.category) query.category = options.category;
  if (options.type) query.type = options.type;
  if (options.difficulty) query.difficulty = options.difficulty;
  if (options.isOfficial !== undefined) query.isOfficial = options.isOfficial;
  
  return this.find(query)
    .sort({ 'usage.averageRating': -1, 'usage.timesUsed': -1 })
    .limit(options.limit || 20);
};

module.exports = mongoose.model('ConfigTemplate', configTemplateSchema);