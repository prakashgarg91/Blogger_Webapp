/**
 * Enterprise-level centralized error handling system
 * Provides consistent error logging, user notifications, and error recovery
 */

// Error types for categorization
export const ERROR_TYPES = {
  NETWORK: 'NETWORK',
  AUTHENTICATION: 'AUTHENTICATION',
  AUTHORIZATION: 'AUTHORIZATION',
  VALIDATION: 'VALIDATION',
  API: 'API',
  SYSTEM: 'SYSTEM',
  USER_INPUT: 'USER_INPUT',
};

// Error severity levels
export const ERROR_SEVERITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

// Error logging configuration
const LOG_CONFIG = {
  enableConsoleLog: process.env.NODE_ENV === 'development',
  enableRemoteLog: process.env.NODE_ENV === 'production',
  maxRetries: 3,
};

/**
 * Custom Error class with enhanced properties for enterprise logging
 */
export class AppError extends Error {
  constructor(message, type = ERROR_TYPES.SYSTEM, severity = ERROR_SEVERITY.MEDIUM, context = {}) {
    super(message);
    this.name = 'AppError';
    this.type = type;
    this.severity = severity;
    this.context = context;
    this.timestamp = new Date().toISOString();
    this.userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown';
    
    // Capture stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }

  toJSON() {
    return {
      name: this.name,
      message: this.message,
      type: this.type,
      severity: this.severity,
      context: this.context,
      timestamp: this.timestamp,
      userAgent: this.userAgent,
      stack: this.stack,
    };
  }
}

/**
 * Centralized error handler
 */
export class ErrorHandler {
  static #instance = null;
  #errorListeners = [];
  #errorQueue = [];

  constructor() {
    if (ErrorHandler.#instance) {
      return ErrorHandler.#instance;
    }
    ErrorHandler.#instance = this;
  }

  /**
   * Add error listener for custom error handling
   */
  addErrorListener(listener) {
    this.#errorListeners.push(listener);
  }

  /**
   * Remove error listener
   */
  removeErrorListener(listener) {
    const index = this.#errorListeners.indexOf(listener);
    if (index > -1) {
      this.#errorListeners.splice(index, 1);
    }
  }

  /**
   * Handle error with comprehensive logging and user notification
   */
  handleError(error, context = {}) {
    const appError = this.#normalizeError(error, context);
    
    // Log error
    this.#logError(appError);
    
    // Notify listeners
    this.#notifyListeners(appError);
    
    // Queue for potential retry or remote logging
    this.#errorQueue.push(appError);
    
    // Return user-friendly message
    return this.#getUserFriendlyMessage(appError);
  }

  /**
   * Handle async operations with automatic error handling
   */
  async handleAsync(asyncOperation, context = {}) {
    try {
      return await asyncOperation();
    } catch (error) {
      const userMessage = this.handleError(error, context);
      throw new AppError(userMessage, ERROR_TYPES.API, ERROR_SEVERITY.MEDIUM, context);
    }
  }

  /**
   * Normalize different error types to AppError
   */
  #normalizeError(error, context) {
    if (error instanceof AppError) {
      return { ...error, context: { ...error.context, ...context } };
    }

    // Network errors
    if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network')) {
      return new AppError(
        'Network connection failed',
        ERROR_TYPES.NETWORK,
        ERROR_SEVERITY.HIGH,
        { originalError: error.message, ...context }
      );
    }

    // API errors
    if (error.response) {
      const status = error.response.status;
      let type = ERROR_TYPES.API;
      let severity = ERROR_SEVERITY.MEDIUM;

      if (status === 401) {
        type = ERROR_TYPES.AUTHENTICATION;
        severity = ERROR_SEVERITY.HIGH;
      } else if (status === 403) {
        type = ERROR_TYPES.AUTHORIZATION;
        severity = ERROR_SEVERITY.HIGH;
      } else if (status >= 500) {
        severity = ERROR_SEVERITY.CRITICAL;
      }

      return new AppError(
        `API request failed: ${error.response.statusText}`,
        type,
        severity,
        { 
          status,
          url: error.config?.url,
          method: error.config?.method,
          ...context 
        }
      );
    }

    // Generic error
    return new AppError(
      error.message || 'An unexpected error occurred',
      ERROR_TYPES.SYSTEM,
      ERROR_SEVERITY.MEDIUM,
      { originalError: error.toString(), ...context }
    );
  }

  /**
   * Log error with appropriate level
   */
  #logError(error) {
    const logData = {
      ...error.toJSON(),
      url: typeof window !== 'undefined' ? window.location.href : 'unknown',
    };

    if (LOG_CONFIG.enableConsoleLog) {
      switch (error.severity) {
        case ERROR_SEVERITY.CRITICAL:
          console.error('🚨 CRITICAL ERROR:', logData);
          break;
        case ERROR_SEVERITY.HIGH:
          console.error('❌ HIGH SEVERITY ERROR:', logData);
          break;
        case ERROR_SEVERITY.MEDIUM:
          console.warn('⚠️ MEDIUM SEVERITY ERROR:', logData);
          break;
        default:
          console.warn('ℹ️ LOW SEVERITY ERROR:', logData);
      }
    }

    // In production, send to remote logging service
    if (LOG_CONFIG.enableRemoteLog) {
      this.#sendToRemoteLogger(logData);
    }
  }

  /**
   * Send error to remote logging service (placeholder for enterprise integration)
   */
  #sendToRemoteLogger(errorData) {
    // This would integrate with services like:
    // - Sentry
    // - LogRocket
    // - DataDog
    // - Custom logging endpoint
    
    // Example implementation:
    // fetch('/api/log-error', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(errorData)
    // }).catch(() => {
    //   // Fallback logging
    //   console.error('Failed to log error remotely:', errorData);
    // });
    
    console.warn('Remote logging not configured yet:', errorData);
  }

  /**
   * Notify error listeners
   */
  #notifyListeners(error) {
    this.#errorListeners.forEach(listener => {
      try {
        listener(error);
      } catch (listenerError) {
        console.error('Error in error listener:', listenerError);
      }
    });
  }

  /**
   * Get user-friendly error message
   */
  #getUserFriendlyMessage(error) {
    const userMessages = {
      [ERROR_TYPES.NETWORK]: 'Please check your internet connection and try again.',
      [ERROR_TYPES.AUTHENTICATION]: 'Please log in again to continue.',
      [ERROR_TYPES.AUTHORIZATION]: 'You don\'t have permission to perform this action.',
      [ERROR_TYPES.VALIDATION]: 'Please check your input and try again.',
      [ERROR_TYPES.API]: 'Service is temporarily unavailable. Please try again later.',
      [ERROR_TYPES.USER_INPUT]: 'Please check your input and try again.',
    };

    return userMessages[error.type] || 'Something went wrong. Please try again.';
  }

  /**
   * Get error statistics for monitoring
   */
  getErrorStats() {
    const stats = {
      total: this.#errorQueue.length,
      byType: {},
      bySeverity: {},
      recent: this.#errorQueue.slice(-10),
    };

    this.#errorQueue.forEach(error => {
      stats.byType[error.type] = (stats.byType[error.type] || 0) + 1;
      stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1;
    });

    return stats;
  }

  /**
   * Clear error queue (useful for cleanup)
   */
  clearErrorQueue() {
    this.#errorQueue = [];
  }
}

// Export singleton instance
export const errorHandler = new ErrorHandler();

// Global error handlers for unhandled errors
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    errorHandler.handleError(
      new AppError(
        event.error?.message || 'Uncaught error',
        ERROR_TYPES.SYSTEM,
        ERROR_SEVERITY.HIGH,
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
        }
      )
    );
  });

  window.addEventListener('unhandledrejection', (event) => {
    errorHandler.handleError(
      new AppError(
        event.reason?.message || 'Unhandled promise rejection',
        ERROR_TYPES.SYSTEM,
        ERROR_SEVERITY.HIGH,
        {
          reason: event.reason?.toString(),
        }
      )
    );
  });
}

// Utility functions for common error handling patterns
export const handleApiError = (error, context = {}) => {
  return errorHandler.handleError(error, { ...context, source: 'api' });
};

export const handleValidationError = (message, context = {}) => {
  return errorHandler.handleError(
    new AppError(message, ERROR_TYPES.VALIDATION, ERROR_SEVERITY.LOW, context)
  );
};

export const handleNetworkError = (error, context = {}) => {
  return errorHandler.handleError(
    new AppError(
      'Network connection failed',
      ERROR_TYPES.NETWORK,
      ERROR_SEVERITY.HIGH,
      { ...context, originalError: error.message }
    )
  );
};

export const withErrorHandler = (asyncFn) => {
  return async (...args) => {
    try {
      return await asyncFn(...args);
    } catch (error) {
      throw new AppError(
        errorHandler.handleError(error, { function: asyncFn.name }),
        ERROR_TYPES.API,
        ERROR_SEVERITY.MEDIUM
      );
    }
  };
};

export default ErrorHandler;