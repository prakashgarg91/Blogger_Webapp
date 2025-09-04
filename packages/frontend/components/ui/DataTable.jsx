import React, { useState, useMemo, useEffect } from 'react';
import { cn } from '../../utils/cn';
import Button from './Button';
import Input from './Input';
import Select from './Select';
import Checkbox from './Checkbox';
import LoadingState from './LoadingState';

const DataTable = ({
  data = [],
  columns = [],
  loading = false,
  error = null,
  pagination = true,
  sorting = true,
  filtering = true,
  selection = false,
  pageSize = 10,
  pageSizeOptions = [5, 10, 25, 50, 100],
  className = '',
  tableClassName = '',
  headerClassName = '',
  bodyClassName = '',
  rowClassName = '',
  cellClassName = '',
  emptyStateText = 'No data available',
  emptyStateSubtext = 'There are no items to display at the moment.',
  searchPlaceholder = 'Search...',
  onRowClick,
  onSelectionChange,
  initialSortColumn,
  initialSortDirection = 'asc',
  stickyHeader = false,
  striped = true,
  hoverable = true,
  compact = false,
  ...props
}) => {
  // State management
  const [currentPage, setCurrentPage] = useState(0);
  const [sortColumn, setSortColumn] = useState(initialSortColumn);
  const [sortDirection, setSortDirection] = useState(initialSortDirection);
  const [globalFilter, setGlobalFilter] = useState('');
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [currentPageSize, setCurrentPageSize] = useState(pageSize);

  // Reset selected rows when data changes
  useEffect(() => {
    setSelectedRows(new Set());
  }, [data]);

  // Filter data based on global filter
  const filteredData = useMemo(() => {
    if (!filtering || !globalFilter) return data;

    return data.filter(row =>
      columns.some(column => {
        if (!column.accessor) return false;
        
        const value = typeof column.accessor === 'function' 
          ? column.accessor(row)
          : row[column.accessor];
        
        return String(value || '').toLowerCase().includes(globalFilter.toLowerCase());
      })
    );
  }, [data, columns, globalFilter, filtering]);

  // Sort data
  const sortedData = useMemo(() => {
    if (!sorting || !sortColumn) return filteredData;

    const column = columns.find(col => col.id === sortColumn || col.accessor === sortColumn);
    if (!column) return filteredData;

    return [...filteredData].sort((a, b) => {
      let aValue = typeof column.accessor === 'function' 
        ? column.accessor(a)
        : a[column.accessor];
      let bValue = typeof column.accessor === 'function'
        ? column.accessor(b)
        : b[column.accessor];

      // Handle custom sort function
      if (column.sortType) {
        return column.sortType(aValue, bValue, sortDirection);
      }

      // Handle null/undefined values
      if (aValue == null) aValue = '';
      if (bValue == null) bValue = '';

      // Convert to strings for comparison
      aValue = String(aValue);
      bValue = String(bValue);

      const comparison = aValue.localeCompare(bValue, undefined, { numeric: true });
      return sortDirection === 'desc' ? -comparison : comparison;
    });
  }, [filteredData, sortColumn, sortDirection, columns, sorting]);

  // Paginate data
  const paginatedData = useMemo(() => {
    if (!pagination) return sortedData;

    const startIndex = currentPage * currentPageSize;
    return sortedData.slice(startIndex, startIndex + currentPageSize);
  }, [sortedData, currentPage, currentPageSize, pagination]);

  // Calculate pagination info
  const totalPages = Math.ceil(sortedData.length / currentPageSize);
  const startIndex = currentPage * currentPageSize;
  const endIndex = Math.min(startIndex + currentPageSize, sortedData.length);

  // Handle sorting
  const handleSort = (columnId) => {
    if (!sorting) return;

    if (sortColumn === columnId) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(columnId);
      setSortDirection('asc');
    }
  };

  // Handle row selection
  const handleRowSelect = (rowIndex, checked) => {
    if (!selection) return;

    const newSelected = new Set(selectedRows);
    const actualIndex = startIndex + rowIndex;

    if (checked) {
      newSelected.add(actualIndex);
    } else {
      newSelected.delete(actualIndex);
    }

    setSelectedRows(newSelected);
    onSelectionChange?.(Array.from(newSelected).map(index => data[index]));
  };

  // Handle select all
  const handleSelectAll = (checked) => {
    if (!selection) return;

    const newSelected = new Set();
    
    if (checked) {
      // Select all visible rows
      for (let i = startIndex; i < endIndex; i++) {
        newSelected.add(i);
      }
    }

    setSelectedRows(newSelected);
    onSelectionChange?.(Array.from(newSelected).map(index => data[index]));
  };

  // Check if all visible rows are selected
  const isAllSelected = useMemo(() => {
    if (!selection || paginatedData.length === 0) return false;
    
    for (let i = startIndex; i < endIndex; i++) {
      if (!selectedRows.has(i)) return false;
    }
    return true;
  }, [selectedRows, startIndex, endIndex, selection, paginatedData.length]);

  // Check if some visible rows are selected
  const isSomeSelected = useMemo(() => {
    if (!selection) return false;
    
    for (let i = startIndex; i < endIndex; i++) {
      if (selectedRows.has(i)) return true;
    }
    return false;
  }, [selectedRows, startIndex, endIndex, selection]);

  // Handle page changes
  const handlePageChange = (page) => {
    setCurrentPage(Math.max(0, Math.min(page, totalPages - 1)));
  };

  const handlePageSizeChange = (newPageSize) => {
    setCurrentPageSize(newPageSize);
    setCurrentPage(0);
  };

  // Render cell content
  const renderCell = (row, column, rowIndex) => {
    let content;
    
    if (column.Cell) {
      content = column.Cell({ value: row[column.accessor], row, column });
    } else if (typeof column.accessor === 'function') {
      content = column.accessor(row);
    } else {
      content = row[column.accessor];
    }

    return content;
  };

  const tableClasses = cn(
    'min-w-full divide-y divide-secondary-200',
    tableClassName
  );

  const headerClasses = cn(
    'bg-secondary-50',
    stickyHeader && 'sticky top-0 z-10',
    headerClassName
  );

  const bodyClasses = cn(
    'bg-white divide-y divide-secondary-200',
    bodyClassName
  );

  const rowClasses = (rowIndex) => cn(
    'transition-colors duration-150',
    striped && rowIndex % 2 === 0 && 'bg-white',
    striped && rowIndex % 2 === 1 && 'bg-secondary-50',
    hoverable && 'hover:bg-secondary-100',
    onRowClick && 'cursor-pointer',
    selectedRows.has(startIndex + rowIndex) && 'bg-primary-50',
    rowClassName
  );

  const cellClasses = cn(
    'px-6 py-4 whitespace-nowrap text-sm text-secondary-900',
    compact && 'px-4 py-2',
    cellClassName
  );

  const headerCellClasses = (column) => cn(
    'px-6 py-3 text-left text-xs font-medium text-secondary-500 uppercase tracking-wider',
    compact && 'px-4 py-2',
    column.sortable !== false && sorting && 'cursor-pointer hover:bg-secondary-100 select-none'
  );

  if (loading) {
    return (
      <div className={cn('space-y-4', className)}>
        {filtering && (
          <div className="flex justify-between items-center">
            <div className="w-64">
              <LoadingState.Skeleton variant="rectangular" height="42px" />
            </div>
            <LoadingState.Skeleton variant="rectangular" width="120px" height="42px" />
          </div>
        )}
        <LoadingState.LoadingTable rows={currentPageSize} columns={columns.length} />
        {pagination && (
          <div className="flex justify-between items-center">
            <LoadingState.Skeleton variant="rectangular" width="200px" height="32px" />
            <div className="flex gap-2">
              <LoadingState.Skeleton variant="rectangular" width="80px" height="32px" />
              <LoadingState.Skeleton variant="rectangular" width="80px" height="32px" />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn('text-center py-12', className)}>
        <div className="text-red-500 mb-2">
          <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-secondary-900 mb-1">Error loading data</h3>
        <p className="text-sm text-secondary-600">{error}</p>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)} {...props}>
      {/* Search and Controls */}
      {filtering && (
        <div className="flex justify-between items-center gap-4">
          <div className="flex-1 max-w-md">
            <Input
              type="text"
              placeholder={searchPlaceholder}
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              leftIcon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              }
            />
          </div>
          
          {pagination && (
            <Select
              value={currentPageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              options={pageSizeOptions.map(size => ({ 
                value: size, 
                label: `${size} per page` 
              }))}
              className="w-32"
            />
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto shadow ring-1 ring-black ring-opacity-5 rounded-lg">
        <table className={tableClasses}>
          {/* Header */}
          <thead className={headerClasses}>
            <tr>
              {selection && (
                <th scope="col" className="relative w-12 px-6 sm:w-16 sm:px-8">
                  <Checkbox
                    checked={isAllSelected}
                    indeterminate={!isAllSelected && isSomeSelected}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="absolute left-4 top-1/2 -mt-2"
                    aria-label="Select all"
                  />
                </th>
              )}
              
              {columns.map((column) => (
                <th
                  key={column.id || column.accessor}
                  scope="col"
                  className={headerCellClasses(column)}
                  onClick={() => column.sortable !== false && handleSort(column.id || column.accessor)}
                >
                  <div className="flex items-center gap-2">
                    {column.Header || column.header}
                    {sorting && column.sortable !== false && (
                      <span className="flex-shrink-0">
                        {sortColumn === (column.id || column.accessor) ? (
                          sortDirection === 'asc' ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          )
                        ) : (
                          <svg className="w-4 h-4 opacity-30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                          </svg>
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          {/* Body */}
          <tbody className={bodyClasses}>
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selection ? 1 : 0)} className="px-6 py-12 text-center">
                  <div className="text-secondary-500">
                    <svg className="w-12 h-12 mx-auto mb-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h3 className="text-lg font-medium text-secondary-900 mb-1">{emptyStateText}</h3>
                    <p className="text-sm text-secondary-600">{emptyStateSubtext}</p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className={rowClasses(rowIndex)}
                  onClick={() => onRowClick?.(row, rowIndex)}
                >
                  {selection && (
                    <td className="relative w-12 px-6 sm:w-16 sm:px-8">
                      <Checkbox
                        checked={selectedRows.has(startIndex + rowIndex)}
                        onChange={(e) => handleRowSelect(rowIndex, e.target.checked)}
                        className="absolute left-4 top-1/2 -mt-2"
                        aria-label={`Select row ${rowIndex + 1}`}
                      />
                    </td>
                  )}
                  
                  {columns.map((column) => (
                    <td
                      key={column.id || column.accessor}
                      className={cellClasses}
                    >
                      {renderCell(row, column, rowIndex)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {pagination && paginatedData.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-secondary-700">
            Showing {startIndex + 1} to {endIndex} of {sortedData.length} results
            {selectedRows.size > 0 && (
              <span className="ml-2 text-primary-600 font-medium">
                ({selectedRows.size} selected)
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="small"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 0}
            >
              Previous
            </Button>
            
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i;
                } else if (currentPage < 3) {
                  pageNum = i;
                } else if (currentPage > totalPages - 4) {
                  pageNum = totalPages - 5 + i;
                } else {
                  pageNum = currentPage - 2 + i;
                }
                
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? 'primary' : 'ghost'}
                    size="small"
                    onClick={() => handlePageChange(pageNum)}
                    className="min-w-[32px]"
                  >
                    {pageNum + 1}
                  </Button>
                );
              })}
            </div>
            
            <Button
              variant="outline"
              size="small"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages - 1}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

DataTable.displayName = 'DataTable';

export default DataTable;