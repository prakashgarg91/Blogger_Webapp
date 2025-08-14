import { PerformanceBenchmark } from '../../../src/services/performanceService';
import { loadTestScenarios } from '../mocks/performance-scenarios.mock';

describe('Performance Benchmarking and Load Testing', () => {
  let performanceBenchmark;

  beforeEach(() => {
    performanceBenchmark = new PerformanceBenchmark({
      testEnvironment: 'ci/cd'
    });
  });

  test('Content generation load testing', async () => {
    const contentLoadTest = await performanceBenchmark.runContentGenerationLoadTest(
      loadTestScenarios.contentGeneration
    );
    
    expect(contentLoadTest).toEqual(
      expect.objectContaining({
        totalRequests: expect.any(Number),
        successRate: expect.any(Number),
        averageResponseTime: expect.any(Number),
        maxConcurrentRequests: expect.any(Number)
      })
    );
    
    // Performance thresholds
    expect(contentLoadTest.successRate).toBeGreaterThan(0.95);
    expect(contentLoadTest.averageResponseTime).toBeLessThan(2000); // ms
  });

  test('AI service concurrent request handling', async () => {
    const concurrencyTest = await performanceBenchmark.testAIServiceConcurrency(
      loadTestScenarios.aiServiceConcurrency
    );
    
    expect(concurrencyTest).toEqual(
      expect.objectContaining({
        maxConcurrentRequests: expect.any(Number),
        responseTimeVariance: expect.any(Number),
        resourceUtilization: expect.objectContaining({
          cpu: expect.any(Number),
          memory: expect.any(Number)
        })
      })
    );
  });

  test('End-to-end workflow performance benchmark', async () => {
    const e2ePerformance = await performanceBenchmark.runEndToEndWorkflowBenchmark(
      loadTestScenarios.fullWorkflow
    );
    
    expect(e2ePerformance).toEqual(
      expect.objectContaining({
        totalWorkflowTime: expect.any(Number),
        stagePerformance: expect.objectContaining({
          contentGeneration: expect.any(Number),
          seoOptimization: expect.any(Number),
          scheduling: expect.any(Number)
        }),
        resourceConsumption: expect.objectContaining({
          peakMemory: expect.any(Number),
          averageCpuLoad: expect.any(Number)
        })
      })
    );
  });
});