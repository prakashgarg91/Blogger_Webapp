import dataSource from '../services/dataSource';
import { memory } from '../services/mcp';

describe('DataSource', () => {
  afterEach(() => {
    // Reset the state of the mock MCP and the data source after each test
    memory._setAvailability(true);
    memory._clear();
    dataSource.checkPrimarySource();
  });

  it('should use the primary data source when it is available', async () => {
    await dataSource.set('test-key', 'test-value');
    const value = await dataSource.get('test-key');
    expect(value).toBe('test-value');
  });

  it('should fall back to the secondary data source when the primary is unavailable', async () => {
    // Make the primary source unavailable
    memory._setAvailability(false);
    await dataSource.checkPrimarySource();

    // Set a value (should go to the secondary source)
    await dataSource.set('fallback-key', 'fallback-value');

    // Get the value (should come from the secondary source)
    const value = await dataSource.get('fallback-key');
    expect(value).toBe('fallback-value');
  });

  it('should resume using the primary data source when it becomes available again', async () => {
    // Start with the primary source being unavailable
    memory._setAvailability(false);
    await dataSource.checkPrimarySource();

    // Set a value to the secondary source
    await dataSource.set('resume-key', 'secondary-value');

    // Make the primary source available again
    memory._setAvailability(true);
    await dataSource.checkPrimarySource();

    // Set a new value (should go to the primary source)
    await dataSource.set('resume-key', 'primary-value');

    // Get the value (should come from the primary source)
    const value = await dataSource.get('resume-key');
    expect(value).toBe('primary-value');
  });

  it('should sync data from primary to secondary source on get', async () => {
    // Set a value directly in the primary source
    memory.set('sync-key', 'sync-value');

    // Get the value through the data source
    await dataSource.get('sync-key');

    // The value should now be in the secondary source as well
    expect(dataSource.secondarySource.cache.get('sync-key')).toBe('sync-value');
  });
});