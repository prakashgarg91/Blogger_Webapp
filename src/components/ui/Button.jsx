import React, { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const Button = forwardRef(({
  children,
  variant = 'primary',
  size = 'medium',
  disabled = false,
  loading = false,
  onClick,
  type = 'button',
  className = '',
  icon = null,
  iconPosition = 'left',
  fullWidth = false,
  animate = true,
  as: Component = 'button',
  ...props
}, ref) => {
  const baseClasses = [
    'inline-flex items-center justify-center font-medium transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
    'relative overflow-hidden',
    'no-underline', // For link components
    fullWidth && 'w-full'
  ];

  const variantClasses = {
    primary: [
      'bg-primary-600 text-white border border-primary-600',
      'hover:bg-primary-700 hover:border-primary-700',
      'focus:ring-primary-500',
      'active:bg-primary-800 active:scale-95',
      animate && 'hover:shadow-lg hover:-translate-y-0.5'
    ],
    secondary: [
      'bg-secondary-100 text-secondary-900 border border-secondary-300',
      'hover:bg-secondary-200 hover:border-secondary-400',
      'focus:ring-secondary-500',
      'active:bg-secondary-300 active:scale-95',
      animate && 'hover:shadow-md hover:-translate-y-0.5'
    ],
    success: [
      'bg-success-600 text-white border border-success-600',
      'hover:bg-success-700 hover:border-success-700',
      'focus:ring-success-500',
      'active:bg-success-800 active:scale-95',
      animate && 'hover:shadow-lg hover:-translate-y-0.5'
    ],
    danger: [
      'bg-red-600 text-white border border-red-600',
      'hover:bg-red-700 hover:border-red-700',
      'focus:ring-red-500',
      'active:bg-red-800 active:scale-95',
      animate && 'hover:shadow-lg hover:-translate-y-0.5'
    ],
    warning: [
      'bg-warning-600 text-white border border-warning-600',
      'hover:bg-warning-700 hover:border-warning-700',
      'focus:ring-warning-500',
      'active:bg-warning-800 active:scale-95',
      animate && 'hover:shadow-lg hover:-translate-y-0.5'
    ],
    info: [
      'bg-blue-600 text-white border border-blue-600',
      'hover:bg-blue-700 hover:border-blue-700',
      'focus:ring-blue-500',
      'active:bg-blue-800 active:scale-95',
      animate && 'hover:shadow-lg hover:-translate-y-0.5'
    ],
    outline: [
      'bg-white text-secondary-700 border border-secondary-300',
      'hover:bg-secondary-50 hover:border-secondary-400',
      'focus:ring-secondary-500',
      'active:bg-secondary-100 active:scale-95',
      animate && 'hover:shadow-md hover:-translate-y-0.5'
    ],
    ghost: [
      'bg-transparent text-secondary-600 border border-transparent',
      'hover:bg-secondary-100 hover:text-secondary-700',
      'focus:ring-secondary-500',
      'active:bg-secondary-200 active:scale-95',
      animate && 'hover:shadow-sm'
    ],
    link: [
      'bg-transparent text-primary-600 border border-transparent p-0',
      'hover:text-primary-700 hover:underline',
      'focus:ring-primary-500',
      'active:text-primary-800'
    ]
  };

  const sizeClasses = {
    small: 'px-3 py-1.5 text-sm rounded-md min-h-[32px]',
    medium: 'px-4 py-2 text-sm rounded-lg min-h-[40px]',
    large: 'px-6 py-3 text-base rounded-lg min-h-[48px]',
    xl: 'px-8 py-4 text-lg rounded-xl min-h-[56px]'
  };

  const iconSizeClasses = {
    small: 'w-4 h-4',
    medium: 'w-5 h-5',
    large: 'w-5 h-5',
    xl: 'w-6 h-6'
  };

  const classes = cn(
    baseClasses,
    variantClasses[variant],
    sizeClasses[size],
    className
  );

  const handleClick = (e) => {
    if (!disabled && !loading && onClick) {
      // Add ripple effect for button elements
      if (Component === 'button') {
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
      }
      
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
    <Component
      ref={ref}
      type={Component === 'button' ? type : undefined}
      className={classes}
      disabled={disabled || loading}
      onClick={handleClick}
      aria-disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className={cn('mr-2', iconPosition === 'right' && 'order-2 mr-0 ml-2')}>
          <LoadingSpinner />
        </span>
      )}
      
      {!loading && icon && iconPosition === 'left' && (
        <span className={cn('mr-2', iconSizeClasses[size])}>
          {icon}
        </span>
      )}
      
      <span className={cn(
        'flex items-center',
        loading && 'opacity-70'
      )}>
        {children}
      </span>
      
      {!loading && icon && iconPosition === 'right' && (
        <span className={cn('ml-2', iconSizeClasses[size])}>
          {icon}
        </span>
      )}
    </Component>
  );
});

Button.displayName = 'Button';

export { Button };
export default Button;