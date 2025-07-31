const mongoose = require('mongoose');
const AuditLog = require('../models/AuditLog');
const diff = require('deep-diff');

class AuditLogger {
  constructor() {
    this.logs = [];
    this.batchSize = 20;
    this.batchTimeout = 5000; // 5 seconds
    this.timeoutHandle = null;
  }

  async logChange(user, action, target, prevState, newState) {
    const changes = diff(prevState, newState) || [];
    const logEntry = {
      user: user.id || user.email,
      action,
      target,
      changes,
      timestamp: new Date()
    };

    this.logs.push(logEntry);
    this.scheduleBatchSave();
  }

  scheduleBatchSave() {
    if (this.timeoutHandle) return;

    this.timeoutHandle = setTimeout(() => {
      this.saveBatch();
    }, this.batchTimeout);
  }

  async saveBatch() {
    if (this.logs.length === 0) return;
    
    const batch = [...this.logs];
    this.logs = [];
    this.timeoutHandle = null;

    try {
      await AuditLog.insertMany(batch);
    } catch (error) {
      console.error('Failed to save audit logs:', error);
      // Retry mechanism could be added here
    }
  }

  async getLogs(filter = {}, limit = 100) {
    return AuditLog.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();
  }
}

module.exports = AuditLogger;