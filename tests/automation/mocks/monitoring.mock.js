export const mockSystemMetrics = {
  cpuUsage: 65,
  memoryUsage: 75,
  networkLatency: 120,
  aiServiceHealth: {
    gemini: { status: 'operational', responseTime: 800 },
    perplexity: { status: 'degraded', responseTime: 1500 }
  },
  criticalThresholds: {
    cpuUsageThreshold: 80,
    memoryUsageThreshold: 90,
    latencyThreshold: 200
  }
};