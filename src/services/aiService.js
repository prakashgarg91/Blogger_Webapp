import axios from 'axios';
import { errorHandler, AppError, ERROR_TYPES, ERROR_SEVERITY } from '../utils/errorHandler.js';
import { apiRateLimiter } from '../utils/security.js';
import { monitoring } from '../utils/monitoring.js';

// AI Provider configurations
const AI_PROVIDERS = {
  GEMINI: 'gemini',
  PERPLEXITY: 'perplexity',
  OPENAI: 'openai',
  CLAUDE: 'claude',
};

// Available AI Models across all providers
export const AI_MODELS = {
  // Gemini Models
  'gemini-1.5-flash': {
    name: 'Gemini 1.5 Flash',
    provider: AI_PROVIDERS.GEMINI,
    description: 'Fast & Efficient - Best for quick tasks',
    category: 'Google AI',
  },
  'gemini-1.5-pro': {
    name: 'Gemini 1.5 Pro',
    provider: AI_PROVIDERS.GEMINI,
    description: 'High Quality - Best for complex tasks',
    category: 'Google AI',
  },
  'gemini-1.0-pro': {
    name: 'Gemini 1.0 Pro',
    provider: AI_PROVIDERS.GEMINI,
    description: 'Stable - Reliable performance',
    category: 'Google AI',
  },

  // Perplexity Models
  'llama-3-sonar-small-32k-online': {
    name: 'Llama 3 Sonar Small',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'Fast online search & reasoning',
    category: 'Perplexity AI',
  },
  'llama-3-sonar-large-32k-online': {
    name: 'Llama 3 Sonar Large',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'Advanced online search & reasoning',
    category: 'Perplexity AI',
  },
  'llama-3-8b-instruct': {
    name: 'Llama 3 8B Instruct',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'Efficient instruction following',
    category: 'Perplexity AI',
  },
  'llama-3-70b-instruct': {
    name: 'Llama 3 70B Instruct',
    provider: AI_PROVIDERS.PERPLEXITY,
    description: 'High-quality instruction following',
    category: 'Perplexity AI',
  },

  // OpenAI Models
  'gpt-4o': {
    name: 'GPT-4o',
    provider: AI_PROVIDERS.OPENAI,
    description: 'Latest multimodal model - Best overall',
    category: 'OpenAI',
  },
  'gpt-4-turbo': {
    name: 'GPT-4 Turbo',
    provider: AI_PROVIDERS.OPENAI,
    description: 'Fast and efficient GPT-4',
    category: 'OpenAI',
  },
  'gpt-3.5-turbo': {
    name: 'GPT-3.5 Turbo',
    provider: AI_PROVIDERS.OPENAI,
    description: 'Fast and cost-effective',
    category: 'OpenAI',
  },

  // Claude Models
  'claude-3-5-sonnet-20241022': {
    name: 'Claude 3.5 Sonnet',
    provider: AI_PROVIDERS.CLAUDE,
    description: 'Latest Claude - Excellent reasoning',
    category: 'Anthropic',
  },
  'claude-3-opus-20240229': {
    name: 'Claude 3 Opus',
    provider: AI_PROVIDERS.CLAUDE,
    description: 'Most capable Claude model',
    category: 'Anthropic',
  },
  'claude-3-haiku-20240307': {
    name: 'Claude 3 Haiku',
    provider: AI_PROVIDERS.CLAUDE,
    description: 'Fast and lightweight',
    category: 'Anthropic',
  },
};

// API Keys from environment variables
const API_KEYS = {
  [AI_PROVIDERS.GEMINI]: import.meta.env.VITE_GEMINI_API_KEY,
  [AI_PROVIDERS.PERPLEXITY]: import.meta.env.VITE_PERPLEXITY_API_KEY,
  [AI_PROVIDERS.OPENAI]: import.meta.env.VITE_OPENAI_API_KEY,
  [AI_PROVIDERS.CLAUDE]: import.meta.env.VITE_CLAUDE_API_KEY,
};

// Check if API key is available for a provider
const isProviderAvailable = provider => {
  return (
    API_KEYS[provider] && API_KEYS[provider] !== 'YOUR_API_KEY_HERE' && API_KEYS[provider] !== ''
  );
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
export const setSelectedModel = modelId => {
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
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`;

        const response = await axios.post(
          url,
          {
            contents: [{ parts: [{ text: prompt }] }],
          },
          {
            timeout: 30000, // 30 second timeout
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        if (!response.data?.candidates?.[0]?.content?.parts?.[0]?.text) {
          throw new AppError(
            'Invalid response format from Gemini API',
            ERROR_TYPES.API,
            ERROR_SEVERITY.MEDIUM,
            { response: response.data }
          );
        }

        return response.data.candidates[0].content.parts[0].text;
      } catch (error) {
        if (error.code === 'ECONNABORTED') {
          throw new AppError(
            'Request timed out. Please try again.',
            ERROR_TYPES.NETWORK,
            ERROR_SEVERITY.MEDIUM,
            { provider: 'gemini', timeout: true }
          );
        }

        if (error.response?.status === 401) {
          throw new AppError(
            'Invalid API key for Gemini. Please check your configuration.',
            ERROR_TYPES.AUTHENTICATION,
            ERROR_SEVERITY.HIGH,
            { provider: 'gemini', status: 401 }
          );
        }

        if (error.response?.status === 429) {
          throw new AppError(
            'Rate limit exceeded for Gemini API. Please wait before trying again.',
            ERROR_TYPES.API,
            ERROR_SEVERITY.MEDIUM,
            { provider: 'gemini', rateLimited: true }
          );
        }

        throw error;
      }
    },
  },

  [AI_PROVIDERS.PERPLEXITY]: {
    generateContent: async (prompt, modelId) => {
      const apiKey = API_KEYS[AI_PROVIDERS.PERPLEXITY];
      const url = 'https://api.perplexity.ai/chat/completions';

      const response = await axios.post(
        url,
        {
          model: modelId,
          messages: [
            {
              role: 'system',
              content: 'You are a helpful AI assistant for content creation and optimization.',
            },
            { role: 'user', content: prompt },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.choices[0].message.content;
    },
  },

  [AI_PROVIDERS.OPENAI]: {
    generateContent: async (prompt, modelId) => {
      const apiKey = API_KEYS[AI_PROVIDERS.OPENAI];
      const url = 'https://api.openai.com/v1/chat/completions';

      const response = await axios.post(
        url,
        {
          model: modelId,
          messages: [
            {
              role: 'system',
              content: 'You are a helpful AI assistant for content creation and optimization.',
            },
            { role: 'user', content: prompt },
          ],
          max_tokens: 4000,
          temperature: 0.7,
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data.choices[0].message.content;
    },
  },

  [AI_PROVIDERS.CLAUDE]: {
    generateContent: async (prompt, modelId) => {
      const apiKey = API_KEYS[AI_PROVIDERS.CLAUDE];
      const url = 'https://api.anthropic.com/v1/messages';

      const response = await axios.post(
        url,
        {
          model: modelId,
          max_tokens: 4000,
          messages: [{ role: 'user', content: prompt }],
        },
        {
          headers: {
            'x-api-key': apiKey,
            'Content-Type': 'application/json',
            'anthropic-version': '2023-06-01',
          },
        }
      );

      return response.data.content[0].text;
    },
  },
};

// Main AI Service
export const aiService = {
  // Generate content using selected or specified model
  generateContent: async (prompt, modelId = null) => {
    const startTime = performance.now();

    try {
      // Rate limiting check
      if (!apiRateLimiter.isAllowed('ai_service')) {
        throw new AppError(
          'Too many requests. Please wait before making another request.',
          ERROR_TYPES.API,
          ERROR_SEVERITY.MEDIUM,
          { rateLimited: true }
        );
      }

      const selectedModel = modelId || getSelectedModel();
      const model = AI_MODELS[selectedModel];

      if (!model) {
        throw new AppError(
          `AI model ${selectedModel} not found`,
          ERROR_TYPES.VALIDATION,
          ERROR_SEVERITY.MEDIUM,
          { requestedModel: selectedModel, availableModels: Object.keys(AI_MODELS) }
        );
      }

      if (!isProviderAvailable(model.provider)) {
        throw new AppError(
          `AI provider ${model.provider} is not available. Please check your API configuration.`,
          ERROR_TYPES.AUTHENTICATION,
          ERROR_SEVERITY.HIGH,
          { provider: model.provider, model: selectedModel }
        );
      }

      const provider = providerApis[model.provider];
      if (!provider) {
        throw new AppError(
          `AI provider ${model.provider} not implemented`,
          ERROR_TYPES.SYSTEM,
          ERROR_SEVERITY.CRITICAL,
          { provider: model.provider }
        );
      }

      // Track the API call
      monitoring.trackApiCall(
        `ai/${model.provider}`,
        'POST',
        0, // Will be updated below
        0, // Will be updated below
        { model: selectedModel, provider: model.provider }
      );

      const result = await provider.generateContent(prompt, selectedModel);
      const duration = performance.now() - startTime;

      // Track successful API call
      monitoring.trackApiCall(`ai/${model.provider}`, 'POST', duration, 200, {
        model: selectedModel,
        provider: model.provider,
        success: true,
      });

      return result;
    } catch (error) {
      const duration = performance.now() - startTime;

      // Handle and track the error
      const userMessage = errorHandler.handleError(error, {
        operation: 'ai_content_generation',
        model: modelId,
        prompt: prompt?.substring(0, 100) + '...', // Truncated for privacy
      });

      // Track failed API call
      monitoring.trackApiCall(
        `ai/${modelId || 'unknown'}`,
        'POST',
        duration,
        error.response?.status || 0,
        {
          model: modelId,
          success: false,
          error: error.message,
          fallbackUsed: import.meta.env.VITE_USE_MOCK_API === 'true',
        }
      );

      // Fallback to demo content if API fails and mock is enabled
      if (import.meta.env.VITE_USE_MOCK_API === 'true') {
        console.warn('Using fallback demo content due to API error');
        monitoring.trackEvent('feature_usage', 'fallback_content_used', {
          reason: 'api_error',
          originalError: error.message,
        });
        return getDemoContent(prompt);
      }

      // Re-throw as AppError for consistent error handling
      throw new AppError(userMessage, ERROR_TYPES.API, ERROR_SEVERITY.MEDIUM, {
        originalError: error.message,
      });
    }
  },

  // Search functionality (for Perplexity and other search-capable models)
  search: async (query, modelId = null) => {
    const selectedModel = modelId || getSelectedModel();
    const model = AI_MODELS[selectedModel];

    // If it's a Perplexity model or online-capable model, use it for search
    if (model && (model.provider === AI_PROVIDERS.PERPLEXITY || selectedModel.includes('online'))) {
      return await aiService.generateContent(
        `Search and provide current information about: ${query}`,
        modelId
      );
    }

    // Otherwise, use regular content generation
    return await aiService.generateContent(`Provide information about: ${query}`, modelId);
  },

  // Get current model information
  getCurrentModel: () => {
    const modelId = getSelectedModel();
    return {
      id: modelId,
      ...AI_MODELS[modelId],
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
  },
};

// Demo content generator for fallback
function getDemoContent(prompt) {
  const demoResponses = {
    labels: 'technology, artificial intelligence, machine learning, innovation, future',
    location: 'Global',
    description:
      'A comprehensive exploration of cutting-edge technology and its impact on modern society, covering the latest developments in AI and digital innovation.',
    title: 'The Future of Technology: Innovations Shaping Tomorrow',
    summary:
      'Discover the latest technological innovations and their transformative impact on society.',
    content: `# The Future of Technology

Technology continues to evolve at an unprecedented pace, reshaping how we live, work, and interact with the world around us.

## Current Innovations

The technological landscape is filled with breakthrough innovations that promise to revolutionize various industries.

## Looking Ahead

As we move forward, the integration of these technologies will create new opportunities and challenges that we must navigate thoughtfully.

## Conclusion

The future of technology holds immense promise for creating a better, more connected world.`,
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
