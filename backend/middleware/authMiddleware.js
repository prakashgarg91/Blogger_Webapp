const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    // Development mode bypass
    if (process.env.NODE_ENV === 'development' && (token === 'admin-token' || token === 'dev-token')) {
      req.user = {
        id: 'admin',
        email: 'admin@example.com',
        role: 'admin',
        accessToken: token
      };
      return next();
    }

    // JWT token verification for production
    if (process.env.JWT_SECRET) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = {
          id: decoded.id || decoded.sub,
          email: decoded.email,
          role: decoded.role || 'user',
          accessToken: decoded.accessToken || token
        };
        return next();
      } catch (jwtError) {
        // If JWT verification fails, try Google OAuth token validation
        return validateGoogleToken(token, req, res, next);
      }
    }

    // Fallback to Google OAuth token validation
    return validateGoogleToken(token, req, res, next);
  } catch (error) {
    res.status(400).json({ success: false, message: 'Invalid token.' });
  }
};

const validateGoogleToken = async (token, req, res, next) => {
  try {
    // For OAuth tokens, we'll validate them by making a test call to Google
    const response = await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (response.ok) {
      const userInfo = await response.json();
      req.user = {
        id: userInfo.id,
        email: userInfo.email,
        role: 'user',
        accessToken: token,
        name: userInfo.name,
        picture: userInfo.picture
      };
      next();
    } else {
      return res.status(401).json({ success: false, message: 'Invalid Google OAuth token.' });
    }
  } catch (error) {
    console.error('Token validation error:', error);
    return res.status(401).json({ success: false, message: 'Token validation failed.' });
  }
};

const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: 'Admin access required.' });
  }
};

module.exports = {
  authenticate,
  requireAdmin
};