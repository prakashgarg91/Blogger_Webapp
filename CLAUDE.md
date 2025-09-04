# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 🎯 PROJECT OVERVIEW

**Blogger Manager Webapp** - A full-stack React application for professional Blogger content management with AI-powered features, automation, and multi-platform integration.

### Architecture
- **Frontend**: React 18 + Vite + Tailwind CSS (SPA)
- **Backend**: Node.js + Express + MongoDB + Cron scheduling
- **APIs**: Google Blogger API, Gemini AI, Perplexity AI
- **Testing**: Jest + React Testing Library + E2E automation
- **Deployment**: Multi-cloud (AWS, Azure, GCP) + Docker support

## 🚀 DEVELOPMENT COMMANDS

### Essential Commands
```bash
# Development
npm run dev                 # Start dev server (localhost:5173)
npm run install:all        # Install all dependencies (frontend + backend)

# Backend
cd backend && node index.js  # Start backend service (localhost:3001)

# Build & Deploy
npm run build              # Production build
npm run build:prod         # Production build with NODE_ENV=production
npm run build:exe          # Build standalone executable

# Testing
npm test                   # Run unit tests
npm run test:watch         # Run tests in watch mode  
npm run test:coverage      # Run tests with coverage
npm run test:e2e          # Run E2E tests
npm run health-check       # API health check

# Code Quality
npm run lint              # ESLint code linting

# Multi-Cloud Deployment
npm run deploy:local      # Deploy locally
npm run deploy:aws        # Deploy to AWS
npm run deploy:azure      # Deploy to Azure  
npm run deploy:gcp        # Deploy to GCP
```

### Environment Setup
1. Copy `.env.example` to `.env` and configure:
   - `VITE_GOOGLE_CLIENT_ID` - Google OAuth client
   - `VITE_GEMINI_API_KEY` - Gemini AI API key  
   - `VITE_PERPLEXITY_API_KEY` - Perplexity API key
2. Backend `.env` requires `MONGODB_URI` and `PORT=3001`
3. Demo login available for testing without API keys

## 🏗️ ARCHITECTURE PATTERNS

### Component Architecture
- **UI Components**: Reusable components in `src/components/ui/`
- **Feature Components**: Feature-specific components in `src/components/`
- **Admin Components**: Admin interface in `src/components/admin/`
- **Services**: API integrations in `src/services/`
- **Context**: Global state management with AuthContext

### Key Architectural Patterns
```javascript
// API Service Pattern
export const bloggerApi = {
  getBlogPosts: async (blogId, accessToken) => {
    // Consistent error handling and authentication
  }
}

// Fallback Data Source Pattern  
class DataSource {
  constructor() {
    this.primarySource = memory;     // MCP integration (currently mocked)
    this.secondarySource = database; // Local fallback
  }
}

// Component Pattern with Hooks
function Component() {
  const { user, accessToken } = useAuth(); // Global auth state
  const [loading, setLoading] = useState(false); // Local state
  // Consistent loading, error, and success patterns
}
```

### State Management Strategy
- **Authentication**: React Context (`AuthContext`) for user state
- **Local State**: `useState` for component-specific state
- **Side Effects**: `useEffect` with proper dependency arrays
- **API Integration**: Centralized in service layers

## 🤖 INTELLIGENT AGENT INTEGRATION

### Available Agent Types
The project leverages Claude Code's agent system for specialized development tasks:

#### Core Development Agents
- **`frontend-lead`** - React/UI architecture and component development  
- **`backend-lead`** - Node.js/Express API and database management
- **`api-developer`** - REST API endpoints and integration patterns
- **`database-developer`** - MongoDB schema and query optimization
- **`auth-security-developer`** - OAuth, authentication, and security

#### UI/UX Specialists  
- **`ui-component-developer`** - Reusable UI components and design systems
- **`responsive-developer`** - Mobile-first responsive design
- **`accessibility-specialist`** - WCAG compliance and inclusive design
- **`bundle-optimizer`** - Build optimization and performance

#### Quality & Testing Agents
- **`automation-testing-engineer`** - Automated testing strategies
- **`unit-test-developer`** - Jest and React Testing Library tests
- **`e2e-test-developer`** - End-to-end testing with browser automation  
- **`code-reviewer`** - Code quality and best practices
- **`performance-optimizer`** - Application performance optimization

#### AI & Integration Specialists
- **`ai-integration-developer`** - Gemini and Perplexity API integrations
- **`integration-developer`** - Third-party service integrations
- **`analytics-developer`** - Analytics tracking and dashboards

#### DevOps & Deployment
- **`deployment-specialist`** - Multi-cloud deployment automation
- **`ci-cd-developer`** - Continuous integration and deployment
- **`monitoring-developer`** - Application monitoring and logging

### Agent Usage Patterns
```bash
# For new feature development
Feature Request → TodoWrite → Agent Assignment → 
frontend-lead + backend-lead → Integration → 
automation-testing-engineer → Deployment

# For UI improvements  
UI Request → ui-component-developer → 
responsive-developer → accessibility-specialist → 
Testing → Evidence Screenshots

# For API development
API Request → api-developer → database-developer → 
auth-security-developer → integration-developer → 
Testing → Documentation
```

## 🔧 MCP (MODEL CONTEXT PROTOCOL) INTEGRATION

### Available MCP Capabilities
The project has access to powerful MCP tools for enhanced development:

#### Memory & Knowledge Management
```javascript
// Store user preferences and project context
await mcp__codebase_indexing__qdrant_store({
  information: "User prefers dark theme and compact layout",
  metadata: { userId: "user123", type: "preference" }
});

// Retrieve personalized information
const userPrefs = await mcp__codebase_indexing__qdrant_find({
  query: "user preferences for UI layout"
});
```

#### Documentation & Library Integration  
```javascript
// Get up-to-date library documentation
const reactDocs = await mcp__context7__resolve_library_id({
  libraryName: "react"
});

const docs = await mcp__context7__get_library_docs({
  context7CompatibleLibraryID: reactDocs.id,
  topic: "hooks",
  tokens: 10000
});
```

#### Browser Automation & Testing
```javascript
// Automated UI testing and content generation
await mcp__puppeteer__puppeteer_navigate({
  url: "https://example.com/blog-content"
});

await mcp__puppeteer__puppeteer_screenshot({
  name: "content_research",
  width: 1920,
  height: 1080
});
```

#### Complex Problem Solving
```javascript
// Sequential thinking for complex development decisions
await mcp__sequential_thinking__sequentialthinking({
  thought: "Analyzing optimal architecture for multi-blog management",
  thoughtNumber: 1,
  totalThoughts: 5,
  nextThoughtNeeded: true
});
```

### MCP Integration Architecture
- **Primary**: MCP services for dynamic data and context
- **Fallback**: Local database for offline capability  
- **Resilience**: Automatic failover with caching
- **Testing**: Comprehensive MCP availability testing

## 🧪 TESTING STRATEGY

### Test Structure
```
src/__tests__/              # Component tests
src/services/__tests__/     # Service integration tests  
e2e-tests/                  # End-to-end test scenarios
```

### Testing Patterns
- **Unit Tests**: Jest + React Testing Library
- **Integration Tests**: API endpoint testing
- **E2E Tests**: Browser automation with custom test runner
- **MCP Testing**: Mock MCP services with availability simulation

### Testing Commands by Type
```bash
npm test -- BlogList.test.jsx    # Run specific component test
npm test -- --coverage          # Run tests with coverage report
npm run test:e2e                 # Run full E2E test suite
npm run health-check             # Test all API integrations
```

## 📦 KEY DEPENDENCIES & INTEGRATION

### Core Stack
- **React 18**: Modern React with hooks and context
- **Vite**: Fast build tool and dev server
- **Tailwind CSS**: Utility-first styling with responsive design
- **Axios**: HTTP client with interceptors and error handling
- **React Quill**: Rich text editor for content creation

### Backend Services  
- **Express**: REST API server with CORS and middleware
- **MongoDB + Mongoose**: Document database with ODM
- **node-cron**: Scheduled publishing and automation
- **Google APIs**: Blogger API and OAuth integration

### AI & External APIs
- **Gemini API**: Content generation and AI assistance
- **Perplexity API**: Content research and fact-checking
- **Google OAuth2**: Authentication and authorization

### Development & Build
- **ESLint**: Code linting with React-specific rules
- **Jest**: JavaScript testing framework  
- **Babel**: JavaScript compilation and transformation
- **Docker**: Containerization support

## 🔄 DEVELOPMENT WORKFLOWS

### Feature Development Process
1. **Planning**: Use TodoWrite tool to break down tasks
2. **Agent Assignment**: Route to appropriate specialist agents
3. **Implementation**: Follow component and service patterns
4. **Testing**: Unit tests + E2E validation + MCP integration testing
5. **Quality Gates**: Code review, performance, security validation
6. **Documentation**: Screenshot evidence for UI changes

### Common Development Tasks

#### Adding New Blog Features
1. **Backend**: Create API endpoint in `backend/routes/`
2. **Service**: Add API integration in `src/services/bloggerApi.js`
3. **Component**: Create UI component following existing patterns
4. **Testing**: Add unit tests and E2E scenarios
5. **Integration**: Use MCPs for enhanced functionality

#### UI Component Development
1. **Design**: Follow Tailwind utility patterns and responsive design
2. **Reusability**: Create in `src/components/ui/` for reusable components
3. **Accessibility**: Ensure WCAG AA compliance
4. **Testing**: Screenshot evidence for visual changes
5. **Documentation**: Add to component library

#### API Integration
1. **Authentication**: Follow OAuth patterns in existing services
2. **Error Handling**: Implement consistent try-catch patterns
3. **Caching**: Use MCP memory for intelligent caching
4. **Testing**: Mock services for unit tests, real APIs for integration tests

## 🚨 CRITICAL PATTERNS & CONVENTIONS

### Code Quality Requirements
- **No comments unless absolutely necessary** (code should be self-documenting)
- **Consistent error handling** with user-friendly messages
- **Responsive design** for all UI components
- **Secure API integration** with proper token management
- **Test coverage** for all new features

### Security Patterns
- **OAuth Token Management**: Secure storage and refresh patterns
- **API Key Protection**: Environment variables and secure transmission
- **Input Validation**: Sanitize all user inputs
- **XSS Prevention**: Proper React rendering patterns

### Performance Patterns
- **Lazy Loading**: Code splitting and dynamic imports
- **Caching Strategy**: MCP memory + local storage fallback
- **Image Optimization**: Sharp processing and responsive images  
- **Bundle Optimization**: Vite optimization and tree shaking

## 🎯 SPECIALIZED WORKFLOWS

### Automated Content Management
```bash
# AI-Powered Content Generation
Request → ai-integration-developer → 
Gemini API Research → Perplexity Content Validation →
Smart Labeling → Scheduling → Publication
```

### Multi-Platform Integration
```bash  
# Social Media Cross-Posting
Blog Post → integration-developer →
Platform APIs → authentication-security-developer →
Scheduled Publishing → analytics-developer
```

### Advanced Analytics & Monitoring
```bash
# Performance & User Analytics  
Data Collection → analytics-developer →
Dashboard Creation → monitoring-developer →
Performance Optimization → Evidence Screenshots
```

---

## 📋 QUICK REFERENCE

### Most Common Tasks
1. **New Feature**: Use `frontend-lead` + `backend-lead` agents with TodoWrite planning
2. **UI Changes**: Use `ui-component-developer` + screenshot evidence  
3. **API Integration**: Use `api-developer` + `auth-security-developer`
4. **Testing**: Use `automation-testing-engineer` for comprehensive testing
5. **Deployment**: Use `deployment-specialist` for multi-cloud deployment

### Emergency Debugging
1. **Health Check**: `npm run health-check`
2. **Backend Status**: Check `localhost:3001/health`
3. **MCP Status**: Test MCP availability in services
4. **Fallback Systems**: Verify database fallback functionality

### Performance Optimization
1. **Frontend**: Use `performance-optimizer` + `bundle-optimizer` agents
2. **Backend**: Use `database-developer` for query optimization
3. **Monitoring**: Use `monitoring-developer` for system health
4. **Evidence**: Before/after performance screenshots

This project leverages the full power of Claude Code's agent system and MCP capabilities for rapid, high-quality, zero-error development with comprehensive automation and testing.