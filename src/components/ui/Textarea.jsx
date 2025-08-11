import React, { forwardRef, useState, useEffect, useRef } from 'react';
import { cn } from '../../utils/cn';

const Textarea = forwardRef(({
  label,
  value,
  onChange,
  onBlur,
  onFocus,
  placeholder,
  error,
  success,
  disabled = false,
  required = false,
  rows = 4,
  maxRows,
  minRows = 2,
  autoResize = false,
  className = '',
  textareaClassName = '',
  labelClassName = '',
  errorClassName = '',
  successClassName = '',
  helperText,
  size = 'medium',
  variant = 'default',
  maxLength,
  showCharacterCount = false,
  readOnly = false,
  resize = 'vertical', // 'none', 'vertical', 'horizontal', 'both'
  ...props
}, ref) => {
  const [isFocused, setIsFocused] = useState(false);
  const textareaRef = useRef(null);
  const internalRef = ref || textareaRef;

  const textareaId = props.id || `textarea-${Math.random().toString(36).substr(2, 9)}`;

  // Auto-resize functionality
  useEffect(() => {
    if (autoResize && internalRef.current) {
      const textarea = internalRef.current;
      
      // Reset height to auto to get the correct scrollHeight
      textarea.style.height = 'auto';
      
      // Calculate new height
      const scrollHeight = textarea.scrollHeight;
      const minHeight = minRows * 24; // Approximate line height
      const maxHeight = maxRows ? maxRows * 24 : scrollHeight;
      
      const newHeight = Math.max(minHeight, Math.min(maxHeight, scrollHeight));
      textarea.style.height = `${newHeight}px`;
    }
  }, [value, autoResize, minRows, maxRows]);

  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  const handleChange = (e) => {
    if (maxLength && e.target.value.length > maxLength) {
      return;
    }
    onChange?.(e);
  };

  const sizeClasses = {
    small: 'px-3 py-2 text-sm',
    medium: 'px-4 py-2.5 text-sm',
    large: 'px-4 py-3 text-base',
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

  const resizeClasses = {
    none: 'resize-none',
    vertical: 'resize-y',
    horizontal: 'resize-x',
    both: 'resize',
  };

  const baseTextareaClasses = [
    'w-full rounded-lg transition-all duration-200',
    'placeholder-secondary-400 text-secondary-900',
    'focus:outline-none',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-secondary-50',
    'read-only:bg-secondary-50 read-only:cursor-default',
    autoResize ? 'resize-none overflow-hidden' : resizeClasses[resize],
    sizeClasses[size],
    variantClasses[variant],
  ];

  const textareaClasses = cn(baseTextareaClasses, textareaClassName);

  const labelClasses = cn(
    'block text-sm font-medium text-secondary-700 mb-2',
    required && "after:content-['*'] after:text-red-500 after:ml-1",
    disabled && 'opacity-50',
    labelClassName
  );

  const containerClasses = cn('relative', className);

  const errorClasses = cn(
    'mt-2 text-sm text-red-600',
    errorClassName
  );

  const successClasses = cn(
    'mt-2 text-sm text-success-600',
    successClassName
  );

  const helperClasses = 'mt-2 text-sm text-secondary-500';

  const characterCount = value?.length || 0;
  const isOverLimit = maxLength && characterCount > maxLength;

  return (
    <div className={containerClasses}>
      {label && (
        <label htmlFor={textareaId} className={labelClasses}>
          {label}
        </label>
      )}
      
      <div className="relative">
        <textarea
          ref={internalRef}
          id={textareaId}
          value={value}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          readOnly={readOnly}
          rows={autoResize ? minRows : rows}
          maxLength={maxLength}
          className={textareaClasses}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={cn(
            error && `${textareaId}-error`,
            success && `${textareaId}-success`,
            helperText && `${textareaId}-helper`
          )}
          {...props}
        />

        {/* Character Count */}
        {(showCharacterCount || maxLength) && (
          <div className="absolute bottom-2 right-3 pointer-events-none">
            <span className={cn(
              'text-xs',
              isOverLimit ? 'text-red-500' : 'text-secondary-400'
            )}>
              {maxLength ? `${characterCount} / ${maxLength}` : characterCount}
            </span>
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <p id={`${textareaId}-error`} className={errorClasses} role="alert">
          {error}
        </p>
      )}

      {/* Success Message */}
      {success && !error && (
        <p id={`${textareaId}-success`} className={successClasses}>
          {success}
        </p>
      )}

      {/* Helper Text */}
      {helperText && !error && !success && (
        <p id={`${textareaId}-helper`} className={helperClasses}>
          {helperText}
        </p>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';

export default Textarea;