const express = require('express');
const router = express.Router();
const rbacMiddleware = require('../middleware/rbac');

// Mock data for now
const scheduledPosts = [
  { id: 1, title: 'The Future of AI', start: '2025-09-01T10:00:00', end: '2025-09-01T11:00:00', allDay: false },
  { id: 2, title: 'React Best Practices', start: '2025-09-05', end: '2025-09-05', allDay: true },
  { id: 3, title: 'The Wonders of Machine Learning', start: '2025-09-10T14:30:00', end: '2025-09-10T15:30:00', allDay: false },
];

// Get all scheduled posts for the calendar
router.get('/posts', rbacMiddleware('read'), (req, res) => {
  res.json(scheduledPosts);
});

// Update a post's publish date
router.put('/posts/:postId', rbacMiddleware('write'), (req, res) => {
  const { postId } = req.params;
  const { start, end, allDay } = req.body;

  const post = scheduledPosts.find(p => p.id === parseInt(postId));

  if (post) {
    post.start = start;
    post.end = end;
    post.allDay = allDay;
    res.json(post);
  } else {
    res.status(404).json({ error: 'Post not found' });
  }
});

module.exports = router;
