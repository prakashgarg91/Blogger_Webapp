import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api'

// Create axios instance with default configuration
const apiClient = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor to add authentication token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    console.error('Request interceptor error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const originalRequest = error.config
    
    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message)
      return Promise.reject({
        type: 'NETWORK_ERROR',
        message: 'Network connection failed. Please check your internet connection.',
        originalError: error
      })
    }

    // Handle HTTP errors
    const { status, data } = error.response
    
    switch (status) {
      case 401:
        // Unauthorized - token expired or invalid
        console.error('Authentication error:', data?.message || 'Unauthorized')
        localStorage.removeItem('accessToken')
        localStorage.removeItem('user')
        return Promise.reject({
          type: 'AUTH_ERROR',
          message: 'Authentication expired. Please login again.',
          status: 401,
          originalError: error
        })
        
      case 403:
        // Forbidden
        console.error('Permission error:', data?.message || 'Forbidden')
        return Promise.reject({
          type: 'PERMISSION_ERROR',
          message: 'You do not have permission to perform this action.',
          status: 403,
          originalError: error
        })
        
      case 404:
        // Not found
        console.error('Resource not found:', data?.message || 'Not found')
        return Promise.reject({
          type: 'NOT_FOUND_ERROR',
          message: 'The requested resource was not found.',
          status: 404,
          originalError: error
        })
        
      case 422:
        // Validation error
        console.error('Validation error:', data?.message || 'Validation failed')
        return Promise.reject({
          type: 'VALIDATION_ERROR',
          message: data?.message || 'Invalid data provided.',
          errors: data?.errors || [],
          status: 422,
          originalError: error
        })
        
      case 429:
        // Rate limit
        console.error('Rate limit exceeded:', data?.message || 'Too many requests')
        return Promise.reject({
          type: 'RATE_LIMIT_ERROR',
          message: 'Too many requests. Please try again later.',
          status: 429,
          retryAfter: error.response.headers['retry-after'],
          originalError: error
        })
        
      case 500:
      case 502:
      case 503:
      case 504:
        // Server errors
        console.error('Server error:', data?.message || 'Server error')
        return Promise.reject({
          type: 'SERVER_ERROR',
          message: 'Server error occurred. Please try again later.',
          status: status,
          originalError: error
        })
        
      default:
        console.error('Unexpected error:', error)
        return Promise.reject({
          type: 'UNKNOWN_ERROR',
          message: data?.message || `HTTP ${status} error occurred.`,
          status: status,
          originalError: error
        })
    }
  }
)

// Utility function for handling API calls with retry logic
export const withRetry = async (apiCall, maxRetries = 3, delay = 1000) => {
  let lastError
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await apiCall()
    } catch (error) {
      lastError = error
      
      // Don't retry on auth errors, validation errors, or client errors (4xx)
      if (error.status && error.status < 500) {
        throw error
      }
      
      // Don't retry on the last attempt
      if (attempt === maxRetries) {
        throw error
      }
      
      console.warn(`API call failed (attempt ${attempt}/${maxRetries}). Retrying in ${delay}ms...`)
      
      // Wait before retry with exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * attempt))
    }
  }
  
  throw lastError
}

// Health check function
export const checkApiHealth = async () => {
  try {
    const response = await apiClient.get('/health')
    return {
      status: 'healthy',
      data: response.data
    }
  } catch (error) {
    return {
      status: 'unhealthy',
      error: error.message || 'Health check failed'
    }
  }
}

// Service availability check
export const checkServiceAvailability = async () => {
  const services = {
    backend: false,
    database: false,
    ai: false
  }
  
  try {
    const health = await checkApiHealth()
    if (health.status === 'healthy') {
      services.backend = true
      services.database = health.data?.database?.status === 'healthy'
    }
  } catch (error) {
    console.error('Backend health check failed:', error)
  }
  
  // Check AI services availability
  try {
    const geminiKey = import.meta.env.VITE_GEMINI_API_KEY
    const perplexityKey = import.meta.env.VITE_PERPLEXITY_API_KEY
    services.ai = !!(geminiKey && geminiKey !== 'YOUR_GEMINI_API_KEY' && 
                    perplexityKey && perplexityKey !== 'YOUR_PERPLEXITY_API_KEY')
  } catch (error) {
    console.error('AI service check failed:', error)
  }
  
  return services
}

// Auto Blog Service API
export const autoBlogApi = {
  getConfig: () => apiClient.get('/auto-blog/config'),
  saveConfig: (config) => apiClient.post('/auto-blog/config', config),
  getStatus: () => apiClient.get('/auto-blog/status'),
  start: () => apiClient.post('/auto-blog/start'),
  stop: () => apiClient.post('/auto-blog/stop'),
  runNow: () => apiClient.post('/auto-blog/run-now'),
  getLogs: () => apiClient.get('/auto-blog/logs')
}

// Configuration Management API
export const configApi = {
  getAll: () => apiClient.get('/config'),
  get: (key) => apiClient.get(`/config/${key}`),
  set: (key, value) => apiClient.post(`/config/${key}`, { value }),
  delete: (key) => apiClient.delete(`/config/${key}`),
  getVersions: (key) => apiClient.get(`/config/${key}/versions`),
  rollback: (key, version) => apiClient.post(`/config/${key}/rollback/${version}`)
}

// Analytics API
export const analyticsApi = {
  getEngagement: () => apiClient.get('/analytics/engagement'),
  getSeoScore: (url) => apiClient.get(`/analytics/seo/${encodeURIComponent(url)}`)
}

// SEO API
export const seoApi = {
  getKeywords: (topic) => apiClient.get(`/seo/keywords/${encodeURIComponent(topic)}`)
}

// Scheduling API  
export const schedulingApi = {
  schedule: (data) => apiClient.post('/schedule', data),
  getScheduled: () => apiClient.get('/schedule'),
  cancel: (id) => apiClient.delete(`/schedule/${id}`)
}

export { apiClient }
export default apiClient