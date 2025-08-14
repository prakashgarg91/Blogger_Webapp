import { MonitoringService } from '../../../src/services/monitoringService';
import { mockSystemMetrics } from '../mocks/monitoring.mock';

describe('Monitoring and Alerting System Tests', () => {
  let monitoringService;

  beforeEach(() => {
    monitoringService = new MonitoringService({
      alertChannels: ['email', 'slack']
    });
  });

  test('System health comprehensive check', async () => {
    const systemHealth = await monitoringService.performSystemHealthCheck();
    
    expect(systemHealth).toEqual(
      expect.objectContaining({
        overallStatus: expect.stringMatching(/healthy|degraded|critical/),
        componentStatuses: expect.objectContaining({
          aiServices: expect.any(String),
          bloggerApi: expect.any(String),
          database: expect.any(String)
        })
      })
    );
  });

  test('Critical threshold alerting mechanism', async () => {
    const alertTriggers = await monitoringService.checkCriticalThresholds(mockSystemMetrics);
    
    expect(alertTriggers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          metric: expect.any(String),
          currentValue: expect.any(Number),
          threshold: expect.any(Number),
          severity: expect.any(String)
        })
      ])
    );
  });

  test('Performance anomaly detection', async () => {
    const anomalyDetection = await monitoringService.detectPerformanceAnomalies();
    
    expect(anomalyDetection).toEqual(
      expect.objectContaining({
        anomaliesDetected: expect.any(Boolean),
        anomalyDetails: expect.arrayContaining([
          expect.objectContaining({
            type: expect.any(String),
            impact: expect.any(Number),
            recommendation: expect.any(String)
          })
        ])
      })
    );
  });
});