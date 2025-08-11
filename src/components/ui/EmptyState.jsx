import React from 'react';
import { cn } from '../../utils/cn';
import Button from './Button';

const EmptyState = ({
  icon,
  title,
  description,
  action,
  actionText = 'Get Started',
  onAction,
  secondaryAction,
  secondaryActionText = 'Learn More',
  onSecondaryAction,
  className = '',
  iconClassName = '',
  titleClassName = '',
  descriptionClassName = '',
  actionsClassName = '',
  size = 'default',
  variant = 'default',
  ...props
}) => {
  const sizeConfig = {
    small: {
      container: 'py-8',
      icon: 'w-12 h-12',
      title: 'text-lg',
      description: 'text-sm',
      spacing: 'space-y-3',
    },
    default: {
      container: 'py-12',
      icon: 'w-16 h-16',
      title: 'text-xl',
      description: 'text-base',
      spacing: 'space-y-4',
    },
    large: {
      container: 'py-16',
      icon: 'w-20 h-20',
      title: 'text-2xl',
      description: 'text-lg',
      spacing: 'space-y-6',
    },
  };

  const variantConfig = {
    default: {
      icon: 'text-secondary-400',
      title: 'text-secondary-900',
      description: 'text-secondary-600',
    },
    error: {
      icon: 'text-red-400',
      title: 'text-red-900',
      description: 'text-red-600',
    },
    warning: {
      icon: 'text-warning-400',
      title: 'text-warning-900',
      description: 'text-warning-600',
    },
    info: {
      icon: 'text-blue-400',
      title: 'text-blue-900',
      description: 'text-blue-600',
    },
    success: {
      icon: 'text-success-400',
      title: 'text-success-900',
      description: 'text-success-600',
    },
  };

  const config = sizeConfig[size];
  const colors = variantConfig[variant];

  const containerClasses = cn(
    'flex flex-col items-center justify-center text-center',
    config.container,
    config.spacing,
    className
  );

  const iconClasses = cn(
    'mx-auto',
    config.icon,
    colors.icon,
    iconClassName
  );

  const titleClasses = cn(
    'font-semibold',
    config.title,
    colors.title,
    titleClassName
  );

  const descriptionClasses = cn(
    'max-w-md mx-auto leading-relaxed',
    config.description,
    colors.description,
    descriptionClassName
  );

  const actionsClasses = cn(
    'flex flex-col sm:flex-row gap-3 justify-center',
    actionsClassName
  );

  // Default icons for different variants
  const defaultIcons = {
    default: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className={iconClasses}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    error: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className={iconClasses}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    warning: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className={iconClasses}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z" />
      </svg>
    ),
    info: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className={iconClasses}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    success: (
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" className={iconClasses}>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" />
      </svg>
    ),
  };

  const displayIcon = icon || defaultIcons[variant] || defaultIcons.default;

  return (
    <div className={containerClasses} {...props}>
      {/* Icon */}
      {displayIcon && (
        <div className="flex-shrink-0">
          {React.isValidElement(displayIcon) ? (
            displayIcon
          ) : (
            <div className={iconClasses}>
              {displayIcon}
            </div>
          )}
        </div>
      )}

      {/* Title */}
      {title && (
        <h3 className={titleClasses}>
          {title}
        </h3>
      )}

      {/* Description */}
      {description && (
        <p className={descriptionClasses}>
          {description}
        </p>
      )}

      {/* Actions */}
      {(action || onAction || secondaryAction || onSecondaryAction) && (
        <div className={actionsClasses}>
          {/* Primary Action */}
          {(action || onAction) && (
            action || (
              <Button
                onClick={onAction}
                variant="primary"
                size={size === 'small' ? 'small' : 'medium'}
              >
                {actionText}
              </Button>
            )
          )}

          {/* Secondary Action */}
          {(secondaryAction || onSecondaryAction) && (
            secondaryAction || (
              <Button
                onClick={onSecondaryAction}
                variant="outline"
                size={size === 'small' ? 'small' : 'medium'}
              >
                {secondaryActionText}
              </Button>
            )
          )}
        </div>
      )}
    </div>
  );
};

// Predefined EmptyState variants
EmptyState.NoData = (props) => (
  <EmptyState
    title="No data available"
    description="There are no items to display at the moment."
    {...props}
  />
);

EmptyState.NotFound = (props) => (
  <EmptyState
    icon={
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    }
    title="No results found"
    description="We couldn't find anything matching your search. Try adjusting your filters or search terms."
    {...props}
  />
);

EmptyState.Error = (props) => (
  <EmptyState
    variant="error"
    title="Something went wrong"
    description="We encountered an error while loading your data. Please try again."
    actionText="Try Again"
    {...props}
  />
);

EmptyState.Loading = (props) => (
  <EmptyState
    icon={
      <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600" />
    }
    title="Loading..."
    description="Please wait while we fetch your data."
    {...props}
  />
);

EmptyState.Welcome = (props) => (
  <EmptyState
    icon={
      <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
      </svg>
    }
    title="Welcome! Get started"
    description="Create your first item to begin using the application."
    actionText="Create New"
    {...props}
  />
);

EmptyState.displayName = 'EmptyState';

export default EmptyState;