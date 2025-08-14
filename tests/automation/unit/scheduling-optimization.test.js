import { BlogScheduler } from '../../../src/services/schedulingService';
import { mockAnalyticsData } from '../mocks/analytics.mock';

describe('Intelligent Scheduling and Optimization Tests', () => {
  let blogScheduler;

  beforeEach(() => {
    blogScheduler = new BlogScheduler({
      analyticsService: {
        getPerformanceData: () => mockAnalyticsData
      }
    });
  });

  test('Optimal posting time calculation', async () => {
    const optimalTimes = await blogScheduler.calculateOptimalPostingTimes();
    
    expect(optimalTimes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          day: expect.any(String),
          time: expect.any(String),
          engagementScore: expect.any(Number)
        })
      ])
    );
  });

  test('Intelligent content frequency recommendation', async () => {
    const frequencyRecommendation = await blogScheduler.recommendPostingFrequency();
    
    expect(frequencyRecommendation).toEqual(
      expect.objectContaining({
        recommendedFrequency: expect.any(Number),
        rationale: expect.any(String)
      })
    );
  });

  test('Dynamic scheduling adaptation', async () => {
    const initialSchedule = await blogScheduler.generateInitialSchedule();
    
    // Simulate performance change
    const updatedSchedule = await blogScheduler.adaptScheduleBasedOnPerformance(
      initialSchedule, 
      mockAnalyticsData.performanceShift
    );
    
    expect(updatedSchedule.schedule).not.toEqual(initialSchedule.schedule);
    expect(updatedSchedule.adaptationReason).toBeTruthy();
  });
});