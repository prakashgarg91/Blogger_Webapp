import { AIOrchestrator } from '../../../src/services/aiService';
import { mockAIServiceResponses } from '../mocks/ai-orchestration.mock';

describe('AI Orchestration and Fallback Mechanism Tests', () => {
  let aiOrchestrator;

  beforeEach(() => {
    aiOrchestrator = new AIOrchestrator({
      services: [
        { name: 'gemini', api: mockAIServiceResponses.gemini },
        { name: 'perplexity', api: mockAIServiceResponses.perplexity }
      ]
    });
  });

  test('Intelligent service selection based on performance metrics', async () => {
    const testScenarios = [
      { complexity: 'low', expectedService: 'gemini' },
      { complexity: 'high', expectedService: 'perplexity' }
    ];

    for (const scenario of testScenarios) {
      const selectedService = await aiOrchestrator.selectBestService(scenario.complexity);
      expect(selectedService.name).toBe(scenario.expectedService);
    }
  });

  test('Automatic fallback mechanism when primary service fails', async () => {
    // Simulate primary service failure
    mockAIServiceResponses.gemini.generateContent = jest.fn().mockRejectedValue(new Error('Service Unavailable'));

    const result = await aiOrchestrator.generateContentWithFallback({
      topic: 'Resilient AI Systems',
      complexity: 'high'
    });

    expect(result.source).toBe('perplexity');
    expect(result.content).toBeDefined();
  });

  test('Performance-based service weighting', async () => {
    const performanceMetrics = await aiOrchestrator.evaluateServicePerformance();
    
    expect(performanceMetrics).toEqual(
      expect.objectContaining({
        gemini: expect.objectContaining({
          avgResponseTime: expect.any(Number),
          successRate: expect.any(Number)
        }),
        perplexity: expect.objectContaining({
          avgResponseTime: expect.any(Number),
          successRate: expect.any(Number)
        })
      })
    );
  });
});