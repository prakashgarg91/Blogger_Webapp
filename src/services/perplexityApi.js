import axios from 'axios';

const API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY;
const BASE_URL = 'https://api.perplexity.ai/chat/completions';

export const perplexityApi = {
  search: async query => {
    try {
      const response = await axios.post(
        BASE_URL,
        {
          model: 'llama-3-sonar-small-32k-online', // Or another appropriate model
          messages: [
            { role: 'system', content: 'You are a helpful assistant.' },
            { role: 'user', content: query },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${API_KEY}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error searching with Perplexity API:', error);
      throw error;
    }
  },
};
