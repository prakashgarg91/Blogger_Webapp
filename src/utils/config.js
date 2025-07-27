/**
 * Enterprise-level environment configuration
 * Provides secure configuration management for different deployment stages
 */

// Environment types
export const ENVIRONMENTS = {
  DEVELOPMENT: 'development',
  STAGING: 'staging',
  PRODUCTION: 'production',
  TEST: 'test',
};

// Current environment detection
export const getCurrentEnvironment = () => {
  const env = import.meta.env.MODE || import.meta.env.NODE_ENV || 'development';
  return Object.values(ENVIRONMENTS).includes(env) ? env : ENVIRONMENTS.DEVELOPMENT;
};

// Environment-specific configurations
const environmentConfigs = {
  [ENVIRONMENTS.DEVELOPMENT]: {
    api: {
      enableMocking: import.meta.env.VITE_USE_MOCK_API === 'true',
      timeout: 30000,
      retries: 3,
      enableDebugLog: true,
    },
    security: {
      enableHttps: false,
      enableCors: true,
      enableContentSecurityPolicy: false,
    },
    features: {
      enableAnalytics: false,
      enableErrorReporting: false,
      enablePerformanceMonitoring: false,
    },
    ui: {
      showDebugInfo: true,
      enableDevTools: true,
    },
  },

  [ENVIRONMENTS.STAGING]: {
    api: {
      enableMocking: false,
      timeout: 15000,
      retries: 2,
      enableDebugLog: true,
    },
    security: {
      enableHttps: true,
      enableCors: true,
      enableContentSecurityPolicy: true,
    },
    features: {
      enableAnalytics: true,
      enableErrorReporting: true,
      enablePerformanceMonitoring: true,
    },
    ui: {
      showDebugInfo: true,
      enableDevTools: false,
    },
  },

  [ENVIRONMENTS.PRODUCTION]: {
    api: {
      enableMocking: false,
      timeout: 10000,
      retries: 1,
      enableDebugLog: false,
    },
    security: {
      enableHttps: true,
      enableCors: false,
      enableContentSecurityPolicy: true,
    },
    features: {
      enableAnalytics: true,
      enableErrorReporting: true,
      enablePerformanceMonitoring: true,
    },
    ui: {
      showDebugInfo: false,
      enableDevTools: false,
    },
  },

  [ENVIRONMENTS.TEST]: {
    api: {
      enableMocking: true,
      timeout: 5000,
      retries: 0,
      enableDebugLog: false,
    },
    security: {
      enableHttps: false,
      enableCors: true,
      enableContentSecurityPolicy: false,
    },
    features: {
      enableAnalytics: false,
      enableErrorReporting: false,
      enablePerformanceMonitoring: false,
    },
    ui: {
      showDebugInfo: false,
      enableDevTools: false,
    },
  },
};

// Get current environment configuration
export const getConfig = () => {
  const currentEnv = getCurrentEnvironment();
  const baseConfig = environmentConfigs[currentEnv];
  
  return {
    ...baseConfig,
    environment: currentEnv,
    isProduction: currentEnv === ENVIRONMENTS.PRODUCTION,
    isDevelopment: currentEnv === ENVIRONMENTS.DEVELOPMENT,
    isStaging: currentEnv === ENVIRONMENTS.STAGING,
    isTest: currentEnv === ENVIRONMENTS.TEST,
  };
};

// API Configuration with security considerations
export const getApiConfig = () => {
  const config = getConfig();
  
  // In a real enterprise setup, API keys should never be client-side
  // This is a transitional approach while moving to backend-only API management
  const apiKeys = {
    gemini: import.meta.env.VITE_GEMINI_API_KEY,
    perplexity: import.meta.env.VITE_PERPLEXITY_API_KEY,
    openai: import.meta.env.VITE_OPENAI_API_KEY,
    claude: import.meta.env.VITE_CLAUDE_API_KEY,
    blogger: import.meta.env.VITE_GOOGLE_CLIENT_ID,
  };

  // Validate API keys in non-production environments
  if (config.isDevelopment) {
    Object.entries(apiKeys).forEach(([service, key]) => {
      if (!key || key === 'YOUR_API_KEY_HERE') {
        console.warn(`⚠️ ${service.toUpperCase()} API key is not configured`);
      }
    });
  }

  return {
    ...config.api,
    baseUrls: {
      gemini: 'https://generativelanguage.googleapis.com/v1beta',
      perplexity: 'https://api.perplexity.ai',
      openai: 'https://api.openai.com/v1',
      claude: 'https://api.anthropic.com/v1',
      blogger: 'https://www.googleapis.com/blogger/v3',
    },
    keys: config.isDevelopment ? apiKeys : {}, // Don't expose keys in production
  };
};

// Security Configuration
export const getSecurityConfig = () => {
  const config = getConfig();
  
  return {
    ...config.security,
    headers: {
      'Strict-Transport-Security': config.security.enableHttps 
        ? 'max-age=31536000; includeSubDomains' 
        : undefined,
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      ...(config.security.enableContentSecurityPolicy && {
        'Content-Security-Policy': [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline' https://apis.google.com",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: https:",
          "connect-src 'self' https://generativelanguage.googleapis.com https://api.perplexity.ai https://api.openai.com https://api.anthropic.com https://www.googleapis.com",
          "frame-src https://accounts.google.com",
        ].join('; '),
      }),
    },
  };
};

// Feature flags for enterprise deployment
export const getFeatureFlags = () => {
  const config = getConfig();
  
  return {
    ...config.features,
    // Add additional feature flags based on environment
    enableBetaFeatures: config.isDevelopment || config.isStaging,
    enableExperimentalFeatures: config.isDevelopment,
    enableAdvancedAnalytics: config.isProduction,
  };
};

// Logging configuration
export const getLoggingConfig = () => {
  const config = getConfig();
  
  return {
    level: config.isDevelopment ? 'debug' : config.isProduction ? 'error' : 'warn',
    enableConsole: !config.isProduction,
    enableRemote: config.isProduction || config.isStaging,
    enablePerformance: config.features.enablePerformanceMonitoring,
    enableUserActions: config.features.enableAnalytics,
  };
};

// Validation functions
export const validateEnvironment = () => {
  const config = getConfig();
  const issues = [];

  // Check for required environment variables
  if (config.isProduction) {
    const requiredVars = [
      'VITE_GOOGLE_CLIENT_ID',
    ];

    requiredVars.forEach(varName => {
      if (!import.meta.env[varName]) {
        issues.push(`Missing required environment variable: ${varName}`);
      }
    });

    // Check HTTPS in production
    if (typeof window !== 'undefined' && !window.location.protocol.startsWith('https')) {
      issues.push('HTTPS is required in production environment');
    }
  }

  // Check for security misconfigurations
  if (config.isProduction && Object.keys(getApiConfig().keys).length > 0) {
    issues.push('API keys should not be exposed in production client-side code');
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
};

// Performance configuration
export const getPerformanceConfig = () => {
  const config = getConfig();
  
  return {
    enableServiceWorker: config.isProduction,
    enableCodeSplitting: config.isProduction || config.isStaging,
    enablePrefetching: config.isProduction,
    bundleAnalysis: config.isDevelopment,
    memoryThresholds: {
      warning: config.isDevelopment ? 100 : 50, // MB
      critical: config.isDevelopment ? 200 : 100, // MB
    },
  };
};

// Export current configuration
export const config = getConfig();
export const apiConfig = getApiConfig();
export const securityConfig = getSecurityConfig();
export const featureFlags = getFeatureFlags();
export const loggingConfig = getLoggingConfig();
export const performanceConfig = getPerformanceConfig();

// Environment utilities
export const isProduction = () => getCurrentEnvironment() === ENVIRONMENTS.PRODUCTION;
export const isDevelopment = () => getCurrentEnvironment() === ENVIRONMENTS.DEVELOPMENT;
export const isStaging = () => getCurrentEnvironment() === ENVIRONMENTS.STAGING;
export const isTest = () => getCurrentEnvironment() === ENVIRONMENTS.TEST;

// Debug utilities
export const debugConfig = () => {
  if (isDevelopment()) {
    console.group('🔧 Environment Configuration');
    console.log('Environment:', getCurrentEnvironment());
    console.log('Config:', config);
    console.log('API Config:', apiConfig);
    console.log('Security Config:', securityConfig);
    console.log('Feature Flags:', featureFlags);
    console.groupEnd();
  }
};

// Initialize configuration validation
if (typeof window !== 'undefined') {
  const validation = validateEnvironment();
  if (!validation.isValid) {
    console.error('❌ Environment validation failed:', validation.issues);
    if (isProduction()) {
      // In production, you might want to prevent app from loading
      // or redirect to an error page
      console.error('🚨 Critical configuration issues detected in production');
    }
  }
}

export default config;