import React from 'react';
import { cn } from '../../utils/cn';

const ContentContainer = ({
  children,
  size = 'default',
  padding = 'default',
  className = '',
  centered = true,
  as: Component = 'div',
  ...props
}) => {
  const sizeClasses = {
    sm: 'max-w-2xl',
    default: 'max-w-4xl',
    lg: 'max-w-6xl',
    xl: 'max-w-7xl',
    full: 'max-w-full',
    none: '', // No max-width constraint
  };

  const paddingClasses = {
    none: '',
    sm: 'px-4 py-2',
    default: 'px-6 py-4',
    lg: 'px-8 py-6',
    xl: 'px-12 py-8',
  };

  const containerClasses = cn(
    'w-full',
    sizeClasses[size],
    paddingClasses[padding],
    centered && 'mx-auto',
    className
  );

  return (
    <Component className={containerClasses} {...props}>
      {children}
    </Component>
  );
};

ContentContainer.displayName = 'ContentContainer';

export default ContentContainer;