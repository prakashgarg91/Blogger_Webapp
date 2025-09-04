const AnalyticsService = require('./analyticsService');
const SeoService = require('./seoService');
const { google } = require('googleapis');

const blogger = google.blogger({
  version: 'v3',
  auth: process.env.BLOGGER_API_KEY
});

class ContentRefreshingService {
  constructor() {
    this.analytics = AnalyticsService; // Use the service instance directly
    this.seoService = SeoService; // Use the service instance directly
  }

  /**
   * Identifies posts that need refreshing based on:
   * - Declining traffic
   * - Outdated information
   * - Algorithm updates
   * @returns {Promise<Array>} - List of posts to refresh
   */
  async identifyPostsForRefresh() {
    const posts = await this.getAllPosts();
    const refreshCandidates = [];

    for (const post of posts) {
      const needsRefresh = await this.analyzePost(post);
      if (needsRefresh) {
        refreshCandidates.push(post);
      }
    }

    return refreshCandidates;
  }

  /**
   * Analyze a post to determine if it needs refreshing
   * @param {Object} post - Blog post
   * @returns {Promise<boolean>} - True if post needs refresh
   */
  async analyzePost(post) {
    // Check traffic decline
    const trafficDecline = await this.analytics.checkTrafficDecline(post.id);
    
    // Check content freshness
    const isOutdated = this.isContentOutdated(post.content);
    
    // Check SEO performance
    const seoScore = await this.seoService.analyzeSeo(post.url);
    
    return trafficDecline || isOutdated || seoScore < 70;
  }

  /**
   * Refresh a blog post with updated information
   * @param {string} postId - ID of post to refresh
   * @returns {Promise<Object>} - Updated post data
   */
  async refreshPost(postId) {
    const post = await this.getPost(postId);
    
    // Research the topic again
    const researchData = await this.researchTopic(post.title);
    
    // Update content
    const updatedContent = await this.updateContent(post.content, researchData);
    
    // Update the post
    const updatedPost = await blogger.posts.update({
      blogId: process.env.BLOGGER_BLOG_ID,
      postId: postId,
      requestBody: {
        title: post.title,
        content: updatedContent,
        labels: post.labels,
        status: 'live'
      }
    });
    
    return updatedPost.data;
  }

  // Helper methods
  async getAllPosts() {
    const response = await blogger.posts.list({
      blogId: process.env.BLOGGER_BLOG_ID,
      maxResults: 500
    });
    return response.data.items || [];
  }

  async getPost(postId) {
    const response = await blogger.posts.get({
      blogId: process.env.BLOGGER_BLOG_ID,
      postId
    });
    return response.data;
  }

  isContentOutdated(content) {
    // Simple heuristic: check for outdated year references
    const currentYear = new Date().getFullYear();
    const previousYear = currentYear - 1;
    
    // If content contains previous year but not current year
    return content.includes(previousYear) && !content.includes(currentYear);
  }

  async researchTopic(topic) {
    // Reuse research method from AutoBlogService
    // In a real implementation, we would import this from autoBlogService
    // For now, we'll simulate with a simplified version
    return {
      topic,
      sources: []
    };
  }

  async updateContent(oldContent, researchData) {
    // In a real implementation, we would use AI to update content
    // For now, we'll just append an update notice
    return `${oldContent}\n\n<hr>\n<p><em>Updated on ${new Date().toLocaleDateString()} with current information.</em></p>`;
  }
}

module.exports = new ContentRefreshingService();