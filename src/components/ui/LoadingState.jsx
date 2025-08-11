import React from 'react';
import { cn } from '../../utils/cn';

// Skeleton Component for loading placeholders
const Skeleton = ({
  variant = 'rectangular',
  width,
  height,
  className = '',
  animate = true,
  ...props
}) => {
  const variantClasses = {
    rectangular: 'rounded',
    rounded: 'rounded-lg',
    circular: 'rounded-full',
    text: 'rounded h-4',
  };

  const skeletonClasses = cn(
    'bg-secondary-200',
    animate && 'animate-pulse',
    variantClasses[variant],
    className
  );

  const style = {
    width,
    height: variant === 'text' ? undefined : height,
  };

  return <div className={skeletonClasses} style={style} {...props} />;
};

// Spinner Component
const Spinner = ({
  size = 'medium',
  color = 'primary',
  className = '',
  ...props
}) => {
  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-6 h-6',
    large: 'w-8 h-8',
    xl: 'w-12 h-12',
  };

  const colorClasses = {
    primary: 'text-primary-600',
    secondary: 'text-secondary-600',
    white: 'text-white',
    success: 'text-success-600',
    warning: 'text-warning-600',
    danger: 'text-red-600',
  };

  const spinnerClasses = cn(
    'animate-spin',
    sizeClasses[size],
    colorClasses[color],
    className
  );

  return (
    <svg
      className={spinnerClasses}
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...props}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
        className="opacity-25"
      />
      <path
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        className="opacity-75"
      />
    </svg>
  );
};

// Dots Spinner Component
const DotsSpinner = ({
  size = 'medium',
  color = 'primary',
  className = '',
  ...props
}) => {
  const sizeClasses = {
    small: 'w-2 h-2',
    medium: 'w-3 h-3',
    large: 'w-4 h-4',
  };

  const colorClasses = {
    primary: 'bg-primary-600',
    secondary: 'bg-secondary-600',
    white: 'bg-white',
    success: 'bg-success-600',
    warning: 'bg-warning-600',
    danger: 'bg-red-600',
  };

  const containerClasses = cn('flex space-x-1', className);
  const dotClasses = cn(
    'rounded-full animate-pulse',
    sizeClasses[size],
    colorClasses[color]
  );

  return (
    <div className={containerClasses} {...props}>
      <div className={dotClasses} style={{ animationDelay: '0ms' }} />
      <div className={dotClasses} style={{ animationDelay: '150ms' }} />
      <div className={dotClasses} style={{ animationDelay: '300ms' }} />
    </div>
  );
};

// Pulse Component
const Pulse = ({
  size = 'medium',
  color = 'primary',
  className = '',
  ...props
}) => {
  const sizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-6 h-6',
    large: 'w-8 h-8',
  };

  const colorClasses = {
    primary: 'bg-primary-600',
    secondary: 'bg-secondary-600',
    white: 'bg-white',
    success: 'bg-success-600',
    warning: 'bg-warning-600',
    danger: 'bg-red-600',
  };

  const pulseClasses = cn(
    'rounded-full animate-ping',
    sizeClasses[size],
    colorClasses[color],
    className
  );

  return <div className={pulseClasses} {...props} />;
};

// Loading Button State Component
const LoadingButton = ({
  isLoading = false,
  loadingText = 'Loading...',
  children,
  disabled,
  size = 'medium',
  variant = 'primary',
  className = '',
  ...props
}) => {
  const Button = React.lazy(() => import('./Button'));

  return (
    <React.Suspense fallback={<div>Loading...</div>}>
      <Button
        disabled={disabled || isLoading}
        loading={isLoading}
        size={size}
        variant={variant}
        className={className}
        {...props}
      >
        {isLoading ? loadingText : children}
      </Button>
    </React.Suspense>
  );
};

// Loading Card Component
const LoadingCard = ({
  showAvatar = false,
  showTitle = true,
  showDescription = true,
  lines = 3,
  className = '',
  ...props
}) => {
  const cardClasses = cn(
    'bg-white rounded-lg border border-secondary-200 p-6',
    className
  );

  return (
    <div className={cardClasses} {...props}>
      <div className="flex items-start space-x-4">
        {showAvatar && (
          <Skeleton variant="circular" width="48px" height="48px" />
        )}
        
        <div className="flex-1 space-y-3">
          {showTitle && (
            <Skeleton variant="text" width="60%" height="20px" />
          )}
          
          {showDescription && (
            <div className="space-y-2">
              {Array.from({ length: lines }, (_, i) => (
                <Skeleton
                  key={i}
                  variant="text"
                  width={i === lines - 1 ? '75%' : '100%'}
                  height="16px"
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Loading List Component
const LoadingList = ({
  itemCount = 5,
  showAvatar = false,
  className = '',
  itemClassName = '',
  ...props
}) => {
  const listClasses = cn('space-y-4', className);
  const itemClasses = cn(
    'flex items-center space-x-3 p-4 bg-white rounded-lg border border-secondary-200',
    itemClassName
  );

  return (
    <div className={listClasses} {...props}>
      {Array.from({ length: itemCount }, (_, i) => (
        <div key={i} className={itemClasses}>
          {showAvatar && (
            <Skeleton variant="circular" width="40px" height="40px" />
          )}
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" width="40%" height="16px" />
            <Skeleton variant="text" width="80%" height="14px" />
          </div>
        </div>
      ))}
    </div>
  );
};

// Loading Table Component
const LoadingTable = ({
  rows = 5,
  columns = 4,
  showHeader = true,
  className = '',
  ...props
}) => {
  const tableClasses = cn('w-full', className);

  return (
    <div className={tableClasses} {...props}>
      <div className="overflow-hidden border border-secondary-200 rounded-lg">
        {showHeader && (
          <div className="bg-secondary-50 border-b border-secondary-200 px-6 py-3">
            <div className="flex space-x-6">
              {Array.from({ length: columns }, (_, i) => (
                <Skeleton key={i} variant="text" width="80px" height="16px" />
              ))}
            </div>
          </div>
        )}
        
        <div className="bg-white">
          {Array.from({ length: rows }, (_, rowIndex) => (
            <div
              key={rowIndex}
              className="border-b border-secondary-200 last:border-b-0 px-6 py-4"
            >
              <div className="flex space-x-6">
                {Array.from({ length: columns }, (_, colIndex) => (
                  <Skeleton
                    key={colIndex}
                    variant="text"
                    width={colIndex === 0 ? '120px' : '80px'}
                    height="14px"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Main LoadingState Component
const LoadingState = ({
  type = 'spinner',
  size = 'medium',
  color = 'primary',
  text,
  className = '',
  centered = true,
  ...props
}) => {
  const containerClasses = cn(
    'flex items-center gap-3',
    centered && 'justify-center',
    className
  );

  const renderLoader = () => {
    switch (type) {
      case 'spinner':
        return <Spinner size={size} color={color} />;
      case 'dots':
        return <DotsSpinner size={size} color={color} />;
      case 'pulse':
        return <Pulse size={size} color={color} />;
      default:
        return <Spinner size={size} color={color} />;
    }
  };

  return (
    <div className={containerClasses} {...props}>
      {renderLoader()}
      {text && (
        <span className="text-sm text-secondary-600 font-medium">
          {text}
        </span>
      )}
    </div>
  );
};

// Export all components
LoadingState.Skeleton = Skeleton;
LoadingState.Spinner = Spinner;
LoadingState.DotsSpinner = DotsSpinner;
LoadingState.Pulse = Pulse;
LoadingState.LoadingButton = LoadingButton;
LoadingState.LoadingCard = LoadingCard;
LoadingState.LoadingList = LoadingList;
LoadingState.LoadingTable = LoadingTable;

LoadingState.displayName = 'LoadingState';
Skeleton.displayName = 'Skeleton';
Spinner.displayName = 'Spinner';
DotsSpinner.displayName = 'DotsSpinner';
Pulse.displayName = 'Pulse';
LoadingButton.displayName = 'LoadingButton';
LoadingCard.displayName = 'LoadingCard';
LoadingList.displayName = 'LoadingList';
LoadingTable.displayName = 'LoadingTable';

export {
  LoadingState,
  Skeleton,
  Spinner,
  DotsSpinner,
  Pulse,
  LoadingButton,
  LoadingCard,
  LoadingList,
  LoadingTable,
};

export default LoadingState;