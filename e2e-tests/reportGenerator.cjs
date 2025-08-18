const fs = require('fs');
const path = require('path');
const { createObjectCsvWriter } = require('csv-writer');

class ReportGenerator {
  static generate(report) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const reportDir = path.join(__dirname, 'reports', timestamp);
    
    // Create report directory
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }
    
    // Generate JSON report
    fs.writeFileSync(
      path.join(reportDir, 'full-report.json'),
      JSON.stringify(report, null, 2)
    );
    
    // Generate CSV summary
    this.generateCSVSummary(report, reportDir);
    
    // Generate HTML dashboard
    this.generateHTMLDashboard(report, reportDir);
    
    return {
      path: reportDir,
      status: 'success',
      files: ['full-report.json', 'summary.csv', 'dashboard.html']
    };
  }

  static generateCSVSummary(report, dir) {
    const csvWriter = createObjectCsvWriter({
      path: path.join(dir, 'summary.csv'),
      header: [
        {id: 'category', title: 'CATEGORY'},
        {id: 'test', title: 'TEST'},
        {id: 'status', title: 'STATUS'},
        {id: 'details', title: 'DETAILS'}
      ]
    });
    
    const records = [];
    
    // Add service health
    report.services.forEach(service => {
      records.push({
        category: 'Service Health',
        test: service.name,
        status: service.status,
        details: `Version: ${service.version}, Latency: ${service.latency}`
      });
    });
    
    // Add deployment tests
    report.deployments.forEach(deployment => {
      records.push({
        category: 'Deployment',
        test: deployment.provider || deployment.test,
        status: deployment.status,
        details: deployment.error || 'Success'
      });
    });
    
    // Add database tests
    report.databaseTests.forEach(test => {
      records.push({
        category: 'Database',
        test: test.provider || test.test,
        status: test.status || 'see details',
        details: JSON.stringify(test.results || test)
      });
    });
    
    // Add failure tests
    report.failureTests.forEach(test => {
      records.push({
        category: 'Failure Simulation',
        test: test.test,
        status: test.status,
        details: test.error || test.behavior
      });
    });
    
    return csvWriter.writeRecords(records);
  }

  static generateHTMLDashboard(report, dir) {
    const html = `<!DOCTYPE html>
<html>
<head>
  <title>Test Report Dashboard</title>
  <style>
    /* Dashboard styling */
  </style>
</head>
<body>
  <h1>Comprehensive Test Report</h1>
  <p>Generated at: ${new Date().toLocaleString()}</p>
  
  <section class="metrics">
    <h2>Performance Metrics</h2>
    <div>Total Duration: ${report.metrics.duration}ms</div>
    <div>Success Rate: ${report.metrics.successRate}%</div>
  </section>
  
  <!-- Additional sections for detailed reports -->
  
  <script>
    // Interactive charts using Chart.js
  </script>
</body>
</html>`;
    
    fs.writeFileSync(path.join(dir, 'dashboard.html'), html);
  }
}

module.exports = ReportGenerator;