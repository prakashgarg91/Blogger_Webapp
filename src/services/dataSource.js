import { memory } from './mcp'; // Assuming an MCP client library

// Simulate an internal database
const internalDatabase = {
  cache: new Map(),
};

class DataSource {
  constructor() {
    this.primarySource = memory;
    this.secondarySource = internalDatabase;
    this.isPrimaryAvailable = true;
    this.checkPrimarySource();
  }

  async checkPrimarySource() {
    try {
      await this.primarySource.ping(); // Assumes a ping method to check availability
      this.isPrimaryAvailable = true;
      console.log('Primary data source (MCP) is available.');
    } catch (error) {
      this.isPrimaryAvailable = false;
      console.warn('Primary data source (MCP) is unavailable. Falling back to internal database.');
    }
  }

  async get(key) {
    if (this.isPrimaryAvailable) {
      try {
        const value = await this.primarySource.get(key);
        // Cache the value in the secondary source for resilience
        this.secondarySource.cache.set(key, value);
        return value;
      } catch (error) {
        console.error('Error getting data from primary source, falling back.', error);
        this.isPrimaryAvailable = false;
        return this.secondarySource.cache.get(key);
      }
    } else {
      return this.secondarySource.cache.get(key);
    }
  }

  async set(key, value) {
    if (this.isPrimaryAvailable) {
      try {
        await this.primarySource.set(key, value);
        this.secondarySource.cache.set(key, value);
      } catch (error) {
        console.error('Error setting data in primary source, falling back.', error);
        this.isPrimaryAvailable = false;
        this.secondarySource.cache.set(key, value);
      }
    } else {
      this.secondarySource.cache.set(key, value);
    }
  }
}

export default new DataSource();