# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Architecture

This is a full-stack Blogger management webapp with:
- **Frontend**: React (Vite) with TailwindCSS for UI
- **Backend**: Node.js/Express with MongoDB for scheduled publishing and configuration management
- **APIs**: Google Blogger API, Gemini AI, Perplexity for content generation
- **Authentication**: Google OAuth2 for Blogger access

### Key Components
- Frontend handles all Blogger API interactions directly (client-side)
- Backend manages scheduled posts, auto-blogging features, and configuration versioning
- MongoDB stores scheduled posts, configuration versions, and audit logs
- AI integration for content generation and SEO optimization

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
- **autoBlogService**: Autonomous blog post generation and publishing
- **schedulingService**: Cron-based scheduled publishing
- **seoService**: SEO optimization and analysis
- **configurationService**: Configuration management with versioning
- **analyticsService**: Blog analytics and performance tracking

### Database Models
- **ScheduledPost**: Posts scheduled for future publishing
- **ConfigVersion**: Configuration versioning and rollback
- **AuditLog**: System activity logging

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
```

## Testing Strategy

- **Jest**: Unit and integration testing
- **React Testing Library**: Component testing with user interaction focus
- **E2E Tests**: Full application flow testing
- **Health Checks**: API availability monitoring
- **Test Coverage**: Aim for high coverage with meaningful tests

## Development Guidelines

### Component Development
- Use functional components with hooks
- Follow the existing UI component patterns in `src/components/ui/`
- Implement responsive design with TailwindCSS
- Add proper error boundaries and loading states

### API Integration
- Follow the pattern in `src/services/` for new API integrations
- Handle errors gracefully with user-friendly messages
- Use proper authentication headers for Blogger API calls
- Implement retry logic for transient failures

### Backend Development
- Follow the service-oriented architecture pattern
- Use MongoDB for persistent storage
- Implement proper error logging and monitoring
- Follow RBAC patterns for access control

## Special Notes

- The app supports both real Google OAuth and demo mode for development
- Backend runs on port 5000, frontend on port 5173
- MongoDB connection required for scheduling and configuration features
- Auto-blogging features require AI API keys for content generation
- Deployment scripts support multiple cloud platforms (AWS, Azure, GCP)