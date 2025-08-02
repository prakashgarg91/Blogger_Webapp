// Mock MCP client library for testing purposes
class Memory {
  constructor() {
    this.store = new Map();
    this.isAvailable = true;
  }

  ping() {
    return this.isAvailable ? Promise.resolve() : Promise.reject(new Error('MCP memory is not available'));
  }

  get(key) {
    if (!this.isAvailable) {
      return Promise.reject(new Error('MCP memory is not available'));
    }
    return Promise.resolve(this.store.get(key));
  }

  set(key, value) {
    if (!this.isAvailable) {
      return Promise.reject(new Error('MCP memory is not available'));
    }
    this.store.set(key, value);
    return Promise.resolve();
  }

  // --- Test-only methods ---
  _setAvailability(isAvailable) {
    this.isAvailable = isAvailable;
  }

  _clear() {
    this.store.clear();
  }
}

export const memory = new Memory();