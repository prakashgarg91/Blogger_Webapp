import axios from 'axios';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Available Gemini models
export const GEMINI_MODELS = {
  'gemini-1.5-flash': 'Gemini 1.5 Flash (Fast & Efficient)',
  'gemini-1.5-pro': 'Gemini 1.5 Pro (High Quality)',
  'gemini-1.0-pro': 'Gemini 1.0 Pro (Stable)',
};

// Get model from localStorage or default to gemini-1.5-flash
export const getSelectedModel = () => {
  return localStorage.getItem('selectedGeminiModel') || 'gemini-1.5-flash';
};

// Set model in localStorage
export const setSelectedModel = (model) => {
  localStorage.setItem('selectedGeminiModel', model);
};

export const geminiApi = {
  generateContent: async (prompt, model = null) => {
    try {
      const selectedModel = model || getSelectedModel();
      const BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${API_KEY}`;
      
      const response = await axios.post(BASE_URL, {
        contents: [{ parts: [{ text: prompt }] }],
      });
      return response.data.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error('Error generating content with Gemini API:', error);
      throw error;
    }
  },
  
  // Get current selected model
  getSelectedModel,
  
  // Set selected model
  setSelectedModel,
  
  // Get available models
  getAvailableModels: () => GEMINI_MODELS,
};
