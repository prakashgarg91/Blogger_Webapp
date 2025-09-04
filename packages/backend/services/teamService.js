const Team = require('../models/Team');
const User = require('../models/User');
const Invitation = require('../models/Invitation');
const winston = require('winston');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Configure logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/team.log' }),
    new winston.transports.Console()
  ]
});

class TeamService {
  constructor() {
    this.setupEmailTransporter();
  }

  setupEmailTransporter() {
    this.emailTransporter = nodemailer.createTransporter({
      host: process.env.SMTP_HOST || 'localhost',
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  /**
   * Create a new team
   * @param {Object} teamData - Team creation data
   * @param {string} ownerId - Team owner ID
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Created team
   */
  async createTeam(teamData, ownerId, req = null) {
    try {
      const { name, description, avatar, settings = {} } = teamData;

      // Check if owner exists
      const owner = await User.findById(ownerId);
      if (!owner) {
        throw new Error('Team owner not found');
      }

      // Create team
      const team = new Team({
        name,
        description,
        avatar,
        owner: ownerId,
        settings: {
          isPrivate: settings.isPrivate || false,
          allowInvitations: settings.allowInvitations !== false,
          requireApproval: settings.requireApproval !== false,
          defaultRole: settings.defaultRole || 'contributor'
        }
      });

      await team.save();

      // Add team to owner's teams array
      owner.teams.push({
        teamId: team._id,
        role: 'owner',
        joinedAt: new Date()
      });
      await owner.save();

      // Log activity
      team.logActivity(ownerId, 'team_created', {
        teamName: name
      }, req);

      await team.save();

      logger.info('Team created successfully', {
        teamId: team._id,
        name: team.name,
        ownerId
      });

      return {
        success: true,
        message: 'Team created successfully',
        team: await this.populateTeam(team)
      };
    } catch (error) {
      logger.error('Team creation error:', error);
      throw error;
    }
  }

  /**
   * Get team by ID with member permissions check
   * @param {string} teamId - Team ID
   * @param {string} userId - User ID requesting access
   * @returns {Promise<Object>} Team data
   */
  async getTeam(teamId, userId) {
    try {
      const team = await this.populateTeam(await Team.findById(teamId));
      if (!team) {
        throw new Error('Team not found');
      }

      // Check if user has access to team
      if (!this.hasTeamAccess(team, userId)) {
        throw new Error('Access denied');
      }

      // Get user's role in team
      const userRole = this.getUserTeamRole(team, userId);

      return {
        success: true,
        team,
        userRole,
        permissions: this.getUserTeamPermissions(team, userId)
      };
    } catch (error) {
      logger.error('Get team error:', error);
      throw error;
    }
  }

  /**
   * Update team information
   * @param {string} teamId - Team ID
   * @param {Object} updateData - Update data
   * @param {string} userId - User ID performing update
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Updated team
   */
  async updateTeam(teamId, updateData, userId, req = null) {
    try {
      const team = await Team.findById(teamId);
      if (!team) {
        throw new Error('Team not found');
      }

      // Check permissions
      if (!team.hasPermission(userId, 'manage')) {
        throw new Error('Insufficient permissions');
      }

      const allowedUpdates = ['name', 'description', 'avatar', 'settings'];
      const updates = {};

      Object.keys(updateData).forEach(key => {
        if (allowedUpdates.includes(key)) {
          updates[key] = updateData[key];
        }
      });

      Object.assign(team, updates);
      await team.save();

      // Log activity
      team.logActivity(userId, 'team_updated', {
        updates: Object.keys(updates)
      }, req);

      await team.save();

      logger.info('Team updated successfully', {
        teamId: team._id,
        updatedBy: userId
      });

      return {
        success: true,
        message: 'Team updated successfully',
        team: await this.populateTeam(team)
      };
    } catch (error) {
      logger.error('Team update error:', error);
      throw error;
    }
  }

  /**
   * Delete team
   * @param {string} teamId - Team ID
   * @param {string} userId - User ID performing deletion
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Deletion result
   */
  async deleteTeam(teamId, userId, req = null) {
    try {
      const team = await Team.findById(teamId);
      if (!team) {
        throw new Error('Team not found');
      }

      // Only owner can delete team
      if (team.owner.toString() !== userId) {
        throw new Error('Only team owner can delete the team');
      }

      // Cancel all pending invitations
      await Invitation.bulkCancel(teamId, userId);

      // Remove team from all members' teams array
      await User.updateMany(
        { 'teams.teamId': teamId },
        { $pull: { teams: { teamId } } }
      );

      // Mark team as archived instead of hard delete
      team.status = 'archived';
      team.logActivity(userId, 'team_deleted', {}, req);
      await team.save();

      logger.info('Team deleted successfully', {
        teamId: team._id,
        deletedBy: userId
      });

      return {
        success: true,
        message: 'Team deleted successfully'
      };
    } catch (error) {
      logger.error('Team deletion error:', error);
      throw error;
    }
  }

  /**
   * Invite user to team
   * @param {string} teamId - Team ID
   * @param {Object} invitationData - Invitation data
   * @param {string} inviterId - User ID sending invitation
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Invitation result
   */
  async inviteUser(teamId, invitationData, inviterId, req = null) {
    try {
      const { email, role = 'contributor', message } = invitationData;

      const team = await Team.findById(teamId).populate('owner', 'firstName lastName email');
      if (!team) {
        throw new Error('Team not found');
      }

      // Check permissions
      if (!team.hasPermission(inviterId, 'invite')) {
        throw new Error('Insufficient permissions to send invitations');
      }

      const inviter = await User.findById(inviterId);
      if (!inviter) {
        throw new Error('Inviter not found');
      }

      // Check if user already exists and is a member
      const existingUser = await User.findOne({ email });
      if (existingUser && team.getMember(existingUser._id)) {
        throw new Error('User is already a member of this team');
      }

      // Check for existing pending invitation
      const existingInvitation = await Invitation.findOne({
        team: teamId,
        email,
        status: 'pending',
        expiresAt: { $gt: new Date() }
      });

      if (existingInvitation) {
        throw new Error('Invitation already exists for this email');
      }

      // Create invitation
      const invitation = await Invitation.createWithToken({
        team: teamId,
        email,
        role,
        invitedBy: inviterId,
        message,
        metadata: {
          ipAddress: req?.ip,
          userAgent: req?.get('User-Agent'),
          source: 'web'
        }
      });

      // Send invitation email
      await this.sendInvitationEmail(invitation, team, inviter);

      // Log activity
      team.logActivity(inviterId, 'invitation_sent', {
        email,
        role
      }, req);

      await team.save();

      logger.info('User invited to team', {
        teamId: team._id,
        email,
        invitedBy: inviterId
      });

      return {
        success: true,
        message: 'Invitation sent successfully',
        invitation: {
          id: invitation._id,
          email: invitation.email,
          role: invitation.role,
          expiresAt: invitation.expiresAt
        }
      };
    } catch (error) {
      logger.error('User invitation error:', error);
      throw error;
    }
  }

  /**
   * Accept team invitation
   * @param {string} token - Invitation token
   * @param {string} userId - User ID accepting invitation
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Acceptance result
   */
  async acceptInvitation(token, userId, req = null) {
    try {
      const invitation = await Invitation.findByToken(token);
      if (!invitation) {
        throw new Error('Invalid or expired invitation');
      }

      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Check if email matches
      if (user.email !== invitation.email) {
        throw new Error('Invitation email does not match user email');
      }

      const team = await Team.findById(invitation.team);
      if (!team) {
        throw new Error('Team not found');
      }

      // Check if user is already a member
      if (team.getMember(userId)) {
        throw new Error('User is already a member of this team');
      }

      // Accept invitation
      invitation.accept(userId);
      await invitation.save();

      // Add user to team
      team.addMember(userId, invitation.role, invitation.invitedBy);
      await team.save();

      // Add team to user's teams array
      user.teams.push({
        teamId: team._id,
        role: invitation.role,
        joinedAt: new Date()
      });
      await user.save();

      logger.info('Invitation accepted', {
        teamId: team._id,
        userId,
        role: invitation.role
      });

      return {
        success: true,
        message: 'Invitation accepted successfully',
        team: await this.populateTeam(team),
        role: invitation.role
      };
    } catch (error) {
      logger.error('Invitation acceptance error:', error);
      throw error;
    }
  }

  /**
   * Decline team invitation
   * @param {string} token - Invitation token
   * @returns {Promise<Object>} Decline result
   */
  async declineInvitation(token) {
    try {
      const invitation = await Invitation.findByToken(token);
      if (!invitation) {
        throw new Error('Invalid or expired invitation');
      }

      invitation.decline();
      await invitation.save();

      const team = await Team.findById(invitation.team);
      if (team) {
        team.logActivity(null, 'invitation_declined', {
          email: invitation.email
        });
        await team.save();
      }

      logger.info('Invitation declined', {
        teamId: invitation.team,
        email: invitation.email
      });

      return {
        success: true,
        message: 'Invitation declined'
      };
    } catch (error) {
      logger.error('Invitation decline error:', error);
      throw error;
    }
  }

  /**
   * Remove team member
   * @param {string} teamId - Team ID
   * @param {string} memberUserId - Member user ID to remove
   * @param {string} removerId - User ID performing removal
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Removal result
   */
  async removeMember(teamId, memberUserId, removerId, req = null) {
    try {
      const team = await Team.findById(teamId);
      if (!team) {
        throw new Error('Team not found');
      }

      // Check permissions
      if (!team.hasPermission(removerId, 'manage') && removerId !== memberUserId) {
        throw new Error('Insufficient permissions');
      }

      // Cannot remove owner
      if (team.owner.toString() === memberUserId) {
        throw new Error('Cannot remove team owner');
      }

      // Remove member from team
      team.removeMember(memberUserId, removerId);
      await team.save();

      // Remove team from user's teams array
      await User.findByIdAndUpdate(
        memberUserId,
        { $pull: { teams: { teamId } } }
      );

      logger.info('Member removed from team', {
        teamId: team._id,
        removedMember: memberUserId,
        removedBy: removerId
      });

      return {
        success: true,
        message: 'Member removed successfully'
      };
    } catch (error) {
      logger.error('Member removal error:', error);
      throw error;
    }
  }

  /**
   * Update member role
   * @param {string} teamId - Team ID
   * @param {string} memberUserId - Member user ID
   * @param {string} newRole - New role
   * @param {string} updaterId - User ID performing update
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Update result
   */
  async updateMemberRole(teamId, memberUserId, newRole, updaterId, req = null) {
    try {
      const team = await Team.findById(teamId);
      if (!team) {
        throw new Error('Team not found');
      }

      // Check permissions
      if (!team.hasPermission(updaterId, 'manage')) {
        throw new Error('Insufficient permissions');
      }

      // Update member role in team
      team.updateMemberRole(memberUserId, newRole, updaterId);
      await team.save();

      // Update role in user's teams array
      await User.findOneAndUpdate(
        { _id: memberUserId, 'teams.teamId': teamId },
        { $set: { 'teams.$.role': newRole } }
      );

      logger.info('Member role updated', {
        teamId: team._id,
        member: memberUserId,
        newRole,
        updatedBy: updaterId
      });

      return {
        success: true,
        message: 'Member role updated successfully'
      };
    } catch (error) {
      logger.error('Member role update error:', error);
      throw error;
    }
  }

  /**
   * Get teams for user
   * @param {string} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} User teams
   */
  async getUserTeams(userId, options = {}) {
    try {
      const { page = 1, limit = 10, status = 'active' } = options;
      const skip = (page - 1) * limit;

      const teams = await Team.find({
        $or: [
          { owner: userId },
          { 'members.user': userId, 'members.status': 'active' }
        ],
        status
      })
      .populate('owner', 'firstName lastName email avatar')
      .populate('members.user', 'firstName lastName email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

      const total = await Team.countDocuments({
        $or: [
          { owner: userId },
          { 'members.user': userId, 'members.status': 'active' }
        ],
        status
      });

      // Add user role for each team
      const teamsWithRoles = teams.map(team => {
        const teamObj = team.toObject();
        teamObj.userRole = this.getUserTeamRole(team, userId);
        teamObj.userPermissions = this.getUserTeamPermissions(team, userId);
        return teamObj;
      });

      return {
        success: true,
        teams: teamsWithRoles,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Get user teams error:', error);
      throw error;
    }
  }

  /**
   * Get team members with pagination
   * @param {string} teamId - Team ID
   * @param {string} userId - User ID requesting data
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Team members
   */
  async getTeamMembers(teamId, userId, options = {}) {
    try {
      const { page = 1, limit = 20, status = 'active' } = options;

      const team = await Team.findById(teamId)
        .populate('owner', 'firstName lastName email avatar status lastLogin')
        .populate('members.user', 'firstName lastName email avatar status lastLogin')
        .populate('members.invitedBy', 'firstName lastName');

      if (!team) {
        throw new Error('Team not found');
      }

      // Check access
      if (!this.hasTeamAccess(team, userId)) {
        throw new Error('Access denied');
      }

      // Build members list including owner
      const allMembers = [
        {
          user: team.owner,
          role: 'owner',
          joinedAt: team.createdAt,
          status: 'active',
          isOwner: true,
          permissions: ['create', 'read', 'update', 'delete', 'manage', 'invite']
        },
        ...team.members
          .filter(member => !status || member.status === status)
          .map(member => ({
            ...member.toObject(),
            isOwner: false,
            permissions: this.getRolePermissions(member.role)
          }))
      ];

      // Apply pagination
      const skip = (page - 1) * limit;
      const paginatedMembers = allMembers.slice(skip, skip + limit);

      return {
        success: true,
        members: paginatedMembers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: allMembers.length,
          pages: Math.ceil(allMembers.length / limit)
        },
        teamInfo: {
          id: team._id,
          name: team.name,
          memberCount: team.memberCount
        }
      };
    } catch (error) {
      logger.error('Get team members error:', error);
      throw error;
    }
  }

  /**
   * Get team invitations
   * @param {string} teamId - Team ID
   * @param {string} userId - User ID requesting data
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Team invitations
   */
  async getTeamInvitations(teamId, userId, options = {}) {
    try {
      const { status = 'pending' } = options;

      const team = await Team.findById(teamId);
      if (!team) {
        throw new Error('Team not found');
      }

      // Check permissions
      if (!team.hasPermission(userId, 'manage')) {
        throw new Error('Insufficient permissions');
      }

      const invitations = await Invitation.findByTeam(teamId, status);

      return {
        success: true,
        invitations,
        summary: {
          pending: invitations.filter(inv => inv.status === 'pending').length,
          accepted: invitations.filter(inv => inv.status === 'accepted').length,
          declined: invitations.filter(inv => inv.status === 'declined').length,
          expired: invitations.filter(inv => inv.status === 'expired').length
        }
      };
    } catch (error) {
      logger.error('Get team invitations error:', error);
      throw error;
    }
  }

  /**
   * Get team activity log
   * @param {string} teamId - Team ID
   * @param {string} userId - User ID requesting data
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Team activity
   */
  async getTeamActivity(teamId, userId, options = {}) {
    try {
      const { page = 1, limit = 50 } = options;

      const team = await Team.findById(teamId)
        .populate('activity.user', 'firstName lastName avatar');

      if (!team) {
        throw new Error('Team not found');
      }

      // Check access
      if (!this.hasTeamAccess(team, userId)) {
        throw new Error('Access denied');
      }

      // Apply pagination to activity
      const skip = (page - 1) * limit;
      const activities = team.activity.slice(skip, skip + limit);

      return {
        success: true,
        activities,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: team.activity.length,
          pages: Math.ceil(team.activity.length / limit)
        }
      };
    } catch (error) {
      logger.error('Get team activity error:', error);
      throw error;
    }
  }

  /**
   * Get team statistics
   * @param {string} teamId - Team ID
   * @param {string} userId - User ID requesting data
   * @returns {Promise<Object>} Team statistics
   */
  async getTeamStatistics(teamId, userId) {
    try {
      const team = await Team.findById(teamId);
      if (!team) {
        throw new Error('Team not found');
      }

      // Check access
      if (!this.hasTeamAccess(team, userId)) {
        throw new Error('Access denied');
      }

      const stats = team.getStatistics();

      // Get additional statistics
      const invitationStats = await Invitation.getStatistics(teamId);

      return {
        success: true,
        statistics: {
          ...stats,
          invitations: invitationStats[0] || { total: 0, statuses: [] }
        }
      };
    } catch (error) {
      logger.error('Get team statistics error:', error);
      throw error;
    }
  }

  // Helper methods

  /**
   * Check if user has access to team
   * @param {Object} team - Team object
   * @param {string} userId - User ID
   * @returns {boolean} Has access
   */
  hasTeamAccess(team, userId) {
    return team.owner.toString() === userId || 
           team.members.some(member => 
             member.user.toString() === userId && member.status === 'active'
           );
  }

  /**
   * Get user's role in team
   * @param {Object} team - Team object
   * @param {string} userId - User ID
   * @returns {string} User role
   */
  getUserTeamRole(team, userId) {
    if (team.owner.toString() === userId) {
      return 'owner';
    }

    const member = team.members.find(member => 
      member.user.toString() === userId && member.status === 'active'
    );

    return member ? member.role : null;
  }

  /**
   * Get user's permissions in team
   * @param {Object} team - Team object
   * @param {string} userId - User ID
   * @returns {Array} User permissions
   */
  getUserTeamPermissions(team, userId) {
    const role = this.getUserTeamRole(team, userId);
    return this.getRolePermissions(role);
  }

  /**
   * Get permissions for role
   * @param {string} role - Role name
   * @returns {Array} Permissions
   */
  getRolePermissions(role) {
    const rolePermissions = {
      owner: ['create', 'read', 'update', 'delete', 'manage', 'invite'],
      admin: ['create', 'read', 'update', 'delete', 'manage', 'invite'],
      editor: ['create', 'read', 'update', 'delete'],
      contributor: ['create', 'read', 'update'],
      viewer: ['read']
    };

    return rolePermissions[role] || [];
  }

  /**
   * Populate team with related data
   * @param {Object} team - Team object
   * @returns {Promise<Object>} Populated team
   */
  async populateTeam(team) {
    if (!team) return null;

    return await team.populate([
      { path: 'owner', select: 'firstName lastName email avatar' },
      { path: 'members.user', select: 'firstName lastName email avatar status lastLogin' },
      { path: 'members.invitedBy', select: 'firstName lastName' }
    ]);
  }

  /**
   * Send invitation email
   * @param {Object} invitation - Invitation object
   * @param {Object} team - Team object
   * @param {Object} inviter - Inviter user object
   * @returns {Promise<void>}
   */
  async sendInvitationEmail(invitation, team, inviter) {
    const acceptUrl = `${process.env.FRONTEND_URL}/invitations/accept/${invitation.token}`;
    const declineUrl = `${process.env.FRONTEND_URL}/invitations/decline/${invitation.token}`;

    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@blogger-manager.com',
      to: invitation.email,
      subject: `Invitation to join "${team.name}" team - Blogger Manager`,
      html: `
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
          <h2>You're invited to join a team!</h2>
          <p>Hello,</p>
          <p><strong>${inviter.firstName} ${inviter.lastName}</strong> has invited you to join the "<strong>${team.name}</strong>" team on Blogger Manager.</p>
          
          ${team.description ? `<p><em>"${team.description}"</em></p>` : ''}
          
          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 4px; margin: 20px 0;">
            <p><strong>Role:</strong> ${invitation.role.charAt(0).toUpperCase() + invitation.role.slice(1)}</p>
            ${invitation.message ? `<p><strong>Message:</strong> "${invitation.message}"</p>` : ''}
          </div>

          <div style="text-align: center; margin: 30px 0;">
            <a href="${acceptUrl}" 
               style="background-color: #28a745; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 4px; display: inline-block; margin-right: 10px;">
              Accept Invitation
            </a>
            <a href="${declineUrl}" 
               style="background-color: #6c757d; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 4px; display: inline-block;">
              Decline
            </a>
          </div>

          <p style="font-size: 14px; color: #666;">
            This invitation will expire on ${invitation.expiresAt.toLocaleDateString()} at ${invitation.expiresAt.toLocaleTimeString()}.
          </p>

          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            Blogger Manager - Professional Blog Management Platform
          </p>
        </div>
      `
    };

    await this.emailTransporter.sendMail(mailOptions);
  }

  /**
   * Send reminder email for pending invitation
   * @param {string} invitationId - Invitation ID
   * @param {string} userId - User ID sending reminder
   * @returns {Promise<Object>} Reminder result
   */
  async sendInvitationReminder(invitationId, userId) {
    try {
      const invitation = await Invitation.findById(invitationId)
        .populate('team', 'name description')
        .populate('invitedBy', 'firstName lastName email');

      if (!invitation) {
        throw new Error('Invitation not found');
      }

      const team = await Team.findById(invitation.team);
      if (!team || !team.hasPermission(userId, 'manage')) {
        throw new Error('Insufficient permissions');
      }

      if (!invitation.canSendReminder) {
        throw new Error('Cannot send reminder at this time');
      }

      // Send reminder
      invitation.sendReminder();
      await invitation.save();

      // Send email
      await this.sendInvitationEmail(invitation, team, invitation.invitedBy);

      logger.info('Invitation reminder sent', {
        invitationId,
        email: invitation.email,
        sentBy: userId
      });

      return {
        success: true,
        message: 'Reminder sent successfully'
      };
    } catch (error) {
      logger.error('Send invitation reminder error:', error);
      throw error;
    }
  }

  /**
   * Cancel invitation
   * @param {string} invitationId - Invitation ID
   * @param {string} userId - User ID cancelling invitation
   * @returns {Promise<Object>} Cancellation result
   */
  async cancelInvitation(invitationId, userId) {
    try {
      const invitation = await Invitation.findById(invitationId);
      if (!invitation) {
        throw new Error('Invitation not found');
      }

      const team = await Team.findById(invitation.team);
      if (!team || !team.hasPermission(userId, 'manage')) {
        throw new Error('Insufficient permissions');
      }

      invitation.cancel(userId);
      await invitation.save();

      logger.info('Invitation cancelled', {
        invitationId,
        email: invitation.email,
        cancelledBy: userId
      });

      return {
        success: true,
        message: 'Invitation cancelled successfully'
      };
    } catch (error) {
      logger.error('Cancel invitation error:', error);
      throw error;
    }
  }
}

module.exports = new TeamService();