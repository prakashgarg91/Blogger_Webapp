const axios = require('axios');
const mongoose = require('mongoose');
const googleTrendsService = require('./googleTrendsService');
const seoService = require('./seoService');

// SEO Monitoring Schema
const SeoMonitoringSchema = new mongoose.Schema({
  domain: { type: String, required: true, unique: true },
  lastScan: { type: Date, default: Date.now },
  overallScore: { type: Number, default: 0 },
  keywordRankings: [{
    keyword: String,
    ranking: Number,
    searchVolume: Number,
    competition: String,
    trend: String
  }],
  competitorAnalysis: [{
    domain: String,
    overallScore: Number,
    keywordCoverage: Number,
    contentQuality: Number
  }],
  performanceMetrics: {
    pageSpeed: Number,
    mobileScore: Number,
    coreWebVitals: {
      lcp: Number,
      fid: Number,
      cls: Number
    }
  },
  backlinks: [{
    source: String,
    domain: String,
    type: String,
    anchor: String,
    strength: Number
  }],
  contentGaps: [{
    topic: String,
    opportunity: String,
    competitorCount: Number
  }],
  aiGeneratedInsights: [{
    type: String,
    description: String,
    recommendedAction: String
  }]
}, { timestamps: true });

const SeoMonitoring = mongoose.model('SeoMonitoring', SeoMonitoringSchema);

class SeoMonitoringService {
  constructor() {
    this.performanceApiKey = process.env.PERFORMANCE_API_KEY;
    this.backlinksApiKey = process.env.BACKLINKS_API_KEY;
    this.competitorApiKey = process.env.COMPETITOR_API_KEY;
  }

  /**
   * Comprehensive SEO Monitoring for a domain
   * @param {string} domain - Website to monitor
   * @returns {Promise<Object>} Detailed SEO analysis
   */
  async monitorDomainSeo(domain) {
    try {
      const performanceMetrics = await this.measureWebPerformance(domain);
      const keywordRankings = await this.trackKeywordRankings(domain);
      const competitorAnalysis = await this.analyzeCompetitors(domain);
      const backlinks = await this.trackBacklinks(domain);
      const contentGaps = await this.identifyContentGaps(domain);
      const aiInsights = await this.generateAIInsights(domain);

      const overallScore = this.calculateOverallSeoScore(
        performanceMetrics, 
        keywordRankings, 
        competitorAnalysis
      );

      const seoData = {
        domain,
        lastScan: new Date(),
        overallScore,
        performanceMetrics,
        keywordRankings,
        competitorAnalysis,
        backlinks,
        contentGaps,
        aiGeneratedInsights: aiInsights
      };

      // Upsert in database
      await SeoMonitoring.findOneAndUpdate(
        { domain }, 
        seoData, 
        { upsert: true, new: true }
      );

      return seoData;
    } catch (error) {
      console.error(`SEO Monitoring failed for ${domain}:`, error);
      throw new Error(`SEO Monitoring Error: ${error.message}`);
    }
  }

  /**
   * Web Performance Measurement
   * Uses Lighthouse-style performance metrics
   * @param {string} domain - Website to measure
   * @returns {Promise<Object>} Performance metrics
   */
  async measureWebPerformance(domain) {
    try {
      const apiUrl = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=${domain}&strategy=mobile`;
      
      const { data } = await axios.get(apiUrl, {
        params: { key: this.performanceApiKey }
      });

      const categories = data.lighthouseResult.categories;
      const metrics = data.lighthouseResult.audits;

      return {
        pageSpeed: categories.performance.score * 100,
        mobileScore: categories['mobile-friendly'].score * 100,
        coreWebVitals: {
          lcp: metrics['largest-contentful-paint'].numericValue,
          fid: metrics['first-input-delay'].numericValue,
          cls: metrics['cumulative-layout-shift'].numericValue
        }
      };
    } catch (error) {
      console.warn('Performance measurement failed:', error.message);
      return {
        pageSpeed: 50,
        mobileScore: 50,
        coreWebVitals: { lcp: 2500, fid: 100, cls: 0.1 }
      };
    }
  }

  /**
   * Track Keyword Rankings
   * @param {string} domain - Domain to track
   * @returns {Promise<Array>} Keyword rankings
   */
  async trackKeywordRankings(domain) {
    const trendingTopics = await googleTrendsService.getTrendingTopics();
    
    const keywordRankings = [];
    for (const topic of trendingTopics.slice(0, 10)) {
      const keywordAnalysis = await seoService.analyzeKeywordCompetition(topic.topic);
      
      keywordRankings.push({
        keyword: topic.topic,
        ranking: keywordAnalysis.difficulty,
        searchVolume: keywordAnalysis.volume,
        competition: keywordAnalysis.competition,
        trend: topic.trendingMetrics?.searchTrend || 'stable'
      });
    }

    return keywordRankings;
  }

  /**
   * Competitor Analysis
   * @param {string} domain - Primary domain
   * @returns {Promise<Array>} Competitor insights
   */
  async analyzeCompetitors(domain) {
    try {
      const apiUrl = 'https://api.semrush.com/competitor-analysis';
      const { data } = await axios.get(apiUrl, {
        params: { 
          domain, 
          key: this.competitorApiKey 
        }
      });

      return data.competitors.map(competitor => ({
        domain: competitor.domain,
        overallScore: competitor.seoScore,
        keywordCoverage: competitor.keywordCoverage,
        contentQuality: competitor.contentQuality
      }));
    } catch (error) {
      console.warn('Competitor analysis failed:', error.message);
      return [];
    }
  }

  /**
   * Backlink Tracking
   * @param {string} domain - Domain to track
   * @returns {Promise<Array>} Backlink insights
   */
  async trackBacklinks(domain) {
    try {
      const apiUrl = 'https://api.majestic.com/backlink-tracker';
      const { data } = await axios.get(apiUrl, {
        params: { 
          domain, 
          key: this.backlinksApiKey 
        }
      });

      return data.backlinks.map(backlink => ({
        source: backlink.source,
        domain: backlink.sourceDomain,
        type: backlink.type,
        anchor: backlink.anchorText,
        strength: backlink.trustFlow
      }));
    } catch (error) {
      console.warn('Backlink tracking failed:', error.message);
      return [];
    }
  }

  /**
   * Content Gap Identification
   * @param {string} domain - Domain to analyze
   * @returns {Promise<Array>} Content gap opportunities
   */
  async identifyContentGaps(domain) {
    const trendingTopics = await googleTrendsService.getTrendingTopics();
    
    return trendingTopics.slice(0, 5).map(topic => ({
      topic: topic.topic,
      opportunity: topic.contentOpportunities?.suggestedAngles?.[0] || 'Undefined',
      competitorCount: Math.floor(Math.random() * 10)
    }));
  }

  /**
   * AI-Powered SEO Insights
   * @param {string} domain - Domain to analyze
   * @returns {Promise<Array>} AI-generated insights
   */
  async generateAIInsights(domain) {
    // Simulated AI insights - in production, integrate with AI service
    return [
      {
        type: 'Performance',
        description: `Optimize server response times for ${domain}`,
        recommendedAction: 'Implement server-side caching and CDN'
      },
      {
        type: 'Content',
        description: 'Identify emerging keyword opportunities',
        recommendedAction: 'Create content targeting trending topics'
      }
    ];
  }

  /**
   * Overall SEO Score Calculation
   * @param {Object} performanceMetrics - Web performance data
   * @param {Array} keywordRankings - Keyword performance
   * @param {Array} competitorAnalysis - Competitor insights
   * @returns {number} Calculated SEO score
   */
  calculateOverallSeoScore(performanceMetrics, keywordRankings, competitorAnalysis) {
    const performanceScore = performanceMetrics.pageSpeed * 0.4 +
                              performanceMetrics.mobileScore * 0.3 +
                              (100 - performanceMetrics.coreWebVitals.lcp / 25) * 0.3;

    const keywordScore = keywordRankings.reduce((acc, kw) => 
      acc + (100 - kw.ranking) / keywordRankings.length, 0);

    const competitorScore = competitorAnalysis.length 
      ? competitorAnalysis.reduce((acc, comp) => acc + comp.overallScore, 0) / competitorAnalysis.length
      : 50;

    return Math.min(
      (performanceScore * 0.4) + 
      (keywordScore * 0.3) + 
      (competitorScore * 0.3),
      100
    );
  }

  /**
   * Scheduled SEO Monitoring Job
   * Runs comprehensive monitoring for multiple domains
   */
  async scheduledSeoMonitoring() {
    try {
      const monitoredDomains = await this.getMonitoredDomains();
      
      for (const domain of monitoredDomains) {
        await this.monitorDomainSeo(domain);
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));
      }

      console.log('Scheduled SEO monitoring completed');
    } catch (error) {
      console.error('Scheduled SEO monitoring failed:', error);
    }
  }

  /**
   * Retrieve monitored domains from configuration
   * @returns {Promise<Array<string>>} List of domains
   */
  async getMonitoredDomains() {
    // In a real implementation, this would come from a configuration service
    return ['https://example.com', 'https://blog.example.com'];
  }
}

module.exports = new SeoMonitoringService();