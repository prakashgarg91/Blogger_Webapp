import React, { forwardRef, useState } from 'react';
import { cn } from '../../utils/cn';

const Input = forwardRef(({
  type = 'text',
  label,
  placeholder,
  value,
  onChange,
  onBlur,
  onFocus,
  error,
  success,
  disabled = false,
  required = false,
  className = '',
  inputClassName = '',
  labelClassName = '',
  errorClassName = '',
  successClassName = '',
  helperText,
  size = 'medium',
  variant = 'default',
  leftIcon,
  rightIcon,
  leftAddon,
  rightAddon,
  showPasswordToggle = false,
  maxLength,
  autoComplete,
  autoFocus = false,
  readOnly = false,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const inputId = props.id || `input-${Math.random().toString(36).substr(2, 9)}`;
  const isPassword = type === 'password';
  const actualType = isPassword && showPassword ? 'text' : type;

  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const sizeClasses = {
    small: 'px-3 py-2 text-sm min-h-[36px]',
    medium: 'px-4 py-2.5 text-sm min-h-[42px]',
    large: 'px-4 py-3 text-base min-h-[48px]',
  };

  const variantClasses = {
    default: [
      'border border-secondary-300 bg-white',
      'hover:border-secondary-400',
      'focus:border-primary-500 focus:ring-2 focus:ring-primary-500 focus:ring-opacity-20',
      error && 'border-red-500 focus:border-red-500 focus:ring-red-500 focus:ring-opacity-20',
      success && 'border-success-500 focus:border-success-500 focus:ring-success-500 focus:ring-opacity-20',
    ],
    filled: [
      'border border-transparent bg-secondary-100',
      'hover:bg-secondary-200',
      'focus:bg-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500 focus:ring-opacity-20',
      error && 'bg-red-50 border-red-300 focus:border-red-500 focus:ring-red-500 focus:ring-opacity-20',
      success && 'bg-success-50 border-success-300 focus:border-success-500 focus:ring-success-500 focus:ring-opacity-20',
    ],
    outlined: [
      'border-2 border-secondary-300 bg-transparent',
      'hover:border-secondary-400',
      'focus:border-primary-500',
      error && 'border-red-500 focus:border-red-500',
      success && 'border-success-500 focus:border-success-500',
    ],
  };

  const baseInputClasses = [
    'w-full rounded-lg transition-all duration-200',
    'placeholder-secondary-400 text-secondary-900',
    'focus:outline-none',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-secondary-50',
    'read-only:bg-secondary-50 read-only:cursor-default',
    sizeClasses[size],
    variantClasses[variant],
    (leftIcon || leftAddon) && 'pl-10',
    (rightIcon || rightAddon || (isPassword && showPasswordToggle)) && 'pr-10',
  ];

  const inputClasses = cn(baseInputClasses, inputClassName);

  const labelClasses = cn(
    'block text-sm font-medium text-secondary-700 mb-2',
    required && "after:content-['*'] after:text-red-500 after:ml-1",
    disabled && 'opacity-50',
    labelClassName
  );

  const containerClasses = cn('relative', className);

  const addonClasses = 'absolute inset-y-0 flex items-center pointer-events-none text-secondary-400';
  const iconClasses = 'w-5 h-5 text-secondary-400';

  const errorClasses = cn(
    'mt-2 text-sm text-red-600',
    errorClassName
  );

  const successClasses = cn(
    'mt-2 text-sm text-success-600',
    successClassName
  );

  const helperClasses = 'mt-2 text-sm text-secondary-500';

  return (
    <div className={containerClasses}>
      {label && (
        <label htmlFor={inputId} className={labelClasses}>
          {label}
        </label>
      )}
      
      <div className="relative">
        {/* Left Addon/Icon */}
        {leftAddon && (
          <div className={cn(addonClasses, 'left-0 pl-3')}>
            {leftAddon}
          </div>
        )}
        {leftIcon && !leftAddon && (
          <div className={cn(addonClasses, 'left-0 pl-3')}>
            <span className={iconClasses}>{leftIcon}</span>
          </div>
        )}

        {/* Input */}
        <input
          ref={ref}
          id={inputId}
          type={actualType}
          value={value}
          onChange={onChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          readOnly={readOnly}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          maxLength={maxLength}
          className={inputClasses}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={cn(
            error && `${inputId}-error`,
            success && `${inputId}-success`,
            helperText && `${inputId}-helper`
          )}
          {...props}
        />

        {/* Right Addon/Icon */}
        {rightAddon && !(isPassword && showPasswordToggle) && (
          <div className={cn(addonClasses, 'right-0 pr-3')}>
            {rightAddon}
          </div>
        )}
        {rightIcon && !rightAddon && !(isPassword && showPasswordToggle) && (
          <div className={cn(addonClasses, 'right-0 pr-3')}>
            <span className={iconClasses}>{rightIcon}</span>
          </div>
        )}

        {/* Password Toggle */}
        {isPassword && showPasswordToggle && (
          <button
            type="button"
            onClick={togglePasswordVisibility}
            className={cn(
              'absolute inset-y-0 right-0 pr-3 flex items-center',
              'text-secondary-400 hover:text-secondary-600',
              'focus:outline-none focus:text-secondary-600',
              'transition-colors duration-200'
            )}
            tabIndex={-1}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            )}
          </button>
        )}

        {/* Character Count */}
        {maxLength && (
          <div className="absolute -bottom-6 right-0 text-xs text-secondary-400">
            {value?.length || 0} / {maxLength}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <p id={`${inputId}-error`} className={errorClasses} role="alert">
          {error}
        </p>
      )}

      {/* Success Message */}
      {success && !error && (
        <p id={`${inputId}-success`} className={successClasses}>
          {success}
        </p>
      )}

      {/* Helper Text */}
      {helperText && !error && !success && (
        <p id={`${inputId}-helper`} className={helperClasses}>
          {helperText}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;