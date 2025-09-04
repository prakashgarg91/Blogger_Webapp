const mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema({
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  invitedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  role: {
    type: String,
    enum: ['admin', 'editor', 'contributor', 'viewer'],
    default: 'contributor'
  },
  token: {
    type: String,
    required: true,
    unique: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined', 'expired', 'cancelled'],
    default: 'pending'
  },
  message: {
    type: String,
    maxlength: 500
  },
  permissions: [{
    resource: String,
    actions: [String]
  }],
  expiresAt: {
    type: Date,
    default: function() {
      return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    },
    index: { expireAfterSeconds: 0 }
  },
  acceptedAt: Date,
  acceptedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  declinedAt: Date,
  cancelledAt: Date,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  remindersSent: {
    type: Number,
    default: 0
  },
  lastReminderSent: Date,
  metadata: {
    ipAddress: String,
    userAgent: String,
    source: {
      type: String,
      enum: ['web', 'api', 'bulk', 'admin'],
      default: 'web'
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtuals
invitationSchema.virtual('isExpired').get(function() {
  return new Date() > this.expiresAt;
});

invitationSchema.virtual('daysUntilExpiration').get(function() {
  const now = new Date();
  const diffTime = this.expiresAt - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

invitationSchema.virtual('canSendReminder').get(function() {
  if (this.status !== 'pending' || this.isExpired) return false;
  
  if (!this.lastReminderSent) return true;
  
  // Allow reminder if last one was sent more than 2 days ago
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  return this.lastReminderSent < twoDaysAgo;
});

// Indexes
invitationSchema.index({ team: 1, email: 1 });
invitationSchema.index({ token: 1 });
invitationSchema.index({ status: 1 });
invitationSchema.index({ invitedBy: 1 });
invitationSchema.index({ expiresAt: 1 });
invitationSchema.index({ email: 1, status: 1 });

// Instance methods

// Accept invitation
invitationSchema.methods.accept = function(userId) {
  if (this.status !== 'pending') {
    throw new Error('Invitation is no longer pending');
  }
  
  if (this.isExpired) {
    this.status = 'expired';
    throw new Error('Invitation has expired');
  }
  
  this.status = 'accepted';
  this.acceptedAt = new Date();
  this.acceptedBy = userId;
  
  return this;
};

// Decline invitation
invitationSchema.methods.decline = function() {
  if (this.status !== 'pending') {
    throw new Error('Invitation is no longer pending');
  }
  
  this.status = 'declined';
  this.declinedAt = new Date();
  
  return this;
};

// Cancel invitation
invitationSchema.methods.cancel = function(userId) {
  if (this.status !== 'pending') {
    throw new Error('Invitation is no longer pending');
  }
  
  this.status = 'cancelled';
  this.cancelledAt = new Date();
  this.cancelledBy = userId;
  
  return this;
};

// Send reminder
invitationSchema.methods.sendReminder = function() {
  if (this.status !== 'pending' || this.isExpired) {
    throw new Error('Cannot send reminder for non-pending or expired invitation');
  }
  
  if (!this.canSendReminder) {
    throw new Error('Reminder was sent recently');
  }
  
  this.remindersSent += 1;
  this.lastReminderSent = new Date();
  
  return this;
};

// Extend expiration
invitationSchema.methods.extend = function(days = 7) {
  if (this.status !== 'pending') {
    throw new Error('Can only extend pending invitations');
  }
  
  const newExpiration = new Date(this.expiresAt.getTime() + days * 24 * 60 * 60 * 1000);
  this.expiresAt = newExpiration;
  
  return this;
};

// Update role
invitationSchema.methods.updateRole = function(newRole) {
  if (this.status !== 'pending') {
    throw new Error('Can only update role for pending invitations');
  }
  
  this.role = newRole;
  return this;
};

// Get invitation details for email
invitationSchema.methods.getEmailData = function() {
  return {
    token: this.token,
    teamName: this.team.name,
    inviterName: this.invitedBy.fullName,
    role: this.role,
    message: this.message,
    expiresAt: this.expiresAt,
    acceptUrl: `${process.env.FRONTEND_URL}/invitations/accept/${this.token}`,
    declineUrl: `${process.env.FRONTEND_URL}/invitations/decline/${this.token}`
  };
};

// Static methods

// Create invitation with token
invitationSchema.statics.createWithToken = async function(data) {
  const crypto = require('crypto');
  const token = crypto.randomBytes(32).toString('hex');
  
  return await this.create({
    ...data,
    token
  });
};

// Find by token
invitationSchema.statics.findByToken = function(token) {
  return this.findOne({ token, status: 'pending' })
    .populate('team', 'name description avatar')
    .populate('invitedBy', 'firstName lastName email avatar');
};

// Find pending invitations for email
invitationSchema.statics.findPendingForEmail = function(email) {
  return this.find({ 
    email, 
    status: 'pending',
    expiresAt: { $gt: new Date() }
  })
  .populate('team', 'name description avatar')
  .populate('invitedBy', 'firstName lastName email avatar')
  .sort({ createdAt: -1 });
};

// Find invitations by team
invitationSchema.statics.findByTeam = function(teamId, status = null) {
  const query = { team: teamId };
  if (status) {
    query.status = status;
  }
  
  return this.find(query)
    .populate('invitedBy', 'firstName lastName email avatar')
    .sort({ createdAt: -1 });
};

// Find expired invitations
invitationSchema.statics.findExpired = function() {
  return this.find({
    status: 'pending',
    expiresAt: { $lte: new Date() }
  });
};

// Bulk cancel invitations
invitationSchema.statics.bulkCancel = function(teamId, cancelledBy) {
  return this.updateMany(
    { team: teamId, status: 'pending' },
    {
      $set: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledBy
      }
    }
  );
};

// Get invitation statistics
invitationSchema.statics.getStatistics = function(teamId = null) {
  const matchStage = teamId ? { team: new mongoose.Types.ObjectId(teamId) } : {};
  
  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$count' },
        statuses: {
          $push: {
            status: '$_id',
            count: '$count'
          }
        }
      }
    }
  ]);
};

// Pre-save middleware to handle expiration
invitationSchema.pre('save', function(next) {
  if (this.status === 'pending' && this.isExpired) {
    this.status = 'expired';
  }
  next();
});

// TTL index to automatically remove expired documents
invitationSchema.index({ 
  expiresAt: 1 
}, { 
  expireAfterSeconds: 30 * 24 * 60 * 60 // 30 days after expiration
});

module.exports = mongoose.model('Invitation', invitationSchema);