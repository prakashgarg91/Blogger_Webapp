import React from 'react'
import { clsx } from 'clsx'

const Card = ({ children, className, ...props }) => {
  return (
    <div
      className={clsx(
        "bg-white rounded-lg border border-gray-200 shadow-sm",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

const CardHeader = ({ children, className, ...props }) => {
  return (
    <div
      className={clsx(
        "px-6 py-4 border-b border-gray-200",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

const CardTitle = ({ children, className, ...props }) => {
  return (
    <h3
      className={clsx(
        "text-lg font-semibold text-gray-900",
        className
      )}
      {...props}
    >
      {children}
    </h3>
  )
}

const CardContent = ({ children, className, ...props }) => {
  return (
    <div
      className={clsx(
        "px-6 py-4",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

const CardFooter = ({ children, className, ...props }) => {
  return (
    <div
      className={clsx(
        "px-6 py-4 border-t border-gray-200",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { Card, CardContent, CardHeader, CardTitle, CardFooter }