import React, { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const IconButton = forwardRef(({
  children,
  variant = 'ghost',
  size = 'medium',
  disabled = false,
  loading = false,
  onClick,
  type = 'button',
  className = '',
  tooltip = '',
  rounded = true,
  ...props
}, ref) => {
  const baseClasses = [
    'inline-flex items-center justify-center font-medium transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
    'relative overflow-hidden',
    rounded ? 'rounded-lg' : 'rounded-none'
  ];

  const variantClasses = {
    primary: [
      'bg-primary-600 text-white border border-primary-600',
      'hover:bg-primary-700 hover:border-primary-700 hover:scale-105',
      'focus:ring-primary-500',
      'active:bg-primary-800 active:scale-95'
    ],
    secondary: [
      'bg-secondary-100 text-secondary-900 border border-secondary-300',
      'hover:bg-secondary-200 hover:border-secondary-400 hover:scale-105',
      'focus:ring-secondary-500',
      'active:bg-secondary-300 active:scale-95'
    ],
    success: [
      'bg-success-600 text-white border border-success-600',
      'hover:bg-success-700 hover:border-success-700 hover:scale-105',
      'focus:ring-success-500',
      'active:bg-success-800 active:scale-95'
    ],
    danger: [
      'bg-red-600 text-white border border-red-600',
      'hover:bg-red-700 hover:border-red-700 hover:scale-105',
      'focus:ring-red-500',
      'active:bg-red-800 active:scale-95'
    ],
    ghost: [
      'bg-transparent text-secondary-600 border border-transparent',
      'hover:bg-secondary-100 hover:text-secondary-700 hover:scale-105',
      'focus:ring-secondary-500',
      'active:bg-secondary-200 active:scale-95'
    ],
    outline: [
      'bg-white text-secondary-700 border border-secondary-300',
      'hover:bg-secondary-50 hover:border-secondary-400 hover:scale-105',
      'focus:ring-secondary-500',
      'active:bg-secondary-100 active:scale-95'
    ]
  };

  const sizeClasses = {
    small: 'w-8 h-8 p-1',
    medium: 'w-10 h-10 p-2',
    large: 'w-12 h-12 p-2.5',
    xl: 'w-14 h-14 p-3'
  };

  const iconSizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-5 h-5',
    large: 'w-6 h-6',
    xl: 'w-7 h-7'
  };

  const classes = cn(
    baseClasses,
    variantClasses[variant],
    sizeClasses[size],
    className
  );

  const handleClick = (e) => {
    if (!disabled && !loading && onClick) {
      // Add ripple effect
      const button = e.currentTarget;
      const ripple = document.createElement('span');
      const rect = button.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = x + 'px';
      ripple.style.top = y + 'px';
      ripple.classList.add('ripple');
      
      button.appendChild(ripple);
      
      setTimeout(() => {
        ripple.remove();
      }, 600);
      
      onClick(e);
    }
  };

  const LoadingSpinner = () => (
    <svg 
      className={cn('animate-spin', iconSizeClasses[size])} 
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
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      onClick={handleClick}
      aria-disabled={disabled || loading}
      title={tooltip}
      aria-label={tooltip}
      {...props}
    >
      {loading ? (
        <LoadingSpinner />
      ) : (
        <span className={iconSizeClasses[size]}>
          {children}
        </span>
      )}
    </button>
  );
});

IconButton.displayName = 'IconButton';

export default IconButton;