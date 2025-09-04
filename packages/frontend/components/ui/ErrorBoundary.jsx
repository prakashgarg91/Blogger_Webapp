import React from 'react';
import { cn } from '../../utils/cn';
import Button from './Button';
import EmptyState from './EmptyState';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
    };
  }

  static getDerivedStateFromError(error) {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      errorId: Math.random().toString(36).substr(2, 9),
    };
  }

  componentDidCatch(error, errorInfo) {
    // Log error details
    this.setState({
      error,
      errorInfo,
    });

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.group('🚨 Error Boundary Caught An Error');
      console.error('Error:', error);
      console.error('Error Info:', errorInfo);
      console.error('Component Stack:', errorInfo.componentStack);
      console.groupEnd();
    }

    // Call optional error reporting callback
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
    });

    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  handleReportError = () => {
    const { error, errorInfo, errorId } = this.state;
    
    if (this.props.onReportError) {
      this.props.onReportError({
        error,
        errorInfo,
        errorId,
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString(),
        url: window.location.href,
      });
    }
  };

  render() {
    const {
      fallback: Fallback,
      fallbackComponent: FallbackComponent,
      children,
      level = 'component', // 'page' | 'component' | 'inline'
      showDetails = process.env.NODE_ENV === 'development',
      showRetry = true,
      showReport = false,
      className = '',
      ...props
    } = this.props;

    if (this.state.hasError) {
      const { error, errorInfo, errorId } = this.state;

      // Custom fallback component
      if (FallbackComponent) {
        return (
          <FallbackComponent
            error={error}
            errorInfo={errorInfo}
            errorId={errorId}
            onRetry={this.handleRetry}
            onReport={this.handleReportError}
          />
        );
      }

      // Custom fallback function
      if (Fallback) {
        return Fallback({
          error,
          errorInfo,
          errorId,
          onRetry: this.handleRetry,
          onReport: this.handleReportError,
        });
      }

      // Default fallback UI based on level
      return (
        <DefaultErrorFallback
          error={error}
          errorInfo={errorInfo}
          errorId={errorId}
          level={level}
          showDetails={showDetails}
          showRetry={showRetry}
          showReport={showReport}
          onRetry={this.handleRetry}
          onReport={this.handleReportError}
          className={className}
          {...props}
        />
      );
    }

    return children;
  }
}

// Default Error Fallback Component
const DefaultErrorFallback = ({
  error,
  errorInfo,
  errorId,
  level,
  showDetails,
  showRetry,
  showReport,
  onRetry,
  onReport,
  className,
  ...props
}) => {
  const [showDetailsExpanded, setShowDetailsExpanded] = React.useState(false);

  const levelConfig = {
    page: {
      container: 'min-h-screen flex items-center justify-center bg-secondary-50',
      content: 'max-w-md w-full bg-white rounded-lg shadow-lg p-8',
      size: 'large',
    },
    component: {
      container: 'flex items-center justify-center p-8',
      content: 'max-w-sm w-full',
      size: 'default',
    },
    inline: {
      container: 'flex items-center justify-center p-4',
      content: 'w-full',
      size: 'small',
    },
  };

  const config = levelConfig[level] || levelConfig.component;

  const containerClasses = cn(
    config.container,
    className
  );

  const actions = (
    <div className="flex flex-col sm:flex-row gap-3 justify-center">
      {showRetry && (
        <Button onClick={onRetry} variant="primary">
          Try Again
        </Button>
      )}
      
      {showReport && (
        <Button onClick={onReport} variant="outline">
          Report Issue
        </Button>
      )}
    </div>
  );

  return (
    <div className={containerClasses} {...props}>
      <div className={config.content}>
        <EmptyState
          variant="error"
          size={config.size}
          title="Something went wrong"
          description="We're sorry, but something unexpected happened. Please try refreshing the page or contact support if the problem persists."
          action={actions}
        />

        {/* Error Details (Development Only) */}
        {showDetails && (
          <div className="mt-6 p-4 bg-red-50 rounded-lg border border-red-200">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-red-800">Error Details</h4>
              <Button
                variant="ghost"
                size="small"
                onClick={() => setShowDetailsExpanded(!showDetailsExpanded)}
                className="text-red-600 hover:text-red-800"
              >
                {showDetailsExpanded ? 'Hide' : 'Show'}
              </Button>
            </div>
            
            {showDetailsExpanded && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-red-700 mb-1">
                    Error ID
                  </label>
                  <code className="block p-2 bg-white border border-red-200 rounded text-xs text-red-800 font-mono">
                    {errorId}
                  </code>
                </div>
                
                <div>
                  <label className="block text-xs font-medium text-red-700 mb-1">
                    Error Message
                  </label>
                  <code className="block p-2 bg-white border border-red-200 rounded text-xs text-red-800 font-mono break-all">
                    {error?.message || 'Unknown error'}
                  </code>
                </div>

                {error?.stack && (
                  <div>
                    <label className="block text-xs font-medium text-red-700 mb-1">
                      Stack Trace
                    </label>
                    <pre className="p-2 bg-white border border-red-200 rounded text-xs text-red-800 font-mono overflow-auto max-h-32">
                      {error.stack}
                    </pre>
                  </div>
                )}

                {errorInfo?.componentStack && (
                  <div>
                    <label className="block text-xs font-medium text-red-700 mb-1">
                      Component Stack
                    </label>
                    <pre className="p-2 bg-white border border-red-200 rounded text-xs text-red-800 font-mono overflow-auto max-h-32">
                      {errorInfo.componentStack}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Hook for handling async errors in functional components
export const useErrorHandler = () => {
  const [error, setError] = React.useState(null);

  const resetError = React.useCallback(() => {
    setError(null);
  }, []);

  const handleError = React.useCallback((error) => {
    setError(error);
  }, []);

  React.useEffect(() => {
    if (error) {
      throw error;
    }
  }, [error]);

  return { handleError, resetError };
};

// HOC for wrapping components with error boundary
export const withErrorBoundary = (Component, errorBoundaryProps = {}) => {
  const WrappedComponent = React.forwardRef((props, ref) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} ref={ref} />
    </ErrorBoundary>
  ));

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name})`;
  
  return WrappedComponent;
};

// Async Error Boundary for handling promise rejections
export const AsyncErrorBoundary = ({ children, onError, ...props }) => {
  React.useEffect(() => {
    const handleUnhandledRejection = (event) => {
      onError?.(event.reason, { type: 'unhandledRejection' });
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, [onError]);

  return (
    <ErrorBoundary onError={onError} {...props}>
      {children}
    </ErrorBoundary>
  );
};

ErrorBoundary.displayName = 'ErrorBoundary';
DefaultErrorFallback.displayName = 'DefaultErrorFallback';

export default ErrorBoundary;