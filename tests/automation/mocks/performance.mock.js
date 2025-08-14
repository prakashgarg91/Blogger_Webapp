export const mockPerformanceData = {
  historicalPerformance: {
    contentGeneration: [
      { timestamp: '2025-01-01', responseTime: 1200, successRate: 0.95 },
      { timestamp: '2025-02-01', responseTime: 1100, successRate: 0.96 }
    ],
    seoOptimization: [
      { timestamp: '2025-01-01', keywordRankings: [3, 5, 2] },
      { timestamp: '2025-02-01', keywordRankings: [2, 4, 1] }
    ]
  },
  recentPerformance: {
    aiServicePerformance: {
      gemini: { avgResponseTime: 1150, successRate: 0.96 },
      perplexity: { avgResponseTime: 1300, successRate: 0.94 }
    }
  }
};