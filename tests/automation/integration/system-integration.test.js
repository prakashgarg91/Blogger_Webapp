import { IntegrationTestSuite } from '../../../src/services/integrationTestService';
import { mockIntegrationScenarios } from '../mocks/integration-scenarios.mock';

describe('Automated System Integration Tests', () => {
  let integrationTestSuite;

  beforeEach(() => {
    integrationTestSuite = new IntegrationTestSuite({
      services: [
        'bloggerApi', 
        'geminiAI', 
        'perplexityAI', 
        'schedulingService', 
        'seoService'
      ]
    });
  });

  test('Cross-service workflow integration', async () => {
    for (const scenario of mockIntegrationScenarios.crossServiceWorkflows) {
      const integrationResult = await integrationTestSuite.runCrossServiceWorkflow(scenario);
      
      expect(integrationResult).toEqual(
        expect.objectContaining({
          success: true,
          serviceInteractions: expect.arrayContaining([
            expect.objectContaining({
              service: expect.any(String),
              status: expect.stringMatching(/success|partial|failure/)
            })
          ]),
          errorHandling: expect.objectContaining({
            criticalFailures: expect.any(Number),
            recoveryMechanisms: expect.any(Number)
          })
        })
      );
    }
  });

  test('Dependency injection and service communication', async () => {
    const dependencyTest = await integrationTestSuite.testServiceDependencies();
    
    expect(dependencyTest).toEqual(
      expect.objectContaining({
        fullyResolved: expect.any(Boolean),
        unresolved: expect.arrayContaining([
          expect.objectContaining({
            service: expect.any(String),
            dependency: expect.any(String)
          })
        ]),
        communicationHealth: expect.objectContaining({
          successRate: expect.any(Number),
          averageLatency: expect.any(Number)
        })
      })
    );
  });

  test('Configuration and environment compatibility', async () => {
    const configCompatibility = await integrationTestSuite.validateConfigurationCompatibility();
    
    expect(configCompatibility).toEqual(
      expect.objectContaining({
        configValidation: expect.objectContaining({
          valid: expect.any(Boolean),
          errors: expect.arrayContaining([
            expect.objectContaining({
              type: expect.any(String),
              message: expect.any(String)
            })
          ])
        }),
        environmentSettings: expect.objectContaining({
          developmentReady: expect.any(Boolean),
          productionReady: expect.any(Boolean)
        })
      })
    );
  });
});