import cronParser from 'cron-parser';
import AnalyticsService from './analyticsService.js'; // Will implement later
import { get } from 'seo-api-client'; // Hypothetical API client

class SchedulingService {
  constructor() {
    this.analytics = new AnalyticsService();
    this.baseSchedule = '0 9 * * *'; // Default 9 AM
  }

  /**
   * Determines optimal posting time based on historical engagement
   * @returns {Promise<string>} - Cron schedule string
   */
  async getOptimalSchedule() {
    // Get engagement data by hour
    const engagementData = await this.analytics.getEngagementByHour();
    
    if (!engagementData || engagementData.length === 0) {
      return this.baseSchedule;
    }
    
    // Find hour with highest engagement
    const bestHour = engagementData.reduce((best, current) => 
      current.engagement > best.engagement ? current : best
    ).hour;
    
    return `0 ${bestHour} * * *`;
  }

  /**
   * Adjust schedule for trending topics (post immediately)
   * @param {string} topic - The topic to evaluate
   * @returns {Promise<string>} - 'immediate' or optimized schedule
   */
  async getScheduleForTopic(topic) {
    // Check if topic is trending
    const isTrending = await this.isTrendingTopic(topic);
    
    if (isTrending) {
      return 'immediate';
    }
    
    return this.getOptimalSchedule();
  }

  /**
   * Check if a topic is currently trending
   * @param {string} topic - Topic to check
   * @returns {Promise<boolean>} - True if trending
   */
  async isTrendingTopic(topic) {
    try {
      const response = await get('/trends/check', {
        params: { topic }
      });
      return response.data.isTrending;
    } catch (error) {
      console.error('Error checking topic trend:', error);
      return false;
    }
  }

  /**
   * Get next scheduled time
   * @param {string} schedule - Cron schedule string
   * @returns {Date} - Next scheduled time
   */
  getNextScheduledTime(schedule) {
    const interval = cronParser.parseExpression(schedule);
    return interval.next().toDate();
  }
}

export default new SchedulingService();