const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');

// Rate limiting for auth endpoints
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs for auth endpoints
  message: 'Too many authentication attempts, please try again later'
});

const registerRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // limit registrations to 3 per hour per IP
  message: 'Too many registration attempts, please try again later'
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

// Register user
router.post('/register',
  registerRateLimit,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one lowercase, uppercase, and number'),
    body('firstName').trim().isLength({ min: 1, max: 50 }).withMessage('First name is required (1-50 characters)'),
    body('lastName').trim().isLength({ min: 1, max: 50 }).withMessage('Last name is required (1-50 characters)'),
    body('role').optional().isIn(['admin', 'editor', 'contributor', 'viewer']).withMessage('Invalid role')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await authService.register(req.body, req);
      res.status(201).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Login user
router.post('/login',
  authRateLimit,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password, req);
      
      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', result.tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });
      
      res.json(result);
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Refresh token
router.post('/refresh',
  async (req, res) => {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      
      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: 'Refresh token not provided'
        });
      }
      
      const result = await authService.refreshToken(refreshToken, req);
      res.json(result);
    } catch (error) {
      res.status(401).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Logout user
router.post('/logout',
  async (req, res) => {
    try {
      const refreshToken = req.cookies.refreshToken || req.body.refreshToken;
      const userId = req.user?.id;
      
      if (refreshToken || userId) {
        await authService.logout(refreshToken, userId);
      }
      
      // Clear refresh token cookie
      res.clearCookie('refreshToken');
      
      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Logout from all devices
router.post('/logout-all',
  requireAuth,
  async (req, res) => {
    try {
      await authService.logoutAll(req.user.id);
      
      // Clear refresh token cookie
      res.clearCookie('refreshToken');
      
      res.json({
        success: true,
        message: 'Logged out from all devices successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Verify email
router.get('/verify-email/:token',
  async (req, res) => {
    try {
      const { token } = req.params;
      const result = await authService.verifyEmail(token);
      res.json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Forgot password
router.post('/forgot-password',
  authRateLimit,
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { email } = req.body;
      const result = await authService.forgotPassword(email);
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Reset password
router.post('/reset-password/:token',
  authRateLimit,
  [
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain at least one lowercase, uppercase, and number')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { token } = req.params;
      const { password } = req.body;
      const result = await authService.resetPassword(token, password);
      res.json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Change password
router.put('/change-password',
  requireAuth,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('New password must contain at least one lowercase, uppercase, and number')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const result = await authService.changePassword(req.user.id, currentPassword, newPassword);
      res.json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Get user profile
router.get('/profile',
  requireAuth,
  async (req, res) => {
    try {
      const result = await authService.getProfile(req.user.id);
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Update user profile
router.put('/profile',
  requireAuth,
  [
    body('firstName').optional().trim().isLength({ min: 1, max: 50 }).withMessage('First name must be 1-50 characters'),
    body('lastName').optional().trim().isLength({ min: 1, max: 50 }).withMessage('Last name must be 1-50 characters'),
    body('profile.bio').optional().isLength({ max: 500 }).withMessage('Bio must not exceed 500 characters'),
    body('profile.website').optional().isURL().withMessage('Website must be a valid URL'),
    body('profile.location').optional().trim().isLength({ max: 100 }).withMessage('Location must not exceed 100 characters'),
    body('profile.timezone').optional().isLength({ max: 50 }).withMessage('Timezone must not exceed 50 characters'),
    body('profile.language').optional().isLength({ max: 10 }).withMessage('Language code must not exceed 10 characters')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const result = await authService.updateProfile(req.user.id, req.body);
      res.json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Delete account
router.delete('/account',
  requireAuth,
  authRateLimit,
  [
    body('password').notEmpty().withMessage('Password confirmation is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      const { password } = req.body;
      const result = await authService.deleteAccount(req.user.id, password);
      
      // Clear refresh token cookie
      res.clearCookie('refreshToken');
      
      res.json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// OAuth Google login
router.post('/oauth/google',
  [
    body('token').notEmpty().withMessage('Google token is required')
  ],
  handleValidationErrors,
  async (req, res) => {
    try {
      // In a real implementation, verify the Google token here
      const { token } = req.body;
      
      // Mock Google user data - replace with actual Google token verification
      const googleUserData = {
        id: 'google_user_id',
        email: 'user@example.com',
        name: 'John Doe',
        picture: 'https://example.com/avatar.jpg'
      };
      
      const result = await authService.oauthLogin(googleUserData, 'google', req);
      
      // Set refresh token as httpOnly cookie
      res.cookie('refreshToken', result.tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });
      
      res.json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Check authentication status
router.get('/status',
  requireAuth,
  async (req, res) => {
    try {
      const result = await authService.getProfile(req.user.id);
      res.json({
        success: true,
        authenticated: true,
        user: result.user
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
);

// Authentication middleware
function requireAuth(req, res, next) {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  try {
    // Check if token is blacklisted
    if (authService.isTokenBlacklisted(token)) {
      return res.status(401).json({
        success: false,
        message: 'Token has been revoked'
      });
    }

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
}

// Export middleware for use in other routes
router.requireAuth = requireAuth;

module.exports = router;