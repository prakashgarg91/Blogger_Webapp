import axios from 'axios';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const BASE_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${API_KEY}`;

export const geminiApi = {
  generateContent: async (prompt) => {
    try {
      const response = await axios.post(BASE_URL, {
        contents: [{ parts: [{ text: prompt }] }],
      });
      return response.data.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error('Error generating content with Gemini API:', error);
      throw error;
    }
  },
};
