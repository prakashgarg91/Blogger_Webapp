const express = require('express');
const router = express.Router();
const rbacMiddleware = require('../middleware/rbac');

// Mock data for now
const users = [
  { id: 1, name: 'Admin User', email: 'admin@example.com', role: 'admin' },
  { id: 2, name: 'Operator User', email: 'operator@example.com', role: 'operator' },
  { id: 3, name: 'Viewer User', email: 'viewer@example.com', role: 'viewer' },
];

const blogs = [
  { id: 1, name: 'Tech Insights Blog', owner: 'Admin User', posts: 15 },
  { id: 2, name: 'Travel Adventures', owner: 'Operator User', posts: 8 },
];

const appSettings = {
  defaultAiModel: 'gemini',
  globalApiKeys: {
    gemini: 'global-gemini-key',
  },
  maintenanceMode: false,
};

// User Management
router.get('/users', rbacMiddleware('manage_users'), (req, res) => {
  res.json(users);
});

router.put('/users/:id/role', rbacMiddleware('manage_users'), (req, res) => {
  const { role } = req.body;
  const user = users.find(u => u.id === parseInt(req.params.id));
  if (user) {
    user.role = role;
    res.json(user);
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

router.delete('/users/:id', rbacMiddleware('manage_users'), (req, res) => {
  const index = users.findIndex(u => u.id === parseInt(req.params.id));
  if (index > -1) {
    users.splice(index, 1);
    res.status(204).send();
  } else {
    res.status(404).json({ error: 'User not found' });
  }
});

// Blog Management
router.get('/blogs', rbacMiddleware('manage_blogs'), (req, res) => {
  res.json(blogs);
});

router.delete('/blogs/:id', rbacMiddleware('manage_blogs'), (req, res) => {
  const index = blogs.findIndex(b => b.id === parseInt(req.params.id));
  if (index > -1) {
    blogs.splice(index, 1);
    res.status(204).send();
  } else {
    res.status(404).json({ error: 'Blog not found' });
  }
});

// App Settings Management
router.get('/settings', rbacMiddleware('manage_settings'), (req, res) => {
  res.json(appSettings);
});

router.put('/settings', rbacMiddleware('manage_settings'), (req, res) => {
  Object.assign(appSettings, req.body);
  res.json(appSettings);
});

module.exports = router;
