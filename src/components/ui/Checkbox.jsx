import React, { forwardRef } from 'react';
import { cn } from '../../utils/cn';

const Checkbox = forwardRef(({
  checked = false,
  onChange,
  onBlur,
  onFocus,
  label,
  description,
  error,
  disabled = false,
  required = false,
  indeterminate = false,
  className = '',
  checkboxClassName = '',
  labelClassName = '',
  descriptionClassName = '',
  errorClassName = '',
  size = 'medium',
  variant = 'default',
  color = 'primary',
  name,
  value,
  ...props
}, ref) => {
  const checkboxId = props.id || `checkbox-${Math.random().toString(36).substr(2, 9)}`;

  const handleChange = (e) => {
    if (disabled) return;
    onChange?.(e);
  };

  const sizeClasses = {
    small: {
      checkbox: 'w-4 h-4',
      text: 'text-sm',
      icon: 'w-2.5 h-2.5',
    },
    medium: {
      checkbox: 'w-5 h-5',
      text: 'text-sm',
      icon: 'w-3 h-3',
    },
    large: {
      checkbox: 'w-6 h-6',
      text: 'text-base',
      icon: 'w-3.5 h-3.5',
    },
  };

  const colorClasses = {
    primary: {
      checked: 'bg-primary-600 border-primary-600 text-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-primary-500',
      focus: 'focus:ring-primary-500 focus:ring-opacity-20',
    },
    secondary: {
      checked: 'bg-secondary-600 border-secondary-600 text-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-secondary-500',
      focus: 'focus:ring-secondary-500 focus:ring-opacity-20',
    },
    success: {
      checked: 'bg-success-600 border-success-600 text-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-success-500',
      focus: 'focus:ring-success-500 focus:ring-opacity-20',
    },
    warning: {
      checked: 'bg-warning-600 border-warning-600 text-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-warning-500',
      focus: 'focus:ring-warning-500 focus:ring-opacity-20',
    },
    danger: {
      checked: 'bg-red-600 border-red-600 text-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-red-500',
      focus: 'focus:ring-red-500 focus:ring-opacity-20',
    },
  };

  const variantClasses = {
    default: 'rounded',
    rounded: 'rounded-md',
    square: 'rounded-none',
  };

  const colors = colorClasses[color] || colorClasses.primary;
  const sizes = sizeClasses[size];

  const checkboxClasses = cn(
    'flex-shrink-0 border-2 transition-all duration-200',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    'cursor-pointer disabled:cursor-not-allowed',
    sizes.checkbox,
    variantClasses[variant],
    checked || indeterminate ? colors.checked : colors.unchecked,
    !disabled && colors.hover,
    colors.focus,
    error && 'border-red-500 focus:ring-red-500',
    checkboxClassName
  );

  const containerClasses = cn(
    'flex items-start gap-3',
    disabled && 'opacity-50 cursor-not-allowed',
    className
  );

  const labelClasses = cn(
    'select-none cursor-pointer',
    sizes.text,
    'text-secondary-900 font-medium',
    required && "after:content-['*'] after:text-red-500 after:ml-1",
    disabled && 'cursor-not-allowed',
    labelClassName
  );

  const descriptionClasses = cn(
    'mt-1 text-xs text-secondary-600',
    disabled && 'opacity-70',
    descriptionClassName
  );

  const errorClasses = cn(
    'mt-1 text-xs text-red-600',
    errorClassName
  );

  const CheckIcon = () => (
    <svg
      className={cn('stroke-current', sizes.icon)}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={3}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 13l4 4L19 7"
      />
    </svg>
  );

  const IndeterminateIcon = () => (
    <svg
      className={cn('stroke-current', sizes.icon)}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={3}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20 12H4"
      />
    </svg>
  );

  return (
    <div className={containerClasses}>
      <div className="relative flex items-center">
        <input
          ref={ref}
          type="checkbox"
          id={checkboxId}
          name={name}
          value={value}
          checked={checked}
          onChange={handleChange}
          onBlur={onBlur}
          onFocus={onFocus}
          disabled={disabled}
          required={required}
          className="sr-only"
          aria-describedby={cn(
            description && `${checkboxId}-description`,
            error && `${checkboxId}-error`
          )}
          aria-invalid={error ? 'true' : 'false'}
          {...props}
        />
        
        <div
          className={checkboxClasses}
          onClick={() => !disabled && handleChange({ target: { checked: !checked } })}
        >
          {indeterminate ? (
            <IndeterminateIcon />
          ) : checked ? (
            <CheckIcon />
          ) : null}
        </div>
      </div>

      {(label || description || error) && (
        <div className="flex-1 min-w-0">
          {label && (
            <label
              htmlFor={checkboxId}
              className={labelClasses}
              onClick={() => !disabled && handleChange({ target: { checked: !checked } })}
            >
              {label}
            </label>
          )}
          
          {description && (
            <p id={`${checkboxId}-description`} className={descriptionClasses}>
              {description}
            </p>
          )}
          
          {error && (
            <p id={`${checkboxId}-error`} className={errorClasses} role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
});

Checkbox.displayName = 'Checkbox';

export default Checkbox;