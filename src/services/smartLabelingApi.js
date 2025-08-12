import axios from 'axios';

class SmartLabelingAPI {
  constructor() {
    this.baseURL = 'http://localhost:5001/api/labels'; // Updated to use Express 4.x compatible port
    this.timeout = 30000; // 30 seconds for AI analysis
  }

  /**
   * Analyze content and generate smart labels
   * @param {Object} content - Blog post content
   * @param {Object} options - Analysis options
   * @returns {Promise<Object>} Analysis results with generated labels
   */
  async analyzeContent(content, options = {}) {
    try {
      const requestData = {
        content: {
          title: content.title || '',
          body: content.body || content.content || '',
          metadata: content.metadata || {}
        },
        options: {
          targetAudience: options.targetAudience || 'general',
          blogNiche: options.blogNiche || 'general',
          seoFocus: options.seoFocus !== false,
          postId: options.postId,
          blogId: options.blogId,
          originalLabels: options.originalLabels || [],
          ...options
        }
      };

      console.log('Analyzing content for smart labels...');
      
      const response = await axios.post(`${this.baseURL}/analyze`, requestData, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        return {
          success: true,
          labels: response.data.data.labels,
          analysis: response.data.data.analysis,
          recommendations: response.data.data.recommendations,
          timestamp: response.data.timestamp
        };
      } else {
        throw new Error(response.data.error || 'Analysis failed');
      }

    } catch (error) {
      console.error('Smart labeling analysis failed:', error);
      
      if (error.response?.data?.fallbackLabels) {
        return {
          success: false,
          error: error.response.data.error,
          fallbackLabels: error.response.data.fallbackLabels,
          isFallback: true
        };
      }

      return {
        success: false,
        error: error.message || 'Failed to analyze content',
        fallbackLabels: this.generateBasicFallbackLabels(content)
      };
    }
  }

  /**
   * Get trending topics for label suggestions
   * @param {Object} options - Search options
   * @returns {Promise<Object>} Trending topics data
   */
  async getTrendingTopics(options = {}) {
    try {
      const params = new URLSearchParams();
      
      if (options.category) params.append('category', options.category);
      if (options.niche) params.append('niche', options.niche);
      if (options.limit) params.append('limit', options.limit.toString());
      if (options.format) params.append('format', options.format);
      if (options.minScore) params.append('minScore', options.minScore.toString());

      const response = await axios.get(`${this.baseURL}/trending?${params.toString()}`, {
        timeout: 15000
      });

      if (response.data.success) {
        return {
          success: true,
          trending: response.data.data.trending,
          contentOpportunities: response.data.data.contentOpportunities,
          metadata: response.data.data.metadata
        };
      } else {
        throw new Error(response.data.error || 'Failed to fetch trending topics');
      }

    } catch (error) {
      console.error('Trending topics fetch failed:', error);
      return {
        success: false,
        error: error.message,
        trending: this.getFallbackTrendingTopics(options.category)
      };
    }
  }

  /**
   * Optimize existing labels for better SEO
   * @param {Array} existingLabels - Current labels
   * @param {Object} content - Blog post content
   * @param {Object} options - Optimization options
   * @returns {Promise<Object>} Optimization results
   */
  async optimizeLabels(existingLabels, content, options = {}) {
    try {
      const requestData = {
        existingLabels,
        content: {
          title: content.title || '',
          body: content.body || content.content || '',
          metadata: content.metadata || {}
        },
        options: {
          targetAudience: options.targetAudience || 'general',
          blogNiche: options.blogNiche || 'general',
          seoFocus: options.seoFocus !== false,
          postId: options.postId,
          blogId: options.blogId,
          ...options
        }
      };

      console.log('Optimizing existing labels...');

      const response = await axios.post(`${this.baseURL}/optimize`, requestData, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.data.success) {
        return {
          success: true,
          original: response.data.data.original,
          optimized: response.data.data.optimized,
          analysis: response.data.data.analysis,
          recommendations: response.data.data.recommendations,
          summary: response.data.data.summary,
          timestamp: response.data.timestamp
        };
      } else {
        throw new Error(response.data.error || 'Optimization failed');
      }

    } catch (error) {
      console.error('Label optimization failed:', error);
      return {
        success: false,
        error: error.message,
        optimized: existingLabels.map(label => ({
          label,
          score: 1,
          status: 'kept',
          reason: 'Optimization failed'
        }))
      };
    }
  }

  /**
   * Get label suggestions based on a search query
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @returns {Promise<Object>} Label suggestions
   */
  async getLabelSuggestions(query, options = {}) {
    try {
      if (!query || query.length < 3) {
        return {
          success: false,
          error: 'Query must be at least 3 characters long',
          suggestions: []
        };
      }

      const params = new URLSearchParams();
      params.append('query', query);
      if (options.category) params.append('category', options.category);
      if (options.limit) params.append('limit', options.limit.toString());

      const response = await axios.get(`${this.baseURL}/suggestions?${params.toString()}`, {
        timeout: 10000
      });

      if (response.data.success) {
        return {
          success: true,
          suggestions: response.data.data.suggestions,
          query: response.data.data.query,
          category: response.data.data.category,
          totalFound: response.data.data.totalFound
        };
      } else {
        throw new Error(response.data.error || 'Failed to get suggestions');
      }

    } catch (error) {
      console.error('Label suggestions failed:', error);
      return {
        success: false,
        error: error.message,
        suggestions: []
      };
    }
  }

  /**
   * Get analytics for label performance
   * @param {string} blogId - Blog ID
   * @param {Object} options - Analytics options
   * @returns {Promise<Object>} Analytics data
   */
  async getLabelAnalytics(blogId, options = {}) {
    try {
      let url = `${this.baseURL}/analytics/${blogId}`;
      const params = new URLSearchParams();
      
      if (options.postId) params.append('postId', options.postId);
      if (options.days) params.append('days', options.days.toString());
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await axios.get(url, {
        timeout: 10000
      });

      if (response.data.success) {
        return {
          success: true,
          analytics: response.data.data,
          timestamp: response.data.timestamp
        };
      } else {
        throw new Error(response.data.error || 'Failed to fetch analytics');
      }

    } catch (error) {
      console.error('Analytics fetch failed:', error);
      return {
        success: false,
        error: error.message,
        analytics: null
      };
    }
  }

  /**
   * Submit user feedback on generated labels
   * @param {string} postId - Post ID
   * @param {string} blogId - Blog ID
   * @param {Object} feedback - User feedback
   * @returns {Promise<Object>} Feedback submission result
   */
  async submitFeedback(postId, blogId, feedback) {
    try {
      const requestData = {
        postId,
        blogId,
        feedback: {
          acceptedLabels: feedback.acceptedLabels || [],
          rejectedLabels: feedback.rejectedLabels || [],
          manualLabels: feedback.manualLabels || [],
          rating: feedback.rating,
          comments: feedback.comments
        }
      };

      const response = await axios.post(`${this.baseURL}/feedback`, requestData, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        success: response.data.success,
        message: response.data.message,
        data: response.data.data
      };

    } catch (error) {
      console.error('Feedback submission failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Update performance metrics for a post
   * @param {string} postId - Post ID
   * @param {string} blogId - Blog ID
   * @param {Object} metrics - Performance metrics
   * @returns {Promise<Object>} Update result
   */
  async updatePerformanceMetrics(postId, blogId, metrics) {
    try {
      const requestData = {
        blogId,
        metrics: {
          views: metrics.views || 0,
          engagement: metrics.engagement || 0,
          searchRanking: metrics.searchRanking || 0,
          socialShares: metrics.socialShares || 0
        }
      };

      const response = await axios.put(`${this.baseURL}/performance/${postId}`, requestData, {
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return {
        success: response.data.success,
        message: response.data.message,
        improvement: response.data.data?.improvement,
        overallImprovement: response.data.data?.overallImprovement
      };

    } catch (error) {
      console.error('Performance metrics update failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate basic fallback labels when AI analysis fails
   * @param {Object} content - Blog content
   * @returns {Array} Basic labels
   */
  generateBasicFallbackLabels(content) {
    try {
      const text = `${content.title || ''} ${content.body || content.content || ''}`.toLowerCase();
      const words = text.match(/\b\w{4,}\b/g) || [];
      
      // Simple frequency analysis
      const frequency = {};
      words.forEach(word => {
        if (this.isValidLabel(word)) {
          frequency[word] = (frequency[word] || 0) + 1;
        }
      });

      // Get top words by frequency
      return Object.entries(frequency)
        .sort(([,a], [,b]) => b - a)
        .slice(0, 5)
        .map(([word]) => word);

    } catch (error) {
      console.error('Fallback label generation failed:', error);
      return ['blog', 'content', 'article'];
    }
  }

  /**
   * Check if a word is valid for use as a label
   * @param {string} word - Word to check
   * @returns {boolean} Is valid label
   */
  isValidLabel(word) {
    const stopWords = ['this', 'that', 'with', 'have', 'will', 'from', 'they', 'know', 'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when', 'come', 'here', 'just', 'like', 'long', 'make', 'many', 'over', 'such', 'take', 'than', 'them', 'well', 'were'];
    
    return !stopWords.includes(word) && 
           word.length >= 4 && 
           word.length <= 20 &&
           !/^\d+$/.test(word); // Not just numbers
  }

  /**
   * Get fallback trending topics when API fails
   * @param {string} category - Content category
   * @returns {Array} Fallback trending topics
   */
  getFallbackTrendingTopics(category = 'general') {
    const fallbackTrends = {
      'technology': [
        { topic: 'artificial intelligence', trendScore: 85, category: 'technology' },
        { topic: 'machine learning', trendScore: 78, category: 'technology' },
        { topic: 'cybersecurity', trendScore: 72, category: 'technology' },
        { topic: 'cloud computing', trendScore: 69, category: 'technology' }
      ],
      'business': [
        { topic: 'digital transformation', trendScore: 80, category: 'business' },
        { topic: 'remote work', trendScore: 75, category: 'business' },
        { topic: 'sustainability', trendScore: 70, category: 'business' },
        { topic: 'startup funding', trendScore: 65, category: 'business' }
      ],
      'lifestyle': [
        { topic: 'wellness', trendScore: 77, category: 'lifestyle' },
        { topic: 'productivity', trendScore: 73, category: 'lifestyle' },
        { topic: 'minimalism', trendScore: 68, category: 'lifestyle' },
        { topic: 'self-improvement', trendScore: 66, category: 'lifestyle' }
      ],
      'general': [
        { topic: 'innovation', trendScore: 75, category: 'general' },
        { topic: 'technology', trendScore: 70, category: 'general' },
        { topic: 'sustainability', trendScore: 68, category: 'general' },
        { topic: 'health', trendScore: 65, category: 'general' }
      ]
    };

    return fallbackTrends[category] || fallbackTrends['general'];
  }

  /**
   * Utility method to combine multiple label sources
   * @param {Object} analysisResult - Result from content analysis
   * @param {Array} trendingTopics - Trending topics
   * @param {Array} userLabels - User-provided labels
   * @returns {Array} Combined and deduplicated labels
   */
  combineLabels(analysisResult, trendingTopics = [], userLabels = []) {
    try {
      const allLabels = new Set();
      
      // Add AI-generated labels
      if (analysisResult.success && analysisResult.labels) {
        analysisResult.labels.primary.forEach(label => {
          const labelText = typeof label === 'string' ? label : label.label;
          allLabels.add(labelText.toLowerCase());
        });
        
        analysisResult.labels.secondary.forEach(label => {
          const labelText = typeof label === 'string' ? label : label.label;
          allLabels.add(labelText.toLowerCase());
        });
      }
      
      // Add trending topics
      trendingTopics.forEach(topic => {
        const topicText = typeof topic === 'string' ? topic : topic.topic;
        allLabels.add(topicText.toLowerCase());
      });
      
      // Add user labels
      userLabels.forEach(label => {
        allLabels.add(label.toLowerCase());
      });
      
      return Array.from(allLabels).slice(0, 15); // Limit to 15 labels

    } catch (error) {
      console.error('Label combination failed:', error);
      return userLabels || [];
    }
  }
}

export default new SmartLabelingAPI();