import autoBlogService from '../services/autoBlogService';
import dataSource from '../services/dataSource';
import { validateContent } from '../services/contentValidator';

jest.mock('../services/dataSource');
jest.mock('../services/contentValidator');

describe('AutoBlogService', () => {
  beforeEach(() => {
    // Reset mocks before each test
    dataSource.get.mockReset();
    dataSource.set.mockReset();
    validateContent.mockReset();
  });

  it('should generate and publish a blog post', async () => {
    // Mock the data source responses
    dataSource.get.mockResolvedValueOnce({ results: [{ title: 'Test Topic' }] }); // generateTopic
    dataSource.get.mockResolvedValueOnce({ results: [{ published_date: new Date().toISOString(), domain_authority: 60 }] }); // researchTopic
    dataSource.get.mockResolvedValueOnce({ choices: [{ message: { content: JSON.stringify({ title: 'Test Post', body: 'Test content', tags: ['test'] }) } }] }); // generatePost
    dataSource.get.mockResolvedValueOnce({ urls: { regular: 'test-image-url' } }); // generateImage
    dataSource.get.mockResolvedValueOnce({ id: '12345' }); // publishPost

    // Mock the content validator
    validateContent.mockReturnValue({ valid: true });

    // Run the job directly
    await autoBlogService.runJob();

    // Verify that the correct methods were called on the data source
    expect(dataSource.get).toHaveBeenCalledWith('perplexity-topic-search');
    expect(dataSource.get).toHaveBeenCalledWith('perplexity-research-Test Topic');
    expect(dataSource.get).toHaveBeenCalledWith('deepseek-post-Test Topic');
    expect(dataSource.get).toHaveBeenCalledWith('unsplash-image-Test Topic');
    expect(dataSource.get).toHaveBeenCalledWith('blogger-publish-Test Post');
  });
});