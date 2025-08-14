export const mockIntegrationScenarios = {
  crossServiceWorkflows: [
    {
      name: 'Content Generation and SEO Optimization',
      services: ['geminiAI', 'seoService', 'bloggerApi'],
      input: {
        topic: 'Modern Software Testing',
        keywords: ['automation', 'quality']
      }
    },
    {
      name: 'Scheduled Publishing Workflow',
      services: ['schedulingService', 'bloggerApi', 'perplexityAI'],
      input: {
        postType: 'technical',
        publishTime: '2025-08-15T10:00:00Z'
      }
    }
  ]
};