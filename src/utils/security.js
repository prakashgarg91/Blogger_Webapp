/**
 * Enterprise-level security configuration
 * Implements security headers and policies for production deployment
 */

import { getSecurityConfig, isProduction } from './config.js';

/**
 * Set security headers for the application
 */
export const setSecurityHeaders = () => {
  const securityConfig = getSecurityConfig();
  
  // This would typically be implemented in the server configuration
  // For client-side applications, these headers should be set by the web server
  // This is a reference implementation for documentation purposes
  
  const headers = {
    // Prevent MIME type sniffing
    'X-Content-Type-Options': 'nosniff',
    
    // Prevent clickjacking
    'X-Frame-Options': 'DENY',
    
    // Enable XSS protection
    'X-XSS-Protection': '1; mode=block',
    
    // Control referrer information
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    
    // Remove sensitive server information
    'X-Powered-By': '',
    
    // Prevent DNS prefetching for privacy
    'X-DNS-Prefetch-Control': 'off',
  };

  // HTTPS-only headers
  if (securityConfig.enableHttps) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains; preload';
  }

  // Content Security Policy
  if (securityConfig.enableContentSecurityPolicy) {
    headers['Content-Security-Policy'] = generateCSP();
  }

  return headers;
};

/**
 * Generate Content Security Policy
 */
export const generateCSP = () => {
  const policies = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: blob:",
    "connect-src 'self' https://generativelanguage.googleapis.com https://api.perplexity.ai https://api.openai.com https://api.anthropic.com https://www.googleapis.com",
    "frame-src https://accounts.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ];

  // Relaxed CSP for development
  if (!isProduction()) {
    policies.push("script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com");
  }

  return policies.join('; ');
};

/**
 * Validate security configuration
 */
export const validateSecurity = () => {
  const issues = [];
  
  // Check HTTPS in production
  if (isProduction() && typeof window !== 'undefined') {
    if (!window.location.protocol.startsWith('https')) {
      issues.push({
        level: 'critical',
        message: 'HTTPS is required in production environment',
        recommendation: 'Configure HTTPS/TLS certificates and redirect HTTP to HTTPS'
      });
    }
  }

  // Check for exposed sensitive data
  if (typeof window !== 'undefined') {
    const sensitiveVars = [
      'VITE_GEMINI_API_KEY',
      'VITE_PERPLEXITY_API_KEY', 
      'VITE_OPENAI_API_KEY',
      'VITE_CLAUDE_API_KEY'
    ];

    sensitiveVars.forEach(varName => {
      if (import.meta.env[varName] && import.meta.env[varName] !== 'YOUR_API_KEY_HERE') {
        issues.push({
          level: isProduction() ? 'critical' : 'warning',
          message: `API key ${varName} is exposed in client-side code`,
          recommendation: 'Move API key management to backend services'
        });
      }
    });
  }

  // Check for secure storage usage
  if (typeof localStorage !== 'undefined') {
    const sensitiveStorageKeys = ['token', 'secret', 'key', 'password'];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (sensitiveStorageKeys.some(sensitive => key?.toLowerCase().includes(sensitive))) {
        issues.push({
          level: 'warning',
          message: `Potentially sensitive data in localStorage: ${key}`,
          recommendation: 'Consider using secure httpOnly cookies or sessionStorage for sensitive data'
        });
      }
    }
  }

  return {
    isSecure: issues.filter(issue => issue.level === 'critical').length === 0,
    issues
  };
};

/**
 * Sanitize user input to prevent XSS
 */
export const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

/**
 * Validate URL to prevent open redirect attacks
 */
export const validateRedirectUrl = (url) => {
  if (!url) return false;
  
  try {
    const parsedUrl = new URL(url, window.location.origin);
    
    // Only allow same-origin redirects
    return parsedUrl.origin === window.location.origin;
  } catch {
    return false;
  }
};

/**
 * Generate secure random values
 */
export const generateSecureRandom = (length = 32) => {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }
  
  // Fallback for environments without crypto.getRandomValues
  console.warn('Crypto API not available, using less secure random generation');
  return Math.random().toString(36).substring(2, length + 2);
};

/**
 * Rate limiting implementation for client-side
 */
export class RateLimiter {
  constructor(maxRequests = 10, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
  }

  isAllowed(identifier) {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    // Clean old requests
    const userRequests = this.requests.get(identifier) || [];
    const validRequests = userRequests.filter(timestamp => timestamp > windowStart);
    
    if (validRequests.length >= this.maxRequests) {
      return false;
    }
    
    validRequests.push(now);
    this.requests.set(identifier, validRequests);
    
    return true;
  }

  reset(identifier) {
    this.requests.delete(identifier);
  }
}

/**
 * Security monitoring and alerting
 */
export class SecurityMonitor {
  static #instance = null;
  #violations = [];
  
  constructor() {
    if (SecurityMonitor.#instance) {
      return SecurityMonitor.#instance;
    }
    SecurityMonitor.#instance = this;
    this.#setupMonitoring();
  }

  #setupMonitoring() {
    // Monitor for potential XSS attempts
    if (typeof window !== 'undefined') {
      window.addEventListener('error', (event) => {
        if (event.error?.message?.includes('script') || 
            event.error?.message?.includes('eval')) {
          this.reportViolation('xss_attempt', {
            message: event.error.message,
            source: event.filename,
            line: event.lineno
          });
        }
      });

      // Monitor CSP violations
      document.addEventListener('securitypolicyviolation', (event) => {
        this.reportViolation('csp_violation', {
          violatedDirective: event.violatedDirective,
          blockedURI: event.blockedURI,
          originalPolicy: event.originalPolicy
        });
      });
    }
  }

  reportViolation(type, details) {
    const violation = {
      type,
      details,
      timestamp: new Date().toISOString(),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
      url: typeof window !== 'undefined' ? window.location.href : 'unknown'
    };

    this.#violations.push(violation);
    
    // Log in development
    if (!isProduction()) {
      console.warn('🚨 Security violation detected:', violation);
    }

    // In production, send to security monitoring service
    if (isProduction()) {
      this.#sendSecurityAlert(violation);
    }
  }

  #sendSecurityAlert(violation) {
    // This would integrate with security monitoring services like:
    // - Sentry
    // - LogRocket
    // - Custom security endpoint
    
    fetch('/api/security-alert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(violation)
    }).catch(error => {
      console.error('Failed to send security alert:', error);
    });
  }

  getViolations() {
    return [...this.#violations];
  }

  clearViolations() {
    this.#violations = [];
  }
}

// Export singleton instances
export const securityMonitor = new SecurityMonitor();
export const apiRateLimiter = new RateLimiter(50, 60000); // 50 requests per minute

// Initialize security validation
if (typeof window !== 'undefined') {
  const securityValidation = validateSecurity();
  
  if (!securityValidation.isSecure) {
    const criticalIssues = securityValidation.issues.filter(issue => issue.level === 'critical');
    if (criticalIssues.length > 0) {
      console.error('🚨 Critical security issues detected:', criticalIssues);
      securityMonitor.reportViolation('critical_security_issue', { issues: criticalIssues });
    }
  }

  // Log security status in development
  if (!isProduction()) {
    console.log('🔒 Security status:', securityValidation);
  }
}

export default {
  setSecurityHeaders,
  generateCSP,
  validateSecurity,
  sanitizeInput,
  validateRedirectUrl,
  generateSecureRandom,
  RateLimiter,
  SecurityMonitor,
  securityMonitor,
  apiRateLimiter
};