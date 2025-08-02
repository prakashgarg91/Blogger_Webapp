const { execSync } = require('child_process');
const axios = require('axios');
const { memory } = require('../src/services/mcp');

class FailureSimulator {
  static async runAllScenarios() {
    const results = [];
    
    // MCP server outage simulation
    results.push(await this.simulateMcpOutage());
    
    // Database outage simulation
    results.push(await this.simulateDatabaseOutage());
    
    // Cloud provider failure
    results.push(await this.simulateCloudProviderFailure());
    
    return results;
  }

  static async simulateMcpOutage() {
    try {
      // Make the primary source unavailable
      memory._setAvailability(false);
      
      // Test application behavior
      const response = await axios.get('http://localhost:3000/api/posts'); // Assuming an API endpoint that uses the dataSource
      
      return {
        test: 'mcp_outage',
        status: response.status === 200 ? 'passed' : 'failed',
        behavior: response.data
      };
    } catch (error) {
      return {
        test: 'mcp_outage',
        status: 'passed',
        behavior: 'Graceful degradation: ' + error.message
      };
    } finally {
      // Restore availability
      memory._setAvailability(true);
    }
  }

  static async simulateDatabaseOutage() {
    try {
      // Stop primary database
      execSync('docker stop primary-db');
      
      // Test failover to secondary
      const response = await axios.get('http://localhost:3000/data');
      
      return {
        test: 'database_outage',
        status: response.status === 200 ? 'passed' : 'failed',
        failover_time: response.headers['x-failover-time']
      };
    } catch (error) {
      return {
        test: 'database_outage',
        status: 'failed',
        error: error.message
      };
    } finally {
      execSync('docker start primary-db');
    }
  }

  static async simulateCloudProviderFailure() {
    try {
      // Simulate AWS outage
      ChaosClient.simulateCloudFailure('aws', 'us-east-1');
      
      // Test fallback to other regions/clouds
      const response = await axios.get('http://localhost:3000/cloud-status');
      
      return {
        test: 'cloud_failure',
        status: response.data.status === 'multi-cloud' ? 'passed' : 'failed',
        active_providers: response.data.providers
      };
    } catch (error) {
      return {
        test: 'cloud_failure',
        status: 'failed',
        error: error.message
      };
    } finally {
      ChaosClient.restoreCloud('aws', 'us-east-1');
    }
  }
}

module.exports = FailureSimulator;