import axios from 'axios';

// AI Provider configurations
const AI_PROVIDERS = {
  GEMINI: 'gemini',
  PERPLEXITY: 'perplexity',
  OPENAI: 'openai',
  CLAUDE: 'claude'
};

// Available AI Models across all providers
export const AI_MODELS = {
  // Gemini Models
  'gemini-1.5-flash': {
    name: 'Gemini 1.5 Flash',
    provider: AI_PROVIDERS.GEMINI,
    description: 'Fast & Efficient - Best for quick tasks',
    category: 'Google AI'
  },
  'gemini-1.5-pro': {
    name: 'Gemini 1.5 Pro',
    provider: AI_PROVIDERS.GEMINI,
    description: 'High Quality - Best for complex tasks',
    category: 'Google AI'
  },
  'gemini-1.0-pro': {
    name: 'Gemini 1.0 Pro',
    provider: AI_PROVIDERS.GEMINI,
    description: 'Stable - Reliable performance',
    category: 'Google AI'
  },
  
  // Perplexity Models
  'llama-3-sonar-small-32k-online': {
    name: 'Llama 3 Sonar Small',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'Fast online search & reasoning',
    category: 'Perplexity AI'
  },
  'llama-3-sonar-large-32k-online': {
    name: 'Llama 3 Sonar Large',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'Advanced online search & reasoning',
    category: 'Perplexity AI'
  },
  'llama-3-8b-instruct': {
    name: 'Llama 3 8B Instruct',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'Efficient instruction following',
    category: 'Perplexity AI'
  },
  'llama-3-70b-instruct': {
    name: 'Llama 3 70B Instruct',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'High-quality instruction following',
    category: 'Perplexity AI'
  },
  
  // OpenAI Models
  'gpt-4o': {
    name: 'GPT-4o',
    provider: AI_PROVIDERS.OPENAI,
    description: 'Latest multimodal model - Best overall',
    category: 'OpenAI'
  },
  'gpt-4-turbo': {
    name: 'GPT-4 Turbo',
    provider: AI_PROVIDERS.OPENAI,
    description: 'Fast and efficient GPT-4',
    category: 'OpenAI'
  },
  'gpt-3.5-turbo': {
    name: 'GPT-3.5 Turbo',
    provider: AI_PROVIDERS.OPENAI,
    description: 'Fast and cost-effective',
    category: 'OpenAI'
  },
  
  // Claude Models
  'claude-3-5-sonnet-20241022': {
    name: 'Claude 3.5 Sonnet',
    provider: AI_PROVIDERS.CLAUDE,
    description: 'Latest Claude - Excellent reasoning',
    category: 'Anthropic'
  },
  'claude-3-opus-20240229': {
    name: 'Claude 3 Opus',
    provider: AI_PROVIDERS.CLAUDE,
    description: 'Most capable Claude model',
    category: 'Anthropic'
  },
  'claude-3-haiku-20240307': {
    name: 'Claude 3 Haiku',
    provider: AI_PROVIDERS.CLAUDE,
    description: 'Fast and lightweight',
    category: 'Anthropic'
  }
};

// API Keys from environment variables
const API_KEYS = {
  [AI_PROVIDERS.GEMINI]: import.meta.env.VITE_GEMINI_API_KEY,
  [AI_PROVIDERS.PERPLEXITY]: import.meta.env.VITE_PERPLEXITY_API_KEY,
  [AI_PROVIDERS.OPENAI]: import.meta.env.VITE_OPENAI_API_KEY,
  [AI_PROVIDERS.CLAUDE]: import.meta.env.VITE_CLAUDE_API_KEY
};

// Check if API key is available for a provider
const isProviderAvailable = (provider) => {
  return API_KEYS[provider] && API_KEYS[provider] !== 'YOUR_API_KEY_HERE' && API_KEYS[provider] !== '';
};

// Get available models (only for providers with valid API keys)
export const getAvailableModels = () => {
  const availableModels = {};
  
  Object.entries(AI_MODELS).forEach(([modelId, model]) => {
    if (isProviderAvailable(model.provider)) {
      availableModels[modelId] = model;
    }
  });
  
  return availableModels;
};

// Get grouped models by category
export const getModelsByCategory = () => {
  const availableModels = getAvailableModels();
  const grouped = {};
  
  Object.entries(availableModels).forEach(([modelId, model]) => {
    if (!grouped[model.category]) {
      grouped[model.category] = {};
    }
    grouped[model.category][modelId] = model;
  });
  
  return grouped;
};

// Get selected model from localStorage
export const getSelectedModel = () => {
  const saved = localStorage.getItem('selectedAIModel');
  if (saved && getAvailableModels()[saved]) {
    return saved;
  }
  
  // Default to first available model
  const available = Object.keys(getAvailableModels());
  return available.length > 0 ? available[0] : 'gemini-1.5-flash';
};

// Set selected model in localStorage
export const setSelectedModel = (modelId) => {
  if (getAvailableModels()[modelId]) {
    localStorage.setItem('selectedAIModel', modelId);
    return true;
  }
  return false;
};

// Individual provider API implementations
const providerApis = {
  [AI_PROVIDERS.GEMINI]: {
    generateContent: async (prompt, modelId) => {
      try {
        const apiKey = API_KEYS[AI_PROVIDERS.GEMINI];
        if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
          throw new Error('Gemini API key not configured');
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`;
        
        const response = await axios.post(url, {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4000,
            topP: 0.8,
            topK: 40
          }
        }, {
          timeout: 30000,
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        if (!response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
          throw new Error('Invalid response format from Gemini API');
        }
        
        return response.data.candidates[0].content.parts[0].text;
      } catch (error) {
        if (error.response) {
          const status = error.response.status;
          const message = error.response.data?.error?.message || error.message;
          
          if (status === 400) {
            throw new Error(`Gemini API error: Invalid request - ${message}`);
          } else if (status === 403) {
            throw new Error(`Gemini API error: API key invalid or quota exceeded - ${message}`);
          } else if (status === 429) {
            throw new Error(`Gemini API error: Rate limit exceeded - ${message}`);
          } else {
            throw new Error(`Gemini API error (${status}): ${message}`);
          }
        } else if (error.code === 'ECONNABORTED') {
          throw new Error('Gemini API timeout - request took too long');
        } else {
          throw new Error(`Gemini API network error: ${error.message}`);
        }
      }
    }
  },
  
  [AI_PROVIDERS.PERPLEXITY]: {
    generateContent: async (prompt, modelId) => {
      try {
        const apiKey = API_KEYS[AI_PROVIDERS.PERPLEXITY];
        if (!apiKey || apiKey === 'YOUR_PERPLEXITY_API_KEY') {
          throw new Error('Perplexity API key not configured');
        }

        const url = 'https://api.perplexity.ai/chat/completions';
        
        const response = await axios.post(url, {
          model: modelId,
          messages: [
            { role: 'system', content: 'You are a helpful AI assistant for content creation and optimization.' },
            { role: 'user', content: prompt },
          ],
          max_tokens: 4000,
          temperature: 0.7,
        }, {
          timeout: 30000,
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        });
        
        if (!response.data?.choices?.[0]?.message?.content) {
          throw new Error('Invalid response format from Perplexity API');
        }
        
        return response.data.choices[0].message.content;
      } catch (error) {
        if (error.response) {
          const status = error.response.status;
          const message = error.response.data?.error?.message || error.message;
          
          if (status === 400) {
            throw new Error(`Perplexity API error: Invalid request - ${message}`);
          } else if (status === 401) {
            throw new Error(`Perplexity API error: Invalid API key - ${message}`);
          } else if (status === 429) {
            throw new Error(`Perplexity API error: Rate limit exceeded - ${message}`);
          } else if (status === 500) {
            throw new Error(`Perplexity API error: Server error - ${message}`);
          } else {
            throw new Error(`Perplexity API error (${status}): ${message}`);
          }
        } else if (error.code === 'ECONNABORTED') {
          throw new Error('Perplexity API timeout - request took too long');
        } else {
          throw new Error(`Perplexity API network error: ${error.message}`);
        }
      }
    }
  },
  
  [AI_PROVIDERS.OPENAI]: {
    generateContent: async (prompt, modelId) => {
      const apiKey = API_KEYS[AI_PROVIDERS.OPENAI];
      const url = 'https://api.openai.com/v1/chat/completions';
      
      const response = await axios.post(url, {
        model: modelId,
        messages: [
          { role: 'system', content: 'You are a helpful AI assistant for content creation and optimization.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 4000,
        temperature: 0.7,
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });
      
      return response.data.choices[0].message.content;
    }
  },
  
  [AI_PROVIDERS.CLAUDE]: {
    generateContent: async (prompt, modelId) => {
      const apiKey = API_KEYS[AI_PROVIDERS.CLAUDE];
      const url = 'https://api.anthropic.com/v1/messages';
      
      const response = await axios.post(url, {
        model: modelId,
        max_tokens: 4000,
        messages: [
          { role: 'user', content: prompt }
        ],
      }, {
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
      });
      
      return response.data.content[0].text;
    }
  }
};

// Main AI Service
export const aiService = {
  // Generate content using selected or specified model
  generateContent: async (prompt, modelId = null) => {
    try {
      const selectedModel = modelId || getSelectedModel();
      const model = AI_MODELS[selectedModel];
      
      if (!model) {
        throw new Error(`Model ${selectedModel} not found`);
      }
      
      if (!isProviderAvailable(model.provider)) {
        throw new Error(`Provider ${model.provider} is not available (missing API key)`);
      }
      
      const provider = providerApis[model.provider];
      if (!provider) {
        throw new Error(`Provider ${model.provider} not implemented`);
      }
      
      // Add retry logic with exponential backoff
      let lastError;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          return await provider.generateContent(prompt, selectedModel);
        } catch (error) {
          lastError = error;
          console.warn(`AI generation attempt ${attempt} failed:`, error.message);
          
          // Don't retry on auth errors or quota exceeded
          if (error.response?.status === 401 || error.response?.status === 403 || 
              error.response?.status === 429) {
            break;
          }
          
          // Wait before retry with exponential backoff
          if (attempt < 3) {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
          }
        }
      }
      
      console.error('All AI generation attempts failed:', lastError);
      
      // Fallback to demo content if API fails
      if (import.meta.env.VITE_USE_MOCK_API === 'true' || import.meta.env.NODE_ENV === 'development') {
        console.log('Falling back to demo content due to AI API failure');
        return getDemoContent(prompt);
      }
      
      // Re-throw the error with more context
      throw new Error(`AI content generation failed: ${lastError?.message || 'Unknown error'}`);
    } catch (error) {
      console.error('Error in generateContent:', error);
      throw error;
    }
  },
  
  // Search functionality (for Perplexity and other search-capable models)
  search: async (query, modelId = null) => {
    const selectedModel = modelId || getSelectedModel();
    const model = AI_MODELS[selectedModel];
    
    // If it's a Perplexity model or online-capable model, use it for search
    if (model && (model.provider === AI_PROVIDERS.PERPLEXITY || selectedModel.includes('online'))) {
      return await aiService.generateContent(`Search and provide current information about: ${query}`, modelId);
    }
    
    // Otherwise, use regular content generation
    return await aiService.generateContent(`Provide information about: ${query}`, modelId);
  },
  
  // Get current model information
  getCurrentModel: () => {
    const modelId = getSelectedModel();
    return {
      id: modelId,
      ...AI_MODELS[modelId]
    };
  },
  
  // Get all available models
  getAvailableModels,
  getModelsByCategory,
  getSelectedModel,
  setSelectedModel,
  
  // Check if specific provider is available
  isProviderAvailable,
  
  // Get available providers
  getAvailableProviders: () => {
    return Object.values(AI_PROVIDERS).filter(isProviderAvailable);
  }
};

// Demo content generator for fallback
function getDemoContent(prompt) {
  const demoResponses = {
    labels: 'technology, artificial intelligence, machine learning, innovation, future',
    location: 'Global',
    description: 'A comprehensive exploration of cutting-edge technology and its impact on modern society, covering the latest developments in AI and digital innovation.',
    title: 'The Future of Technology: Innovations Shaping Tomorrow',
    summary: 'Discover the latest technological innovations and their transformative impact on society.',
    content: `# The Future of Technology

Technology continues to evolve at an unprecedented pace, reshaping how we live, work, and interact with the world around us.

## Current Innovations

The technological landscape is filled with breakthrough innovations that promise to revolutionize various industries.

## Looking Ahead

As we move forward, the integration of these technologies will create new opportunities and challenges that we must navigate thoughtfully.

## Conclusion

The future of technology holds immense promise for creating a better, more connected world.`
  };
  
  // Simple keyword matching for demo responses
  const lowercasePrompt = prompt.toLowerCase();
  if (lowercasePrompt.includes('label') || lowercasePrompt.includes('tag')) {
    return demoResponses.labels;
  } else if (lowercasePrompt.includes('location')) {
    return demoResponses.location;
  } else if (lowercasePrompt.includes('description')) {
    return demoResponses.description;
  } else if (lowercasePrompt.includes('title')) {
    return demoResponses.title;
  } else if (lowercasePrompt.includes('summary')) {
    return demoResponses.summary;
  } else {
    return demoResponses.content;
  }
}

export default aiService;