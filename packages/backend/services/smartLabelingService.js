const axios = require('axios');
const natural = require('natural');
const stopwords = require('stopwords');

class SmartLabelingService {
  constructor() {
    this.stemmer = natural.PorterStemmer;
    this.tokenizer = new natural.WordTokenizer();
    this.sentimentAnalyzer = new natural.SentimentAnalyzer('English', 
      natural.PorterStemmer, 'afinn');
    
    // Cache for Google Trends data
    this.trendsCache = new Map();
    this.cacheExpiry = 24 * 60 * 60 * 1000; // 24 hours
    
    // SEO-optimized categories mapping
    this.categoryMapping = {
      'technology': ['tech', 'software', 'programming', 'coding', 'development', 'AI', 'machine learning', 'blockchain', 'cryptocurrency'],
      'business': ['startup', 'entrepreneur', 'marketing', 'sales', 'finance', 'investment', 'strategy'],
      'lifestyle': ['health', 'fitness', 'travel', 'food', 'fashion', 'wellness', 'productivity'],
      'education': ['learning', 'tutorial', 'course', 'study', 'academic', 'research', 'university'],
      'entertainment': ['gaming', 'movies', 'music', 'sports', 'celebrity', 'news', 'media'],
      'science': ['research', 'discovery', 'experiment', 'innovation', 'breakthrough', 'study']
    };
  }

  /**
   * Main method to analyze content and generate smart labels
   * @param {Object} content - The blog post content
   * @param {Object} options - Configuration options
   * @returns {Object} Generated labels and analysis
   */
  async analyzeContent(content, options = {}) {
    try {
      const analysis = {
        title: content.title || '',
        body: content.body || content.content || '',
        metadata: content.metadata || {},
        targetAudience: options.targetAudience || 'general',
        blogNiche: options.blogNiche || 'general',
        seoFocus: options.seoFocus || true
      };

      // Step 1: Extract base keywords from content
      const extractedKeywords = this.extractKeywords(analysis.title, analysis.body);
      
      // Step 2: Enhance with AI-powered analysis
      const aiEnhancedLabels = await this.getAIEnhancedLabels(analysis);
      
      // Step 3: Get trending topics for context
      const trendingTopics = await this.getTrendingTopics(analysis.blogNiche);
      
      // Step 4: Generate SEO-optimized labels
      const seoLabels = this.generateSEOLabels(extractedKeywords, aiEnhancedLabels, trendingTopics);
      
      // Step 5: Categorize content
      const categories = this.categorizeContent(extractedKeywords, aiEnhancedLabels);
      
      // Step 6: Calculate label scores and relevance
      const scoredLabels = this.scoreLabels(seoLabels, analysis, trendingTopics);

      return {
        success: true,
        labels: {
          primary: scoredLabels.slice(0, 3), // Top 3 primary labels
          secondary: scoredLabels.slice(3, 8), // Next 5 secondary labels
          trending: trendingTopics.slice(0, 2), // Top 2 trending topics
          categories: categories,
          seoKeywords: this.extractSEOKeywords(extractedKeywords, aiEnhancedLabels)
        },
        analysis: {
          contentScore: this.calculateContentScore(analysis),
          sentimentScore: this.analyzeSentiment(analysis.body),
          readabilityScore: this.calculateReadability(analysis.body),
          topicRelevance: this.calculateTopicRelevance(extractedKeywords, trendingTopics)
        },
        recommendations: this.generateRecommendations(scoredLabels, analysis, trendingTopics)
      };
    } catch (error) {
      console.error('Smart labeling analysis failed:', error);
      return {
        success: false,
        error: error.message,
        fallbackLabels: this.generateFallbackLabels(content)
      };
    }
  }

  /**
   * Extract keywords using NLP techniques
   */
  extractKeywords(title, body) {
    const text = `${title} ${body}`.toLowerCase();
    const tokens = this.tokenizer.tokenize(text);
    
    // Remove stopwords and short words
    const filtered = tokens.filter(token => 
      token.length > 2 && 
      !stopwords.english.includes(token) &&
      !/^\d+$/.test(token) // Remove pure numbers
    );
    
    // Calculate word frequency
    const frequency = {};
    filtered.forEach(word => {
      const stemmed = this.stemmer.stem(word);
      frequency[stemmed] = (frequency[stemmed] || 0) + 1;
    });
    
    // Get top keywords by frequency
    return Object.entries(frequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 20)
      .map(([word, freq]) => ({ word, frequency: freq }));
  }

  /**
   * Use AI to enhance label generation
   */
  async getAIEnhancedLabels(analysis) {
    try {
      const prompt = `Analyze this blog content and suggest relevant tags and keywords:

Title: ${analysis.title}
Content: ${analysis.body.substring(0, 2000)}...
Blog Niche: ${analysis.blogNiche}
Target Audience: ${analysis.targetAudience}

Please provide:
1. 10 relevant tags that would help with discoverability
2. 5 SEO keywords for search optimization
3. 3 content categories this post belongs to
4. 2 trending topics this content relates to

Format as JSON:
{
  "tags": ["tag1", "tag2", ...],
  "seoKeywords": ["keyword1", "keyword2", ...],
  "categories": ["category1", "category2", ...],
  "trendingTopics": ["topic1", "topic2"]
}`;

      // Try Gemini API first, then fallback to other AI services
      let response;
      try {
        response = await this.callGeminiAPI(prompt);
      } catch (geminiError) {
        console.warn('Gemini API failed, trying DeepSeek:', geminiError.message);
        response = await this.callDeepSeekAPI(prompt);
      }

      return this.parseAIResponse(response);
    } catch (error) {
      console.error('AI enhancement failed:', error);
      return {
        tags: [],
        seoKeywords: [],
        categories: [],
        trendingTopics: []
      };
    }
  }

  /**
   * Call Gemini API for content analysis
   */
  async callGeminiAPI(prompt) {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${process.env.VITE_GEMINI_API_KEY}`,
      {
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.3,
          topK: 40,
          topP: 0.8,
          maxOutputTokens: 1024,
        }
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );

    return response.data.candidates[0].content.parts[0].text;
  }

  /**
   * Fallback to DeepSeek API
   */
  async callDeepSeekAPI(prompt) {
    const response = await axios.post(
      'https://api.deepseek.com/v1/chat/completions',
      {
        model: 'deepseek-chat',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 1024
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    );

    return response.data.choices[0].message.content;
  }

  /**
   * Parse AI response safely
   */
  parseAIResponse(responseText) {
    try {
      // Clean the response text
      let cleanedText = responseText.trim();
      
      // Remove markdown code blocks if present
      cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      // Find JSON content
      const jsonMatch = cleanedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      throw new Error('No valid JSON found in AI response');
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      return {
        tags: [],
        seoKeywords: [],
        categories: [],
        trendingTopics: []
      };
    }
  }

  /**
   * Get trending topics using Google Trends simulation (placeholder for actual API)
   */
  async getTrendingTopics(niche = 'general') {
    const cacheKey = `trends_${niche}`;
    
    // Check cache first
    if (this.trendsCache.has(cacheKey)) {
      const cached = this.trendsCache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheExpiry) {
        return cached.data;
      }
    }

    try {
      // Simulate trending topics (in real implementation, use Google Trends API)
      const trendingTopics = await this.simulateTrendingTopics(niche);
      
      // Cache the results
      this.trendsCache.set(cacheKey, {
        data: trendingTopics,
        timestamp: Date.now()
      });
      
      return trendingTopics;
    } catch (error) {
      console.error('Failed to get trending topics:', error);
      return this.getFallbackTrendingTopics(niche);
    }
  }

  /**
   * Simulate trending topics (replace with actual Google Trends API)
   */
  async simulateTrendingTopics(niche) {
    const trendingByNiche = {
      'technology': ['AI automation', 'quantum computing', 'sustainable tech', 'cybersecurity trends', 'cloud computing'],
      'business': ['remote work', 'digital transformation', 'startup funding', 'e-commerce growth', 'market analysis'],
      'lifestyle': ['wellness trends', 'sustainable living', 'productivity hacks', 'mental health', 'travel safety'],
      'education': ['online learning', 'skill development', 'career growth', 'educational technology', 'certification programs'],
      'general': ['current events', 'innovation', 'sustainability', 'digital trends', 'productivity']
    };

    return trendingByNiche[niche] || trendingByNiche['general'];
  }

  /**
   * Generate SEO-optimized labels
   */
  generateSEOLabels(extractedKeywords, aiEnhancedLabels, trendingTopics) {
    const allLabels = new Set();
    
    // Add extracted keywords
    extractedKeywords.forEach(kw => allLabels.add(kw.word));
    
    // Add AI-enhanced labels
    aiEnhancedLabels.tags.forEach(tag => allLabels.add(tag.toLowerCase()));
    aiEnhancedLabels.seoKeywords.forEach(kw => allLabels.add(kw.toLowerCase()));
    
    // Add relevant trending topics
    trendingTopics.forEach(topic => {
      const words = topic.toLowerCase().split(' ');
      words.forEach(word => {
        if (word.length > 3) allLabels.add(word);
      });
    });

    return Array.from(allLabels).filter(label => 
      label.length > 2 && 
      label.length < 25 && 
      !stopwords.english.includes(label)
    );
  }

  /**
   * Categorize content based on keywords
   */
  categorizeContent(extractedKeywords, aiEnhancedLabels) {
    const allKeywords = [
      ...extractedKeywords.map(kw => kw.word),
      ...aiEnhancedLabels.tags,
      ...aiEnhancedLabels.seoKeywords
    ].map(kw => kw.toLowerCase());

    const categoryScores = {};
    
    Object.entries(this.categoryMapping).forEach(([category, keywords]) => {
      let score = 0;
      keywords.forEach(keyword => {
        if (allKeywords.some(kw => kw.includes(keyword.toLowerCase()))) {
          score += 1;
        }
      });
      categoryScores[category] = score;
    });

    return Object.entries(categoryScores)
      .filter(([, score]) => score > 0)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([category]) => category);
  }

  /**
   * Score labels based on relevance and SEO potential
   */
  scoreLabels(labels, analysis, trendingTopics) {
    return labels.map(label => {
      let score = 0;
      
      // Base relevance score
      if (analysis.title.toLowerCase().includes(label)) score += 3;
      if (analysis.body.toLowerCase().includes(label)) score += 2;
      
      // Trending topic bonus
      if (trendingTopics.some(topic => topic.toLowerCase().includes(label))) score += 2;
      
      // Length optimization (ideal length for SEO)
      if (label.length >= 4 && label.length <= 15) score += 1;
      
      // Avoid overly common words
      if (!['the', 'and', 'for', 'with', 'this', 'that'].includes(label)) score += 1;

      return {
        label,
        score,
        type: this.determineLabelType(label, analysis, trendingTopics)
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 10); // Top 10 labels
  }

  /**
   * Determine the type of label (primary, secondary, trending)
   */
  determineLabelType(label, analysis, trendingTopics) {
    if (analysis.title.toLowerCase().includes(label)) return 'primary';
    if (trendingTopics.some(topic => topic.toLowerCase().includes(label))) return 'trending';
    return 'secondary';
  }

  /**
   * Extract SEO-focused keywords
   */
  extractSEOKeywords(extractedKeywords, aiEnhancedLabels) {
    const seoKeywords = new Set();
    
    // Add high-frequency extracted keywords
    extractedKeywords.slice(0, 5).forEach(kw => {
      if (kw.frequency > 2) seoKeywords.add(kw.word);
    });
    
    // Add AI-suggested SEO keywords
    aiEnhancedLabels.seoKeywords.forEach(kw => seoKeywords.add(kw.toLowerCase()));
    
    return Array.from(seoKeywords).slice(0, 8);
  }

  /**
   * Calculate content quality score
   */
  calculateContentScore(analysis) {
    let score = 0;
    
    // Title length optimization
    if (analysis.title.length >= 30 && analysis.title.length <= 60) score += 20;
    
    // Content length
    if (analysis.body.length >= 1000) score += 30;
    if (analysis.body.length >= 2000) score += 10;
    
    // Heading structure (simple check for HTML headings)
    const headingCount = (analysis.body.match(/<h[1-6]/gi) || []).length;
    if (headingCount >= 2) score += 20;
    
    // Image references
    const imageCount = (analysis.body.match(/<img/gi) || []).length;
    if (imageCount >= 1) score += 10;
    
    // Internal/external links
    const linkCount = (analysis.body.match(/<a href/gi) || []).length;
    if (linkCount >= 2) score += 10;
    
    return Math.min(score, 100);
  }

  /**
   * Analyze sentiment of content
   */
  analyzeSentiment(text) {
    const tokens = this.tokenizer.tokenize(text.toLowerCase());
    const score = this.sentimentAnalyzer.getSentiment(tokens);
    
    if (score > 0.1) return 'positive';
    if (score < -0.1) return 'negative';
    return 'neutral';
  }

  /**
   * Calculate readability score (simplified Flesch Reading Ease)
   */
  calculateReadability(text) {
    const sentences = text.split(/[.!?]+/).length;
    const words = this.tokenizer.tokenize(text).length;
    const syllables = this.countSyllables(text);
    
    if (words === 0 || sentences === 0) return 0;
    
    const score = 206.835 - (1.015 * (words / sentences)) - (84.6 * (syllables / words));
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Count syllables in text (simplified)
   */
  countSyllables(text) {
    const words = this.tokenizer.tokenize(text.toLowerCase());
    let totalSyllables = 0;
    
    words.forEach(word => {
      let syllables = word.match(/[aeiouy]+/g);
      if (syllables) {
        totalSyllables += syllables.length;
      } else {
        totalSyllables += 1; // At least one syllable per word
      }
    });
    
    return totalSyllables;
  }

  /**
   * Calculate topic relevance to trending topics
   */
  calculateTopicRelevance(extractedKeywords, trendingTopics) {
    if (trendingTopics.length === 0) return 0;
    
    const keywords = extractedKeywords.map(kw => kw.word.toLowerCase());
    let relevanceScore = 0;
    
    trendingTopics.forEach(topic => {
      const topicWords = topic.toLowerCase().split(' ');
      topicWords.forEach(word => {
        if (keywords.includes(word)) {
          relevanceScore += 1;
        }
      });
    });
    
    return Math.min(100, (relevanceScore / trendingTopics.length) * 20);
  }

  /**
   * Generate recommendations for content optimization
   */
  generateRecommendations(scoredLabels, analysis, trendingTopics) {
    const recommendations = [];
    
    // Label recommendations
    if (scoredLabels.length < 5) {
      recommendations.push({
        type: 'labels',
        message: 'Consider adding more specific labels to improve discoverability',
        priority: 'medium'
      });
    }
    
    // Content length recommendations
    if (analysis.body.length < 1000) {
      recommendations.push({
        type: 'content',
        message: 'Content is shorter than optimal. Consider expanding with more details, examples, or sections',
        priority: 'high'
      });
    }
    
    // Title optimization
    if (analysis.title.length < 30) {
      recommendations.push({
        type: 'seo',
        message: 'Title could be longer for better SEO. Aim for 30-60 characters',
        priority: 'medium'
      });
    }
    
    // Trending topics integration
    const relevantTrends = trendingTopics.filter(trend => 
      scoredLabels.some(label => trend.toLowerCase().includes(label.label))
    );
    
    if (relevantTrends.length === 0) {
      recommendations.push({
        type: 'trending',
        message: `Consider incorporating trending topics: ${trendingTopics.slice(0, 2).join(', ')}`,
        priority: 'low'
      });
    }
    
    return recommendations;
  }

  /**
   * Get fallback trending topics when API fails
   */
  getFallbackTrendingTopics(niche) {
    const fallbackTrends = {
      'technology': ['artificial intelligence', 'machine learning', 'blockchain', 'cybersecurity'],
      'business': ['digital transformation', 'remote work', 'sustainability', 'innovation'],
      'lifestyle': ['wellness', 'productivity', 'minimalism', 'self-improvement'],
      'general': ['technology', 'innovation', 'productivity', 'sustainability']
    };
    
    return fallbackTrends[niche] || fallbackTrends['general'];
  }

  /**
   * Generate fallback labels when full analysis fails
   */
  generateFallbackLabels(content) {
    const title = content.title || '';
    const body = content.body || content.content || '';
    const text = `${title} ${body}`.toLowerCase();
    
    // Simple keyword extraction as fallback
    const words = this.tokenizer.tokenize(text);
    const filtered = words.filter(word => 
      word.length > 3 && 
      !stopwords.english.includes(word)
    );
    
    const frequency = {};
    filtered.forEach(word => {
      frequency[word] = (frequency[word] || 0) + 1;
    });
    
    return Object.entries(frequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);
  }

  /**
   * Optimize existing labels for better SEO
   */
  async optimizeLabels(existingLabels, content, options = {}) {
    try {
      const analysis = await this.analyzeContent(content, options);
      
      if (!analysis.success) {
        return {
          success: false,
          error: analysis.error,
          optimizedLabels: existingLabels
        };
      }
      
      const suggestedLabels = analysis.labels.primary.concat(analysis.labels.secondary);
      const optimizedLabels = [];
      
      // Keep high-scoring existing labels
      existingLabels.forEach(label => {
        const score = this.calculateLabelSEOScore(label, content, analysis);
        if (score > 3) {
          optimizedLabels.push({
            label,
            score,
            status: 'kept',
            reason: 'High SEO value'
          });
        }
      });
      
      // Add new high-value labels
      suggestedLabels.forEach(labelObj => {
        const label = labelObj.label || labelObj;
        if (!existingLabels.includes(label) && optimizedLabels.length < 10) {
          optimizedLabels.push({
            label,
            score: labelObj.score || 5,
            status: 'added',
            reason: 'High relevance and SEO potential'
          });
        }
      });
      
      return {
        success: true,
        optimizedLabels: optimizedLabels.sort((a, b) => b.score - a.score),
        analysis: analysis.analysis,
        recommendations: analysis.recommendations
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        optimizedLabels: existingLabels.map(label => ({
          label,
          score: 1,
          status: 'kept',
          reason: 'Optimization failed'
        }))
      };
    }
  }

  /**
   * Calculate SEO score for individual label
   */
  calculateLabelSEOScore(label, content, analysis) {
    let score = 0;
    
    // Relevance to content
    if (content.title && content.title.toLowerCase().includes(label.toLowerCase())) score += 3;
    if (content.body && content.body.toLowerCase().includes(label.toLowerCase())) score += 2;
    
    // SEO-friendly length
    if (label.length >= 4 && label.length <= 20) score += 1;
    
    // Not too common
    if (!['blog', 'post', 'article', 'content'].includes(label.toLowerCase())) score += 1;
    
    // Trending topic relevance
    if (analysis && analysis.labels && analysis.labels.trending) {
      const isTrending = analysis.labels.trending.some(trend => 
        trend.toLowerCase().includes(label.toLowerCase())
      );
      if (isTrending) score += 2;
    }
    
    return score;
  }
}

module.exports = new SmartLabelingService();