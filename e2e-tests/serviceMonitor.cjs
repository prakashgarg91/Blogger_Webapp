const axios = require('axios');
const os = require('os');

class ServiceMonitor {
  static async monitorAllServices() {
    const services = [
      { name: 'Auth Service', endpoint: 'http://localhost:3000/auth/health' },
      { name: 'Content Service', endpoint: 'http://localhost:3000/content/health' },
      { name: 'Database Service', endpoint: 'http://localhost:3000/db/health' }
    ];

    const results = [];
    for (const service of services) {
      try {
        const start = Date.now();
        const response = await axios.get(service.endpoint);
        const latency = Date.now() - start;
        
        results.push({
          name: service.name,
          version: response.data.version || 'unknown',
          status: response.status === 200 ? 'healthy' : 'degraded',
          latency: `${latency}ms`,
          details: response.data
        });
      } catch (error) {
        results.push({
          name: service.name,
          version: 'unknown',
          status: 'down',
          latency: 'N/A',
          error: error.message
        });
      }
    }

    // Display real-time status
    console.log('\n=== Service Health Report ===');
    console.table(results);
    return results;
  }
}

module.exports = ServiceMonitor;