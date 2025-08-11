import React from 'react';
import { cn } from '../../utils/cn';

const LoadingOverlay = ({
  isVisible = false,
  text = 'Loading...',
  size = 'medium',
  variant = 'default',
  className = '',
  overlayClassName = '',
  spinnerClassName = '',
  textClassName = '',
  backdrop = true,
  showText = true,
  children,
  customSpinner,
  position = 'absolute', // 'absolute', 'fixed', 'relative'
  zIndex = 50,
  ...props
}) => {
  if (!isVisible) return null;

  const sizeConfig = {
    small: {
      spinner: 'w-6 h-6',
      text: 'text-sm',
      gap: 'gap-2',
    },
    medium: {
      spinner: 'w-8 h-8',
      text: 'text-base',
      gap: 'gap-3',
    },
    large: {
      spinner: 'w-12 h-12',
      text: 'text-lg',
      gap: 'gap-4',
    },
  };

  const variantConfig = {
    default: {
      overlay: backdrop ? 'bg-white bg-opacity-90 backdrop-blur-sm' : 'bg-transparent',
      spinner: 'text-primary-600',
      text: 'text-secondary-700',
    },
    dark: {
      overlay: backdrop ? 'bg-black bg-opacity-50 backdrop-blur-sm' : 'bg-transparent',
      spinner: 'text-white',
      text: 'text-white',
    },
    light: {
      overlay: backdrop ? 'bg-white bg-opacity-95 backdrop-blur-sm' : 'bg-transparent',
      spinner: 'text-primary-600',
      text: 'text-secondary-600',
    },
  };

  const positionClasses = {
    absolute: 'absolute inset-0',
    fixed: 'fixed inset-0',
    relative: 'relative',
  };

  const config = variantConfig[variant] || variantConfig.default;
  const sizes = sizeConfig[size];

  const overlayClasses = cn(
    positionClasses[position],
    'flex items-center justify-center',
    'transition-all duration-300',
    `z-${zIndex}`,
    config.overlay,
    overlayClassName
  );

  const containerClasses = cn(
    'flex flex-col items-center justify-center',
    sizes.gap,
    className
  );

  const spinnerClasses = cn(
    'animate-spin',
    sizes.spinner,
    config.spinner,
    spinnerClassName
  );

  const textClasses = cn(
    'font-medium',
    sizes.text,
    config.text,
    textClassName
  );

  const DefaultSpinner = () => (
    <svg
      className={spinnerClasses}
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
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

  return (
    <div className={overlayClasses} {...props}>
      <div className={containerClasses}>
        {customSpinner || <DefaultSpinner />}
        {showText && text && (
          <p className={textClasses} aria-live="polite">
            {text}
          </p>
        )}
        {children}
      </div>
    </div>
  );
};

LoadingOverlay.displayName = 'LoadingOverlay';

export default LoadingOverlay;