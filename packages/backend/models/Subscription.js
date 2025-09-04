const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    default: null
  },
  stripeCustomerId: {
    type: String,
    required: true
  },
  stripeSubscriptionId: {
    type: String,
    required: true,
    unique: true
  },
  stripePriceId: {
    type: String,
    required: true
  },
  plan: {
    type: String,
    enum: ['free', 'starter', 'professional', 'enterprise'],
    default: 'free'
  },
  planDetails: {
    name: String,
    price: Number, // in cents
    currency: {
      type: String,
      default: 'usd'
    },
    interval: {
      type: String,
      enum: ['month', 'year'],
      default: 'month'
    },
    features: [{
      name: String,
      limit: Number, // -1 for unlimited
      description: String
    }]
  },
  status: {
    type: String,
    enum: [
      'active', 
      'canceled', 
      'incomplete', 
      'incomplete_expired', 
      'past_due', 
      'trialing', 
      'unpaid'
    ],
    default: 'active'
  },
  currentPeriodStart: {
    type: Date,
    required: true
  },
  currentPeriodEnd: {
    type: Date,
    required: true
  },
  trialStart: Date,
  trialEnd: Date,
  canceledAt: Date,
  cancelAtPeriodEnd: {
    type: Boolean,
    default: false
  },
  usage: {
    blogs: {
      type: Number,
      default: 0
    },
    posts: {
      type: Number,
      default: 0
    },
    teamMembers: {
      type: Number,
      default: 1
    },
    storage: {
      type: Number,
      default: 0 // in MB
    },
    apiCalls: {
      type: Number,
      default: 0
    }
  },
  limits: {
    blogs: {
      type: Number,
      default: 1
    },
    posts: {
      type: Number,
      default: 10
    },
    teamMembers: {
      type: Number,
      default: 1
    },
    storage: {
      type: Number,
      default: 100 // in MB
    },
    apiCalls: {
      type: Number,
      default: 1000
    }
  },
  billing: {
    email: String,
    name: String,
    address: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      postal_code: String,
      country: String
    },
    taxId: String
  },
  metadata: {
    source: {
      type: String,
      enum: ['web', 'api', 'admin'],
      default: 'web'
    },
    campaign: String,
    referral: String
  },
  webhookEvents: [{
    eventType: String,
    eventId: String,
    timestamp: Date,
    data: mongoose.Schema.Types.Mixed
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtuals
subscriptionSchema.virtual('isActive').get(function() {
  return this.status === 'active' || this.status === 'trialing';
});

subscriptionSchema.virtual('isTrialing').get(function() {
  return this.status === 'trialing';
});

subscriptionSchema.virtual('daysUntilRenewal').get(function() {
  if (!this.currentPeriodEnd) return 0;
  const now = new Date();
  const diffTime = this.currentPeriodEnd - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

subscriptionSchema.virtual('daysInTrial').get(function() {
  if (!this.trialStart || !this.trialEnd) return 0;
  const now = new Date();
  if (now > this.trialEnd) return 0;
  const diffTime = this.trialEnd - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

subscriptionSchema.virtual('usagePercentages').get(function() {
  return {
    blogs: this.limits.blogs > 0 ? (this.usage.blogs / this.limits.blogs) * 100 : 0,
    posts: this.limits.posts > 0 ? (this.usage.posts / this.limits.posts) * 100 : 0,
    teamMembers: this.limits.teamMembers > 0 ? (this.usage.teamMembers / this.limits.teamMembers) * 100 : 0,
    storage: this.limits.storage > 0 ? (this.usage.storage / this.limits.storage) * 100 : 0,
    apiCalls: this.limits.apiCalls > 0 ? (this.usage.apiCalls / this.limits.apiCalls) * 100 : 0
  };
});

// Indexes
subscriptionSchema.index({ user: 1 });
subscriptionSchema.index({ team: 1 });
subscriptionSchema.index({ stripeCustomerId: 1 });
subscriptionSchema.index({ stripeSubscriptionId: 1 });
subscriptionSchema.index({ status: 1 });
subscriptionSchema.index({ currentPeriodEnd: 1 });
subscriptionSchema.index({ plan: 1 });

// Instance methods

// Check if feature is available
subscriptionSchema.methods.hasFeature = function(feature) {
  const planFeatures = {
    free: ['basic_blogging', 'single_blog'],
    starter: ['basic_blogging', 'multiple_blogs', 'basic_analytics', 'email_support'],
    professional: ['advanced_blogging', 'team_collaboration', 'advanced_analytics', 'api_access', 'priority_support'],
    enterprise: ['enterprise_features', 'unlimited_everything', 'custom_integrations', 'dedicated_support']
  };
  
  return planFeatures[this.plan]?.includes(feature) || false;
};

// Check if usage limit is exceeded
subscriptionSchema.methods.isLimitExceeded = function(resource) {
  if (this.limits[resource] === -1) return false; // unlimited
  return this.usage[resource] >= this.limits[resource];
};

// Get remaining usage for a resource
subscriptionSchema.methods.getRemainingUsage = function(resource) {
  if (this.limits[resource] === -1) return -1; // unlimited
  return Math.max(0, this.limits[resource] - this.usage[resource]);
};

// Increment usage counter
subscriptionSchema.methods.incrementUsage = function(resource, amount = 1) {
  if (this.usage[resource] !== undefined) {
    this.usage[resource] += amount;
  }
};

// Reset usage counters (for monthly/yearly cycles)
subscriptionSchema.methods.resetUsage = function() {
  this.usage = {
    blogs: 0,
    posts: 0,
    teamMembers: 0,
    storage: 0,
    apiCalls: 0
  };
};

// Update limits based on plan
subscriptionSchema.methods.updateLimits = function() {
  const planLimits = {
    free: {
      blogs: 1,
      posts: 10,
      teamMembers: 1,
      storage: 100, // MB
      apiCalls: 1000
    },
    starter: {
      blogs: 3,
      posts: 100,
      teamMembers: 3,
      storage: 1000, // MB
      apiCalls: 10000
    },
    professional: {
      blogs: 10,
      posts: 1000,
      teamMembers: 10,
      storage: 10000, // MB
      apiCalls: 100000
    },
    enterprise: {
      blogs: -1, // unlimited
      posts: -1,
      teamMembers: -1,
      storage: -1,
      apiCalls: -1
    }
  };
  
  this.limits = planLimits[this.plan] || planLimits.free;
};

// Add webhook event
subscriptionSchema.methods.addWebhookEvent = function(eventType, eventId, data) {
  this.webhookEvents.unshift({
    eventType,
    eventId,
    timestamp: new Date(),
    data
  });
  
  // Keep only the latest 100 events
  if (this.webhookEvents.length > 100) {
    this.webhookEvents = this.webhookEvents.slice(0, 100);
  }
};

// Get subscription summary
subscriptionSchema.methods.getSummary = function() {
  return {
    id: this._id,
    plan: this.plan,
    status: this.status,
    isActive: this.isActive,
    isTrialing: this.isTrialing,
    currentPeriodEnd: this.currentPeriodEnd,
    daysUntilRenewal: this.daysUntilRenewal,
    daysInTrial: this.daysInTrial,
    cancelAtPeriodEnd: this.cancelAtPeriodEnd,
    usage: this.usage,
    limits: this.limits,
    usagePercentages: this.usagePercentages,
    planDetails: this.planDetails
  };
};

// Static methods

// Get plan pricing
subscriptionSchema.statics.getPlanPricing = function() {
  return {
    free: {
      name: 'Free',
      price: 0,
      currency: 'usd',
      interval: 'month',
      features: [
        { name: 'Basic Blogging', limit: -1, description: 'Basic blog creation and editing' },
        { name: 'Single Blog', limit: 1, description: 'Manage one blog' },
        { name: 'Posts', limit: 10, description: '10 posts per month' },
        { name: 'Storage', limit: 100, description: '100MB storage' }
      ]
    },
    starter: {
      name: 'Starter',
      price: 999, // $9.99
      currency: 'usd',
      interval: 'month',
      features: [
        { name: 'Multiple Blogs', limit: 3, description: 'Manage up to 3 blogs' },
        { name: 'Posts', limit: 100, description: '100 posts per month' },
        { name: 'Team Members', limit: 3, description: 'Up to 3 team members' },
        { name: 'Storage', limit: 1000, description: '1GB storage' },
        { name: 'Basic Analytics', limit: -1, description: 'Basic performance metrics' },
        { name: 'Email Support', limit: -1, description: 'Email customer support' }
      ]
    },
    professional: {
      name: 'Professional',
      price: 2999, // $29.99
      currency: 'usd',
      interval: 'month',
      features: [
        { name: 'Multiple Blogs', limit: 10, description: 'Manage up to 10 blogs' },
        { name: 'Unlimited Posts', limit: -1, description: 'Unlimited posts' },
        { name: 'Team Members', limit: 10, description: 'Up to 10 team members' },
        { name: 'Storage', limit: 10000, description: '10GB storage' },
        { name: 'Advanced Analytics', limit: -1, description: 'Detailed analytics and insights' },
        { name: 'API Access', limit: 100000, description: '100k API calls per month' },
        { name: 'Priority Support', limit: -1, description: 'Priority customer support' }
      ]
    },
    enterprise: {
      name: 'Enterprise',
      price: 9999, // $99.99
      currency: 'usd',
      interval: 'month',
      features: [
        { name: 'Unlimited Everything', limit: -1, description: 'No limits on blogs, posts, or storage' },
        { name: 'Unlimited Team Members', limit: -1, description: 'No limit on team size' },
        { name: 'Custom Integrations', limit: -1, description: 'Custom API integrations' },
        { name: 'White Label', limit: -1, description: 'White label solution' },
        { name: 'Dedicated Support', limit: -1, description: 'Dedicated account manager' },
        { name: 'SLA', limit: -1, description: '99.9% uptime SLA' }
      ]
    }
  };
};

// Find active subscriptions
subscriptionSchema.statics.findActive = function(userId = null) {
  const query = {
    status: { $in: ['active', 'trialing'] }
  };
  
  if (userId) {
    query.user = userId;
  }
  
  return this.find(query)
    .populate('user', 'firstName lastName email')
    .populate('team', 'name');
};

// Find expiring subscriptions
subscriptionSchema.statics.findExpiring = function(days = 7) {
  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + days);
  
  return this.find({
    status: 'active',
    currentPeriodEnd: { $lte: futureDate },
    cancelAtPeriodEnd: false
  }).populate('user', 'firstName lastName email');
};

// Get usage statistics
subscriptionSchema.statics.getUsageStats = function(period = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - period);
  
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$plan',
        count: { $sum: 1 },
        totalRevenue: { $sum: '$planDetails.price' },
        avgUsage: {
          $avg: {
            $add: [
              '$usage.blogs',
              '$usage.posts',
              '$usage.teamMembers'
            ]
          }
        }
      }
    },
    {
      $sort: { totalRevenue: -1 }
    }
  ]);
};

// Pre-save middleware
subscriptionSchema.pre('save', function(next) {
  // Update limits when plan changes
  if (this.isModified('plan')) {
    this.updateLimits();
  }
  
  next();
});

// Pre-remove middleware
subscriptionSchema.pre('remove', function(next) {
  // Log subscription deletion
  console.log(`Subscription ${this._id} deleted for user ${this.user}`);
  next();
});

module.exports = mongoose.model('Subscription', subscriptionSchema);