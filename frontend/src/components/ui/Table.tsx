// frontend/src/components/ui/Table.tsx
import React, { useState, useMemo } from 'react';
import LoadingSpinner from '@/components/common/LoadingSpinner';

export type TableSize = 'sm' | 'md' | 'lg';
export type TableVariant = 'default' | 'bordered' | 'borderless' | 'compact';
export type SortOrder = 'asc' | 'desc';

export interface Column<T> {
    header: string;
    accessor: keyof T | ((row: T) => React.ReactNode);
    sortable?: boolean;
    width?: string;
    align?: 'left' | 'center' | 'right';
    className?: string;
    headerClassName?: string;
    cellClassName?: string;
}

export interface TableProps<T> {
    columns: Column<T>[];
    data: T[];
    className?: string;
    onRowClick?: (row: T, index: number) => void;
    striped?: boolean;
    hover?: boolean;
    size?: TableSize;
    variant?: TableVariant;
    loading?: boolean;
    emptyMessage?: string;
    sortable?: boolean;
    onSort?: (column: keyof T, order: SortOrder) => void;
    pagination?: boolean;
    currentPage?: number;
    totalPages?: number;
    onPageChange?: (page: number) => void;
    selectable?: boolean;
    selectedRows?: T[];
    onSelectRow?: (row: T, selected: boolean) => void;
    onSelectAll?: (selected: boolean) => void;
    rowKey?: keyof T;
    fixedHeader?: boolean;
    maxHeight?: string | number;
}

function Table<T extends Record<string, any>>({
    columns,
    data,
    className = '',
    onRowClick,
    striped = true,
    hover = true,
    size = 'md',
    variant = 'default',
    loading = false,
    emptyMessage = 'No data available',
    sortable: globalSortable = false,
    onSort,
    pagination = false,
    currentPage = 1,
    totalPages = 1,
    onPageChange,
    selectable = false,
    selectedRows = [],
    onSelectRow,
    onSelectAll,
    rowKey,
    fixedHeader = false,
    maxHeight,
}: TableProps<T>) {
    const [sortColumn, setSortColumn] = useState<keyof T | null>(null);
    const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

    const getRowKey = (row: T, index: number): string => {
        if (rowKey) return String(row[rowKey]);
        if (row.id) return String(row.id);
        return `row-${index}`;
    };

    const isRowSelected = (row: T): boolean => {
        const key = rowKey ? row[rowKey] : row.id;
        return selectedRows.some(selected => {
            const selectedKey = rowKey ? selected[rowKey] : selected.id;
            return selectedKey === key;
        });
    };

    const handleSort = (column: Column<T>) => {
        if (!globalSortable && !column.sortable) return;

        const accessor = column.accessor;
        if (typeof accessor === 'function') return;

        const newOrder = sortColumn === accessor && sortOrder === 'asc' ? 'desc' : 'asc';
        setSortColumn(accessor);
        setSortOrder(newOrder);
        onSort?.(accessor, newOrder);
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        onSelectAll?.(e.target.checked);
    };

    const handleSelectRow = (row: T, checked: boolean) => {
        onSelectRow?.(row, checked);
    };

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'table-sm';
            case 'lg': return 'table-lg';
            default: return 'table-md';
        }
    };

    const getVariantClass = () => {
        switch (variant) {
            case 'bordered': return 'table-bordered';
            case 'borderless': return 'table-borderless';
            case 'compact': return 'table-compact';
            default: return 'table-default';
        }
    };

    const getAlignment = (align?: string): string => {
        switch (align) {
            case 'center': return 'table-text-center';
            case 'right': return 'table-text-right';
            default: return 'table-text-left';
        }
    };

    const containerStyle = fixedHeader ? {
        maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
        overflow: 'auto',
    } : {};

    return (
        <>
            <div className="table-container">
                <div className="table-wrapper" style={containerStyle}>
                    <table className={`table ${getSizeClass()} ${getVariantClass()} ${className}`}>
                        <thead className="table-header">
                            <tr>
                                {selectable && (
                                    <th className="table-checkbox-cell">
                                        <input
                                            type="checkbox"
                                            checked={selectedRows.length === data.length && data.length > 0}
                                            onChange={handleSelectAll}
                                            className="table-checkbox"
                                        />
                                    </th>
                                )}
                                {columns.map((col, idx) => {
                                    const isSortable = globalSortable || col.sortable;
                                    const isActiveSort = sortColumn === col.accessor;

                                    return (
                                        <th
                                            key={idx}
                                            className={`table-header-cell ${getAlignment(col.align)} ${col.headerClassName || ''} ${isSortable ? 'table-header-sortable' : ''}`}
                                            onClick={() => isSortable && handleSort(col)}
                                            style={{ width: col.width }}
                                        >
                                            <div className="table-header-content">
                                                {col.header}
                                                {isSortable && isActiveSort && (
                                                    <span className="table-sort-indicator">
                                                        {sortOrder === 'asc' ? '↑' : '↓'}
                                                    </span>
                                                )}
                                            </div>
                                        </th>
                                    );
                                })}
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={columns.length + (selectable ? 1 : 0)} className="table-loading-cell">
                                        <div className="table-loading">
                                            <LoadingSpinner size="lg" />
                                        </div>
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={columns.length + (selectable ? 1 : 0)} className="table-empty-cell">
                                        <div className="table-empty">
                                            <svg className="table-empty-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                            </svg>
                                            <p>{emptyMessage}</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                data.map((row, idx) => {
                                    const isSelected = isRowSelected(row);
                                    const rowClass = `
                                        table-row
                                        ${striped && idx % 2 === 0 ? 'table-row-striped' : ''}
                                        ${hover ? 'table-row-hover' : ''}
                                        ${onRowClick ? 'table-row-clickable' : ''}
                                        ${isSelected ? 'table-row-selected' : ''}
                                    `;

                                    return (
                                        <tr
                                            key={getRowKey(row, idx)}
                                            className={rowClass}
                                            onClick={() => onRowClick?.(row, idx)}
                                        >
                                            {selectable && (
                                                <td className="table-checkbox-cell">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={(e) => {
                                                            e.stopPropagation();
                                                            handleSelectRow(row, e.target.checked);
                                                        }}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="table-checkbox"
                                                    />
                                                </td>
                                            )}
                                            {columns.map((col, cidx) => (
                                                <td
                                                    key={cidx}
                                                    className={`table-cell ${getAlignment(col.align)} ${col.cellClassName || ''}`}
                                                >
                                                    {typeof col.accessor === 'function'
                                                        ? col.accessor(row)
                                                        : row[col.accessor] as React.ReactNode}
                                                </td>
                                            ))}
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {pagination && totalPages > 1 && onPageChange && (
                    <div className="table-pagination">
                        <div className="table-pagination-info">
                            Page {currentPage} of {totalPages}
                        </div>
                        <div className="table-pagination-buttons">
                            <button
                                onClick={() => onPageChange(currentPage - 1)}
                                disabled={currentPage === 1}
                                className="table-pagination-button"
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => onPageChange(currentPage + 1)}
                                disabled={currentPage === totalPages}
                                className="table-pagination-button"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <style>{`
                .table-container {
                    position: relative;
                }
                
                .table-wrapper {
                    overflow-x: auto;
                }
                
                .table {
                    min-width: 100%;
                    border-collapse: collapse;
                }
                
                /* Size Variants */
                .table-sm .table-header-cell,
                .table-sm .table-cell {
                    padding: 6px 12px;
                    font-size: 14px;
                }
                
                .table-sm .table-checkbox-cell {
                    padding: 6px 12px;
                }
                
                .table-md .table-header-cell,
                .table-md .table-cell {
                    padding: 8px 16px;
                    font-size: 14px;
                }
                
                .table-md .table-checkbox-cell {
                    padding: 8px 16px;
                }
                
                .table-lg .table-header-cell,
                .table-lg .table-cell {
                    padding: 12px 20px;
                    font-size: 16px;
                }
                
                .table-lg .table-checkbox-cell {
                    padding: 12px 20px;
                }
                
                /* Variant Styles */
                .table-default .table-header {
                    background-color: #f3f4f6;
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .table-default .table-row {
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .table-bordered {
                    border: 1px solid #e5e7eb;
                }
                
                .table-bordered .table-header {
                    background-color: #f3f4f6;
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .table-bordered .table-row {
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .table-borderless .table-header {
                    background-color: #f3f4f6;
                }
                
                .table-borderless .table-row {
                    border-bottom: none;
                }
                
                .table-compact .table-header {
                    background-color: #f3f4f6;
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .table-compact .table-row {
                    border-bottom: 1px solid #e5e7eb;
                }
                
                /* Header Styles */
                .table-header-cell {
                    font-weight: 600;
                    color: #374151;
                    text-align: left;
                }
                
                .table-header-sortable {
                    cursor: pointer;
                    user-select: none;
                }
                
                .table-header-sortable:hover {
                    background-color: #e5e7eb;
                }
                
                .table-header-content {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }
                
                .table-sort-indicator {
                    display: inline-block;
                }
                
                /* Text Alignment */
                .table-text-left {
                    text-align: left;
                }
                
                .table-text-center {
                    text-align: center;
                }
                
                .table-text-right {
                    text-align: right;
                }
                
                /* Cell Styles */
                .table-cell {
                    color: #374151;
                }
                
                /* Row Styles */
                .table-row-striped {
                    background-color: #f9fafb;
                }
                
                .table-row-hover:hover {
                    background-color: #f3f4f6;
                    transition: background-color 0.15s ease;
                }
                
                .table-row-clickable {
                    cursor: pointer;
                }
                
                .table-row-selected {
                    background-color: #eff6ff;
                }
                
                /* Checkbox Styles */
                .table-checkbox {
                    width: 16px;
                    height: 16px;
                    border-radius: 4px;
                    border: 1px solid #d1d5db;
                    cursor: pointer;
                }
                
                .table-checkbox:checked {
                    background-color: #2563eb;
                    border-color: #2563eb;
                }
                
                /* Loading State */
                .table-loading-cell {
                    text-align: center;
                    padding: 48px 0;
                }
                
                .table-loading {
                    display: flex;
                    justify-content: center;
                }
                
                /* Empty State */
                .table-empty-cell {
                    text-align: center;
                    padding: 48px 0;
                }
                
                .table-empty {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 8px;
                    color: #6b7280;
                }
                
                .table-empty-icon {
                    width: 48px;
                    height: 48px;
                }
                
                /* Pagination */
                .table-pagination {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-top: 16px;
                    padding: 12px 16px;
                    background-color: #f9fafb;
                    border-radius: 8px;
                }
                
                .table-pagination-info {
                    font-size: 14px;
                    color: #374151;
                }
                
                .table-pagination-buttons {
                    display: flex;
                    gap: 8px;
                }
                
                .table-pagination-button {
                    padding: 4px 12px;
                    font-size: 14px;
                    background-color: white;
                    border: 1px solid #d1d5db;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                }
                
                .table-pagination-button:hover:not(:disabled) {
                    background-color: #f9fafb;
                }
                
                .table-pagination-button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .table-default .table-header,
                    .table-bordered .table-header,
                    .table-compact .table-header,
                    .table-borderless .table-header {
                        background-color: #1f2937;
                    }
                    
                    .table-default .table-header {
                        border-bottom-color: #374151;
                    }
                    
                    .table-default .table-row {
                        border-bottom-color: #374151;
                    }
                    
                    .table-bordered {
                        border-color: #374151;
                    }
                    
                    .table-bordered .table-header {
                        border-bottom-color: #374151;
                    }
                    
                    .table-bordered .table-row {
                        border-bottom-color: #374151;
                    }
                    
                    .table-compact .table-header {
                        border-bottom-color: #374151;
                    }
                    
                    .table-compact .table-row {
                        border-bottom-color: #374151;
                    }
                    
                    .table-header-cell {
                        color: #9ca3af;
                    }
                    
                    .table-header-sortable:hover {
                        background-color: #374151;
                    }
                    
                    .table-cell {
                        color: #d1d5db;
                    }
                    
                    .table-row-striped {
                        background-color: #1f2937;
                    }
                    
                    .table-row-hover:hover {
                        background-color: #374151;
                    }
                    
                    .table-row-selected {
                        background-color: rgba(30, 58, 138, 0.3);
                    }
                    
                    .table-empty {
                        color: #9ca3af;
                    }
                    
                    .table-pagination {
                        background-color: #1f2937;
                    }
                    
                    .table-pagination-info {
                        color: #9ca3af;
                    }
                    
                    .table-pagination-button {
                        background-color: #374151;
                        border-color: #4b5563;
                        color: #d1d5db;
                    }
                    
                    .table-pagination-button:hover:not(:disabled) {
                        background-color: #4b5563;
                    }
                }
            `}</style>
        </>
    );
}

// Helper component for action buttons in table
export const TableActions: React.FC<{
    onEdit?: () => void;
    onDelete?: () => void;
    onView?: () => void;
    className?: string;
}> = ({ onEdit, onDelete, onView, className = '' }) => (
    <>
        <div className={`table-actions ${className}`}>
            {onView && (
                <button onClick={onView} className="table-action-view" title="View">
                    <svg className="table-action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                </button>
            )}
            {onEdit && (
                <button onClick={onEdit} className="table-action-edit" title="Edit">
                    <svg className="table-action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                </button>
            )}
            {onDelete && (
                <button onClick={onDelete} className="table-action-delete" title="Delete">
                    <svg className="table-action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                </button>
            )}
        </div>
        <style>{`
            .table-actions {
                display: flex;
                gap: 8px;
            }
            
            .table-action-view {
                color: #2563eb;
                transition: color 0.2s ease;
                background: none;
                border: none;
                cursor: pointer;
                padding: 0;
            }
            
            .table-action-view:hover {
                color: #1d4ed8;
            }
            
            .table-action-edit {
                color: #10b981;
                transition: color 0.2s ease;
                background: none;
                border: none;
                cursor: pointer;
                padding: 0;
            }
            
            .table-action-edit:hover {
                color: #059669;
            }
            
            .table-action-delete {
                color: #ef4444;
                transition: color 0.2s ease;
                background: none;
                border: none;
                cursor: pointer;
                padding: 0;
            }
            
            .table-action-delete:hover {
                color: #dc2626;
            }
            
            .table-action-icon {
                width: 20px;
                height: 20px;
            }
            
            @media (prefers-color-scheme: dark) {
                .table-action-view {
                    color: #60a5fa;
                }
                
                .table-action-view:hover {
                    color: #93c5fd;
                }
                
                .table-action-edit {
                    color: #34d399;
                }
                
                .table-action-edit:hover {
                    color: #6ee7b7;
                }
                
                .table-action-delete {
                    color: #f87171;
                }
                
                .table-action-delete:hover {
                    color: #fca5a5;
                }
            }
        `}</style>
    </>
);

// Helper component for status badges in table
export const TableStatusBadge: React.FC<{
    status: string;
    variant?: 'success' | 'warning' | 'danger' | 'info' | 'default';
}> = ({ status, variant = 'default' }) => {
    const getVariantClass = () => {
        switch (variant) {
            case 'success': return 'badge-success';
            case 'warning': return 'badge-warning';
            case 'danger': return 'badge-danger';
            case 'info': return 'badge-info';
            default: return 'badge-default';
        }
    };

    return (
        <>
            <span className={`table-badge ${getVariantClass()}`}>
                {status}
            </span>
            <style>{`
                .table-badge {
                    display: inline-flex;
                    padding: 4px 8px;
                    font-size: 12px;
                    font-weight: 500;
                    border-radius: 9999px;
                }
                
                .badge-success {
                    background-color: #d1fae5;
                    color: #065f46;
                }
                
                .badge-warning {
                    background-color: #fef3c7;
                    color: #92400e;
                }
                
                .badge-danger {
                    background-color: #fee2e2;
                    color: #991b1b;
                }
                
                .badge-info {
                    background-color: #dbeafe;
                    color: #1e40af;
                }
                
                .badge-default {
                    background-color: #f3f4f6;
                    color: #374151;
                }
                
                @media (prefers-color-scheme: dark) {
                    .badge-success {
                        background-color: rgba(6, 78, 59, 0.3);
                        color: #34d399;
                    }
                    
                    .badge-warning {
                        background-color: rgba(113, 63, 18, 0.3);
                        color: #fbbf24;
                    }
                    
                    .badge-danger {
                        background-color: rgba(127, 29, 29, 0.3);
                        color: #f87171;
                    }
                    
                    .badge-info {
                        background-color: rgba(30, 58, 138, 0.3);
                        color: #60a5fa;
                    }
                    
                    .badge-default {
                        background-color: #374151;
                        color: #d1d5db;
                    }
                }
            `}</style>
        </>
    );
};

export default Table;