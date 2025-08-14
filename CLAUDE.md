# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Architecture

This is a full-stack Blogger management webapp with advanced AI integration and automation features:
- **Frontend**: React 18 (Vite) with TailwindCSS and comprehensive UI component system
- **Backend**: Node.js/Express with MongoDB for scheduling, configuration management, and analytics
- **APIs**: Google Blogger API, Gemini AI, Perplexity for content generation, Google Trends
- **Authentication**: Google OAuth2 for Blogger access with demo mode support
- **Database**: MongoDB with Mongoose ODM for data modeling
- **Scheduling**: Node-cron for automated publishing and content management

### Key Components
- Frontend handles Blogger API interactions with centralized service layer
- Backend provides RESTful APIs for scheduling, analytics, and AI-powered features
- MongoDB stores scheduled posts, configuration versions, audit logs, and analytics data
- Comprehensive AI integration for content generation, SEO optimization, and smart labeling
- Advanced UI component library with consistent design patterns

## Development Commands

### Setup & Installation
```bash
# Install all dependencies (frontend + backend)
npm run install:all

# Or install separately:
npm install                    # Frontend dependencies
cd backend && npm install      # Backend dependencies
```

### Development Servers
```bash
# Start frontend development server
npm run dev                    # Runs on http://localhost:5173

# Start backend server (separate terminal)
cd backend && node index.js   # Runs on http://localhost:5000
```

### Testing
```bash
npm test                      # Run all Jest tests
npm run test:watch           # Run tests in watch mode
npm run test:coverage        # Run tests with coverage report
npm run test:e2e            # Run end-to-end tests
npm run health-check        # Check API health status
```

### Build & Deployment
```bash
npm run build               # Production build
npm run build:prod          # Production build with NODE_ENV=production
npm run preview            # Preview production build

# Deployment scripts (Windows batch files)
npm run deploy:local        # Deploy locally
npm run deploy:aws          # Deploy to AWS
npm run deploy:azure        # Deploy to Azure  
npm run deploy:gcp          # Deploy to GCP
```

### Code Quality
```bash
npm run lint               # Run ESLint
```

## Architecture Patterns

### State Management
- **AuthContext**: Global authentication state (user, accessToken)
- **Component State**: Local state with useState hooks
- **API Services**: Centralized in `src/services/` directory

### API Integration
- **bloggerApi.js**: Google Blogger API interactions
- **geminiApi.js**: Google Gemini AI content generation
- **perplexityApi.js**: Perplexity content research
- **aiService.js**: Unified AI service abstraction

### Backend Services (Node.js)
- **autoBlogService**: Autonomous blog post generation and publishing with AI integration
- **schedulingService**: Cron-based scheduled publishing with failure handling
- **seoService**: SEO optimization, keyword research, and content analysis
- **configurationService**: Configuration management with versioning and RBAC
- **analyticsService**: Blog analytics, performance tracking, and engagement metrics
- **smartLabelingService**: AI-powered content categorization and tagging
- **imageAutomationService**: Automated image processing and optimization
- **contentRefreshingService**: Automated content updates and maintenance
- **googleTrendsService**: Trending topics analysis for content strategy

### Database Models
- **ScheduledPost**: Posts scheduled for future publishing with status tracking
- **ConfigVersion**: Configuration versioning with rollback capabilities
- **AuditLog**: Comprehensive system activity logging with user tracking
- **ImageMetadata**: Image processing and optimization tracking
- **ImageAnalytics**: Image performance and engagement metrics
- **LabelAnalytics**: Content categorization and tagging analytics
- **TrendingTopics**: Google Trends data for content planning

## Key Features

### Auto-Blogging System
- AI-powered content generation using Gemini/Perplexity
- Automated scheduling and publishing
- SEO optimization with keyword research
- Content refresh and updates
- Fallback mechanisms for API failures

### Advanced UI Components
- Modern button system with variants and states
- Rich text editor (React Quill) for post content
- Bulk operations for posts (publish, delete, update labels)
- Responsive design with mobile support
- Health check dashboard for system monitoring

### Configuration Management
- Version-controlled configuration with rollback capability
- Role-based access control (RBAC)
- Audit logging for all configuration changes
- Validation engine for configuration integrity

## File Structure Highlights

```
src/
├── components/           # React components
│   ├── ui/              # Reusable UI components (Button, IconButton, etc.)
│   ├── AutoBlogDashboard.jsx  # Auto-blogging management
│   ├── AutoBlogConfig.jsx     # Auto-blog configuration
│   └── ...
├── services/            # API integration
├── context/             # React Context providers
├── hooks/               # Custom React hooks
└── utils/               # Utility functions

backend/
├── services/            # Business logic services
├── routes/              # Express routes
├── models/              # MongoDB schemas
└── middleware/          # Express middleware
```

## Environment Variables

### Frontend (.env)
```
VITE_GOOGLE_CLIENT_ID=your-google-client-id
VITE_GEMINI_API_KEY=your-gemini-api-key
VITE_PERPLEXITY_API_KEY=your-perplexity-api-key
```

### Backend (backend/.env)
```
MONGODB_URI=mongodb://localhost:27017/blogger_webapp
PORT=5000
NODE_ENV=development
```

### Required Setup
- **MongoDB**: Must be running locally or provide cloud connection URI
- **Google OAuth**: Requires Google Cloud Console setup for OAuth2 credentials
- **AI API Keys**: Gemini and Perplexity API keys for content generation features
- **Demo Mode**: Available for development without real OAuth setup

## Testing Strategy

- **Jest**: Unit and integration testing with jsdom environment
- **React Testing Library**: Component testing with user interaction focus
- **Babel**: ES6/JSX transformation for tests with babel-jest
- **E2E Tests**: Full application flow testing with custom test runner
- **Health Checks**: API availability monitoring with service status endpoints
- **Test Coverage**: Coverage reports with detailed metrics
- **Mocking**: Comprehensive mocking for AI services and external APIs
- **Test Configuration**: Custom Jest setup with @testing-library/jest-dom

## Development Guidelines

### Component Development
- Use functional components with hooks exclusively
- Follow the comprehensive UI component system in `src/components/ui/`
- All components exported through centralized index.js for consistency
- Implement responsive design with TailwindCSS utility classes
- Use proper error boundaries, loading states, and skeleton screens
- Follow established patterns for Button, Modal, Toast, and form components

### API Integration
- Centralize all API calls in `src/services/` directory
- Use Axios for HTTP requests with consistent error handling
- Implement proper authentication headers for Blogger API calls
- Add retry logic and fallback mechanisms for AI services
- Mock all external services for testing purposes
- Handle rate limiting and quota management for AI APIs

### Backend Development
- Follow service-oriented architecture with Express.js
- Use Mongoose ODM for MongoDB interactions with proper schema validation
- Implement comprehensive error logging and monitoring
- Follow RBAC patterns with middleware-based authentication
- Use node-cron for scheduled tasks with proper error handling
- Implement health check endpoints for service monitoring

## Special Notes

- **Development Mode**: Supports both real Google OAuth and demo mode for local development
- **Port Configuration**: Backend runs on port 5000, frontend on port 5173 (configurable)
- **Database Dependency**: MongoDB connection required for scheduling, analytics, and configuration features
- **AI Integration**: Requires valid API keys for Gemini and Perplexity for full functionality
- **Multi-Cloud Support**: Deployment scripts support AWS, Azure, and GCP platforms
- **Windows Compatibility**: Includes .bat files for Windows development environment
- **Docker Support**: Full containerization with development and production configurations
- **Monitoring**: Comprehensive health checks and service monitoring capabilities

## Advanced Features

### Smart Labeling System
- AI-powered automatic content categorization
- Custom label suggestion based on content analysis
- Bulk labeling operations with intelligent recommendations

### Auto-Blogging Platform
- Autonomous content generation with AI integration
- Scheduled publishing with fallback mechanisms
- SEO optimization and keyword research automation
- Content refresh and update automation

### Analytics Dashboard
- Real-time engagement metrics and performance tracking
- Image analytics with optimization recommendations
- Label effectiveness analysis and trending topics monitoring
- Custom reporting and data visualization

### Configuration Management
- Version-controlled configuration with rollback capabilities
- Role-based access control with audit logging
- Validation engine for configuration integrity
- Automated backup and recovery procedures