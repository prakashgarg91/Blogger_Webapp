# Autonomous Blogging System

A fully automated blogging solution that generates, researches, and publishes high-quality blog posts on a scheduled basis using AI-powered content generation and multiple API integrations.

## 🚀 Features

### Core Functionality
- **Automated Topic Generation**: Uses Perplexity AI to discover trending topics in real-time
- **Intelligent Content Research**: Gathers current articles, statistics, and authoritative sources
- **AI-Powered Writing**: DeepSeek AI generates coherent, SEO-optimized blog posts
- **Automatic Media Enhancement**: Integrates with Unsplash for relevant featured images
- **Seamless Publishing**: Direct integration with Blogger API v3 for automatic publishing
- **Content Quality Validation**: Multi-layer validation before publishing
- **Configurable Scheduling**: Flexible cron-based scheduling system

### Advanced Features
- **Topic Blacklisting**: Avoid unwanted content categories
- **Tone Customization**: Professional, casual, humorous, or authoritative writing styles
- **Approval Workflows**: Optional manual review before publishing
- **Error Recovery**: Robust retry mechanisms and failure handling
- **Comprehensive Logging**: Detailed logs for monitoring and debugging
- **Real-time Dashboard**: Monitor service status and performance

## 📋 Prerequisites

### API Keys Required
```env
VITE_PERPLEXITY_API_KEY=your_perplexity_api_key
DEEPSEEK_API_KEY=your_deepseek_api_key
UNSPLASH_ACCESS_KEY=your_unsplash_access_key
BLOGGER_API_KEY=your_blogger_api_key
BLOGGER_BLOG_ID=your_blog_id
```

### System Requirements
- Node.js 16+ 
- npm or yarn package manager
- Active internet connection
- Valid API credentials for all services

## 🛠️ Installation

### 1. Clone and Install Dependencies
```bash
git clone <repository-url>
cd blogger_webapp
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and add your API keys:
```bash
cp .env.example .env
# Edit .env with your API credentials
```

### 3. Setup API Credentials

#### Perplexity AI
1. Visit [Perplexity AI API](https://docs.perplexity.ai/)
2. Sign up and obtain API key
3. Add to `.env` as `VITE_PERPLEXITY_API_KEY`

#### DeepSeek AI
1. Visit [DeepSeek Platform](https://platform.deepseek.com/)
2. Create account and generate API key
3. Add to `.env` as `DEEPSEEK_API_KEY`

#### Unsplash
1. Visit [Unsplash Developers](https://unsplash.com/developers)
2. Create application and get access key
3. Add to `.env` as `UNSPLASH_ACCESS_KEY`

#### Google Blogger API
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Enable Blogger API v3
3. Create credentials (API key)
4. Add to `.env` as `BLOGGER_API_KEY` and `BLOGGER_BLOG_ID`

## 🚀 Usage

### Start the Application
```bash
# Development mode
npm run dev

# Production mode
npm run build:prod
npm start
```

### Access the Dashboard
1. Navigate to `http://localhost:5173/auto-blog`
2. Configure your preferences in `/auto-blog/config`
3. Start the autonomous blogging service

### Configuration Options

#### Scheduling
- **Daily**: Posts at specified time each day
- **Weekly**: Posts on specific day of week
- **Monthly**: Posts on specific date each month
- **Custom**: Use cron expressions for complex schedules

#### Content Settings
- **Tone**: Professional, Casual, Humorous, Authoritative
- **Minimum Length**: Character count requirements
- **Topic Blacklist**: Avoid specific subjects
- **Image Service**: Unsplash, DALL-E, or none
- **Approval Required**: Manual review before publishing

### API Endpoints

```javascript
// Configuration Management
POST /api/auto-blog/config      // Save configuration
GET  /api/auto-blog/config      // Get current configuration

// Service Control
POST /api/auto-blog/start       // Start auto-blog service
POST /api/auto-blog/stop        // Stop auto-blog service
GET  /api/auto-blog/status      // Get service status

// Manual Operations
POST /api/auto-blog/run-now     // Trigger immediate post generation
GET  /api/auto-blog/logs        // Retrieve service logs
```

## 🔧 Architecture

### Core Components

1. **AutoBlogService** (`backend/services/autoBlogService.js`)
   - Main orchestration engine
   - Handles scheduling and workflow management
   - Integrates all API services

2. **Content Validator** (`src/services/contentValidator.js`)
   - Quality assurance checks
   - Readability scoring
   - Plagiarism detection
   - SEO optimization validation

3. **Dashboard Components**
   - `AutoBlogDashboard.jsx`: Service monitoring and control
   - `AutoBlogConfig.jsx`: Configuration management UI

4. **API Integration Layer**
   - Perplexity AI for topic research
   - DeepSeek AI for content generation
   - Unsplash for image sourcing
   - Blogger API for publishing

### Data Flow
```
1. Topic Generation (Perplexity API)
   ↓
2. Content Research (Perplexity API)
   ↓
3. Post Generation (DeepSeek API)
   ↓
4. Image Enhancement (Unsplash API)
   ↓
5. Content Validation (Internal)
   ↓
6. Publishing (Blogger API)
   ↓
7. Logging & Monitoring
```

## 📊 Monitoring and Logs

### Dashboard Features
- **Service Status**: Real-time running/stopped status
- **Last Run Time**: Timestamp of most recent execution
- **Next Scheduled Run**: Upcoming execution time
- **Configuration Summary**: Current settings overview
- **Quick Actions**: Start, stop, run now buttons

### Log Analysis
Logs are stored in `logs/auto-blog.log` with timestamps:
```
[2024-01-15T09:00:00.000Z] Starting blog post generation
[2024-01-15T09:00:15.000Z] Selected topic: AI in Healthcare 2024
[2024-01-15T09:00:45.000Z] Found 5 valid sources
[2024-01-15T09:02:30.000Z] Post content generated
[2024-01-15T09:02:45.000Z] Generated featured image: https://images.unsplash.com/...
[2024-01-15T09:03:00.000Z] Post published successfully: https://blogger.com/...
```

## 🛡️ Security and Best Practices

### API Security
- Store API keys in environment variables
- Use least-privilege access for API credentials
- Implement rate limiting for API calls
- Regular credential rotation

### Content Safety
- Multi-layer content validation
- Plagiarism detection mechanisms
- Fact-checking against reliable sources
- Manual approval workflows for sensitive topics

### Error Handling
- Graceful API failure recovery
- Retry mechanisms with exponential backoff
- Comprehensive error logging
- Service health monitoring

## 🔧 Troubleshooting

### Common Issues

#### Service Won't Start
```bash
# Check logs
tail -f logs/auto-blog.log

# Verify API credentials
npm run test:credentials
```

#### API Rate Limits
- Monitor API usage in dashboard
- Implement request throttling
- Consider upgrading API plans

#### Content Quality Issues
- Adjust tone settings
- Update topic blacklist
- Review content validation rules
- Enable manual approval

#### Publishing Failures
- Verify Blogger API credentials
- Check blog permissions
- Review content length limits

## 📈 Performance Optimization

### API Efficiency
- Cache research results where possible
- Batch API requests when supported
- Implement intelligent retry logic
- Monitor API response times

### Content Quality
- Fine-tune AI prompts for better output
- Implement content templates
- Use A/B testing for different approaches
- Regular validation rule updates

## 🔮 Future Enhancements

### Planned Features
- Multi-platform publishing (WordPress, Medium)
- Advanced analytics and performance tracking
- Social media integration for promotion
- Custom AI model fine-tuning
- Multi-language content generation
- Advanced SEO optimization tools

### Integration Opportunities
- Google Analytics for performance tracking
- Social media APIs for content distribution
- Email marketing integration
- CRM system connections
- Advanced image generation (DALL-E, Midjourney)

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review the API documentation
- Contact the development team

---

**Built with ❤️ for autonomous content creators**