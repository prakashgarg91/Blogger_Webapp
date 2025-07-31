function configAccessControl(req, res, next) {
  // Assuming user object is attached to request by auth middleware
  const userRole = req.user?.role || 'guest';

  // Define permissions matrix
  const permissions = {
    admin: ['read', 'write', 'delete', 'rollback'],
    operator: ['read', 'write'],
    viewer: ['read']
  };

  // Map HTTP methods to actions
  const actionMap = {
    GET: 'read',
    POST: 'write',
    DELETE: 'delete'
  };

  const action = actionMap[req.method];
  if (!action) return next(); // No restriction for non-standard methods

  // Check if user has required permission
  if (permissions[userRole]?.includes(action)) {
    next();
  } else {
    res.status(403).json({ error: `Insufficient permissions for ${action} operation` });
  }
}

module.exports = configAccessControl;