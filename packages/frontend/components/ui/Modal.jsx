import React, { useEffect, useRef, useCallback } from 'react';
import { cn } from '../../utils/cn';
import Button from './Button';

const Modal = ({
  isOpen = false,
  onClose,
  children,
  title,
  size = 'medium',
  className = '',
  overlayClassName = '',
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
  contentClassName = '',
  headerClassName = '',
  bodyClassName = '',
  footerClassName = '',
  footer,
  preventScroll = true,
  ...props
}) => {
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);
  const overlayRef = useRef(null);

  // Handle escape key press
  const handleEscape = useCallback((event) => {
    if (event.key === 'Escape' && closeOnEscape && onClose) {
      onClose();
    }
  }, [closeOnEscape, onClose]);

  // Handle overlay click
  const handleOverlayClick = useCallback((event) => {
    if (
      closeOnOverlayClick &&
      onClose &&
      overlayRef.current &&
      event.target === overlayRef.current
    ) {
      onClose();
    }
  }, [closeOnOverlayClick, onClose]);

  // Focus management
  useEffect(() => {
    if (isOpen) {
      // Store previous focus
      previousFocusRef.current = document.activeElement;
      
      // Focus the modal
      if (modalRef.current) {
        const focusableElements = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        
        if (focusableElements.length > 0) {
          focusableElements[0].focus();
        } else {
          modalRef.current.focus();
        }
      }
    }

    return () => {
      // Restore previous focus when modal closes
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  // Add/remove event listeners
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      
      // Prevent body scroll
      if (preventScroll) {
        document.body.style.overflow = 'hidden';
      }
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      
      // Restore body scroll
      if (preventScroll) {
        document.body.style.overflow = 'unset';
      }
    };
  }, [isOpen, handleEscape, preventScroll]);

  // Focus trap
  const handleKeyDown = useCallback((event) => {
    if (event.key === 'Tab' && modalRef.current) {
      const focusableElements = modalRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      
      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      }
    }
  }, []);

  if (!isOpen) return null;

  const sizeClasses = {
    small: 'max-w-md',
    medium: 'max-w-lg',
    large: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-full mx-4'
  };

  const overlayClasses = cn(
    'fixed inset-0 z-50 flex items-center justify-center',
    'bg-black bg-opacity-50 backdrop-blur-sm',
    'animate-fade-in',
    overlayClassName
  );

  const modalClasses = cn(
    'relative bg-white rounded-xl shadow-large',
    'w-full mx-4 my-8 max-h-[90vh] overflow-hidden',
    'animate-scale-in',
    sizeClasses[size],
    className
  );

  const contentClasses = cn(
    'flex flex-col max-h-full',
    contentClassName
  );

  const headerClasses = cn(
    'px-6 py-4 border-b border-secondary-200 flex items-center justify-between',
    'bg-white rounded-t-xl',
    headerClassName
  );

  const bodyClasses = cn(
    'flex-1 overflow-y-auto px-6 py-4',
    bodyClassName
  );

  const footerClasses = cn(
    'px-6 py-4 border-t border-secondary-200 bg-secondary-50',
    'flex items-center justify-end gap-3',
    'rounded-b-xl',
    footerClassName
  );

  return (
    <div
      ref={overlayRef}
      className={overlayClasses}
      onClick={handleOverlayClick}
      aria-labelledby={title ? 'modal-title' : undefined}
      aria-modal="true"
      role="dialog"
      {...props}
    >
      <div
        ref={modalRef}
        className={modalClasses}
        onKeyDown={handleKeyDown}
        tabIndex={-1}
      >
        <div className={contentClasses}>
          {(title || showCloseButton) && (
            <header className={headerClasses}>
              {title && (
                <h2 
                  id="modal-title"
                  className="text-lg font-semibold text-secondary-900 flex-1"
                >
                  {title}
                </h2>
              )}
              {showCloseButton && (
                <Button
                  variant="ghost"
                  size="small"
                  onClick={onClose}
                  className="ml-4 p-2 hover:bg-secondary-100"
                  aria-label="Close modal"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </Button>
              )}
            </header>
          )}
          
          <div className={bodyClasses}>
            {children}
          </div>
          
          {footer && (
            <footer className={footerClasses}>
              {footer}
            </footer>
          )}
        </div>
      </div>
    </div>
  );
};

// Modal Header component for consistency
export const ModalHeader = ({ children, className = '', ...props }) => (
  <header className={cn('px-6 py-4 border-b border-secondary-200', className)} {...props}>
    {children}
  </header>
);

// Modal Body component
export const ModalBody = ({ children, className = '', ...props }) => (
  <div className={cn('flex-1 overflow-y-auto px-6 py-4', className)} {...props}>
    {children}
  </div>
);

// Modal Footer component
export const ModalFooter = ({ children, className = '', ...props }) => (
  <footer 
    className={cn(
      'px-6 py-4 border-t border-secondary-200 bg-secondary-50',
      'flex items-center justify-end gap-3',
      className
    )} 
    {...props}
  >
    {children}
  </footer>
);

Modal.displayName = 'Modal';
ModalHeader.displayName = 'ModalHeader';
ModalBody.displayName = 'ModalBody';
ModalFooter.displayName = 'ModalFooter';

export default Modal;