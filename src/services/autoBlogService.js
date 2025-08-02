import cron from 'node-cron';
import { validateContent } from './contentValidator.js';
import dataSource from './dataSource.js';
import seoService from '../../backend/services/seoService.js';

// Configuration
const config = {
  schedule: '0 9 * * *', // Daily at 9 AM
  topicGeneration: {
    perplexityParams: {
      query: 'trending blog topics in technology and AI',
      maxResults: 5,
      freshness: 'day'
    }
  },
  contentResearch: {
    minSources: 3,
    maxAgeHours: 48
  },
  postGeneration: {
    tone: 'professional',
    structure: {
      sections: ['introduction', 'key_points', 'case_studies', 'conclusion']
    }
  },
  media: {
    unsplashParams: {
      orientation: 'landscape',
      contentFilter: 'high'
    }
  }
};

class AutoBlogService {
  constructor() {
    this.scheduler = null;
  }

  async runJob() {
    try {
      this.log('Starting automated blog post generation');
      
      // Keyword Strategy
      const keywords = await seoService.developKeywordStrategy('technology');
      this.log(`Developed keyword strategy: ${keywords.join(', ')}`);

      // Topic Generation
      const topic = await this.generateTopic(keywords);
      this.log(`Selected topic: ${topic}`);
      
      // Content Research
      const researchData = await this.researchTopic(topic);
      this.log(`Found ${researchData.sources.length} valid sources`);
      
      // Post Generation
      const postContent = await this.generatePost(researchData, keywords);
      this.log('Post content generated');
      
      // Content Enrichment
      const enrichedContent = await this.enrichContent(postContent);
      this.log('Content enriched with multimedia and links');

      // Media Enhancement
      const imageUrl = await this.generateImage(topic);
      this.log(`Generated featured image: ${imageUrl}`);
      
      // Validation
      const validation = validateContent(postContent);
      if (!validation.valid) {
        throw new Error(`Content validation failed: ${validation.errors.join(', ')}`);
      }
      
      // Publishing
      const postUrl = await this.publishPost({
        title: enrichedContent.title,
        content: enrichedContent.body,
        labels: enrichedContent.tags,
        images: [imageUrl]
      });
      
      this.log(`Post published successfully: ${postUrl}`);
    } catch (error) {
      this.log(`Error: ${error.message}`, true);
      // Implement retry logic here
    }
  }

  start() {
    this.scheduler = cron.schedule(config.schedule, () => this.runJob());
  }

  stop() {
    if (this.scheduler) {
      this.scheduler.stop();
    }
  }

  async generateTopic(keywords) {
    try {
      const response = await dataSource.get('perplexity-topic-search', {
        params: {
          query: `blog topics based on keywords: ${keywords.join(', ')}`,
        },
      });
      
      // Select random topic from results
      const topics = response.results.map(r => r.title);
      return topics[Math.floor(Math.random() * topics.length)];
    } catch (error) {
      throw new Error(`Topic generation failed: ${error.message}`);
    }
  }

  async researchTopic(topic) {
    try {
      const response = await dataSource.get(`perplexity-research-${topic}`);
      
      // Filter results by recency and credibility
      const now = Date.now();
      const validSources = response.results.filter(source => {
        const sourceDate = new Date(source.published_date).getTime();
        const hoursOld = (now - sourceDate) / (1000 * 60 * 60);
        return hoursOld <= config.contentResearch.maxAgeHours &&
               source.domain_authority >= 50;
      }).slice(0, config.contentResearch.minSources);
      
      return {
        topic,
        sources: validSources
      };
    } catch (error) {
      throw new Error(`Research failed: ${error.message}`);
    }
  }

  async generatePost(researchData, keywords) {
    try {
      const prompt = `
        Generate a comprehensive, SEO-optimized blog post on "${researchData.topic}" incorporating the following keywords: ${keywords.join(', ')}. Use the following sources for research:
        ${researchData.sources.map(s => `- ${s.title} (${s.url})`).join('\n')}
        
        Structure:
        - Introduction: Engaging hook and overview, naturally including the primary keyword.
        - Key points: 3-5 main sections, each targeting a secondary keyword.
        - Case studies: Real-world examples that illustrate the key points.
        - Conclusion: Summary of the main points and a strong call-to-action.
        
        Tone: ${config.postGeneration.tone}
        Include a meta title, meta description, and a list of internal and external link suggestions.
      `;
      
      const response = await dataSource.get(`deepseek-post-${researchData.topic}`, {
        params: { prompt }
      });
      return JSON.parse(response.choices[0].message.content);
    } catch (error) {
      throw new Error(`Post generation failed: ${error.message}`);
    }
  }

  async enrichContent(postContent) {
    // This is a placeholder for a more sophisticated content enrichment service.
    // In a real implementation, this would involve finding relevant images, videos,
    // and internal/external links to add to the content.
    postContent.body += '\n\n--- Enriched Content ---';
    return postContent;
  }

  async generateImage(topic) {
    try {
      const response = await dataSource.get(`unsplash-image-${topic}`);
      return response.urls.regular;
    } catch (error) {
      throw new Error(`Image generation failed: ${error.message}`);
    }
  }

  async publishPost(postData) {
    try {
      const response = await dataSource.get(`blogger-publish-${postData.title}`);
      return `https://www.blogger.com/blog/post/edit/${process.env.BLOGGER_BLOG_ID}/${response.id}`;
    } catch (error) {
      throw new Error(`Publishing failed: ${error.message}`);
    }
  }

  log(message, isError = false) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${isError ? 'ERROR: ' : ''}${message}`;
    dataSource.set(`log-${timestamp}`, logEntry);
    console.log(logEntry);
  }
}

export default new AutoBlogService();