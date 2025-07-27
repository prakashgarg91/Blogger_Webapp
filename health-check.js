/* eslint-env node */
import axios from 'axios';
import * as dotenv from 'dotenv';

dotenv.config();

const VITE_GEMINI_API_KEY = process.env.VITE_GEMINI_API_KEY;
const VITE_PERPLEXITY_API_KEY = process.env.VITE_PERPLEXITY_API_KEY;

const BASE_URL_BLOGGER = 'https://www.googleapis.com/blogger/v3';
const BASE_URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${VITE_GEMINI_API_KEY}`;
const BASE_URL_PERPLEXITY = 'https://api.perplexity.ai/chat/completions';

async function checkApiHealth() {
  console.log('--- API Health Check ---');

  // Check Blogger API (requires a valid access token, which CLI won't have easily)
  // For a true CLI health check, you'd need a way to provide an access token.
  // For now, we'll just check if the base URL is reachable.
  try {
    await axios.get(`${BASE_URL_BLOGGER}/blogs/byurl?url=http://example.blogspot.com`, {
      timeout: 5000,
    });
    console.log('Blogger API: OK (Base URL reachable)');
  } catch (error) {
    console.error('Blogger API: Failed', error.message);
  }

  // Check Gemini API
  try {
    await axios.post(
      BASE_URL_GEMINI,
      {
        contents: [{ parts: [{ text: 'test' }] }],
      },
      {
        timeout: 5000,
      }
    );
    console.log('Gemini API: OK');
  } catch (error) {
    console.error('Gemini API: Failed', error.message);
  }

  // Check Perplexity API
  try {
    await axios.post(
      BASE_URL_PERPLEXITY,
      {
        model: 'llama-3-sonar-small-32k-online',
        messages: [
          { role: 'system', content: 'You are a helpful assistant.' },
          { role: 'user', content: 'test' },
        ],
      },
      {
        headers: {
          Authorization: `Bearer ${VITE_PERPLEXITY_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 5000,
      }
    );
    console.log('Perplexity API: OK');
  } catch (error) {
    console.error('Perplexity API: Failed', error.message);
  }

  console.log('------------------------');
}

checkApiHealth();
