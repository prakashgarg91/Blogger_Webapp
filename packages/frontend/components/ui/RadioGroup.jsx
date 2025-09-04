import React, { forwardRef, createContext, useContext } from 'react';
import { cn } from '../../utils/cn';

// RadioGroup Context
const RadioGroupContext = createContext();

const useRadioGroup = () => {
  const context = useContext(RadioGroupContext);
  if (!context) {
    throw new Error('Radio components must be used within a RadioGroup');
  }
  return context;
};

// Individual Radio Component
const Radio = forwardRef(({
  value,
  label,
  description,
  disabled: radioDisabled = false,
  className = '',
  radioClassName = '',
  labelClassName = '',
  descriptionClassName = '',
  size,
  color,
  variant,
  ...props
}, ref) => {
  const {
    name,
    value: groupValue,
    onChange,
    disabled: groupDisabled,
    size: groupSize,
    color: groupColor,
    variant: groupVariant,
    error
  } = useRadioGroup();

  const isDisabled = groupDisabled || radioDisabled;
  const isChecked = groupValue === value;
  const finalSize = size || groupSize;
  const finalColor = color || groupColor;
  const finalVariant = variant || groupVariant;

  const radioId = props.id || `radio-${name}-${value}`;

  const handleChange = () => {
    if (!isDisabled && onChange) {
      onChange({ target: { name, value } });
    }
  };

  const sizeClasses = {
    small: {
      radio: 'w-4 h-4',
      text: 'text-sm',
      dot: 'w-1.5 h-1.5',
    },
    medium: {
      radio: 'w-5 h-5',
      text: 'text-sm',
      dot: 'w-2 h-2',
    },
    large: {
      radio: 'w-6 h-6',
      text: 'text-base',
      dot: 'w-2.5 h-2.5',
    },
  };

  const colorClasses = {
    primary: {
      checked: 'border-primary-600 bg-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-primary-500',
      focus: 'focus:ring-primary-500 focus:ring-opacity-20',
      dot: 'bg-primary-600',
    },
    secondary: {
      checked: 'border-secondary-600 bg-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-secondary-500',
      focus: 'focus:ring-secondary-500 focus:ring-opacity-20',
      dot: 'bg-secondary-600',
    },
    success: {
      checked: 'border-success-600 bg-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-success-500',
      focus: 'focus:ring-success-500 focus:ring-opacity-20',
      dot: 'bg-success-600',
    },
    warning: {
      checked: 'border-warning-600 bg-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-warning-500',
      focus: 'focus:ring-warning-500 focus:ring-opacity-20',
      dot: 'bg-warning-600',
    },
    danger: {
      checked: 'border-red-600 bg-white',
      unchecked: 'border-secondary-300 bg-white',
      hover: 'hover:border-red-500',
      focus: 'focus:ring-red-500 focus:ring-opacity-20',
      dot: 'bg-red-600',
    },
  };

  const colors = colorClasses[finalColor] || colorClasses.primary;
  const sizes = sizeClasses[finalSize];

  const radioClasses = cn(
    'border-2 rounded-full transition-all duration-200 flex items-center justify-center',
    'focus:outline-none focus:ring-2 focus:ring-offset-2',
    'cursor-pointer disabled:cursor-not-allowed',
    'disabled:opacity-50',
    sizes.radio,
    isChecked ? colors.checked : colors.unchecked,
    !isDisabled && colors.hover,
    colors.focus,
    error && 'border-red-500 focus:ring-red-500',
    radioClassName
  );

  const containerClasses = cn(
    'flex items-start gap-3',
    isDisabled && 'opacity-50 cursor-not-allowed',
    className
  );

  const labelClasses = cn(
    'select-none cursor-pointer flex-1',
    sizes.text,
    'text-secondary-900 font-medium',
    isDisabled && 'cursor-not-allowed',
    labelClassName
  );

  const descriptionClasses = cn(
    'mt-1 text-xs text-secondary-600',
    isDisabled && 'opacity-70',
    descriptionClassName
  );

  const dotClasses = cn(
    'rounded-full transition-all duration-200',
    sizes.dot,
    colors.dot,
    isChecked ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
  );

  return (
    <div className={containerClasses}>
      <div className="relative flex items-center">
        <input
          ref={ref}
          type="radio"
          id={radioId}
          name={name}
          value={value}
          checked={isChecked}
          onChange={handleChange}
          disabled={isDisabled}
          className="sr-only"
          aria-describedby={description && `${radioId}-description`}
          {...props}
        />
        
        <div
          className={radioClasses}
          onClick={handleChange}
        >
          <div className={dotClasses} />
        </div>
      </div>

      {(label || description) && (
        <div className="flex-1 min-w-0">
          {label && (
            <label
              htmlFor={radioId}
              className={labelClasses}
              onClick={handleChange}
            >
              {label}
            </label>
          )}
          
          {description && (
            <p id={`${radioId}-description`} className={descriptionClasses}>
              {description}
            </p>
          )}
        </div>
      )}
    </div>
  );
});

// RadioGroup Component
const RadioGroup = forwardRef(({
  name,
  value,
  onChange,
  onBlur,
  onFocus,
  label,
  description,
  error,
  required = false,
  disabled = false,
  orientation = 'vertical',
  size = 'medium',
  color = 'primary',
  variant = 'default',
  className = '',
  labelClassName = '',
  descriptionClassName = '',
  errorClassName = '',
  children,
  ...props
}, ref) => {
  const groupId = props.id || `radiogroup-${Math.random().toString(36).substr(2, 9)}`;

  const contextValue = {
    name: name || groupId,
    value,
    onChange,
    disabled,
    size,
    color,
    variant,
    error
  };

  const orientationClasses = {
    horizontal: 'flex flex-wrap gap-6',
    vertical: 'space-y-4',
  };

  const containerClasses = cn('relative', className);

  const groupClasses = cn(
    orientationClasses[orientation],
    disabled && 'opacity-50'
  );

  const labelClasses = cn(
    'block text-sm font-medium text-secondary-700 mb-3',
    required && "after:content-['*'] after:text-red-500 after:ml-1",
    disabled && 'opacity-50',
    labelClassName
  );

  const descriptionClasses = cn(
    'mt-2 text-sm text-secondary-600',
    disabled && 'opacity-70',
    descriptionClassName
  );

  const errorClasses = cn(
    'mt-2 text-sm text-red-600',
    errorClassName
  );

  return (
    <RadioGroupContext.Provider value={contextValue}>
      <div className={containerClasses}>
        {label && (
          <div className={labelClasses}>
            {label}
          </div>
        )}
        
        <div
          ref={ref}
          role="radiogroup"
          aria-labelledby={label && `${groupId}-label`}
          aria-describedby={cn(
            description && `${groupId}-description`,
            error && `${groupId}-error`
          )}
          aria-invalid={error ? 'true' : 'false'}
          aria-required={required}
          className={groupClasses}
          onBlur={onBlur}
          onFocus={onFocus}
          {...props}
        >
          {children}
        </div>
        
        {description && (
          <p id={`${groupId}-description`} className={descriptionClasses}>
            {description}
          </p>
        )}
        
        {error && (
          <p id={`${groupId}-error`} className={errorClasses} role="alert">
            {error}
          </p>
        )}
      </div>
    </RadioGroupContext.Provider>
  );
});

RadioGroup.displayName = 'RadioGroup';
Radio.displayName = 'Radio';

// Export both components and hook
export { RadioGroup, Radio, useRadioGroup };
export default RadioGroup;