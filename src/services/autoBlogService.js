import cron from 'node-cron';
import axios from 'axios';
import { google } from 'googleapis';
import { validateContent } from './contentValidator.js';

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

// Initialize APIs
const blogger = google.blogger({
  version: 'v3',
  auth: process.env.BLOGGER_API_KEY
});

class AutoBlogService {
  constructor() {
    this.scheduler = null;
    this.logFile = 'auto-blog.log';
  }

  start() {
    this.scheduler = cron.schedule(config.schedule, async () => {
      try {
        this.log('Starting automated blog post generation');
        
        // Topic Generation
        const topic = await this.generateTopic();
        this.log(`Selected topic: ${topic}`);
        
        // Content Research
        const researchData = await this.researchTopic(topic);
        this.log(`Found ${researchData.sources.length} valid sources`);
        
        // Post Generation
        const postContent = await this.generatePost(researchData);
        this.log('Post content generated');
        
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
          title: postContent.title,
          content: postContent.body,
          labels: postContent.tags,
          images: [imageUrl]
        });
        
        this.log(`Post published successfully: ${postUrl}`);
      } catch (error) {
        this.log(`Error: ${error.message}`, true);
        // Implement retry logic here
      }
    });
  }

  stop() {
    if (this.scheduler) {
      this.scheduler.stop();
    }
  }

  async generateTopic() {
    try {
      const response = await axios.post(
        'https://api.perplexity.ai/search',
        config.topicGeneration.perplexityParams,
        {
          headers: {
            'Authorization': `Bearer ${process.env.VITE_PERPLEXITY_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Select random topic from results
      const topics = response.data.results.map(r => r.title);
      return topics[Math.floor(Math.random() * topics.length)];
    } catch (error) {
      throw new Error(`Topic generation failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async researchTopic(topic) {
    try {
      const response = await axios.post(
        'https://api.perplexity.ai/search',
        {
          query: topic,
          maxResults: 10,
          freshness: 'day'
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.VITE_PERPLEXITY_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      // Filter results by recency and credibility
      const now = Date.now();
      const validSources = response.data.results.filter(source => {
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
      throw new Error(`Research failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async generatePost(researchData) {
    try {
      const prompt = `
        Generate a comprehensive blog post on "${researchData.topic}" using the following sources:
        ${researchData.sources.map(s => `- ${s.title} (${s.url})`).join('\n')}
        
        Structure:
        - Introduction: Engaging hook and overview
        - Key points: 3-5 main sections with supporting evidence
        - Case studies: Real-world examples
        - Conclusion: Summary and call-to-action
        
        Tone: ${config.postGeneration.tone}
        Include SEO keywords and meta description.
      `;
      
      const response = await axios.post(
        'https://api.deepseek.com/v1/chat/completions',
        {
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 2000
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return JSON.parse(response.data.choices[0].message.content);
    } catch (error) {
      throw new Error(`Post generation failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async generateImage(topic) {
    try {
      const response = await axios.get('https://api.unsplash.com/photos/random', {
        params: {
          query: topic,
          ...config.media.unsplashParams
        },
        headers: {
          'Authorization': `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`
        }
      });
      
      return response.data.urls.regular;
    } catch (error) {
      throw new Error(`Image generation failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async publishPost(postData) {
    try {
      const response = await blogger.posts.insert({
        blogId: process.env.BLOGGER_BLOG_ID,
        requestBody: {
          title: postData.title,
          content: postData.content,
          labels: postData.tags,
          images: postData.images,
          status: 'draft', // Change to 'live' for immediate publishing
          customMetaData: JSON.stringify({
            metaDescription: postData.metaDescription,
            seoKeywords: postData.keywords
          })
        }
      });
      
      return `https://www.blogger.com/blog/post/edit/${process.env.BLOGGER_BLOG_ID}/${response.data.id}`;
    } catch (error) {
      throw new Error(`Publishing failed: ${error.response?.data?.error || error.message}`);
    }
  }

  log(message, isError = false) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${isError ? 'ERROR: ' : ''}${message}\n`;
    // In production, use a proper logging library
    fs.appendFileSync(this.logFile, logEntry);
    console.log(logEntry);
  }
}

export default new AutoBlogService();