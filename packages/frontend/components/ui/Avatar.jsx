import React from 'react'
import { clsx } from 'clsx'

const Avatar = ({ 
  src, 
  alt, 
  fallback, 
  size = 'md', 
  className,
  onClick,
  ...props 
}) => {
  const sizes = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
    xl: 'w-16 h-16 text-xl'
  }

  const baseClasses = 'rounded-full bg-gray-200 flex items-center justify-center font-medium text-gray-600 overflow-hidden'

  if (src) {
    return (
      <img
        src={src}
        alt={alt}
        onClick={onClick}
        className={clsx(
          baseClasses,
          sizes[size],
          onClick && 'cursor-pointer',
          className
        )}
        {...props}
      />
    )
  }

  return (
    <div
      onClick={onClick}
      className={clsx(
        baseClasses,
        sizes[size],
        onClick && 'cursor-pointer',
        className
      )}
      {...props}
    >
      {fallback || '?'}
    </div>
  )
}

export default Avatar
export { Avatar }