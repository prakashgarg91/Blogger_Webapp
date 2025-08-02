import cron from 'node-cron';
import axios from 'axios';
import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Blogger API
const blogger = google.blogger({
  version: 'v3',
  auth: process.env.BLOGGER_API_KEY
});

import SchedulingService from './schedulingService.js';
import OnPageSeoService from './onPageSeoService.js';

class AutoBlogService {
  constructor() {
    this.scheduler = null;
    this.config = {
      schedule: '0 9 * * *',
      topicBlacklist: [],
      tone: 'professional',
      minPostLength: 1000,
      approvalRequired: false,
      imageService: 'unsplash',
      maxPostsPerDay: 1,
      blogName: 'AutoBlogger', // New config for SEO optimization
      blogUrl: 'https://example.com' // New config for SEO optimization
    };
    this.logFile = path.join(__dirname, '../../logs/auto-blog.log');
    this.configFile = path.join(__dirname, '../../auto-blog-config.json');
    this.ensureLogFile();
    this.loadConfig();
  }

  ensureLogFile() {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    if (!fs.existsSync(this.logFile)) {
      fs.writeFileSync(this.logFile, '');
    }
  }

  async loadConfig() {
    try {
      if (fs.existsSync(this.configFile)) {
        this.config = JSON.parse(fs.readFileSync(this.configFile));
      }
    } catch (error) {
      this.log(`Config load error: ${error.message}`, true);
    }
  }

  async saveConfig() {
    try {
      fs.writeFileSync(this.configFile, JSON.stringify(this.config, null, 2));
    } catch (error) {
      this.log(`Config save error: ${error.message}`, true);
    }
  }

  async updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    await this.saveConfig();
    
    // Restart scheduler with new config
    if (this.scheduler) {
      this.stop();
      this.start();
    }
  }

  getConfig() {
    return this.config;
  }

  getStatus() {
    return {
      running: this.scheduler !== null,
      lastRun: this.getLastRunTime(),
      nextRun: this.scheduler ? this.scheduler.getNextDate() : null,
      config: this.config
    };
  }

  async start() {
    if (this.scheduler) {
      this.scheduler.destroy();
    }
    
    // Get optimized schedule
    const schedule = await SchedulingService.getOptimalSchedule();
    this.log(`Using optimized schedule: ${schedule}`);
    
    this.scheduler = cron.schedule(schedule, async () => {
      try {
        await this.runBlogProcess();
      } catch (error) {
        this.log(`Scheduled run failed: ${error.message}`, true);
      }
    }, {
      scheduled: true,
      timezone: "Asia/Calcutta"
    });
    
    this.log('Auto Blog service started');
  }

  stop() {
    if (this.scheduler) {
      this.scheduler.destroy();
      this.scheduler = null;
      this.log('Auto Blog service stopped');
    }
  }

  async runNow() {
    try {
      this.log('Manual run triggered');
      await this.runBlogProcess();
      return { success: true, message: 'Blog process completed successfully' };
    } catch (error) {
      this.log(`Manual run failed: ${error.message}`, true);
      return { success: false, message: error.message };
    }
  }

  async runBlogProcess() {
    try {
      this.log('Starting blog post generation');
      
      // Topic Generation
      const topic = await this.generateTopic();
      
      // Check if trending topic needs immediate posting
      const schedule = await SchedulingService.getScheduleForTopic(topic);
      
      if (schedule === 'immediate') {
        this.log(`Trending topic detected: ${topic} - posting immediately`);
      } else {
        this.log(`Using optimized schedule for topic: ${topic}`);
      }
      if (this.isTopicBlacklisted(topic)) {
        this.log(`Skipping blacklisted topic: ${topic}`);
        return;
      }
      this.log(`Selected topic: ${topic}`);
      
      // Content Research
      const researchData = await this.researchTopic(topic);
      this.log(`Found ${researchData.sources.length} valid sources`);
      
      // Post Generation
      const postContent = await this.generatePost(researchData);
      this.log('Post content generated');
      
      // Media Enhancement
      let imageUrl = null;
      if (this.config.imageService !== 'none') {
        imageUrl = await this.generateImage(topic);
        this.log(`Generated featured image: ${imageUrl}`);
      }
      
      // Validation
      const validation = this.validateContent(postContent);
      if (!validation.valid) {
        throw new Error(`Content validation failed: ${validation.errors.join(', ')}`);
      }
      
      // On-Page SEO Optimization
      const optimizedContent = OnPageSeoService.optimizeContent(
        postContent,
        imageUrl,
        this.config.blogName,
        this.config.blogUrl
      );
      
      // Publishing (draft if approval required)
      const postUrl = await this.publishPost({
        title: postContent.title,
        content: optimizedContent,
        labels: postContent.tags,
        images: imageUrl ? [imageUrl] : [],
        isDraft: this.config.approvalRequired
      });
      
      this.log(`Post ${this.config.approvalRequired ? 'drafted' : 'published'} successfully: ${postUrl}`);
      this.updateLastRunTime();
    } catch (error) {
      this.log(`Blog process error: ${error.message}`, true);
      throw error;
    }
  }

  isTopicBlacklisted(topic) {
    return this.config.topicBlacklist.some(blacklisted => 
      topic.toLowerCase().includes(blacklisted.toLowerCase())
    );
  }

  async generateTopic() {
    try {
      const response = await axios.post(
        'https://api.perplexity.ai/search',
        {
          query: 'trending technology and AI blog topics 2024',
          maxResults: 10,
          freshness: 'day'
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.VITE_PERPLEXITY_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        }
      );
      
      const topics = response.data.results
        .map(r => r.title)
        .filter(title => !this.isTopicBlacklisted(title));
      
      if (topics.length === 0) {
        throw new Error('No valid topics found after blacklist filtering');
      }
      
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
          query: `${topic} latest research articles statistics`,
          maxResults: 10,
          freshness: 'day'
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.VITE_PERPLEXITY_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 15000
        }
      );
      
      const now = Date.now();
      const validSources = response.data.results.filter(source => {
        if (!source.published_date) return true;
        const sourceDate = new Date(source.published_date).getTime();
        const hoursOld = (now - sourceDate) / (1000 * 60 * 60);
        return hoursOld <= 48;
      }).slice(0, 5);
      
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
      const prompt = `Create a comprehensive blog post about "${researchData.topic}" using these sources:

${researchData.sources.map((s, i) => `${i+1}. ${s.title} - ${s.snippet || s.url}`).join('\n')}

Requirements:
- Tone: ${this.config.tone}
- Minimum length: ${this.config.minPostLength} characters
- Include introduction, key points with subheadings, examples, and conclusion
- Add relevant SEO keywords and meta description
- Include call-to-action

Return JSON format:
{
  "title": "SEO-optimized title",
  "body": "Full HTML formatted blog post",
  "metaDescription": "150 char meta description",
  "tags": ["tag1", "tag2", "tag3"],
  "keywords": ["keyword1", "keyword2"]
}`;

      const response = await axios.post(
        'https://api.deepseek.com/v1/chat/completions',
        {
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 3000
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );
      
      const content = response.data.choices[0].message.content;
      return JSON.parse(content);
    } catch (error) {
      throw new Error(`Post generation failed: ${error.response?.data?.error || error.message}`);
    }
  }

  async generateImage(topic) {
    try {
      if (this.config.imageService === 'unsplash') {
        const response = await axios.get('https://api.unsplash.com/photos/random', {
          params: {
            query: topic.replace(/[^a-zA-Z0-9\s]/g, ''),
            orientation: 'landscape',
            content_filter: 'high'
          },
          headers: {
            'Authorization': `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}`
          },
          timeout: 10000
        });
        
        return response.data.urls.regular;
      }
      
      return null;
    } catch (error) {
      this.log(`Image generation failed: ${error.message}`, true);
      return null; // Non-critical failure
    }
  }

  validateContent(content) {
    const errors = [];
    
    if (!content.title || content.title.length < 10) {
      errors.push('Title too short');
    }
    
    if (!content.body || content.body.length < this.config.minPostLength) {
      errors.push(`Content too short (${content.body?.length || 0}/${this.config.minPostLength})`);
    }
    
    if (!content.tags || content.tags.length === 0) {
      errors.push('No tags provided');
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }

  async publishPost(postData) {
    try {
      const response = await blogger.posts.insert({
        blogId: process.env.BLOGGER_BLOG_ID,
        requestBody: {
          title: postData.title,
          content: postData.content,
          labels: postData.labels,
          status: postData.isDraft ? 'draft' : 'live'
        }
      });
      
      return response.data.url || response.data.selfLink;
    } catch (error) {
      throw new Error(`Publishing failed: ${error.response?.data?.error || error.message}`);
    }
  }

  log(message, isError = false) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] ${isError ? 'ERROR: ' : ''}${message}\n`;
    
    try {
      fs.appendFileSync(this.logFile, logEntry);
    } catch (err) {
      console.error('Failed to write to log file:', err);
    }
    
    console.log(logEntry.trim());
  }

  getLogs() {
    try {
      if (fs.existsSync(this.logFile)) {
        return fs.readFileSync(this.logFile, 'utf8')
          .split('\n')
          .filter(Boolean)
          .slice(-100); // Last 100 log entries
      }
      return [];
    } catch (error) {
      return [`Error reading logs: ${error.message}`];
    }
  }

  updateLastRunTime() {
    try {
      const statusFile = path.join(__dirname, '../../auto-blog-status.json');
      const status = { lastRun: new Date().toISOString() };
      fs.writeFileSync(statusFile, JSON.stringify(status, null, 2));
    } catch (error) {
      this.log(`Failed to update status: ${error.message}`, true);
    }
  }

  getLastRunTime() {
    try {
      const statusFile = path.join(__dirname, '../../auto-blog-status.json');
      if (fs.existsSync(statusFile)) {
        const status = JSON.parse(fs.readFileSync(statusFile));
        return status.lastRun;
      }
    } catch (error) {
      this.log(`Failed to read status: ${error.message}`, true);
    }
    return null;
  }
}

export default new AutoBlogService();