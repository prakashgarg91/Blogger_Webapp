import React from 'react';
import { cn } from '../../utils/cn';

const PageLayout = ({
  children,
  header,
  sidebar,
  footer,
  className = '',
  headerClassName = '',
  sidebarClassName = '',
  mainClassName = '',
  footerClassName = '',
  sidebarPosition = 'left', // 'left' | 'right'
  sidebarWidth = 'w-64', // Tailwind width class
  fullHeight = true,
  stickyHeader = false,
  stickyFooter = false,
  collapsibleSidebar = false,
  sidebarCollapsed = false,
  onSidebarToggle,
  ...props
}) => {
  const layoutClasses = cn(
    'flex flex-col',
    fullHeight && 'min-h-screen',
    className
  );

  const headerClasses = cn(
    'flex-shrink-0',
    stickyHeader && 'sticky top-0 z-40',
    headerClassName
  );

  const contentClasses = cn(
    'flex flex-1 overflow-hidden'
  );

  const sidebarClasses = cn(
    'flex-shrink-0 transition-all duration-300 ease-in-out',
    sidebarCollapsed ? 'w-0 overflow-hidden' : sidebarWidth,
    sidebarPosition === 'right' && 'order-2',
    sidebarClassName
  );

  const mainClasses = cn(
    'flex-1 overflow-auto',
    mainClassName
  );

  const footerClasses = cn(
    'flex-shrink-0',
    stickyFooter && 'sticky bottom-0 z-40',
    footerClassName
  );

  return (
    <div className={layoutClasses} {...props}>
      {/* Header */}
      {header && (
        <header className={headerClasses}>
          {header}
        </header>
      )}

      {/* Main Content Area */}
      <div className={contentClasses}>
        {/* Sidebar */}
        {sidebar && (
          <aside className={sidebarClasses}>
            {sidebar}
          </aside>
        )}

        {/* Main Content */}
        <main className={mainClasses}>
          {children}
        </main>
      </div>

      {/* Footer */}
      {footer && (
        <footer className={footerClasses}>
          {footer}
        </footer>
      )}
    </div>
  );
};

PageLayout.displayName = 'PageLayout';

export default PageLayout;