import { useState, useEffect } from 'react'
import { checkApiHealth, checkServiceAvailability } from './apiService'

// Health monitoring service
export class HealthService {
  constructor() {
    this.listeners = new Set()
    this.healthStatus = {
      backend: false,
      database: false,
      ai: false,
      lastCheck: null,
      errors: []
    }
    this.isMonitoring = false
    this.monitoringInterval = null
  }

  // Add listener for health status changes
  addListener(callback) {
    this.listeners.add(callback)
    return () => this.listeners.delete(callback)
  }

  // Notify all listeners of health status change
  notifyListeners() {
    this.listeners.forEach(callback => {
      try {
        callback(this.healthStatus)
      } catch (error) {
        console.error('Health listener error:', error)
      }
    })
  }

  // Check health of all services
  async checkHealth() {
    const errors = []
    
    try {
      // Check backend API health
      const apiHealth = await checkApiHealth()
      this.healthStatus.backend = apiHealth.status === 'healthy'
      
      if (apiHealth.status !== 'healthy') {
        errors.push(`Backend: ${apiHealth.error}`)
      }
      
      // Check database health
      if (apiHealth.data?.database) {
        this.healthStatus.database = apiHealth.data.database.status === 'healthy'
        if (apiHealth.data.database.status !== 'healthy') {
          errors.push(`Database: ${apiHealth.data.database.error || 'Unhealthy'}`)
        }
      }
    } catch (error) {
      this.healthStatus.backend = false
      this.healthStatus.database = false
      errors.push(`Backend connection: ${error.message}`)
    }

    try {
      // Check AI services availability
      const services = await checkServiceAvailability()
      this.healthStatus.ai = services.ai
      
      if (!services.ai) {
        errors.push('AI services: API keys not configured')
      }
    } catch (error) {
      this.healthStatus.ai = false
      errors.push(`AI services: ${error.message}`)
    }

    this.healthStatus.lastCheck = new Date().toISOString()
    this.healthStatus.errors = errors

    this.notifyListeners()
    return this.healthStatus
  }

  // Start monitoring health status
  startMonitoring(interval = 30000) { // 30 seconds default
    if (this.isMonitoring) {
      return
    }

    this.isMonitoring = true
    
    // Initial check
    this.checkHealth()

    // Set up periodic checks
    this.monitoringInterval = setInterval(() => {
      this.checkHealth()
    }, interval)

    console.log(`Health monitoring started (interval: ${interval}ms)`)
  }

  // Stop monitoring
  stopMonitoring() {
    if (!this.isMonitoring) {
      return
    }

    this.isMonitoring = false
    
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval)
      this.monitoringInterval = null
    }

    console.log('Health monitoring stopped')
  }

  // Get current health status
  getHealthStatus() {
    return this.healthStatus
  }

  // Check if all critical services are healthy
  isHealthy() {
    return this.healthStatus.backend && this.healthStatus.database
  }

  // Check if specific service is healthy
  isServiceHealthy(serviceName) {
    return this.healthStatus[serviceName] === true
  }

  // Get health summary
  getHealthSummary() {
    const total = Object.keys(this.healthStatus).filter(key => 
      typeof this.healthStatus[key] === 'boolean'
    ).length
    
    const healthy = Object.values(this.healthStatus).filter(status => 
      status === true
    ).length

    return {
      overall: this.isHealthy() ? 'healthy' : 'degraded',
      score: `${healthy}/${total}`,
      percentage: Math.round((healthy / total) * 100),
      lastCheck: this.healthStatus.lastCheck,
      errors: this.healthStatus.errors
    }
  }
}

// Singleton instance
export const healthService = new HealthService()

// React hook for using health service
export const useHealthMonitoring = () => {
  const [healthStatus, setHealthStatus] = useState(healthService.getHealthStatus())

  useEffect(() => {
    const unsubscribe = healthService.addListener(setHealthStatus)
    
    // Start monitoring if not already started
    if (!healthService.isMonitoring) {
      healthService.startMonitoring()
    }

    return () => {
      unsubscribe()
      // Note: We don't stop monitoring here as other components might be using it
    }
  }, [])

  return {
    healthStatus,
    healthSummary: healthService.getHealthSummary(),
    checkHealth: () => healthService.checkHealth(),
    isHealthy: healthService.isHealthy(),
    isServiceHealthy: (service) => healthService.isServiceHealthy(service)
  }
}

// Error recovery utilities
export const withHealthCheck = async (apiCall, serviceName = 'backend') => {
  try {
    // Check service health before making the call
    if (!healthService.isServiceHealthy(serviceName)) {
      await healthService.checkHealth()
      
      if (!healthService.isServiceHealthy(serviceName)) {
        throw new Error(`${serviceName} service is currently unavailable`)
      }
    }

    return await apiCall()
  } catch (error) {
    // Update health status after error
    await healthService.checkHealth()
    throw error
  }
}

export default healthService