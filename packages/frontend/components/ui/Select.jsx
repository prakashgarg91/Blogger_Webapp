import React, { forwardRef, useState, useRef, useEffect } from 'react';
import { cn } from '../../utils/cn';

const Select = forwardRef(({
  label,
  value,
  onChange,
  onBlur,
  onFocus,
  options = [],
  placeholder = 'Select an option...',
  error,
  success,
  disabled = false,
  required = false,
  className = '',
  selectClassName = '',
  labelClassName = '',
  errorClassName = '',
  successClassName = '',
  helperText,
  size = 'medium',
  variant = 'default',
  leftIcon,
  searchable = false,
  clearable = false,
  multiple = false,
  maxHeight = '200px',
  ...props
}, ref) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isFocused, setIsFocused] = useState(false);

  const selectRef = useRef(null);
  const listRef = useRef(null);
  const searchInputRef = useRef(null);
  const internalRef = ref || selectRef;

  const selectId = props.id || `select-${Math.random().toString(36).substr(2, 9)}`;

  // Filter options based on search term
  const filteredOptions = searchable && searchTerm
    ? options.filter(option => 
        (option.label || option.value).toLowerCase().includes(searchTerm.toLowerCase())
      )
    : options;

  // Get display value
  const getDisplayValue = () => {
    if (multiple && Array.isArray(value)) {
      if (value.length === 0) return placeholder;
      if (value.length === 1) {
        const option = options.find(opt => opt.value === value[0]);
        return option?.label || value[0];
      }
      return `${value.length} items selected`;
    }
    
    const option = options.find(opt => opt.value === value);
    return option?.label || value || placeholder;
  };

  // Handle option selection
  const handleOptionSelect = (optionValue) => {
    if (multiple) {
      const currentValues = Array.isArray(value) ? value : [];
      const newValues = currentValues.includes(optionValue)
        ? currentValues.filter(v => v !== optionValue)
        : [...currentValues, optionValue];
      
      onChange?.({ target: { value: newValues } });
      
      // Keep dropdown open for multiple select
      if (searchable && searchInputRef.current) {
        searchInputRef.current.focus();
      }
    } else {
      onChange?.({ target: { value: optionValue } });
      setIsOpen(false);
      setSearchTerm('');
      internalRef.current?.focus();
    }
  };

  // Handle clear
  const handleClear = (e) => {
    e.stopPropagation();
    const newValue = multiple ? [] : '';
    onChange?.({ target: { value: newValue } });
    setSearchTerm('');
  };

  // Handle keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;

    switch (e.key) {
      case 'Enter':
      case ' ':
        if (!isOpen) {
          e.preventDefault();
          setIsOpen(true);
          setHighlightedIndex(0);
        } else if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          e.preventDefault();
          handleOptionSelect(filteredOptions[highlightedIndex].value);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearchTerm('');
        internalRef.current?.focus();
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
          setHighlightedIndex(0);
        } else {
          setHighlightedIndex(prev => 
            prev < filteredOptions.length - 1 ? prev + 1 : 0
          );
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
          setHighlightedIndex(filteredOptions.length - 1);
        } else {
          setHighlightedIndex(prev => 
            prev > 0 ? prev - 1 : filteredOptions.length - 1
          );
        }
        break;
      case 'Tab':
        if (isOpen) {
          setIsOpen(false);
          setSearchTerm('');
        }
        break;
    }
  };

  // Handle search input changes
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
    setHighlightedIndex(0);
  };

  // Handle focus/blur
  const handleFocus = (e) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e) => {
    // Delay blur to allow for click events on options
    setTimeout(() => {
      setIsFocused(false);
      setIsOpen(false);
      setSearchTerm('');
      onBlur?.(e);
    }, 150);
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (internalRef.current && !internalRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Scroll highlighted option into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listRef.current) {
      const option = listRef.current.children[highlightedIndex];
      if (option) {
        option.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex, isOpen]);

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
  };

  const selectClasses = cn(
    'w-full rounded-lg transition-all duration-200',
    'focus:outline-none cursor-pointer',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-secondary-50',
    'flex items-center justify-between',
    sizeClasses[size],
    variantClasses[variant],
    leftIcon && 'pl-10',
    selectClassName
  );

  const labelClasses = cn(
    'block text-sm font-medium text-secondary-700 mb-2',
    required && "after:content-['*'] after:text-red-500 after:ml-1",
    disabled && 'opacity-50',
    labelClassName
  );

  const containerClasses = cn('relative', className);

  const dropdownClasses = cn(
    'absolute z-50 w-full mt-1 bg-white border border-secondary-200 rounded-lg shadow-large',
    'overflow-hidden',
    isOpen ? 'animate-scale-in' : 'hidden'
  );

  const optionClasses = (index, isSelected) => cn(
    'px-4 py-2.5 cursor-pointer text-sm transition-colors duration-150',
    'flex items-center justify-between',
    {
      'bg-primary-50 text-primary-700': index === highlightedIndex,
      'bg-primary-100 text-primary-800 font-medium': isSelected,
      'text-secondary-700 hover:bg-secondary-50': !isSelected && index !== highlightedIndex,
    }
  );

  const isSelected = (optionValue) => {
    if (multiple && Array.isArray(value)) {
      return value.includes(optionValue);
    }
    return value === optionValue;
  };

  const showClearButton = clearable && (
    (multiple && Array.isArray(value) && value.length > 0) ||
    (!multiple && value)
  );

  return (
    <div className={containerClasses}>
      {label && (
        <label htmlFor={selectId} className={labelClasses}>
          {label}
        </label>
      )}
      
      <div className="relative">
        {/* Left Icon */}
        {leftIcon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary-400">
            <span className="w-5 h-5">{leftIcon}</span>
          </div>
        )}

        {/* Select Button */}
        <button
          ref={internalRef}
          type="button"
          id={selectId}
          className={selectClasses}
          onClick={() => !disabled && setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-invalid={error ? 'true' : 'false'}
          {...props}
        >
          <span className={cn(
            'block truncate',
            (!value || (multiple && Array.isArray(value) && value.length === 0)) && 'text-secondary-400'
          )}>
            {getDisplayValue()}
          </span>
          
          <div className="flex items-center gap-2">
            {showClearButton && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1 rounded hover:bg-secondary-100 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-20"
                aria-label="Clear selection"
              >
                <svg className="w-4 h-4 text-secondary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
            <svg 
              className={cn(
                'w-5 h-5 text-secondary-400 transition-transform duration-200',
                isOpen && 'rotate-180'
              )} 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        {/* Dropdown */}
        <div className={dropdownClasses} style={{ maxHeight }}>
          {searchable && (
            <div className="p-2 border-b border-secondary-200">
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={handleSearchChange}
                placeholder="Search options..."
                className="w-full px-3 py-2 text-sm border border-secondary-200 rounded focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-20"
                autoFocus
              />
            </div>
          )}
          
          <div ref={listRef} className="overflow-y-auto" style={{ maxHeight: searchable ? '168px' : maxHeight }}>
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-6 text-sm text-secondary-500 text-center">
                No options found
              </div>
            ) : (
              filteredOptions.map((option, index) => (
                <div
                  key={option.value}
                  className={optionClasses(index, isSelected(option.value))}
                  onClick={() => handleOptionSelect(option.value)}
                  role="option"
                  aria-selected={isSelected(option.value)}
                >
                  <span className="block truncate">
                    {option.label || option.value}
                  </span>
                  {multiple && isSelected(option.value) && (
                    <svg className="w-4 h-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <p className={cn('mt-2 text-sm text-red-600', errorClassName)} role="alert">
          {error}
        </p>
      )}

      {/* Success Message */}
      {success && !error && (
        <p className={cn('mt-2 text-sm text-success-600', successClassName)}>
          {success}
        </p>
      )}

      {/* Helper Text */}
      {helperText && !error && !success && (
        <p className="mt-2 text-sm text-secondary-500">
          {helperText}
        </p>
      )}
    </div>
  );
});

Select.displayName = 'Select';

export default Select;