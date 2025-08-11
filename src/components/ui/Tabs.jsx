import React, { useState, createContext, useContext, useEffect, useRef } from 'react';
import { cn } from '../../utils/cn';

// Tabs Context
const TabsContext = createContext();

const useTabs = () => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tab components must be used within a Tabs component');
  }
  return context;
};

// Tab Panel Component
const TabPanel = ({
  value,
  children,
  className = '',
  keepMounted = false,
  ...props
}) => {
  const { activeTab } = useTabs();
  const isActive = activeTab === value;

  if (!isActive && !keepMounted) {
    return null;
  }

  const panelClasses = cn(
    'focus:outline-none',
    !isActive && 'hidden',
    className
  );

  return (
    <div
      role="tabpanel"
      tabIndex={0}
      className={panelClasses}
      aria-hidden={!isActive}
      {...props}
    >
      {children}
    </div>
  );
};

// Tab List Component
const TabList = ({
  children,
  className = '',
  variant = 'default',
  size = 'default',
  fullWidth = false,
  ...props
}) => {
  const { orientation } = useTabs();

  const variantClasses = {
    default: 'border-b border-secondary-200',
    pills: 'bg-secondary-100 rounded-lg p-1',
    underlined: '',
    bordered: 'border border-secondary-200 rounded-lg bg-white',
  };

  const orientationClasses = {
    horizontal: 'flex',
    vertical: 'flex flex-col',
  };

  const listClasses = cn(
    orientationClasses[orientation],
    variantClasses[variant],
    fullWidth && orientation === 'horizontal' && 'w-full',
    className
  );

  return (
    <div
      role="tablist"
      aria-orientation={orientation}
      className={listClasses}
      {...props}
    >
      {children}
    </div>
  );
};

// Tab Trigger Component
const TabTrigger = ({
  value,
  children,
  disabled = false,
  className = '',
  icon,
  badge,
  ...props
}) => {
  const { activeTab, onTabChange, variant, size, orientation } = useTabs();
  const isActive = activeTab === value;

  const handleClick = () => {
    if (!disabled) {
      onTabChange(value);
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onTabChange(value);
    }
  };

  const sizeConfig = {
    small: {
      padding: 'px-3 py-1.5',
      text: 'text-sm',
      icon: 'w-4 h-4',
    },
    default: {
      padding: 'px-4 py-2',
      text: 'text-sm',
      icon: 'w-4 h-4',
    },
    large: {
      padding: 'px-6 py-3',
      text: 'text-base',
      icon: 'w-5 h-5',
    },
  };

  const config = sizeConfig[size];

  const getVariantClasses = () => {
    const baseClasses = [
      'relative inline-flex items-center justify-center gap-2',
      'font-medium transition-all duration-200',
      'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-50',
      'disabled:opacity-50 disabled:cursor-not-allowed',
      config.padding,
      config.text,
    ];

    switch (variant) {
      case 'pills':
        return [
          ...baseClasses,
          'rounded-md',
          isActive
            ? 'bg-white text-primary-700 shadow-sm'
            : 'text-secondary-600 hover:text-secondary-900 hover:bg-white hover:bg-opacity-50',
        ];
      
      case 'underlined':
        return [
          ...baseClasses,
          'border-b-2 border-transparent',
          isActive
            ? 'text-primary-600 border-primary-600'
            : 'text-secondary-600 hover:text-secondary-900 hover:border-secondary-300',
        ];
      
      case 'bordered':
        return [
          ...baseClasses,
          'border-b border-transparent',
          orientation === 'horizontal' ? 'border-r border-secondary-200 last:border-r-0' : 'border-b border-secondary-200 last:border-b-0',
          isActive
            ? 'bg-primary-50 text-primary-700 border-b-primary-600'
            : 'text-secondary-600 hover:bg-secondary-50 hover:text-secondary-900',
        ];
      
      default: // default variant
        return [
          ...baseClasses,
          'border-b-2 border-transparent -mb-px',
          isActive
            ? 'text-primary-600 border-primary-600'
            : 'text-secondary-600 hover:text-secondary-900 hover:border-secondary-300',
        ];
    }
  };

  const triggerClasses = cn(
    getVariantClasses(),
    disabled && 'cursor-not-allowed opacity-50',
    className
  );

  return (
    <button
      role="tab"
      type="button"
      aria-selected={isActive}
      aria-controls={`tabpanel-${value}`}
      tabIndex={isActive ? 0 : -1}
      disabled={disabled}
      className={triggerClasses}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      {...props}
    >
      {icon && (
        <span className={cn('flex-shrink-0', config.icon)}>
          {icon}
        </span>
      )}
      
      <span>{children}</span>
      
      {badge && (
        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary-100 text-secondary-800">
          {badge}
        </span>
      )}
    </button>
  );
};

// Main Tabs Component
const Tabs = ({
  value: controlledValue,
  defaultValue,
  onValueChange,
  children,
  className = '',
  variant = 'default',
  size = 'default',
  orientation = 'horizontal',
  activationMode = 'automatic', // 'automatic' | 'manual'
  ...props
}) => {
  const [activeTab, setActiveTab] = useState(controlledValue || defaultValue);
  const isControlled = controlledValue !== undefined;

  // Update active tab when controlled value changes
  useEffect(() => {
    if (isControlled) {
      setActiveTab(controlledValue);
    }
  }, [controlledValue, isControlled]);

  const handleTabChange = (newValue) => {
    if (!isControlled) {
      setActiveTab(newValue);
    }
    onValueChange?.(newValue);
  };

  const contextValue = {
    activeTab: isControlled ? controlledValue : activeTab,
    onTabChange: handleTabChange,
    variant,
    size,
    orientation,
    activationMode,
  };

  const containerClasses = cn(
    'w-full',
    orientation === 'vertical' && 'flex gap-6',
    className
  );

  return (
    <TabsContext.Provider value={contextValue}>
      <div className={containerClasses} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
};

// Tab Content Container
const TabContent = ({
  children,
  className = '',
  ...props
}) => {
  const { orientation } = useTabs();

  const contentClasses = cn(
    'mt-4',
    orientation === 'vertical' && 'flex-1 mt-0',
    className
  );

  return (
    <div className={contentClasses} {...props}>
      {children}
    </div>
  );
};

// Export components and hook
Tabs.List = TabList;
Tabs.Trigger = TabTrigger;
Tabs.Content = TabContent;
Tabs.Panel = TabPanel;

Tabs.displayName = 'Tabs';
TabList.displayName = 'TabList';
TabTrigger.displayName = 'TabTrigger';
TabContent.displayName = 'TabContent';
TabPanel.displayName = 'TabPanel';

export { Tabs, TabList, TabTrigger, TabContent, TabPanel, useTabs };
export default Tabs;