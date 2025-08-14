import { SelfLearningSystem } from '../../../src/services/selfLearningService';
import { mockPerformanceData } from '../mocks/performance.mock';

describe('Self-Learning and Improvement System Tests', () => {
  let selfLearningSystem;

  beforeEach(() => {
    selfLearningSystem = new SelfLearningSystem({
      analyticsService: {
        getHistoricalData: () => mockPerformanceData
      }
    });
  });

  test('Performance pattern recognition', async () => {
    const learningInsights = await selfLearningSystem.recognizePerformancePatterns();
    
    expect(learningInsights).toEqual(
      expect.objectContaining({
        identifiedPatterns: expect.arrayContaining([
          expect.objectContaining({
            type: expect.any(String),
            confidence: expect.any(Number),
            description: expect.any(String)
          })
        ])
      })
    );
  });

  test('Adaptive learning model update', async () => {
    const initialModel = await selfLearningSystem.getCurrentLearningModel();
    
    const updatedModel = await selfLearningSystem.updateLearningModel({
      newPerformanceData: mockPerformanceData.recentPerformance
    });
    
    expect(updatedModel).not.toEqual(initialModel);
    expect(updatedModel.version).toBeGreaterThan(initialModel.version);
  });

  test('Continuous improvement recommendation generation', async () => {
    const improvements = await selfLearningSystem.generateImprovementRecommendations();
    
    expect(improvements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          area: expect.any(String),
          currentPerformance: expect.any(Number),
          recommendedAction: expect.any(String),
          potentialImpact: expect.any(Number)
        })
      ])
    );
  });
});