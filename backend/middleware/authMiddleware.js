import jwt from 'jsonwebtoken';

export const authenticate = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    // In a real implementation, verify JWT token
    // For now, we'll use a simple check
    if (token === 'admin-token' || process.env.NODE_ENV === 'development') {
      req.user = {
        id: 'admin',
        email: 'admin@example.com',
        role: 'admin'
      };
      next();
    } else {
      return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
  } catch (error) {
    res.status(400).json({ success: false, message: 'Invalid token.' });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ success: false, message: 'Admin access required.' });
  }
};