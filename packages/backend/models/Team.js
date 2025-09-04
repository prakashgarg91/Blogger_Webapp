const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500
  },
  avatar: {
    type: String,
    default: null
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    role: {
      type: String,
      enum: ['admin', 'editor', 'contributor', 'viewer'],
      default: 'contributor'
    },
    permissions: [{
      resource: String,
      actions: [String]
    }],
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'pending'],
      default: 'pending'
    }
  }],
  settings: {
    isPrivate: {
      type: Boolean,
      default: false
    },
    allowInvitations: {
      type: Boolean,
      default: true
    },
    requireApproval: {
      type: Boolean,
      default: true
    },
    defaultRole: {
      type: String,
      enum: ['editor', 'contributor', 'viewer'],
      default: 'contributor'
    }
  },
  blogs: [{
    blogId: String,
    name: String,
    url: String,
    permissions: {
      canPost: {
        type: Boolean,
        default: true
      },
      canEdit: {
        type: Boolean,
        default: false
      },
      canDelete: {
        type: Boolean,
        default: false
      },
      canManage: {
        type: Boolean,
        default: false
      }
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  invitations: [{
    email: {
      type: String,
      required: true,
      lowercase: true
    },
    role: {
      type: String,
      enum: ['admin', 'editor', 'contributor', 'viewer'],
      default: 'contributor'
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    invitedAt: {
      type: Date,
      default: Date.now
    },
    expiresAt: {
      type: Date,
      default: function() {
        return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
      }
    },
    token: {
      type: String,
      required: true,
      unique: true
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'expired'],
      default: 'pending'
    },
    message: String
  }],
  activity: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    action: {
      type: String,
      required: true
    },
    details: mongoose.Schema.Types.Mixed,
    timestamp: {
      type: Date,
      default: Date.now
    },
    ipAddress: String,
    userAgent: String
  }],
  statistics: {
    totalPosts: {
      type: Number,
      default: 0
    },
    totalViews: {
      type: Number,
      default: 0
    },
    totalMembers: {
      type: Number,
      default: 1
    },
    lastActivity: Date
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived'],
    default: 'active'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtuals
teamSchema.virtual('memberCount').get(function() {
  return this.members.filter(member => member.status === 'active').length + 1; // +1 for owner
});

teamSchema.virtual('pendingInvitations').get(function() {
  return this.invitations.filter(inv => 
    inv.status === 'pending' && inv.expiresAt > new Date()
  ).length;
});

teamSchema.virtual('activeBlogCount').get(function() {
  return this.blogs.length;
});

// Indexes
teamSchema.index({ owner: 1 });
teamSchema.index({ 'members.user': 1 });
teamSchema.index({ 'invitations.email': 1 });
teamSchema.index({ 'invitations.token': 1 });
teamSchema.index({ status: 1 });
teamSchema.index({ createdAt: -1 });

// Instance methods

// Add member to team
teamSchema.methods.addMember = function(userId, role = 'contributor', invitedBy = null) {
  const existingMember = this.members.find(member => 
    member.user.toString() === userId.toString()
  );
  
  if (existingMember) {
    throw new Error('User is already a member of this team');
  }
  
  this.members.push({
    user: userId,
    role,
    invitedBy,
    status: 'active'
  });
  
  this.statistics.totalMembers = this.memberCount;
  
  // Log activity
  this.logActivity(invitedBy, 'member_added', {
    newMember: userId,
    role
  });
};

// Remove member from team
teamSchema.methods.removeMember = function(userId, removedBy = null) {
  const memberIndex = this.members.findIndex(member => 
    member.user.toString() === userId.toString()
  );
  
  if (memberIndex === -1) {
    throw new Error('User is not a member of this team');
  }
  
  if (this.owner.toString() === userId.toString()) {
    throw new Error('Cannot remove team owner');
  }
  
  const removedMember = this.members[memberIndex];
  this.members.splice(memberIndex, 1);
  
  this.statistics.totalMembers = this.memberCount;
  
  // Log activity
  this.logActivity(removedBy, 'member_removed', {
    removedMember: userId,
    previousRole: removedMember.role
  });
};

// Update member role
teamSchema.methods.updateMemberRole = function(userId, newRole, updatedBy = null) {
  const member = this.members.find(member => 
    member.user.toString() === userId.toString()
  );
  
  if (!member) {
    throw new Error('User is not a member of this team');
  }
  
  if (this.owner.toString() === userId.toString()) {
    throw new Error('Cannot change owner role');
  }
  
  const previousRole = member.role;
  member.role = newRole;
  
  // Log activity
  this.logActivity(updatedBy, 'member_role_updated', {
    member: userId,
    previousRole,
    newRole
  });
};

// Check if user has permission
teamSchema.methods.hasPermission = function(userId, action, resource = null) {
  // Owner has all permissions
  if (this.owner.toString() === userId.toString()) {
    return true;
  }
  
  const member = this.members.find(member => 
    member.user.toString() === userId.toString() && member.status === 'active'
  );
  
  if (!member) {
    return false;
  }
  
  // Role-based permissions
  const rolePermissions = {
    admin: ['create', 'read', 'update', 'delete', 'manage', 'invite'],
    editor: ['create', 'read', 'update', 'delete'],
    contributor: ['create', 'read', 'update'],
    viewer: ['read']
  };
  
  const allowedActions = rolePermissions[member.role] || [];
  return allowedActions.includes(action);
};

// Get member by user ID
teamSchema.methods.getMember = function(userId) {
  return this.members.find(member => 
    member.user.toString() === userId.toString()
  );
};

// Create invitation
teamSchema.methods.createInvitation = function(email, role, invitedBy, message = null) {
  const crypto = require('crypto');
  const token = crypto.randomBytes(32).toString('hex');
  
  // Check for existing invitation
  const existingInvitation = this.invitations.find(inv => 
    inv.email === email && 
    inv.status === 'pending' && 
    inv.expiresAt > new Date()
  );
  
  if (existingInvitation) {
    throw new Error('Invitation already exists for this email');
  }
  
  const invitation = {
    email,
    role,
    invitedBy,
    token,
    message,
    status: 'pending'
  };
  
  this.invitations.push(invitation);
  
  // Log activity
  this.logActivity(invitedBy, 'invitation_sent', {
    email,
    role
  });
  
  return invitation;
};

// Accept invitation
teamSchema.methods.acceptInvitation = function(token, userId) {
  const invitation = this.invitations.find(inv => 
    inv.token === token && 
    inv.status === 'pending' && 
    inv.expiresAt > new Date()
  );
  
  if (!invitation) {
    throw new Error('Invalid or expired invitation');
  }
  
  // Add user as member
  this.addMember(userId, invitation.role, invitation.invitedBy);
  
  // Update invitation status
  invitation.status = 'accepted';
  
  return invitation;
};

// Decline invitation
teamSchema.methods.declineInvitation = function(token) {
  const invitation = this.invitations.find(inv => 
    inv.token === token && 
    inv.status === 'pending' && 
    inv.expiresAt > new Date()
  );
  
  if (!invitation) {
    throw new Error('Invalid or expired invitation');
  }
  
  invitation.status = 'declined';
  return invitation;
};

// Add blog to team
teamSchema.methods.addBlog = function(blogData, addedBy = null) {
  const existingBlog = this.blogs.find(blog => blog.blogId === blogData.blogId);
  
  if (existingBlog) {
    throw new Error('Blog is already added to this team');
  }
  
  this.blogs.push(blogData);
  
  // Log activity
  this.logActivity(addedBy, 'blog_added', {
    blogId: blogData.blogId,
    blogName: blogData.name
  });
};

// Remove blog from team
teamSchema.methods.removeBlog = function(blogId, removedBy = null) {
  const blogIndex = this.blogs.findIndex(blog => blog.blogId === blogId);
  
  if (blogIndex === -1) {
    throw new Error('Blog not found in team');
  }
  
  const removedBlog = this.blogs[blogIndex];
  this.blogs.splice(blogIndex, 1);
  
  // Log activity
  this.logActivity(removedBy, 'blog_removed', {
    blogId,
    blogName: removedBlog.name
  });
};

// Log activity
teamSchema.methods.logActivity = function(userId, action, details = {}, req = null) {
  const activity = {
    user: userId,
    action,
    details,
    timestamp: new Date()
  };
  
  if (req) {
    activity.ipAddress = req.ip;
    activity.userAgent = req.get('User-Agent');
  }
  
  this.activity.unshift(activity); // Add to beginning
  
  // Keep only last 1000 activities
  if (this.activity.length > 1000) {
    this.activity = this.activity.slice(0, 1000);
  }
  
  this.statistics.lastActivity = new Date();
};

// Clean expired invitations
teamSchema.methods.cleanExpiredInvitations = function() {
  const now = new Date();
  this.invitations.forEach(invitation => {
    if (invitation.status === 'pending' && invitation.expiresAt <= now) {
      invitation.status = 'expired';
    }
  });
};

// Get team statistics
teamSchema.methods.getStatistics = function() {
  return {
    totalMembers: this.memberCount,
    activeMembers: this.members.filter(m => m.status === 'active').length,
    pendingInvitations: this.pendingInvitations,
    totalBlogs: this.blogs.length,
    totalPosts: this.statistics.totalPosts,
    totalViews: this.statistics.totalViews,
    lastActivity: this.statistics.lastActivity,
    createdAt: this.createdAt
  };
};

// Static methods

// Find teams for user
teamSchema.statics.findTeamsForUser = function(userId) {
  return this.find({
    $or: [
      { owner: userId },
      { 'members.user': userId, 'members.status': 'active' }
    ],
    status: 'active'
  }).populate('owner', 'firstName lastName email avatar')
    .populate('members.user', 'firstName lastName email avatar');
};

// Find team by invitation token
teamSchema.statics.findByInvitationToken = function(token) {
  return this.findOne({
    'invitations.token': token,
    'invitations.status': 'pending',
    'invitations.expiresAt': { $gt: new Date() }
  });
};

// Pre-save middleware
teamSchema.pre('save', function(next) {
  // Clean expired invitations
  this.cleanExpiredInvitations();
  next();
});

// Pre-remove middleware to clean up references
teamSchema.pre('remove', function(next) {
  // Remove team references from users
  const User = mongoose.model('User');
  User.updateMany(
    { 'teams.teamId': this._id },
    { $pull: { teams: { teamId: this._id } } }
  ).exec();
  
  next();
});

module.exports = mongoose.model('Team', teamSchema);