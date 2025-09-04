import axios from 'axios'
import { apiClient, autoBlogApi, configApi, checkApiHealth } from '../apiService'
import { aiService } from '../aiService'
import { healthService } from '../healthService'
import * as bloggerApi from '../bloggerApi'

// Mock axios for testing
jest.mock('axios')

describe('API Service Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // Reset health service state
    healthService.stopMonitoring()
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('Backend API Integration', () => {
    it('should handle successful API calls', async () => {
      const mockResponse = { data: { success: true, data: 'test' } }
      axios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue(mockResponse),
        interceptors: {
          request: { use: jest.fn() },
          response: { use: jest.fn() }
        }
      })

      const result = await autoBlogApi.getConfig()
      expect(result.data).toEqual({ success: true, data: 'test' })
    })

    it('should handle API authentication errors', async () => {
      const mockError = {
        response: { status: 401, data: { message: 'Unauthorized' } },
        config: {}
      }
      
      axios.create.mockReturnValue({
        get: vi.fn().mockRejectedValue(mockError),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        }
      })

      await expect(autoBlogApi.getConfig()).rejects.toThrow()
    })

    it('should handle network errors gracefully', async () => {
      const mockError = new Error('Network Error')
      mockError.code = 'ECONNREFUSED'
      
      axios.create.mockReturnValue({
        get: vi.fn().mockRejectedValue(mockError),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        }
      })

      await expect(autoBlogApi.getConfig()).rejects.toThrow()
    })
  })

  describe('Health Monitoring Integration', () => {
    it('should check API health correctly', async () => {
      const mockHealthResponse = {
        data: {
          server: { status: 'healthy' },
          database: { status: 'healthy' },
          overall: 'healthy'
        }
      }

      axios.create.mockReturnValue({
        get: vi.fn().mockResolvedValue(mockHealthResponse),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        }
      })

      const health = await checkApiHealth()
      expect(health.status).toBe('healthy')
      expect(health.data.overall).toBe('healthy')
    })

    it('should detect unhealthy services', async () => {
      const mockError = new Error('Connection failed')
      
      axios.create.mockReturnValue({
        get: vi.fn().mockRejectedValue(mockError),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        }
      })

      const health = await checkApiHealth()
      expect(health.status).toBe('unhealthy')
    })

    it('should monitor health status changes', async () => {
      const statusChanges = []
      const unsubscribe = healthService.addListener((status) => {
        statusChanges.push(status)
      })

      // Mock successful health check
      axios.create.mockReturnValue({
        get: vi.fn().mockResolvedValue({
          data: {
            server: { status: 'healthy' },
            database: { status: 'healthy' },
            overall: 'healthy'
          }
        }),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        }
      })

      await healthService.checkHealth()
      
      expect(statusChanges.length).toBeGreaterThan(0)
      expect(statusChanges[statusChanges.length - 1].backend).toBe(true)
      
      unsubscribe()
    })
  })

  describe('AI Service Integration', () => {
    it('should handle AI service configuration errors', async () => {
      // Mock missing API key
      vi.stubEnv('VITE_GEMINI_API_KEY', 'YOUR_GEMINI_API_KEY')
      
      await expect(aiService.generateContent('test prompt')).rejects.toThrow(
        /API key not configured|not available/
      )
    })

    it('should retry failed AI requests', async () => {
      // Mock API key as available
      vi.stubEnv('VITE_GEMINI_API_KEY', 'valid-api-key')
      
      let callCount = 0
      axios.post.mockImplementation(() => {
        callCount++
        if (callCount < 3) {
          return Promise.reject(new Error('Network timeout'))
        }
        return Promise.resolve({
          data: {
            candidates: [{
              content: {
                parts: [{ text: 'Generated content' }]
              }
            }]
          }
        })
      })

      const result = await aiService.generateContent('test prompt', 'gemini-1.5-flash')
      expect(result).toBe('Generated content')
      expect(callCount).toBe(3)
    })

    it('should fallback to demo content in development', async () => {
      vi.stubEnv('NODE_ENV', 'development')
      vi.stubEnv('VITE_GEMINI_API_KEY', 'YOUR_GEMINI_API_KEY')

      const result = await aiService.generateContent('test content')
      expect(result).toContain('The Future of Technology')
    })
  })

  describe('Blogger API Integration', () => {
    it('should handle Google OAuth token validation', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({
          items: [
            { id: '1', name: 'Test Blog', url: 'https://test.blogspot.com' }
          ]
        })
      })

      const blogs = await bloggerApi.fetchBlogs('valid-token')
      expect(blogs).toHaveLength(1)
      expect(blogs[0].name).toBe('Test Blog')
    })

    it('should handle Blogger API errors', async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: () => Promise.resolve({
          error: { message: 'Insufficient permissions' }
        })
      })

      await expect(bloggerApi.fetchBlogs('invalid-token')).rejects.toThrow(
        'HTTP error! status: 403'
      )
    })
  })

  describe('Configuration Management Integration', () => {
    it('should manage configuration versions', async () => {
      const mockConfig = { key: 'test-key', value: 'test-value' }
      
      axios.create.mockReturnValue({
        post: vi.fn().mockResolvedValue({ data: { success: true } }),
        get: vi.fn().mockResolvedValue({ data: mockConfig }),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        }
      })

      await expect(configApi.set('test-key', 'test-value')).resolves.not.toThrow()
      const config = await configApi.get('test-key')
      expect(config.data).toEqual(mockConfig)
    })

    it('should handle configuration rollbacks', async () => {
      axios.create.mockReturnValue({
        post: vi.fn().mockResolvedValue({ 
          data: { success: true, version: 'v1.0.0' } 
        }),
        interceptors: {
          request: { use: vi.fn() },
          response: { use: vi.fn() }
        }
      })

      const result = await configApi.rollback('test-key', 'v1.0.0')
      expect(result.data.success).toBe(true)
      expect(result.data.version).toBe('v1.0.0')
    })
  })
})

describe('End-to-End Service Integration', () => {
  it('should coordinate auto-blog workflow', async () => {
    // Mock all required services
    const mockServices = {
      config: { enabled: true, schedule: '0 9 * * *' },
      aiContent: 'Generated blog content',
      bloggerResponse: { id: '123', url: 'https://blog.com/post/123' }
    }

    axios.create.mockReturnValue({
      get: vi.fn().mockResolvedValue({ data: mockServices.config }),
      post: vi.fn().mockResolvedValue({ data: { success: true } }),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() }
      }
    })

    // Mock AI service
    vi.stubEnv('VITE_GEMINI_API_KEY', 'valid-api-key')
    axios.post.mockResolvedValue({
      data: {
        candidates: [{
          content: {
            parts: [{ text: mockServices.aiContent }]
          }
        }]
      }
    })

    // Mock Blogger API
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockServices.bloggerResponse)
    })

    // Test the workflow
    const config = await autoBlogApi.getConfig()
    expect(config.data.enabled).toBe(true)

    const content = await aiService.generateContent('test topic')
    expect(content).toBe(mockServices.aiContent)

    const post = await bloggerApi.createPost('blog-id', {
      title: 'Test Post',
      content: content
    }, 'access-token')
    
    expect(post.id).toBe('123')
  })

  it('should handle service degradation gracefully', async () => {
    // Start health monitoring
    healthService.startMonitoring(1000) // Fast interval for testing
    
    // Mock services going down
    axios.create.mockReturnValue({
      get: vi.fn().mockRejectedValue(new Error('Service unavailable')),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() }
      }
    })

    await healthService.checkHealth()
    const status = healthService.getHealthStatus()
    
    expect(status.backend).toBe(false)
    expect(status.errors.length).toBeGreaterThan(0)
    
    healthService.stopMonitoring()
  })
})