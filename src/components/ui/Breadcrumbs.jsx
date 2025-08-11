import React from 'react';
import { cn } from '../../utils/cn';

const Breadcrumbs = ({
  items = [],
  separator = 'chevron', // 'chevron' | 'slash' | 'arrow' | custom element
  className = '',
  itemClassName = '',
  activeItemClassName = '',
  separatorClassName = '',
  maxItems,
  showHome = false,
  homeIcon,
  homeLabel = 'Home',
  onHomeClick,
  size = 'default',
  ...props
}) => {
  // Add home item if showHome is true
  const allItems = showHome
    ? [
        {
          label: homeLabel,
          icon: homeIcon,
          onClick: onHomeClick,
          href: onHomeClick ? undefined : '/',
        },
        ...items,
      ]
    : items;

  // Handle maxItems truncation
  let displayItems = allItems;
  let showEllipsis = false;

  if (maxItems && allItems.length > maxItems) {
    showEllipsis = true;
    // Keep first item, ellipsis, and last few items
    const keepLast = maxItems - 2; // -1 for first item, -1 for ellipsis
    displayItems = [
      allItems[0],
      { isEllipsis: true },
      ...allItems.slice(-keepLast),
    ];
  }

  const sizeConfig = {
    small: {
      text: 'text-xs',
      icon: 'w-3 h-3',
      separator: 'w-3 h-3',
      padding: 'px-2 py-1',
    },
    default: {
      text: 'text-sm',
      icon: 'w-4 h-4',
      separator: 'w-4 h-4',
      padding: 'px-3 py-1.5',
    },
    large: {
      text: 'text-base',
      icon: 'w-5 h-5',
      separator: 'w-5 h-5',
      padding: 'px-4 py-2',
    },
  };

  const config = sizeConfig[size];

  const containerClasses = cn(
    'flex items-center space-x-2',
    config.text,
    className
  );

  const getSeparatorElement = () => {
    if (React.isValidElement(separator)) {
      return React.cloneElement(separator, {
        className: cn(config.separator, separatorClassName),
      });
    }

    switch (separator) {
      case 'chevron':
        return (
          <svg
            className={cn(config.separator, 'text-secondary-400', separatorClassName)}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        );
      case 'slash':
        return (
          <span className={cn('text-secondary-400 select-none', separatorClassName)}>
            /
          </span>
        );
      case 'arrow':
        return (
          <svg
            className={cn(config.separator, 'text-secondary-400', separatorClassName)}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        );
      default:
        return (
          <span className={cn('text-secondary-400 select-none', separatorClassName)}>
            {separator}
          </span>
        );
    }
  };

  const renderItem = (item, index, isLast) => {
    if (item.isEllipsis) {
      return (
        <span key="ellipsis" className="text-secondary-400 select-none px-1">
          ...
        </span>
      );
    }

    const isActive = isLast;
    
    const itemClasses = cn(
      'inline-flex items-center gap-2 transition-colors duration-150',
      config.padding,
      'rounded-md',
      {
        'text-secondary-600 hover:text-secondary-800 hover:bg-secondary-100': !isActive && (item.onClick || item.href),
        'text-secondary-900 font-medium': isActive,
        'text-secondary-500 cursor-default': !isActive && !item.onClick && !item.href,
        'cursor-pointer': item.onClick || item.href,
      },
      isActive ? activeItemClassName : itemClassName
    );

    const content = (
      <>
        {item.icon && (
          <span className={cn('flex-shrink-0', config.icon)}>
            {item.icon}
          </span>
        )}
        <span className="truncate">
          {item.label}
        </span>
      </>
    );

    if (item.href && !item.onClick) {
      return (
        <a
          key={index}
          href={item.href}
          className={itemClasses}
          aria-current={isActive ? 'page' : undefined}
        >
          {content}
        </a>
      );
    }

    if (item.onClick) {
      return (
        <button
          key={index}
          type="button"
          onClick={item.onClick}
          className={itemClasses}
          aria-current={isActive ? 'page' : undefined}
        >
          {content}
        </button>
      );
    }

    return (
      <span
        key={index}
        className={itemClasses}
        aria-current={isActive ? 'page' : undefined}
      >
        {content}
      </span>
    );
  };

  if (displayItems.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Breadcrumb" className={containerClasses} {...props}>
      <ol className="flex items-center space-x-2">
        {displayItems.map((item, index) => {
          const isLast = index === displayItems.length - 1;
          
          return (
            <React.Fragment key={item.isEllipsis ? 'ellipsis' : index}>
              <li>
                {renderItem(item, index, isLast)}
              </li>
              
              {!isLast && (
                <li aria-hidden="true">
                  {getSeparatorElement()}
                </li>
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
};

Breadcrumbs.displayName = 'Breadcrumbs';

export default Breadcrumbs;