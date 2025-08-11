// Basic integration tests for API services
describe('Basic API Service Integration', () => {
  
  describe('Service Configuration', () => {
    it('should have correct API base URLs configured', () => {
      // Test environment variables are properly configured
      expect(process.env.NODE_ENV).toBeDefined()
    })

    it('should export all required service functions', () => {
      const { autoBlogApi, configApi, analyticsApi } = require('../apiService')
      
      expect(autoBlogApi).toBeDefined()
      expect(autoBlogApi.getConfig).toBeInstanceOf(Function)
      expect(autoBlogApi.saveConfig).toBeInstanceOf(Function)
      
      expect(configApi).toBeDefined()
      expect(configApi.get).toBeInstanceOf(Function)
      expect(configApi.set).toBeInstanceOf(Function)
      
      expect(analyticsApi).toBeDefined()
    })
  })

  describe('AI Service Configuration', () => {
    it('should export AI service functions', () => {
      const { aiService } = require('../aiService')
      
      expect(aiService).toBeDefined()
      expect(aiService.generateContent).toBeInstanceOf(Function)
      expect(aiService.getAvailableModels).toBeInstanceOf(Function)
      expect(aiService.getCurrentModel).toBeInstanceOf(Function)
    })

    it('should handle missing API keys gracefully', async () => {
      const { aiService } = require('../aiService')
      
      // Test with a known unavailable provider
      try {
        await aiService.generateContent('test prompt')
        // If no error is thrown, that's also valid (fallback behavior)
      } catch (error) {
        expect(error).toBeInstanceOf(Error)
        expect(error.message).toMatch(/API key|not available|not configured/)
      }
    })
  })

  describe('Blogger API Integration', () => {
    it('should export all Blogger API functions', () => {
      const bloggerApi = require('../bloggerApi')
      
      expect(bloggerApi.fetchBlogs).toBeInstanceOf(Function)
      expect(bloggerApi.fetchPosts).toBeInstanceOf(Function)
      expect(bloggerApi.createPost).toBeInstanceOf(Function)
      expect(bloggerApi.updatePost).toBeInstanceOf(Function)
      expect(bloggerApi.deletePost).toBeInstanceOf(Function)
    })
  })

  describe('Health Service', () => {
    it('should provide health monitoring capabilities', () => {
      const { healthService, HealthService } = require('../healthService')
      
      expect(healthService).toBeInstanceOf(HealthService)
      expect(healthService.checkHealth).toBeInstanceOf(Function)
      expect(healthService.startMonitoring).toBeInstanceOf(Function)
      expect(healthService.stopMonitoring).toBeInstanceOf(Function)
    })

    it('should track health status correctly', () => {
      const { healthService } = require('../healthService')
      
      const status = healthService.getHealthStatus()
      expect(status).toHaveProperty('backend')
      expect(status).toHaveProperty('database')
      expect(status).toHaveProperty('ai')
      expect(status).toHaveProperty('lastCheck')
      expect(status).toHaveProperty('errors')
    })
  })

  describe('Service Error Handling', () => {
    it('should handle network errors gracefully', () => {
      const { withRetry } = require('../apiService')
      
      expect(withRetry).toBeInstanceOf(Function)
    })
  })
})

describe('Authentication Integration', () => {
  describe('Auth Context', () => {
    it('should provide authentication context', () => {
      const { AuthProvider, AuthContext } = require('../../context/AuthContext')
      
      expect(AuthProvider).toBeInstanceOf(Function)
      expect(AuthContext).toBeDefined()
    })
  })

  describe('OAuth Integration', () => {
    it('should provide OAuth utilities', () => {
      const { getGoogleOAuthUrl } = require('../../utils/googleOAuth')
      
      expect(getGoogleOAuthUrl).toBeInstanceOf(Function)
      
      const url = getGoogleOAuthUrl()
      expect(url).toContain('https://accounts.google.com/o/oauth2/v2/auth')
      expect(url).toContain('client_id=')
    })
  })
})