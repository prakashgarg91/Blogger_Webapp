const express = require('express');
const mongoose = require('mongoose');
const cron = require('node-cron');
const axios = require('axios');
const cors = require('cors');
const ScheduledPost = require('./models/ScheduledPost');
const configRoutes = require('./routes/configRoutes'); // Added config routes
const autoBlogRoutes = require('./routes/autoBlogRoutes'); // Auto blog routes
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Placeholder authentication middleware
app.use((req, res, next) => {
  // In a real app, this would verify JWT tokens
  req.user = {
    id: 'admin',
    email: 'admin@example.com',
    role: 'admin'
  };
  next();
});

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/blogger_webapp', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// Routes
app.use('/api/config', configRoutes); // Added config routes
app.use('/api/auto-blog', autoBlogRoutes); // Auto blog routes

app.post('/api/schedule', async (req, res) => {
  try {
    const { blogId, post, publishDate, accessToken } = req.body;
    const scheduledPost = new ScheduledPost({
      blogId,
      post,
      publishDate: new Date(publishDate),
      accessToken
    });
    await scheduledPost.save();
    res.status(201).json(scheduledPost);
  } catch (error) {
    console.error('Error scheduling post:', error);
    res.status(400).json({ message: error.message });
  }
});

// Scheduled task to check for posts to publish
cron.schedule('* * * * *', async () => {
  try {
    const now = new Date();
    const postsToPublish = await ScheduledPost.find({
      publishDate: { $lte: now },
      status: 'scheduled'
    });
    
    for (const post of postsToPublish) {
      try {
        // Call Blogger API to publish the post
        const response = await axios.post(
          `https://www.googleapis.com/blogger/v3/blogs/${post.blogId}/posts`,
          post.post,
          { headers: { Authorization: `Bearer ${post.accessToken}` } }
        );
        
        post.status = 'published';
        await post.save();
      } catch (error) {
        console.error('Error publishing scheduled post:', error);
        post.status = 'failed';
        await post.save();
      }
    }
  } catch (error) {
    console.error('Error in scheduled task:', error);
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});