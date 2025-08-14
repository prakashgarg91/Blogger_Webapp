import { ContentGenerationOrchestrator } from '../../../src/services/aiService';
import { GeminiAPI } from '../../../src/services/geminiApi';
import { PerplexityAPI } from '../../../src/services/perplexityApi';
import { mockContentGenerationScenarios } from '../mocks/content-generation.mock';

describe('Content Generation Workflow E2E Tests', () => {
  let contentOrchestrator;

  beforeEach(() => {
    contentOrchestrator = new ContentGenerationOrchestrator({
      geminiApi: new GeminiAPI(),
      perplexityApi: new PerplexityAPI()
    });
  });

  // Test primary content generation workflow
  test('Complete content generation pipeline successfully generates high-quality content', async () => {
    const testScenarios = mockContentGenerationScenarios;
    
    for (const scenario of testScenarios) {
      const result = await contentOrchestrator.generateContent(scenario.input);
      
      // Validate content generation
      expect(result).toBeDefined();
      expect(result.content).toBeTruthy();
      expect(result.content.length).toBeGreaterThan(100);
      
      // Check AI source and fallback mechanism
      expect(['gemini', 'perplexity']).toContain(result.source);
      
      // Validate SEO optimization
      expect(result.seoMetrics).toBeDefined();
      expect(result.seoMetrics.keywordDensity).toBeGreaterThan(0);
      expect(result.seoMetrics.readabilityScore).toBeGreaterThan(50);
    }
  });

  // Test fallback mechanism
  test('Content generation falls back when primary AI service fails', async () => {
    // Simulate primary service failure
    jest.spyOn(GeminiAPI.prototype, 'generateContent').mockRejectedValue(new Error('Service Unavailable'));
    
    const result = await contentOrchestrator.generateContent({
      topic: 'Test Fallback Mechanism',
      keywords: ['fallback', 'resilience']
    });
    
    expect(result).toBeDefined();
    expect(result.source).toBe('perplexity');
  });

  // Test content quality validation
  test('Generated content meets minimum quality thresholds', async () => {
    const result = await contentOrchestrator.generateContent({
      topic: 'Advanced Testing Strategies',
      tone: 'professional'
    });

    // Content length validation
    expect(result.content.length).toBeGreaterThan(300);
    
    // Plagiarism check
    const plagiarismScore = await contentOrchestrator.checkPlagiarism(result.content);
    expect(plagiarismScore).toBeLessThan(10); // Less than 10% plagiarized
  });
});