import React from 'react';
import { cn } from '../../utils/cn';

const ButtonGroup = ({
  children,
  orientation = 'horizontal',
  size = 'medium',
  variant = 'outline',
  className = '',
  ...props
}) => {
  const baseClasses = [
    'inline-flex',
    orientation === 'horizontal' ? 'flex-row' : 'flex-col'
  ];

  const orientationClasses = {
    horizontal: '[&>*:not(:first-child)]:border-l-0 [&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none',
    vertical: '[&>*:not(:first-child)]:border-t-0 [&>*:not(:first-child)]:rounded-t-none [&>*:not(:last-child)]:rounded-b-none'
  };

  const classes = cn(
    baseClasses,
    orientationClasses[orientation],
    className
  );

  return (
    <div className={classes} role="group" {...props}>
      {React.Children.map(children, (child, index) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child, {
            size: child.props.size || size,
            variant: child.props.variant || variant,
            className: cn(
              child.props.className,
              'focus:z-10 relative'
            )
          });
        }
        return child;
      })}
    </div>
  );
};

export default ButtonGroup;