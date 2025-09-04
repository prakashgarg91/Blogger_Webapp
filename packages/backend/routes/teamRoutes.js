const express = require('express');
const router = express.Router();
const teamService = require('../services/teamService');
const { body, param, query, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

// Rate limiting for team endpoints
const teamRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many team requests, please try again later'
});

const inviteRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // limit invitations to 20 per hour
  message: 'Too many invitation requests, please try again later'
});

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array()
    });
  }
  next();
};

// Authentication middleware
const requireAuth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET || 'your-access-secret');
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token'
    });
  }
};

// Create team
router.post('/',
  teamRateLimit,
  requireAuth,
  [
    body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Team name is required (1-100 characters)'),
    body('description').optional().isLength({ max: 500 }).withMessage('Description must not exceed 500 characters'),
    body('settings.isPrivate').optional().isBoolean().withMessage('isPrivate must be boolean'),
    body('settings.allowInvitations').optional().isBoolean().withMessage('allowInvitations must be boolean'),
    body('settings.requireApproval').optional().isBoolean().withMessage('requireApproval must be boolean'),
    body('settings.defaultRole').optional().isIn(['editor', 'contributor', 'viewer']).withMessage('Invalid default role')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.createTeam(req.body, req.user.userId, req);
      res.status(201).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Get user's teams
router.get('/my-teams',
  requireAuth,
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1-50'),
    query('status').optional().isIn(['active', 'inactive', 'archived']).withMessage('Invalid status')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.getUserTeams(req.user.userId, req.query);
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Get team by ID
router.get('/:teamId',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.getTeam(req.params.teamId, req.user.userId);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Access denied' ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Update team
router.put('/:teamId',
  teamRateLimit,
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Team name must be 1-100 characters'),
    body('description').optional().isLength({ max: 500 }).withMessage('Description must not exceed 500 characters'),
    body('settings.isPrivate').optional().isBoolean().withMessage('isPrivate must be boolean'),
    body('settings.allowInvitations').optional().isBoolean().withMessage('allowInvitations must be boolean'),
    body('settings.requireApproval').optional().isBoolean().withMessage('requireApproval must be boolean'),
    body('settings.defaultRole').optional().isIn(['editor', 'contributor', 'viewer']).withMessage('Invalid default role')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.updateTeam(req.params.teamId, req.body, req.user.userId, req);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Insufficient permissions' ? 403 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Delete team
router.delete('/:teamId',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.deleteTeam(req.params.teamId, req.user.userId, req);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Only team owner can delete the team' ? 403 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Get team members
router.get('/:teamId/members',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),
    query('status').optional().isIn(['active', 'inactive', 'pending']).withMessage('Invalid status')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.getTeamMembers(req.params.teamId, req.user.userId, req.query);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Access denied' ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Invite user to team
router.post('/:teamId/invite',
  inviteRateLimit,
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('role').isIn(['admin', 'editor', 'contributor', 'viewer']).withMessage('Invalid role'),
    body('message').optional().isLength({ max: 500 }).withMessage('Message must not exceed 500 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.inviteUser(req.params.teamId, req.body, req.user.userId, req);
      res.status(201).json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Insufficient permissions to send invitations' ? 403 : 
                        error.message.includes('already') ? 409 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Accept invitation
router.post('/invitations/:token/accept',
  requireAuth,
  [
    param('token').isLength({ min: 32, max: 128 }).withMessage('Invalid invitation token')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.acceptInvitation(req.params.token, req.user.userId, req);
      res.json(result);
    } catch (error) {
      const statusCode = error.message.includes('Invalid or expired') ? 404 : 
                        error.message.includes('already') ? 409 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Decline invitation
router.post('/invitations/:token/decline',
  [
    param('token').isLength({ min: 32, max: 128 }).withMessage('Invalid invitation token')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.declineInvitation(req.params.token);
      res.json(result);
    } catch (error) {
      const statusCode = error.message.includes('Invalid or expired') ? 404 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Remove team member
router.delete('/:teamId/members/:userId',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    param('userId').isMongoId().withMessage('Invalid user ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.removeMember(
        req.params.teamId, 
        req.params.userId, 
        req.user.userId, 
        req
      );
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Insufficient permissions' || 
                        error.message === 'Cannot remove team owner' ? 403 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Update member role
router.put('/:teamId/members/:userId/role',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    param('userId').isMongoId().withMessage('Invalid user ID'),
    body('role').isIn(['admin', 'editor', 'contributor', 'viewer']).withMessage('Invalid role')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.updateMemberRole(
        req.params.teamId, 
        req.params.userId, 
        req.body.role, 
        req.user.userId, 
        req
      );
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Insufficient permissions' ? 403 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Get team invitations
router.get('/:teamId/invitations',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    query('status').optional().isIn(['pending', 'accepted', 'declined', 'expired', 'cancelled'])
      .withMessage('Invalid status')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.getTeamInvitations(req.params.teamId, req.user.userId, req.query);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Insufficient permissions' ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Cancel invitation
router.delete('/:teamId/invitations/:invitationId',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    param('invitationId').isMongoId().withMessage('Invalid invitation ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.cancelInvitation(req.params.invitationId, req.user.userId);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Invitation not found' ? 404 : 
                        error.message === 'Insufficient permissions' ? 403 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Send invitation reminder
router.post('/:teamId/invitations/:invitationId/remind',
  inviteRateLimit,
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    param('invitationId').isMongoId().withMessage('Invalid invitation ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.sendInvitationReminder(req.params.invitationId, req.user.userId);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Invitation not found' ? 404 : 
                        error.message === 'Insufficient permissions' ? 403 : 
                        error.message === 'Cannot send reminder at this time' ? 429 : 400;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Get team activity log
router.get('/:teamId/activity',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.getTeamActivity(req.params.teamId, req.user.userId, req.query);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Access denied' ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Get team statistics
router.get('/:teamId/statistics',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await teamService.getTeamStatistics(req.params.teamId, req.user.userId);
      res.json(result);
    } catch (error) {
      const statusCode = error.message === 'Team not found' ? 404 : 
                        error.message === 'Access denied' ? 403 : 500;
      res.status(statusCode).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Bulk operations

// Bulk invite users
router.post('/:teamId/invite/bulk',
  inviteRateLimit,
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    body('invitations').isArray({ min: 1, max: 10 }).withMessage('Invitations must be an array with 1-10 items'),
    body('invitations.*.email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('invitations.*.role').isIn(['admin', 'editor', 'contributor', 'viewer']).withMessage('Invalid role'),
    body('invitations.*.message').optional().isLength({ max: 500 }).withMessage('Message must not exceed 500 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { teamId } = req.params;
      const { invitations } = req.body;
      
      const results = [];
      
      for (const invitationData of invitations) {
        try {
          const result = await teamService.inviteUser(teamId, invitationData, req.user.userId, req);
          results.push({
            email: invitationData.email,
            success: true,
            invitation: result.invitation
          });
        } catch (error) {
          results.push({
            email: invitationData.email,
            success: false,
            error: error.message
          });
        }
      }
      
      const successCount = results.filter(r => r.success).length;
      const failureCount = results.length - successCount;
      
      res.status(successCount > 0 ? 201 : 400).json({
        success: successCount > 0,
        message: `${successCount} invitations sent successfully, ${failureCount} failed`,
        results,
        summary: {
          total: results.length,
          success: successCount,
          failures: failureCount
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Bulk remove members
router.delete('/:teamId/members/bulk',
  requireAuth,
  [
    param('teamId').isMongoId().withMessage('Invalid team ID'),
    body('userIds').isArray({ min: 1, max: 20 }).withMessage('User IDs must be an array with 1-20 items'),
    body('userIds.*').isMongoId().withMessage('Invalid user ID')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { teamId } = req.params;
      const { userIds } = req.body;
      
      const results = [];
      
      for (const userId of userIds) {
        try {
          await teamService.removeMember(teamId, userId, req.user.userId, req);
          results.push({
            userId,
            success: true
          });
        } catch (error) {
          results.push({
            userId,
            success: false,
            error: error.message
          });
        }
      }
      
      const successCount = results.filter(r => r.success).length;
      const failureCount = results.length - successCount;
      
      res.json({
        success: successCount > 0,
        message: `${successCount} members removed successfully, ${failureCount} failed`,
        results,
        summary: {
          total: results.length,
          success: successCount,
          failures: failureCount
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

module.exports = router;