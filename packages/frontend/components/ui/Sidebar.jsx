import React, { useState, createContext, useContext } from 'react';
import { cn } from '../../utils/cn';
import Button from './Button';

// Sidebar Context for managing state
const SidebarContext = createContext();

const useSidebar = () => {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('Sidebar components must be used within a Sidebar');
  }
  return context;
};

// Sidebar Item Component
const SidebarItem = ({
  children,
  icon,
  label,
  active = false,
  disabled = false,
  href,
  onClick,
  className = '',
  ...props
}) => {
  const { collapsed } = useSidebar();
  
  const itemClasses = cn(
    'flex items-center w-full px-3 py-2 text-sm font-medium rounded-lg',
    'transition-colors duration-200',
    'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-opacity-50',
    {
      'bg-primary-100 text-primary-700': active,
      'text-secondary-600 hover:bg-secondary-100 hover:text-secondary-900': !active && !disabled,
      'text-secondary-400 cursor-not-allowed': disabled,
    },
    className
  );

  const Component = href ? 'a' : 'button';
  
  return (
    <Component
      className={itemClasses}
      href={href}
      onClick={!disabled ? onClick : undefined}
      disabled={disabled}
      title={collapsed ? label : undefined}
      {...props}
    >
      {icon && (
        <span className={cn(
          'flex-shrink-0 w-5 h-5',
          !collapsed && label && 'mr-3'
        )}>
          {icon}
        </span>
      )}
      
      {!collapsed && label && (
        <span className="truncate">{label}</span>
      )}
      
      {!collapsed && children}
    </Component>
  );
};

// Sidebar Group Component
const SidebarGroup = ({
  title,
  children,
  collapsible = false,
  defaultExpanded = true,
  className = '',
  titleClassName = '',
  contentClassName = '',
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const { collapsed } = useSidebar();

  if (collapsed) {
    return (
      <div className={cn('space-y-1', className)}>
        {children}
      </div>
    );
  }

  const groupClasses = cn('space-y-1', className);
  
  const titleClasses = cn(
    'px-3 py-2 text-xs font-semibold text-secondary-500 uppercase tracking-wider',
    collapsible && 'cursor-pointer hover:text-secondary-700',
    titleClassName
  );

  const contentClasses = cn('space-y-1', contentClassName);

  return (
    <div className={groupClasses}>
      {title && (
        <div
          className={titleClasses}
          onClick={collapsible ? () => setExpanded(!expanded) : undefined}
        >
          <div className="flex items-center justify-between">
            <span>{title}</span>
            {collapsible && (
              <svg
                className={cn(
                  'w-4 h-4 transition-transform duration-200',
                  expanded ? 'rotate-180' : ''
                )}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            )}
          </div>
        </div>
      )}
      
      {(!collapsible || expanded) && (
        <div className={contentClasses}>
          {children}
        </div>
      )}
    </div>
  );
};

// Sidebar Divider Component
const SidebarDivider = ({ className = '' }) => {
  return <div className={cn('my-4 border-t border-secondary-200', className)} />;
};

// Main Sidebar Component
const Sidebar = ({
  children,
  collapsed = false,
  onToggle,
  position = 'left',
  width = 'w-64',
  collapsedWidth = 'w-16',
  className = '',
  contentClassName = '',
  showToggleButton = true,
  overlay = false,
  onOverlayClick,
  ...props
}) => {
  const contextValue = {
    collapsed,
    onToggle,
    position,
  };

  const sidebarClasses = cn(
    'flex flex-col bg-white border-secondary-200',
    'transition-all duration-300 ease-in-out',
    {
      [width]: !collapsed,
      [collapsedWidth]: collapsed,
      'border-r': position === 'left',
      'border-l': position === 'right',
      'fixed inset-y-0 z-50': overlay,
      'relative': !overlay,
    },
    className
  );

  const contentClasses = cn(
    'flex-1 px-3 py-4 space-y-2 overflow-y-auto',
    contentClassName
  );

  return (
    <SidebarContext.Provider value={contextValue}>
      {/* Overlay for mobile */}
      {overlay && !collapsed && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={onOverlayClick}
        />
      )}
      
      <aside className={sidebarClasses} {...props}>
        {/* Toggle Button */}
        {showToggleButton && onToggle && (
          <div className={cn(
            'flex justify-end p-2 border-b border-secondary-200',
            collapsed && 'justify-center'
          )}>
            <Button
              variant="ghost"
              size="small"
              onClick={onToggle}
              className="p-2"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              <svg
                className={cn(
                  'w-5 h-5 transition-transform duration-200',
                  collapsed && position === 'left' && 'rotate-180',
                  collapsed && position === 'right' && 'rotate-180'
                )}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d={position === 'left' ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
                />
              </svg>
            </Button>
          </div>
        )}
        
        {/* Content */}
        <div className={contentClasses}>
          {children}
        </div>
      </aside>
    </SidebarContext.Provider>
  );
};

// Export all components and hook
Sidebar.Item = SidebarItem;
Sidebar.Group = SidebarGroup;
Sidebar.Divider = SidebarDivider;

Sidebar.displayName = 'Sidebar';
SidebarItem.displayName = 'SidebarItem';
SidebarGroup.displayName = 'SidebarGroup';
SidebarDivider.displayName = 'SidebarDivider';

export { Sidebar, SidebarItem, SidebarGroup, SidebarDivider, useSidebar };
export default Sidebar;