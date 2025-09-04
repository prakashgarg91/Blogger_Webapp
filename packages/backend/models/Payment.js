const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subscription: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subscription',
    required: true
  },
  stripePaymentIntentId: {
    type: String,
    required: true,
    unique: true
  },
  stripeInvoiceId: {
    type: String,
    sparse: true
  },
  amount: {
    type: Number,
    required: true // in cents
  },
  currency: {
    type: String,
    required: true,
    default: 'usd'
  },
  status: {
    type: String,
    enum: [
      'requires_payment_method',
      'requires_confirmation',
      'requires_action',
      'processing',
      'requires_capture',
      'canceled',
      'succeeded',
      'failed'
    ],
    required: true
  },
  paymentMethod: {
    type: {
      type: String,
      enum: ['card', 'bank_account', 'paypal'],
      default: 'card'
    },
    last4: String,
    brand: String,
    country: String,
    funding: String,
    wallet: String
  },
  billing: {
    name: String,
    email: String,
    address: {
      line1: String,
      line2: String,
      city: String,
      state: String,
      postal_code: String,
      country: String
    }
  },
  description: String,
  receiptUrl: String,
  receiptNumber: String,
  invoicePdf: String,
  attemptedAt: Date,
  processedAt: Date,
  failedAt: Date,
  failureCode: String,
  failureMessage: String,
  refunds: [{
    stripeRefundId: String,
    amount: Number,
    reason: {
      type: String,
      enum: ['duplicate', 'fraudulent', 'requested_by_customer']
    },
    status: {
      type: String,
      enum: ['pending', 'succeeded', 'failed', 'canceled']
    },
    processedAt: Date,
    metadata: mongoose.Schema.Types.Mixed
  }],
  disputes: [{
    stripeDisputeId: String,
    amount: Number,
    reason: String,
    status: String,
    evidence: mongoose.Schema.Types.Mixed,
    evidenceDueBy: Date,
    createdAt: Date
  }],
  metadata: {
    plan: String,
    interval: String,
    source: String,
    campaign: String,
    ipAddress: String,
    userAgent: String
  },
  webhookEvents: [{
    eventType: String,
    eventId: String,
    timestamp: Date,
    data: mongoose.Schema.Types.Mixed
  }],
  taxes: [{
    type: String, // VAT, GST, etc.
    rate: Number,
    amount: Number,
    jurisdiction: String
  }],
  discounts: [{
    couponId: String,
    promotionCode: String,
    amount: Number,
    type: {
      type: String,
      enum: ['fixed', 'percentage']
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtuals
paymentSchema.virtual('isSuccessful').get(function() {
  return this.status === 'succeeded';
});

paymentSchema.virtual('isFailed').get(function() {
  return this.status === 'failed';
});

paymentSchema.virtual('isPending').get(function() {
  return ['requires_payment_method', 'requires_confirmation', 'requires_action', 'processing'].includes(this.status);
});

paymentSchema.virtual('totalRefunded').get(function() {
  return this.refunds
    .filter(refund => refund.status === 'succeeded')
    .reduce((total, refund) => total + refund.amount, 0);
});

paymentSchema.virtual('netAmount').get(function() {
  return this.amount - this.totalRefunded;
});

paymentSchema.virtual('formattedAmount').get(function() {
  return (this.amount / 100).toFixed(2);
});

paymentSchema.virtual('formattedNetAmount').get(function() {
  return (this.netAmount / 100).toFixed(2);
});

// Indexes
paymentSchema.index({ user: 1 });
paymentSchema.index({ subscription: 1 });
paymentSchema.index({ stripePaymentIntentId: 1 });
paymentSchema.index({ stripeInvoiceId: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ createdAt: -1 });
paymentSchema.index({ processedAt: -1 });
paymentSchema.index({ 'metadata.plan': 1 });

// Instance methods

// Add refund
paymentSchema.methods.addRefund = function(refundData) {
  this.refunds.push({
    stripeRefundId: refundData.stripeRefundId,
    amount: refundData.amount,
    reason: refundData.reason,
    status: refundData.status,
    processedAt: refundData.status === 'succeeded' ? new Date() : null,
    metadata: refundData.metadata || {}
  });
};

// Add dispute
paymentSchema.methods.addDispute = function(disputeData) {
  this.disputes.push({
    stripeDisputeId: disputeData.stripeDisputeId,
    amount: disputeData.amount,
    reason: disputeData.reason,
    status: disputeData.status,
    evidence: disputeData.evidence || {},
    evidenceDueBy: disputeData.evidenceDueBy,
    createdAt: new Date()
  });
};

// Add webhook event
paymentSchema.methods.addWebhookEvent = function(eventType, eventId, data) {
  this.webhookEvents.unshift({
    eventType,
    eventId,
    timestamp: new Date(),
    data
  });
  
  // Keep only the latest 50 events
  if (this.webhookEvents.length > 50) {
    this.webhookEvents = this.webhookEvents.slice(0, 50);
  }
};

// Update payment status
paymentSchema.methods.updateStatus = function(newStatus, additionalData = {}) {
  const previousStatus = this.status;
  this.status = newStatus;
  
  if (newStatus === 'succeeded' && !this.processedAt) {
    this.processedAt = new Date();
  } else if (newStatus === 'failed' && !this.failedAt) {
    this.failedAt = new Date();
    this.failureCode = additionalData.failureCode;
    this.failureMessage = additionalData.failureMessage;
  }
  
  // Log status change
  console.log(`Payment ${this._id} status changed from ${previousStatus} to ${newStatus}`);
};

// Get payment summary
paymentSchema.methods.getSummary = function() {
  return {
    id: this._id,
    amount: this.formattedAmount,
    currency: this.currency.toUpperCase(),
    status: this.status,
    isSuccessful: this.isSuccessful,
    isFailed: this.isFailed,
    isPending: this.isPending,
    paymentMethod: this.paymentMethod,
    processedAt: this.processedAt,
    description: this.description,
    receiptUrl: this.receiptUrl,
    totalRefunded: (this.totalRefunded / 100).toFixed(2),
    netAmount: this.formattedNetAmount
  };
};

// Static methods

// Find payments by user
paymentSchema.statics.findByUser = function(userId, options = {}) {
  const { status, limit = 20, skip = 0 } = options;
  const query = { user: userId };
  
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('subscription', 'plan planDetails')
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(skip);
};

// Find payments by subscription
paymentSchema.statics.findBySubscription = function(subscriptionId) {
  return this.find({ subscription: subscriptionId })
    .sort({ createdAt: -1 });
};

// Get payment statistics
paymentSchema.statics.getStatistics = function(period = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - period);
  
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate },
        status: 'succeeded'
      }
    },
    {
      $group: {
        _id: null,
        totalPayments: { $sum: 1 },
        totalAmount: { $sum: '$amount' },
        averageAmount: { $avg: '$amount' },
        uniqueUsers: { $addToSet: '$user' }
      }
    },
    {
      $project: {
        totalPayments: 1,
        totalAmount: 1,
        averageAmount: { $round: ['$averageAmount', 2] },
        uniqueUsers: { $size: '$uniqueUsers' }
      }
    }
  ]);
};

// Get revenue by plan
paymentSchema.statics.getRevenueByPlan = function(period = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - period);
  
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate },
        status: 'succeeded'
      }
    },
    {
      $group: {
        _id: '$metadata.plan',
        totalRevenue: { $sum: '$amount' },
        totalPayments: { $sum: 1 },
        averageAmount: { $avg: '$amount' }
      }
    },
    {
      $project: {
        plan: '$_id',
        totalRevenue: 1,
        totalPayments: 1,
        averageAmount: { $round: ['$averageAmount', 2] }
      }
    },
    {
      $sort: { totalRevenue: -1 }
    }
  ]);
};

// Get failed payments
paymentSchema.statics.getFailedPayments = function(period = 7) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - period);
  
  return this.find({
    status: 'failed',
    createdAt: { $gte: startDate }
  })
  .populate('user', 'firstName lastName email')
  .populate('subscription', 'plan planDetails')
  .sort({ createdAt: -1 });
};

// Get payments requiring action
paymentSchema.statics.getPaymentsRequiringAction = function() {
  return this.find({
    status: { $in: ['requires_payment_method', 'requires_confirmation', 'requires_action'] }
  })
  .populate('user', 'firstName lastName email')
  .populate('subscription', 'plan planDetails')
  .sort({ createdAt: -1 });
};

// Calculate monthly recurring revenue (MRR)
paymentSchema.statics.calculateMRR = function() {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);
  
  return this.aggregate([
    {
      $match: {
        status: 'succeeded',
        'metadata.interval': 'month',
        createdAt: { $gte: startOfMonth }
      }
    },
    {
      $group: {
        _id: null,
        mrr: { $sum: '$amount' }
      }
    }
  ]);
};

// Calculate annual recurring revenue (ARR)
paymentSchema.statics.calculateARR = function() {
  const startOfYear = new Date();
  startOfYear.setMonth(0, 1);
  startOfYear.setHours(0, 0, 0, 0);
  
  return this.aggregate([
    {
      $match: {
        status: 'succeeded',
        createdAt: { $gte: startOfYear }
      }
    },
    {
      $group: {
        _id: null,
        arr: { $sum: '$amount' }
      }
    }
  ]);
};

// Get churn analysis
paymentSchema.statics.getChurnAnalysis = function(period = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - period);
  
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate }
      }
    },
    {
      $lookup: {
        from: 'subscriptions',
        localField: 'subscription',
        foreignField: '_id',
        as: 'subscriptionData'
      }
    },
    {
      $unwind: '$subscriptionData'
    },
    {
      $group: {
        _id: '$subscriptionData.status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$amount' }
      }
    }
  ]);
};

// Pre-save middleware
paymentSchema.pre('save', function(next) {
  // Set attempted date if not set
  if (!this.attemptedAt && this.isNew) {
    this.attemptedAt = new Date();
  }
  
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);