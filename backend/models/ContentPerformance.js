const mongoose = require('mongoose');

const ContentPerformanceSchema = new mongoose.Schema({
  postId: { type: String, required: true, index: true },
  blogId: { type: String, required: true },
  generationMetadata: {
    aiModel: { type: String, required: true },
    promptTemplate: { type: String, required: true },
    temperature: { type: Number, default: 0.7 },
    maxTokens: { type: Number, default: 1024 }
  },
  performanceMetrics: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    avgTimeOnPage: { type: Number, default: 0 },
    bounceRate: { type: Number, default: 0 }
  },
  contentCharacteristics: {
    topic: { type: String, required: true },
    keywords: [{ type: String }],
    contentLength: { type: Number, default: 0 },
    readingLevel: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'intermediate' }
  },
  learningMetadata: {
    experimentalVariant: { type: String, default: 'base' },
    performanceScore: { type: Number, default: 0 },
    modelConfidence: { type: Number, default: 0.5 }
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { 
  timestamps: true,
  collection: 'content_performances' 
});

// Compound index for performance tracking
ContentPerformanceSchema.index({ 
  blogId: 1, 
  'performanceMetrics.views': -1,
  'learningMetadata.performanceScore': -1
});

// Performance score calculation method
ContentPerformanceSchema.methods.calculatePerformanceScore = function() {
  const { views, likes, comments, shares } = this.performanceMetrics;
  const weightedScore = (
    (views * 0.3) + 
    (likes * 2) + 
    (comments * 3) + 
    (shares * 4)
  );
  this.learningMetadata.performanceScore = weightedScore;
  return weightedScore;
};

// Static method to find top-performing content
ContentPerformanceSchema.statics.findTopPerformingContent = async function(blogId, limit = 10) {
  return this.find({ blogId })
    .sort({ 'learningMetadata.performanceScore': -1 })
    .limit(limit);
};

module.exports = mongoose.model('ContentPerformance', ContentPerformanceSchema);