const permissions = {
  admin: ['read', 'write', 'delete', 'rollback', 'manage_users', 'manage_blogs', 'manage_settings'],
  operator: ['read', 'write'],
  viewer: ['read'],
  guest: [],
};

const actionMap = {
  GET: 'read',
  POST: 'write',
  PUT: 'write',
  PATCH: 'write',
  DELETE: 'delete',
};

function rbacMiddleware(requiredAction) {
  return (req, res, next) => {
    const userRole = req.user?.role || 'guest';

    let action = requiredAction;
    if (!action) {
      action = actionMap[req.method];
    }

    if (!action) {
      // No specific action required and method is not in actionMap (e.g., OPTIONS)
      return next();
    }

    if (permissions[userRole]?.includes(action)) {
      next();
    } else {
      res.status(403).json({ error: `Insufficient permissions for ${action} operation` });
    }
  };
}

module.exports = rbacMiddleware;