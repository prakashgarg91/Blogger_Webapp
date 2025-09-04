const User = require('../models/User');
const Team = require('../models/Team');
const Invitation = require('../models/Invitation');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const winston = require('winston');
const nodemailer = require('nodemailer');

// Configure logging
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/auth.log' }),
    new winston.transports.Console()
  ]
});

class AuthService {
  constructor() {
    this.setupEmailTransporter();
    this.tokenBlacklist = new Set(); // In production, use Redis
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
   * Register a new user
   * @param {Object} userData - User registration data
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Registration result
   */
  async register(userData, req = null) {
    try {
      const { email, password, firstName, lastName, role = 'viewer' } = userData;

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        throw new Error('User already exists with this email');
      }

      // Create verification token
      const emailVerificationToken = crypto.randomBytes(32).toString('hex');
      const emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

      // Create user
      const user = new User({
        email,
        password,
        firstName,
        lastName,
        role,
        emailVerificationToken,
        emailVerificationExpires,
        status: 'pending'
      });

      await user.save();

      // Send verification email
      await this.sendVerificationEmail(user);

      logger.info('User registered successfully', {
        userId: user._id,
        email: user.email,
        ipAddress: req?.ip
      });

      return {
        success: true,
        message: 'User registered successfully. Please check your email for verification.',
        userId: user._id,
        requiresVerification: true
      };
    } catch (error) {
      logger.error('Registration error:', error);
      throw error;
    }
  }

  /**
   * Login user with email and password
   * @param {string} email - User email
   * @param {string} password - User password
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} Login result with tokens
   */
  async login(email, password, req = null) {
    try {
      // Find user and validate credentials
      const user = await User.findByCredentials(email, password);

      if (!user.emailVerified) {
        throw new Error('Please verify your email before logging in');
      }

      if (user.status !== 'active') {
        throw new Error('Account is not active. Please contact support.');
      }

      // Generate tokens
      const accessToken = user.generateAccessToken();
      const refreshToken = user.generateRefreshToken();

      // Store refresh token
      const deviceInfo = req?.get('User-Agent') || 'Unknown Device';
      const ipAddress = req?.ip || 'Unknown IP';
      user.addRefreshToken(refreshToken, deviceInfo, ipAddress);

      await user.save();

      logger.info('User logged in successfully', {
        userId: user._id,
        email: user.email,
        ipAddress
      });

      return {
        success: true,
        message: 'Login successful',
        user: this.sanitizeUser(user),
        tokens: {
          accessToken,
          refreshToken,
          accessTokenExpires: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
          refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        }
      };
    } catch (error) {
      logger.error('Login error:', { email, error: error.message });
      throw error;
    }
  }

  /**
   * Refresh access token using refresh token
   * @param {string} refreshToken - Refresh token
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} New access token
   */
  async refreshToken(refreshToken, req = null) {
    try {
      if (this.tokenBlacklist.has(refreshToken)) {
        throw new Error('Token has been revoked');
      }

      // Verify refresh token
      const decoded = jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET || 'your-refresh-secret'
      );

      // Find user and validate token
      const user = await User.findById(decoded.userId);
      if (!user || user.status !== 'active') {
        throw new Error('Invalid token');
      }

      // Check if refresh token exists in user's tokens
      const tokenRecord = user.refreshTokens.find(rt => rt.token === refreshToken);
      if (!tokenRecord || tokenRecord.expiresAt < new Date()) {
        throw new Error('Invalid or expired refresh token');
      }

      // Generate new access token
      const accessToken = user.generateAccessToken();

      logger.info('Token refreshed successfully', {
        userId: user._id,
        ipAddress: req?.ip
      });

      return {
        success: true,
        user: this.sanitizeUser(user),
        tokens: {
          accessToken,
          accessTokenExpires: new Date(Date.now() + 15 * 60 * 1000)
        }
      };
    } catch (error) {
      logger.error('Token refresh error:', error);
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Logout user and invalidate tokens
   * @param {string} refreshToken - Refresh token to invalidate
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Logout result
   */
  async logout(refreshToken, userId) {
    try {
      // Add refresh token to blacklist
      if (refreshToken) {
        this.tokenBlacklist.add(refreshToken);
      }

      // Remove refresh token from user
      const user = await User.findById(userId);
      if (user) {
        user.removeRefreshToken(refreshToken);
        await user.save();
      }

      logger.info('User logged out successfully', { userId });

      return {
        success: true,
        message: 'Logged out successfully'
      };
    } catch (error) {
      logger.error('Logout error:', error);
      throw error;
    }
  }

  /**
   * Logout from all devices
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Logout result
   */
  async logoutAll(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Add all refresh tokens to blacklist
      user.refreshTokens.forEach(tokenRecord => {
        this.tokenBlacklist.add(tokenRecord.token);
      });

      // Clear all refresh tokens
      user.refreshTokens = [];
      await user.save();

      logger.info('User logged out from all devices', { userId });

      return {
        success: true,
        message: 'Logged out from all devices successfully'
      };
    } catch (error) {
      logger.error('Logout all error:', error);
      throw error;
    }
  }

  /**
   * Verify email address
   * @param {string} token - Email verification token
   * @returns {Promise<Object>} Verification result
   */
  async verifyEmail(token) {
    try {
      const user = await User.findOne({
        emailVerificationToken: token,
        emailVerificationExpires: { $gt: Date.now() }
      });

      if (!user) {
        throw new Error('Invalid or expired verification token');
      }

      user.emailVerified = true;
      user.status = 'active';
      user.emailVerificationToken = undefined;
      user.emailVerificationExpires = undefined;

      await user.save();

      logger.info('Email verified successfully', { userId: user._id });

      return {
        success: true,
        message: 'Email verified successfully',
        user: this.sanitizeUser(user)
      };
    } catch (error) {
      logger.error('Email verification error:', error);
      throw error;
    }
  }

  /**
   * Send password reset email
   * @param {string} email - User email
   * @returns {Promise<Object>} Reset request result
   */
  async forgotPassword(email) {
    try {
      const user = await User.findOne({ email, status: 'active' });
      if (!user) {
        // Don't reveal if email exists
        return {
          success: true,
          message: 'If the email exists, you will receive password reset instructions'
        };
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      user.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

      await user.save();

      // Send reset email
      await this.sendPasswordResetEmail(user, resetToken);

      logger.info('Password reset requested', { userId: user._id });

      return {
        success: true,
        message: 'If the email exists, you will receive password reset instructions'
      };
    } catch (error) {
      logger.error('Forgot password error:', error);
      throw error;
    }
  }

  /**
   * Reset password using reset token
   * @param {string} token - Password reset token
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Reset result
   */
  async resetPassword(token, newPassword) {
    try {
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      const user = await User.findOne({
        passwordResetToken: hashedToken,
        passwordResetExpires: { $gt: Date.now() }
      });

      if (!user) {
        throw new Error('Invalid or expired reset token');
      }

      user.password = newPassword;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      
      // Clear all refresh tokens for security
      user.refreshTokens = [];

      await user.save();

      logger.info('Password reset successfully', { userId: user._id });

      return {
        success: true,
        message: 'Password reset successfully'
      };
    } catch (error) {
      logger.error('Password reset error:', error);
      throw error;
    }
  }

  /**
   * Change password for authenticated user
   * @param {string} userId - User ID
   * @param {string} currentPassword - Current password
   * @param {string} newPassword - New password
   * @returns {Promise<Object>} Change result
   */
  async changePassword(userId, currentPassword, newPassword) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        throw new Error('Current password is incorrect');
      }

      user.password = newPassword;
      await user.save();

      logger.info('Password changed successfully', { userId });

      return {
        success: true,
        message: 'Password changed successfully'
      };
    } catch (error) {
      logger.error('Password change error:', error);
      throw error;
    }
  }

  /**
   * OAuth login/registration
   * @param {Object} oauthData - OAuth provider data
   * @param {string} provider - OAuth provider (google, etc.)
   * @param {Object} req - Express request object
   * @returns {Promise<Object>} OAuth result
   */
  async oauthLogin(oauthData, provider, req = null) {
    try {
      const { id, email, name, picture } = oauthData;
      
      let user = await User.findOne({ email });

      if (user) {
        // Update OAuth info for existing user
        user.oauth[provider] = { id, email };
        if (!user.avatar && picture) {
          user.avatar = picture;
        }
        user.lastLogin = new Date();
      } else {
        // Create new user
        const [firstName, ...lastNameParts] = name.split(' ');
        const lastName = lastNameParts.join(' ') || '';

        user = new User({
          email,
          firstName,
          lastName,
          avatar: picture,
          oauth: {
            [provider]: { id, email }
          },
          emailVerified: true, // OAuth emails are pre-verified
          status: 'active'
        });
      }

      await user.save();

      // Generate tokens
      const accessToken = user.generateAccessToken();
      const refreshToken = user.generateRefreshToken();

      // Store refresh token
      const deviceInfo = req?.get('User-Agent') || 'Unknown Device';
      const ipAddress = req?.ip || 'Unknown IP';
      user.addRefreshToken(refreshToken, deviceInfo, ipAddress);

      await user.save();

      logger.info('OAuth login successful', {
        userId: user._id,
        provider,
        ipAddress
      });

      return {
        success: true,
        message: 'OAuth login successful',
        user: this.sanitizeUser(user),
        tokens: {
          accessToken,
          refreshToken,
          accessTokenExpires: new Date(Date.now() + 15 * 60 * 1000),
          refreshTokenExpires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        }
      };
    } catch (error) {
      logger.error('OAuth login error:', error);
      throw error;
    }
  }

  /**
   * Get user profile
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User profile
   */
  async getProfile(userId) {
    try {
      const user = await User.findById(userId)
        .populate('teams.teamId', 'name description avatar')
        .select('-password -refreshTokens');

      if (!user) {
        throw new Error('User not found');
      }

      return {
        success: true,
        user: this.sanitizeUser(user)
      };
    } catch (error) {
      logger.error('Get profile error:', error);
      throw error;
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} updateData - Profile update data
   * @returns {Promise<Object>} Update result
   */
  async updateProfile(userId, updateData) {
    try {
      const allowedUpdates = [
        'firstName', 'lastName', 'avatar', 'profile.bio', 
        'profile.website', 'profile.location', 'profile.timezone',
        'profile.language', 'profile.preferences'
      ];

      const updates = {};
      Object.keys(updateData).forEach(key => {
        if (allowedUpdates.includes(key)) {
          updates[key] = updateData[key];
        }
      });

      const user = await User.findByIdAndUpdate(
        userId,
        { $set: updates },
        { new: true, runValidators: true }
      ).select('-password -refreshTokens');

      if (!user) {
        throw new Error('User not found');
      }

      logger.info('Profile updated successfully', { userId });

      return {
        success: true,
        message: 'Profile updated successfully',
        user: this.sanitizeUser(user)
      };
    } catch (error) {
      logger.error('Profile update error:', error);
      throw error;
    }
  }

  /**
   * Delete user account
   * @param {string} userId - User ID
   * @param {string} password - User password for confirmation
   * @returns {Promise<Object>} Deletion result
   */
  async deleteAccount(userId, password) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify password
      if (user.password) {
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
          throw new Error('Password confirmation failed');
        }
      }

      // Remove user from all teams
      await Team.updateMany(
        { 'members.user': userId },
        { $pull: { members: { user: userId } } }
      );

      // Cancel pending invitations sent by user
      await Invitation.updateMany(
        { invitedBy: userId, status: 'pending' },
        { 
          $set: { 
            status: 'cancelled',
            cancelledAt: new Date(),
            cancelledBy: userId
          }
        }
      );

      // Mark user as deleted (soft delete)
      user.status = 'inactive';
      user.email = `deleted_${Date.now()}_${user.email}`;
      user.refreshTokens = [];
      
      await user.save();

      logger.info('Account deleted successfully', { userId });

      return {
        success: true,
        message: 'Account deleted successfully'
      };
    } catch (error) {
      logger.error('Account deletion error:', error);
      throw error;
    }
  }

  /**
   * Check if token is blacklisted
   * @param {string} token - Token to check
   * @returns {boolean} True if blacklisted
   */
  isTokenBlacklisted(token) {
    return this.tokenBlacklist.has(token);
  }

  /**
   * Send email verification
   * @param {Object} user - User object
   * @returns {Promise<void>}
   */
  async sendVerificationEmail(user) {
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${user.emailVerificationToken}`;
    
    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@blogger-manager.com',
      to: user.email,
      subject: 'Verify Your Email - Blogger Manager',
      html: `
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
          <h2>Welcome to Blogger Manager!</h2>
          <p>Hello ${user.firstName},</p>
          <p>Thank you for registering with Blogger Manager. Please click the button below to verify your email address:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 4px; display: inline-block;">
              Verify Email
            </a>
          </div>
          <p>Or copy and paste this link in your browser:</p>
          <p style="word-break: break-all;">${verificationUrl}</p>
          <p>This link will expire in 24 hours.</p>
          <p>If you didn't create an account, you can safely ignore this email.</p>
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
   * Send password reset email
   * @param {Object} user - User object
   * @param {string} resetToken - Password reset token
   * @returns {Promise<void>}
   */
  async sendPasswordResetEmail(user, resetToken) {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
    
    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@blogger-manager.com',
      to: user.email,
      subject: 'Password Reset - Blogger Manager',
      html: `
        <div style="max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif;">
          <h2>Password Reset Request</h2>
          <p>Hello ${user.firstName},</p>
          <p>You requested a password reset for your Blogger Manager account. Click the button below to reset your password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #dc3545; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 4px; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p>Or copy and paste this link in your browser:</p>
          <p style="word-break: break-all;">${resetUrl}</p>
          <p><strong>This link will expire in 10 minutes.</strong></p>
          <p>If you didn't request this password reset, you can safely ignore this email. Your password will not be changed.</p>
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
   * Sanitize user object for response
   * @param {Object} user - User object
   * @returns {Object} Sanitized user object
   */
  sanitizeUser(user) {
    const userObj = user.toObject ? user.toObject() : user;
    delete userObj.password;
    delete userObj.refreshTokens;
    delete userObj.emailVerificationToken;
    delete userObj.emailVerificationExpires;
    delete userObj.passwordResetToken;
    delete userObj.passwordResetExpires;
    return userObj;
  }

  /**
   * Clean up expired tokens and data
   * @returns {Promise<void>}
   */
  async cleanupExpiredData() {
    try {
      // Clean expired refresh tokens
      await User.updateMany(
        {},
        {
          $pull: {
            refreshTokens: {
              expiresAt: { $lte: new Date() }
            }
          }
        }
      );

      // Clean expired email verification tokens
      await User.updateMany(
        {
          emailVerificationExpires: { $lte: new Date() }
        },
        {
          $unset: {
            emailVerificationToken: "",
            emailVerificationExpires: ""
          }
        }
      );

      // Clean expired password reset tokens
      await User.updateMany(
        {
          passwordResetExpires: { $lte: new Date() }
        },
        {
          $unset: {
            passwordResetToken: "",
            passwordResetExpires: ""
          }
        }
      );

      logger.info('Expired data cleaned up successfully');
    } catch (error) {
      logger.error('Cleanup error:', error);
    }
  }
}

module.exports = new AuthService();