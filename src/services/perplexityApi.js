import axios from 'axios';

const API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY;
const BASE_URL = 'https://api.perplexity.ai'; // This is a placeholder, you'll need to find the actual Perplexity API endpoint

export const perplexityApi = {
  search: async (query) => {
    try {
      const response = await axios.post(`${BASE_URL}/search`, {
        query: query,
      }, {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error searching with Perplexity API:', error);
      throw error;
    }
  },
};
