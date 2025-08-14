const axios = require('axios');
const fs = require('fs');
const path = require('path');

// AI Orchestration Service for Fully Automated Blogging
class AIOrchestrationService {
  constructor() {
    this.providers = {
      GEMINI: 'gemini',
      PERPLEXITY: 'perplexity',
      OPENAI: 'openai',
      CLAUDE: 'claude',
      DEEPSEEK: 'deepseek'
    };

    this.apiKeys = {
      [this.providers.GEMINI]: process.env.VITE_GEMINI_API_KEY,
      [this.providers.PERPLEXITY]: process.env.VITE_PERPLEXITY_API_KEY,
      [this.providers.OPENAI]: process.env.VITE_OPENAI_API_KEY,
      [this.providers.CLAUDE]: process.env.VITE_CLAUDE_API_KEY,
      [this.providers.DEEPSEEK]: process.env.DEEPSEEK_API_KEY
    };

    this.models = {
      // Content Generation Models
      contentGeneration: [
        { provider: 'gemini', model: 'gemini-1.5-pro', priority: 1, strengths: ['comprehensive', 'factual'] },
        { provider: 'claude', model: 'claude-3-5-sonnet-20241022', priority: 2, strengths: ['creative', 'structured'] },
        { provider: 'openai', model: 'gpt-4o', priority: 3, strengths: ['creative', 'engaging'] },
        { provider: 'deepseek', model: 'deepseek-chat', priority: 4, strengths: ['technical', 'analytical'] }
      ],
      
      // Research Models
      research: [
        { provider: 'perplexity', model: 'llama-3-sonar-large-32k-online', priority: 1, strengths: ['current', 'accurate'] },
        { provider: 'perplexity', model: 'llama-3-sonar-small-32k-online', priority: 2, strengths: ['fast', 'reliable'] }
      ],
      
      // SEO Optimization Models
      seoOptimization: [
        { provider: 'gemini', model: 'gemini-1.5-flash', priority: 1, strengths: ['fast', 'seo-friendly'] },
        { provider: 'openai', model: 'gpt-4-turbo', priority: 2, strengths: ['keyword-rich', 'optimized'] }
      ],
      
      // Quality Review Models
      qualityReview: [
        { provider: 'claude', model: 'claude-3-opus-20240229', priority: 1, strengths: ['analytical', 'thorough'] },
        { provider: 'gemini', model: 'gemini-1.5-pro', priority: 2, strengths: ['fact-checking', 'coherent'] }
      ]
    };

    this.fallbackChain = ['gemini', 'openai', 'claude', 'perplexity', 'deepseek'];
    this.logFile = path.join(__dirname, '../../logs/ai-orchestration.log');
    this.ensureLogFile();
  }

  ensureLogFile() {
    const logDir = path.dirname(this.logFile);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level.toUpperCase()}] ${message}\n`;
    
    try {
      fs.appendFileSync(this.logFile, logEntry);
    } catch (err) {
      console.error('Failed to write to log file:', err);
    }
    
    console.log(logEntry.trim());
  }

  // Check provider availability
  isProviderAvailable(provider) {
    return this.apiKeys[provider] && this.apiKeys[provider] !== 'YOUR_API_KEY_HERE' && this.apiKeys[provider] !== '';
  }

  // Get best available model for a task
  getBestModelForTask(taskType) {
    if (!this.models[taskType]) {
      throw new Error(`Unknown task type: ${taskType}`);
    }

    // Find the highest priority available model
    const availableModels = this.models[taskType].filter(model => 
      this.isProviderAvailable(model.provider)
    );

    if (availableModels.length === 0) {
      throw new Error(`No available models for task: ${taskType}`);
    }

    return availableModels.sort((a, b) => a.priority - b.priority)[0];
  }

  // Execute AI request with fallback chain
  async executeWithFallback(taskType, prompt, options = {}) {
    const availableModels = this.models[taskType]?.filter(model => 
      this.isProviderAvailable(model.provider)
    ) || [];

    if (availableModels.length === 0) {
      throw new Error(`No available models for task: ${taskType}`);
    }

    let lastError;
    for (const model of availableModels.sort((a, b) => a.priority - b.priority)) {
      try {
        this.log(`Attempting ${taskType} with ${model.provider}:${model.model}`);
        const result = await this.callProvider(model.provider, model.model, prompt, options);
        this.log(`Successfully completed ${taskType} with ${model.provider}:${model.model}`);
        return {
          result,
          model: model,
          provider: model.provider
        };
      } catch (error) {
        lastError = error;
        this.log(`Failed ${taskType} with ${model.provider}: ${error.message}`, 'warn');
        
        // Don't retry on auth/quota errors
        if (error.response?.status === 401 || error.response?.status === 403 || error.response?.status === 429) {
          continue;
        }
        
        // Wait before trying next model
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
    }

    throw new Error(`All models failed for ${taskType}: ${lastError?.message || 'Unknown error'}`);
  }

  // Call specific provider
  async callProvider(provider, model, prompt, options = {}) {
    const timeout = options.timeout || 60000;
    const temperature = options.temperature || 0.7;
    const maxTokens = options.maxTokens || 4000;

    switch (provider) {
      case this.providers.GEMINI:
        return await this.callGemini(model, prompt, { temperature, maxTokens, timeout });
      
      case this.providers.PERPLEXITY:
        return await this.callPerplexity(model, prompt, { temperature, maxTokens, timeout });
      
      case this.providers.OPENAI:
        return await this.callOpenAI(model, prompt, { temperature, maxTokens, timeout });
      
      case this.providers.CLAUDE:
        return await this.callClaude(model, prompt, { temperature, maxTokens, timeout });
      
      case this.providers.DEEPSEEK:
        return await this.callDeepSeek(model, prompt, { temperature, maxTokens, timeout });
      
      default:
        throw new Error(`Unknown provider: ${provider}`);
    }
  }

  async callGemini(model, prompt, options) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.apiKeys.gemini}`;
    
    const response = await axios.post(url, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: options.temperature,
        maxOutputTokens: options.maxTokens,
        topP: 0.8,
        topK: 40
      }
    }, {
      timeout: options.timeout,
      headers: { 'Content-Type': 'application/json' }
    });
    
    return response.data.candidates[0].content.parts[0].text;
  }

  async callPerplexity(model, prompt, options) {
    const response = await axios.post('https://api.perplexity.ai/chat/completions', {
      model: model,
      messages: [
        { role: 'system', content: 'You are an expert AI assistant for content creation and research.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: options.maxTokens,
      temperature: options.temperature
    }, {
      timeout: options.timeout,
      headers: {
        'Authorization': `Bearer ${this.apiKeys.perplexity}`,
        'Content-Type': 'application/json'
      }
    });
    
    return response.data.choices[0].message.content;
  }

  async callOpenAI(model, prompt, options) {
    const response = await axios.post('https://api.openai.com/v1/chat/completions', {
      model: model,
      messages: [
        { role: 'system', content: 'You are an expert AI assistant for content creation and optimization.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: options.maxTokens,
      temperature: options.temperature
    }, {
      timeout: options.timeout,
      headers: {
        'Authorization': `Bearer ${this.apiKeys.openai}`,
        'Content-Type': 'application/json'
      }
    });
    
    return response.data.choices[0].message.content;
  }

  async callClaude(model, prompt, options) {
    const response = await axios.post('https://api.anthropic.com/v1/messages', {
      model: model,
      max_tokens: options.maxTokens,
      messages: [{ role: 'user', content: prompt }],
      temperature: options.temperature
    }, {
      timeout: options.timeout,
      headers: {
        'x-api-key': this.apiKeys.claude,
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01'
      }
    });
    
    return response.data.content[0].text;
  }

  async callDeepSeek(model, prompt, options) {
    const response = await axios.post('https://api.deepseek.com/v1/chat/completions', {
      model: model,
      messages: [
        { role: 'system', content: 'You are an expert AI assistant for technical content creation.' },
        { role: 'user', content: prompt }
      ],
      max_tokens: options.maxTokens,
      temperature: options.temperature
    }, {
      timeout: options.timeout,
      headers: {
        'Authorization': `Bearer ${this.apiKeys.deepseek}`,
        'Content-Type': 'application/json'
      }
    });
    
    return response.data.choices[0].message.content;
  }

  // Orchestrated content generation pipeline
  async generateComprehensiveContent(topic, requirements = {}) {
    const pipeline = [];

    try {
      // Phase 1: Research
      this.log(`Starting comprehensive content generation for: ${topic}`);
      const researchResult = await this.executeWithFallback('research', 
        `Research the latest information, trends, and developments about "${topic}". 
         Provide current statistics, expert insights, and recent news. 
         Focus on accuracy and recency. Return structured research data.`,
        { maxTokens: 3000 }
      );
      pipeline.push({ phase: 'research', ...researchResult });

      // Phase 2: Content Generation
      const contentPrompt = `Create a comprehensive, engaging blog post about "${topic}" using this research:

${researchResult.result}

Requirements:
- Length: ${requirements.minWords || 1500} words minimum
- Tone: ${requirements.tone || 'professional yet engaging'}
- Include: Introduction, detailed sections with subheadings, examples, conclusion
- SEO-optimized with natural keyword integration
- Include practical insights and actionable advice
- Add relevant statistics and data points

Return as structured JSON:
{
  "title": "SEO-optimized title",
  "metaDescription": "150-character meta description",
  "introduction": "Engaging introduction paragraph",
  "sections": [
    {
      "heading": "Section heading",
      "content": "Section content with examples and insights"
    }
  ],
  "conclusion": "Strong conclusion with call-to-action",
  "keywords": ["primary keyword", "secondary keyword"],
  "tags": ["tag1", "tag2", "tag3"],
  "readingTime": "estimated reading time"
}`;

      const contentResult = await this.executeWithFallback('contentGeneration', contentPrompt, { maxTokens: 4000 });
      pipeline.push({ phase: 'contentGeneration', ...contentResult });

      // Phase 3: SEO Optimization
      const seoPrompt = `Optimize this blog post content for SEO while maintaining readability:

${contentResult.result}

Enhance:
- Title for click-through rate and keyword targeting
- Meta description for search snippets
- Heading structure (H1, H2, H3) for better organization
- Internal linking opportunities
- Featured snippets optimization
- Keyword density optimization
- Alt text suggestions for images

Return the optimized version in the same JSON structure with SEO improvements.`;

      const seoResult = await this.executeWithFallback('seoOptimization', seoPrompt, { maxTokens: 4000 });
      pipeline.push({ phase: 'seoOptimization', ...seoResult });

      // Phase 4: Quality Review
      const reviewPrompt = `Review and improve this blog post for quality, accuracy, and engagement:

${seoResult.result}

Check for:
- Factual accuracy and credibility
- Content flow and readability
- Engagement and value to readers
- Grammar and style consistency
- Completeness of information
- Call-to-action effectiveness

Provide the final polished version with any necessary improvements.`;

      const reviewResult = await this.executeWithFallback('qualityReview', reviewPrompt, { maxTokens: 4000 });
      pipeline.push({ phase: 'qualityReview', ...reviewResult });

      this.log(`Successfully completed comprehensive content generation for: ${topic}`);

      return {
        success: true,
        topic,
        finalContent: reviewResult.result,
        pipeline,
        metadata: {
          totalModelsUsed: pipeline.length,
          providersUsed: [...new Set(pipeline.map(p => p.provider))],
          processingTime: Date.now(),
          qualityScore: this.calculateQualityScore(reviewResult.result)
        }
      };

    } catch (error) {
      this.log(`Failed to generate comprehensive content for ${topic}: ${error.message}`, 'error');
      throw error;
    }
  }

  // Calculate content quality score
  calculateQualityScore(content) {
    try {
      const parsed = typeof content === 'string' ? JSON.parse(content) : content;
      let score = 0;
      
      // Check title quality (20 points)
      if (parsed.title && parsed.title.length >= 30 && parsed.title.length <= 60) score += 20;
      else if (parsed.title && parsed.title.length > 0) score += 10;
      
      // Check meta description (15 points)
      if (parsed.metaDescription && parsed.metaDescription.length >= 120 && parsed.metaDescription.length <= 160) score += 15;
      else if (parsed.metaDescription && parsed.metaDescription.length > 0) score += 8;
      
      // Check content structure (25 points)
      if (parsed.sections && parsed.sections.length >= 3) score += 25;
      else if (parsed.sections && parsed.sections.length > 0) score += 15;
      
      // Check keywords (15 points)
      if (parsed.keywords && parsed.keywords.length >= 3) score += 15;
      else if (parsed.keywords && parsed.keywords.length > 0) score += 8;
      
      // Check tags (10 points)
      if (parsed.tags && parsed.tags.length >= 3) score += 10;
      else if (parsed.tags && parsed.tags.length > 0) score += 5;
      
      // Check conclusion (15 points)
      if (parsed.conclusion && parsed.conclusion.length >= 100) score += 15;
      else if (parsed.conclusion && parsed.conclusion.length > 0) score += 8;
      
      return score;
    } catch {
      return 50; // Default score if parsing fails
    }
  }

  // Get orchestration status
  getOrchestrationStatus() {
    const availableProviders = Object.keys(this.providers).filter(p => 
      this.isProviderAvailable(this.providers[p])
    );

    const taskCapabilities = {};
    Object.keys(this.models).forEach(taskType => {
      taskCapabilities[taskType] = this.models[taskType].filter(model => 
        this.isProviderAvailable(model.provider)
      ).length;
    });

    return {
      totalProviders: Object.keys(this.providers).length,
      availableProviders: availableProviders.length,
      providers: availableProviders,
      taskCapabilities,
      fallbackChain: this.fallbackChain.filter(p => this.isProviderAvailable(p)),
      lastUpdate: new Date().toISOString()
    };
  }
}

module.exports = new AIOrchestrationService();