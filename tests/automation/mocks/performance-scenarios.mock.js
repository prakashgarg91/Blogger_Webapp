export const loadTestScenarios = {
  contentGeneration: {
    concurrentUsers: 100,
    requestsPerSecond: 50,
    duration: 300 // seconds
  },
  aiServiceConcurrency: {
    maxConcurrentRequests: 200,
    requestTypes: ['content-generation', 'seo-analysis', 'keyword-research']
  },
  fullWorkflow: {
    simulatedUsers: 150,
    workflowSteps: [
      'content-generation',
      'seo-optimization', 
      'scheduling', 
      'publishing'
    ],
    duration: 600 // seconds
  }
};