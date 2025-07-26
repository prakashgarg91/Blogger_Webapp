import axios from 'axios';

const API_KEY = import.meta.env.VITE_PERPLEXITY_API_KEY;
const BASE_URL = 'https://api.perplexity.ai/chat/completions';

// Demo mode for Perplexity API
const isDemoMode = !API_KEY || API_KEY === 'demo-key';

// Mock responses for demo mode
const getMockResponse = (query) => {
  const responses = {
    research: {
      'AI in web development': `Based on current trends, AI is transforming web development through:

1. **Automated Code Generation**: Tools like GitHub Copilot and Tabnine are helping developers write code faster
2. **Intelligent Testing**: AI-powered testing tools can automatically detect bugs and generate test cases
3. **Design Automation**: AI tools like Framer and Figma's AI features help create responsive designs
4. **Performance Optimization**: AI algorithms optimize loading times and user experience
5. **Natural Language Processing**: Integration of chatbots and voice interfaces

**Key Statistics:**
- 73% of developers use AI tools for code assistance
- AI tools can reduce development time by 30-50%
- The AI in web development market is expected to reach $24.3 billion by 2026

**Recent Developments:**
- GPT-4 integration in development workflows
- AI-powered no-code/low-code platforms
- Automated accessibility testing
- Smart content management systems`,

      'travel destinations 2024': `Top travel destinations for 2024 based on current research:

1. **Japan**: Post-pandemic recovery, cherry blossom season, cultural experiences
2. **Portugal**: Affordable European destination, beautiful coastlines, rich history
3. **Morocco**: Diverse landscapes, cultural richness, growing tourism infrastructure
4. **New Zealand**: Adventure tourism, stunning natural beauty, sustainable travel
5. **Costa Rica**: Eco-tourism leader, biodiversity, sustainable practices

**Travel Trends:**
- Sustainable and eco-friendly travel rising by 40%
- Digital nomad destinations gaining popularity
- Wellness tourism market growing rapidly
- Local experiences preferred over mass tourism

**Budget Considerations:**
- Off-season travel can save 30-50% on costs
- Local transportation and accommodations trending
- Food tourism and culinary experiences in demand`,

      'cooking techniques': `Essential cooking techniques every chef should master:

1. **Mise en Place**: Preparation and organization before cooking
2. **Knife Skills**: Proper cutting techniques for efficiency and safety
3. **Heat Control**: Understanding temperature management for different ingredients
4. **Seasoning**: Timing and balance of flavors throughout cooking process
5. **Sauce Making**: Foundation of classical cooking techniques

**Modern Trends:**
- Sous vide cooking for precision temperature control
- Fermentation techniques gaining popularity
- Plant-based cooking innovations
- Molecular gastronomy accessible to home cooks

**Professional Tips:**
- Taste continuously during cooking process
- Understand ingredient interactions
- Master basic stock and sauce preparation
- Practice consistency in measurements and timing

**Equipment Essentials:**
- Quality knives and cutting boards
- Heavy-bottomed pans for even heat distribution
- Thermometers for accurate temperature control
- Fine-mesh strainers for smooth sauces`
    },
    
    structure: `Based on SEO best practices and user engagement data, here's the optimal blog post structure:

**Title**: [Compelling, keyword-rich headline 50-60 characters]

**Introduction** (150-200 words):
- Hook to grab attention
- Clear value proposition
- Preview of main points

**Main Content** (1500-2500 words):
- H2 subheadings every 300-400 words
- Bullet points and numbered lists
- Data and statistics to support claims
- Real-world examples and case studies

**Conclusion** (100-150 words):
- Summarize key takeaways
- Call-to-action for engagement
- Related content suggestions

**SEO Elements**:
- Meta description (150-160 characters)
- Alt text for images
- Internal linking strategy
- Long-tail keyword integration`,

    seo: `SEO optimization recommendations for maximum visibility:

**On-Page SEO**:
- Primary keyword in title, H1, and first paragraph
- LSI keywords throughout content
- Meta description optimization
- Image alt text with descriptive keywords
- Internal linking to related content

**Content Quality**:
- Original, valuable content that answers user questions
- Proper heading hierarchy (H1, H2, H3)
- Scannable format with bullet points
- Adequate content length (1500+ words for competitive topics)

**Technical SEO**:
- Fast loading speed (under 3 seconds)
- Mobile-responsive design
- Clean URL structure
- Schema markup for rich snippets

**Engagement Factors**:
- Clear calls-to-action
- Social sharing buttons
- Comment sections for interaction
- Related post suggestions`
  };

  // Simple keyword matching for demo responses
  const lowerQuery = query.toLowerCase();
  if (lowerQuery.includes('ai') || lowerQuery.includes('web') || lowerQuery.includes('development')) {
    return responses.research['AI in web development'];
  } else if (lowerQuery.includes('travel') || lowerQuery.includes('destination')) {
    return responses.research['travel destinations 2024'];
  } else if (lowerQuery.includes('cook') || lowerQuery.includes('recipe') || lowerQuery.includes('food')) {
    return responses.research['cooking techniques'];
  } else if (lowerQuery.includes('structure') || lowerQuery.includes('format')) {
    return responses.structure;
  } else if (lowerQuery.includes('seo') || lowerQuery.includes('optimization')) {
    return responses.seo;
  } else {
    return `Based on current research about "${query}":

This topic is trending and shows significant user interest. Here are the key insights:

• Growing market demand and user engagement
• Multiple angles to explore for comprehensive coverage
• Opportunity for unique perspective and valuable content
• Strong potential for social sharing and backlinks

Consider focusing on actionable advice, real-world examples, and data-driven insights to create compelling content that ranks well and provides genuine value to readers.

For more specific research, try refining your query with targeted keywords or specific aspects you'd like to explore.`;
  }
};

export const perplexityApi = {
  search: async (query) => {
    if (isDemoMode) {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      return getMockResponse(query);
    }

    try {
      const response = await axios.post(BASE_URL, {
        model: 'llama-3-sonar-small-32k-online',
        messages: [
          { role: 'system', content: 'You are a helpful research assistant. Provide comprehensive, well-researched information with current data, statistics, and actionable insights.' },
          { role: 'user', content: query },
        ],
      }, {
        headers: {
          'Authorization': `Bearer ${API_KEY}`,
          'Content-Type': 'application/json',
        },
      });
      return response.data.choices[0].message.content;
    } catch (error) {
      console.error('Error searching with Perplexity API:', error);
      throw error;
    }
  },

  // Template-based content generation
  generateWithTemplate: async (templateType, topic, customPrompt = '') => {
    const templates = {
      'how-to-guide': `Research and provide a comprehensive how-to guide about "${topic}". Include:
- Step-by-step instructions
- Common mistakes to avoid
- Required tools/materials
- Expected timeline
- Expert tips and best practices
- Troubleshooting common issues
${customPrompt}`,

      'listicle': `Create a well-researched listicle about "${topic}". Include:
- 7-10 compelling points
- Data and statistics to support each point
- Real-world examples
- Actionable advice for each item
- Current trends and developments
${customPrompt}`,

      'comparison': `Provide a detailed comparison analysis of "${topic}". Include:
- Key differences and similarities
- Pros and cons of each option
- Use cases and recommendations
- Cost comparisons where relevant
- Expert opinions and reviews
${customPrompt}`,

      'trend-analysis': `Analyze current trends related to "${topic}". Include:
- Latest developments and innovations
- Market statistics and growth data
- Future predictions and forecasts
- Industry expert opinions
- Impact on users/consumers
${customPrompt}`,

      'beginner-guide': `Create a comprehensive beginner's guide to "${topic}". Include:
- Basic concepts and terminology
- Getting started steps
- Essential knowledge for beginners
- Common beginner mistakes
- Resources for further learning
- Recommended tools for beginners
${customPrompt}`,

      'news-analysis': `Provide current news and analysis about "${topic}". Include:
- Recent developments and updates
- Impact assessment
- Expert commentary
- Future implications
- Related market/industry effects
${customPrompt}`,

      'review': `Create a detailed review/analysis of "${topic}". Include:
- Comprehensive feature analysis
- Pros and cons evaluation
- Performance assessment
- Value for money consideration
- Comparison with alternatives
- Final recommendation
${customPrompt}`
    };

    const prompt = templates[templateType] || `Research and provide comprehensive information about "${topic}". ${customPrompt}`;
    return await perplexityApi.search(prompt);
  },

  // SEO-optimized content generation
  generateSEOContent: async (topic, targetKeywords = [], contentType = 'article') => {
    const keywordString = targetKeywords.length > 0 ? `Target keywords: ${targetKeywords.join(', ')}` : '';
    
    const prompt = `Create SEO-optimized content about "${topic}" for a ${contentType}. ${keywordString}

Requirements:
- Include compelling headline suggestions (50-60 characters)
- Write meta description (150-160 characters)
- Structure content with proper H2/H3 headings
- Include relevant statistics and data
- Provide actionable insights and tips
- Suggest internal linking opportunities
- Include call-to-action recommendations
- Ensure keyword integration feels natural
- Focus on user intent and value

Please provide comprehensive, well-researched content that balances SEO optimization with genuine user value.`;

    return await perplexityApi.search(prompt);
  },

  // Blog post structure optimization
  optimizeStructure: async (topic, currentContent = '') => {
    const prompt = `Analyze and optimize the blog post structure for "${topic}". 
    ${currentContent ? `Current content: ${currentContent.substring(0, 500)}...` : ''}

Please provide:
1. Optimized headline suggestions
2. Improved content structure with headings
3. Key points that should be covered
4. SEO optimization recommendations
5. User engagement improvement suggestions
6. Content length recommendations
7. Internal linking strategy

Focus on maximizing both search engine visibility and user engagement.`;

    return await perplexityApi.search(prompt);
  }
};
