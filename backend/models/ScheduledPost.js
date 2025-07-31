ackend/models/ScheduledPost.js</path>
<content lines="22">
const mongoose = require('mongoose');

const scheduledPostSchema = new mongoose.Schema({
  blogId: {
    type: String,
    required: true
  },
  post: {
    type: Object,
    required: true
  },
  publishDate: {
    type: Date,
    required: true
  },
  accessToken: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['scheduled', 'published', 'failed'],
    default: 'scheduled'
  },
  lastAttempt: Date
}, {
  timestamps: true
});

module.exports = mongoose.model('ScheduledPost', scheduledPostSchema);