const express = require('express');
const router = express.Router();
const rbacMiddleware = require('../middleware/rbac');
const archiver = require('archiver');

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

// Bulk update blog settings
router.put('/blogs/settings', rbacMiddleware('manage_blogs'), (req, res) => {
  const { blogIds, settings } = req.body;

  // Mock implementation
  console.log(`Bulk updating settings for blogs: ${blogIds}`);
  console.log('New settings:', settings);

  res.json({ success: true, message: 'Blog settings updated successfully.' });
});

// Bulk apply theme to blogs
router.put('/blogs/theme', rbacMiddleware('manage_blogs'), (req, res) => {
  const { blogIds, themeName } = req.body;

  // Mock implementation
  console.log(`Bulk applying theme "${themeName}" to blogs: ${blogIds}`);

  res.json({ success: true, message: 'Theme applied successfully.' });
});

// Bulk export blog content
router.post('/blogs/export', rbacMiddleware('manage_blogs'), (req, res) => {
  const { blogIds } = req.body;

  res.attachment('blogs-export.zip');
  const archive = archiver('zip', {
    zlib: { level: 9 } // Sets the compression level.
  });

  archive.on('error', function(err) {
    res.status(500).send({error: err.message});
  });

  //pipe response to client
  archive.pipe(res);

  for (const blogId of blogIds) {
    const blog = blogs.find(b => b.id === parseInt(blogId));
    if (blog) {
      archive.append(`This is a mock export for blog: ${blog.name}`, { name: `${blog.name}.txt` });
    }
  }

  archive.finalize();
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
