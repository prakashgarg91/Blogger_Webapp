const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: function() {
      return !this.oauth.google.id; // Password required only if not using OAuth
    },
    minlength: 8
  },
  firstName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  avatar: {
    type: String,
    default: null
  },
  role: {
    type: String,
    enum: ['admin', 'editor', 'contributor', 'viewer'],
    default: 'viewer'
  },
  permissions: [{
    resource: {
      type: String,
      required: true
    },
    actions: [{
      type: String,
      enum: ['create', 'read', 'update', 'delete', 'publish', 'manage']
    }]
  }],
  teams: [{
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team'
    },
    role: {
      type: String,
      enum: ['owner', 'admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  oauth: {
    google: {
      id: String,
      email: String
    }
  },
  profile: {
    bio: {
      type: String,
      maxlength: 500
    },
    website: String,
    location: String,
    timezone: {
      type: String,
      default: 'UTC'
    },
    language: {
      type: String,
      default: 'en'
    },
    preferences: {
      emailNotifications: {
        type: Boolean,
        default: true
      },
      browserNotifications: {
        type: Boolean,
        default: true
      },
      darkMode: {
        type: Boolean,
        default: false
      }
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended', 'pending'],
    default: 'pending'
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  lastLogin: Date,
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: Date,
  refreshTokens: [{
    token: String,
    createdAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: Date,
    device: String,
    ipAddress: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for account lock status
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Index for performance
userSchema.index({ email: 1 });
userSchema.index({ 'teams.teamId': 1 });
userSchema.index({ status: 1 });
userSchema.index({ role: 1 });

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

// Instance method to generate JWT access token
userSchema.methods.generateAccessToken = function() {
  return jwt.sign(
    {
      userId: this._id,
      email: this.email,
      role: this.role,
      permissions: this.permissions
    },
    process.env.JWT_ACCESS_SECRET || 'your-access-secret',
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m' }
  );
};

// Instance method to generate JWT refresh token
userSchema.methods.generateRefreshToken = function() {
  return jwt.sign(
    { userId: this._id },
    process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );
};

// Instance method to add refresh token
userSchema.methods.addRefreshToken = function(token, device, ipAddress) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // 7 days from now
  
  this.refreshTokens.push({
    token,
    device,
    ipAddress,
    expiresAt
  });
  
  // Keep only the latest 5 refresh tokens
  if (this.refreshTokens.length > 5) {
    this.refreshTokens = this.refreshTokens.slice(-5);
  }
};

// Instance method to remove refresh token
userSchema.methods.removeRefreshToken = function(token) {
  this.refreshTokens = this.refreshTokens.filter(rt => rt.token !== token);
};

// Instance method to check permissions
userSchema.methods.hasPermission = function(resource, action) {
  // Admin role has all permissions
  if (this.role === 'admin') {
    return true;
  }
  
  // Check specific permissions
  const permission = this.permissions.find(p => p.resource === resource);
  if (!permission) {
    return false;
  }
  
  return permission.actions.includes(action);
};

// Instance method to check team membership
userSchema.methods.isMemberOfTeam = function(teamId) {
  return this.teams.some(team => team.teamId.toString() === teamId.toString());
};

// Instance method to get team role
userSchema.methods.getTeamRole = function(teamId) {
  const team = this.teams.find(team => team.teamId.toString() === teamId.toString());
  return team ? team.role : null;
};

// Static method to find by credentials
userSchema.statics.findByCredentials = async function(email, password) {
  const user = await this.findOne({ email, status: 'active' });
  
  if (!user) {
    throw new Error('Invalid login credentials');
  }
  
  if (user.isLocked) {
    throw new Error('Account temporarily locked due to too many failed login attempts');
  }
  
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    // Increment login attempts
    user.loginAttempts += 1;
    
    // Lock account after 5 failed attempts
    if (user.loginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
    }
    
    await user.save();
    throw new Error('Invalid login credentials');
  }
  
  // Reset login attempts on successful login
  if (user.loginAttempts > 0) {
    user.loginAttempts = 0;
    user.lockUntil = undefined;
  }
  
  user.lastLogin = new Date();
  await user.save();
  
  return user;
};

// Static method to get default permissions for role
userSchema.statics.getDefaultPermissions = function(role) {
  const permissions = {
    admin: [
      { resource: 'blogs', actions: ['create', 'read', 'update', 'delete', 'publish', 'manage'] },
      { resource: 'posts', actions: ['create', 'read', 'update', 'delete', 'publish', 'manage'] },
      { resource: 'users', actions: ['create', 'read', 'update', 'delete', 'manage'] },
      { resource: 'teams', actions: ['create', 'read', 'update', 'delete', 'manage'] },
      { resource: 'analytics', actions: ['read', 'manage'] },
      { resource: 'settings', actions: ['read', 'update', 'manage'] }
    ],
    editor: [
      { resource: 'posts', actions: ['create', 'read', 'update', 'delete', 'publish'] },
      { resource: 'blogs', actions: ['read', 'update'] },
      { resource: 'analytics', actions: ['read'] }
    ],
    contributor: [
      { resource: 'posts', actions: ['create', 'read', 'update'] },
      { resource: 'blogs', actions: ['read'] }
    ],
    viewer: [
      { resource: 'posts', actions: ['read'] },
      { resource: 'blogs', actions: ['read'] }
    ]
  };
  
  return permissions[role] || permissions.viewer;
};

// Method to clean expired refresh tokens
userSchema.methods.cleanExpiredTokens = function() {
  const now = new Date();
  this.refreshTokens = this.refreshTokens.filter(token => token.expiresAt > now);
};

// Pre-save middleware to set default permissions
userSchema.pre('save', function(next) {
  if (this.isNew || this.isModified('role')) {
    this.permissions = this.constructor.getDefaultPermissions(this.role);
  }
  next();
});

module.exports = mongoose.model('User', userSchema);