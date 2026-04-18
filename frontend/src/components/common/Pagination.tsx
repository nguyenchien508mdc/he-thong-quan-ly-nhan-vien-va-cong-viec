// frontend/src/components/common/Pagination.tsx
import React, { useMemo } from 'react';

export type PaginationSize = 'sm' | 'md' | 'lg';
export type PaginationVariant = 'default' | 'bordered' | 'minimal';

export interface PaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    siblingCount?: number;
    showFirstLast?: boolean;
    showPageSize?: boolean;
    pageSizeOptions?: number[];
    pageSize?: number;
    onPageSizeChange?: (pageSize: number) => void;
    totalItems?: number;
    size?: PaginationSize;
    variant?: PaginationVariant;
    responsive?: boolean;
    className?: string;
    disabled?: boolean;
    loading?: boolean;
}

const Pagination: React.FC<PaginationProps> = ({
    currentPage,
    totalPages,
    onPageChange,
    siblingCount = 1,
    showFirstLast = true,
    showPageSize = false,
    pageSizeOptions = [10, 20, 50, 100],
    pageSize = 10,
    onPageSizeChange,
    totalItems,
    size = 'md',
    variant = 'default',
    responsive = true,
    className = '',
    disabled = false,
    loading = false,
}) => {
    const range = (start: number, end: number) => {
        const length = end - start + 1;
        return Array.from({ length }, (_, idx) => idx + start);
    };

    const paginationRange = useMemo(() => {
        const totalPageNumbers = siblingCount * 2 + 3;
        const firstPageIndex = 1;
        const lastPageIndex = totalPages;

        if (totalPageNumbers >= totalPages) {
            return range(firstPageIndex, lastPageIndex);
        }

        const leftSiblingIndex = Math.max(currentPage - siblingCount, firstPageIndex);
        const rightSiblingIndex = Math.min(currentPage + siblingCount, lastPageIndex);

        const shouldShowLeftDots = leftSiblingIndex > firstPageIndex + 1;
        const shouldShowRightDots = rightSiblingIndex < lastPageIndex - 1;

        if (!shouldShowLeftDots && shouldShowRightDots) {
            const leftItemCount = 3 + 2 * siblingCount;
            const leftRange = range(firstPageIndex, leftItemCount);
            return [...leftRange, '...', lastPageIndex];
        }

        if (shouldShowLeftDots && !shouldShowRightDots) {
            const rightItemCount = 3 + 2 * siblingCount;
            const rightRange = range(lastPageIndex - rightItemCount + 1, lastPageIndex);
            return [firstPageIndex, '...', ...rightRange];
        }

        if (shouldShowLeftDots && shouldShowRightDots) {
            const middleRange = range(leftSiblingIndex, rightSiblingIndex);
            return [firstPageIndex, '...', ...middleRange, '...', lastPageIndex];
        }

        return [];
    }, [totalPages, currentPage, siblingCount]);

    const handlePageChange = (page: number) => {
        if (!disabled && !loading && page >= 1 && page <= totalPages && page !== currentPage) {
            onPageChange(page);
        }
    };

    const handlePageSizeChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const newSize = parseInt(event.target.value, 10);
        onPageSizeChange?.(newSize);
        onPageChange(1);
    };

    const startItem = totalItems ? (currentPage - 1) * pageSize + 1 : 0;
    const endItem = totalItems ? Math.min(currentPage * pageSize, totalItems) : 0;

    return (
        <>
            <div className={`pagination-container ${className}`}>
                {/* Pagination Controls */}
                <div className={`pagination-controls pagination-controls-${size} pagination-controls-${responsive ? 'responsive' : 'default'}`}>
                    {/* First Page Button */}
                    {showFirstLast && (
                        <button
                            onClick={() => handlePageChange(1)}
                            disabled={disabled || loading || currentPage === 1}
                            className={`pagination-button pagination-button-${size} pagination-button-${variant} ${(disabled || loading || currentPage === 1) ? 'pagination-button-disabled' : ''}`}
                            aria-label="First page"
                        >
                            <span className="pagination-text-first">First</span>
                            <span className="pagination-icon-first">«</span>
                        </button>
                    )}

                    {/* Previous Button */}
                    <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={disabled || loading || currentPage === 1}
                        className={`pagination-button pagination-button-${size} pagination-button-${variant} ${(disabled || loading || currentPage === 1) ? 'pagination-button-disabled' : ''}`}
                        aria-label="Previous page"
                    >
                        <span className="pagination-text-prev">Previous</span>
                        <span className="pagination-icon-prev">‹</span>
                    </button>

                    {/* Page Numbers */}
                    {paginationRange.map((page, index) => {
                        if (page === '...') {
                            return (
                                <span
                                    key={`dots-${index}`}
                                    className={`pagination-dots pagination-dots-${size}`}
                                >
                                    ...
                                </span>
                            );
                        }

                        const pageNumber = page as number;
                        const isActive = pageNumber === currentPage;

                        return (
                            <button
                                key={pageNumber}
                                onClick={() => handlePageChange(pageNumber)}
                                disabled={disabled || loading || isActive}
                                className={`pagination-button pagination-button-${size} pagination-button-${variant} ${isActive ? `pagination-button-active-${variant}` : ''}`}
                                aria-label={`Go to page ${pageNumber}`}
                                aria-current={isActive ? 'page' : undefined}
                            >
                                {pageNumber}
                            </button>
                        );
                    })}

                    {/* Next Button */}
                    <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={disabled || loading || currentPage === totalPages}
                        className={`pagination-button pagination-button-${size} pagination-button-${variant} ${(disabled || loading || currentPage === totalPages) ? 'pagination-button-disabled' : ''}`}
                        aria-label="Next page"
                    >
                        <span className="pagination-text-next">Next</span>
                        <span className="pagination-icon-next">›</span>
                    </button>

                    {/* Last Page Button */}
                    {showFirstLast && (
                        <button
                            onClick={() => handlePageChange(totalPages)}
                            disabled={disabled || loading || currentPage === totalPages}
                            className={`pagination-button pagination-button-${size} pagination-button-${variant} ${(disabled || loading || currentPage === totalPages) ? 'pagination-button-disabled' : ''}`}
                            aria-label="Last page"
                        >
                            <span className="pagination-text-last">Last</span>
                            <span className="pagination-icon-last">»</span>
                        </button>
                    )}
                </div>

                {/* Pagination Info and Controls */}
                <div className="pagination-info">
                    {/* Page Size Selector */}
                    {showPageSize && onPageSizeChange && (
                        <div className="pagination-page-size">
                            <label htmlFor="page-size" className="pagination-page-size-label">
                                Items per page
                            </label>
                            <select
                                id="page-size"
                                value={pageSize}
                                onChange={handlePageSizeChange}
                                disabled={disabled || loading}
                                className="pagination-select"
                            >
                                {pageSizeOptions.map((size) => (
                                    <option key={size} value={size}>
                                        {size} / page
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Items Summary */}
                    {totalItems && totalItems > 0 && (
                        <div className="pagination-summary">
                            Showing {startItem} to {endItem} of {totalItems} items
                        </div>
                    )}

                    {/* Page Info */}
                    <div className="pagination-page-info">
                        Page {currentPage} of {totalPages}
                    </div>

                    {/* Loading Indicator */}
                    {loading && (
                        <div className="pagination-loading">
                            <svg
                                className="pagination-spinner"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                            >
                                <circle
                                    className="pagination-spinner-circle"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                />
                                <path
                                    className="pagination-spinner-path"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                            </svg>
                            <span>Loading...</span>
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                /* Container */
                .pagination-container {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 16px;
                }

                /* Pagination Controls */
                .pagination-controls {
                    display: flex;
                    align-items: center;
                }

                .pagination-controls-default {
                    gap: 8px;
                }

                .pagination-controls-responsive {
                    flex-wrap: wrap;
                    justify-content: center;
                    gap: 4px;
                }

                @media (min-width: 640px) {
                    .pagination-controls-responsive {
                        gap: 8px;
                    }
                }

                /* Button Sizes */
                .pagination-button-sm {
                    padding: 4px 8px;
                    font-size: 14px;
                }

                .pagination-button-md {
                    padding: 6px 12px;
                    font-size: 16px;
                }

                .pagination-button-lg {
                    padding: 8px 16px;
                    font-size: 18px;
                }

                /* Button Variants */
                .pagination-button-default {
                    background-color: white;
                    border: 1px solid #d1d5db;
                    color: #374151;
                }

                .pagination-button-default:hover:not(:disabled) {
                    background-color: #f9fafb;
                }

                .pagination-button-bordered {
                    background-color: transparent;
                    border: 1px solid #d1d5db;
                    color: #374151;
                }

                .pagination-button-bordered:hover:not(:disabled) {
                    background-color: #f9fafb;
                }

                .pagination-button-minimal {
                    background-color: transparent;
                    border: none;
                    color: #374151;
                }

                .pagination-button-minimal:hover:not(:disabled) {
                    background-color: #f3f4f6;
                }

                /* Active States */
                .pagination-button-active-default {
                    background-color: #2563eb;
                    border-color: #2563eb;
                    color: white;
                }

                .pagination-button-active-default:hover {
                    background-color: #1d4ed8;
                }

                .pagination-button-active-bordered {
                    background-color: #2563eb;
                    border-color: #2563eb;
                    color: white;
                }

                .pagination-button-active-minimal {
                    background-color: #f3f4f6;
                    color: #1f2937;
                    font-weight: 600;
                }

                /* Button Base */
                .pagination-button {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 500;
                    border-radius: 6px;
                    transition: all 0.2s ease;
                    cursor: pointer;
                }

                .pagination-button:focus {
                    outline: none;
                    ring: 2px solid #3b82f6;
                    ring-offset: 2px;
                }

                .pagination-button-disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                /* Text and Icons for Responsive */
                .pagination-text-first,
                .pagination-text-prev,
                .pagination-text-next,
                .pagination-text-last {
                    display: none;
                }

                .pagination-icon-first,
                .pagination-icon-prev,
                .pagination-icon-next,
                .pagination-icon-last {
                    display: inline;
                }

                @media (min-width: 640px) {
                    .pagination-text-first,
                    .pagination-text-prev,
                    .pagination-text-next,
                    .pagination-text-last {
                        display: inline;
                    }

                    .pagination-icon-first,
                    .pagination-icon-prev,
                    .pagination-icon-next,
                    .pagination-icon-last {
                        display: none;
                    }
                }

                /* Dots */
                .pagination-dots {
                    color: #6b7280;
                }

                .pagination-dots-sm {
                    padding: 4px 8px;
                    font-size: 14px;
                }

                .pagination-dots-md {
                    padding: 6px 12px;
                    font-size: 16px;
                }

                .pagination-dots-lg {
                    padding: 8px 16px;
                    font-size: 18px;
                }

                /* Info Section */
                .pagination-info {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 12px;
                    font-size: 14px;
                    color: #4b5563;
                }

                @media (min-width: 640px) {
                    .pagination-info {
                        flex-direction: row;
                    }
                }

                /* Page Size Selector */
                .pagination-page-size {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .pagination-page-size-label {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    padding: 0;
                    margin: -1px;
                    overflow: hidden;
                    clip: rect(0, 0, 0, 0);
                    border: 0;
                }

                .pagination-select {
                    padding: 4px 8px;
                    border: 1px solid #d1d5db;
                    border-radius: 6px;
                    background-color: white;
                    color: #111827;
                }

                .pagination-select:focus {
                    outline: none;
                    ring: 2px solid #3b82f6;
                }

                /* Loading Spinner */
                .pagination-loading {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                }

                .pagination-spinner {
                    animation: pagination-spin 1s linear infinite;
                    height: 16px;
                    width: 16px;
                    color: #3b82f6;
                }

                .pagination-spinner-circle {
                    opacity: 0.25;
                }

                .pagination-spinner-path {
                    opacity: 0.75;
                }

                @keyframes pagination-spin {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }

                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .pagination-button-default {
                        background-color: #1f2937;
                        border-color: #4b5563;
                        color: #d1d5db;
                    }

                    .pagination-button-default:hover:not(:disabled) {
                        background-color: #374151;
                    }

                    .pagination-button-bordered {
                        border-color: #4b5563;
                        color: #d1d5db;
                    }

                    .pagination-button-bordered:hover:not(:disabled) {
                        background-color: #1f2937;
                    }

                    .pagination-button-minimal {
                        color: #d1d5db;
                    }

                    .pagination-button-minimal:hover:not(:disabled) {
                        background-color: #374151;
                    }

                    .pagination-button-active-minimal {
                        background-color: #374151;
                        color: #f9fafb;
                    }

                    .pagination-dots {
                        color: #9ca3af;
                    }

                    .pagination-info {
                        color: #9ca3af;
                    }

                    .pagination-select {
                        background-color: #1f2937;
                        border-color: #4b5563;
                        color: #f9fafb;
                    }
                }
            `}</style>
        </>
    );
};

// Compact pagination for mobile
export const CompactPagination: React.FC<PaginationProps> = (props) => {
    const { currentPage, totalPages, onPageChange, className = '' } = props;

    return (
        <>
            <div className={`compact-pagination ${className}`}>
                <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="compact-pagination-button"
                >
                    Previous
                </button>
                <span className="compact-pagination-info">
                    {currentPage} / {totalPages}
                </span>
                <button
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="compact-pagination-button"
                >
                    Next
                </button>
            </div>
            <style>{`
                .compact-pagination {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                }

                .compact-pagination-button {
                    padding: 4px 12px;
                    font-size: 14px;
                    background-color: #f3f4f6;
                    border-radius: 6px;
                    cursor: pointer;
                }

                .compact-pagination-button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .compact-pagination-button:hover:not(:disabled) {
                    background-color: #e5e7eb;
                }

                .compact-pagination-info {
                    font-size: 14px;
                }

                @media (prefers-color-scheme: dark) {
                    .compact-pagination-button {
                        background-color: #1f2937;
                        color: #d1d5db;
                    }

                    .compact-pagination-button:hover:not(:disabled) {
                        background-color: #374151;
                    }

                    .compact-pagination-info {
                        color: #9ca3af;
                    }
                }
            `}</style>
        </>
    );
};

// Hook for managing pagination state
export const usePagination = (initialConfig?: {
    initialPage?: number;
    initialPageSize?: number;
    totalItems?: number;
}) => {
    const [currentPage, setCurrentPage] = React.useState(initialConfig?.initialPage || 1);
    const [pageSize, setPageSize] = React.useState(initialConfig?.initialPageSize || 10);
    const [totalItems, setTotalItems] = React.useState(initialConfig?.totalItems || 0);

    const totalPages = Math.ceil(totalItems / pageSize);

    const goToPage = (page: number) => {
        const targetPage = Math.max(1, Math.min(page, totalPages));
        setCurrentPage(targetPage);
    };

    const nextPage = () => goToPage(currentPage + 1);
    const prevPage = () => goToPage(currentPage - 1);
    const firstPage = () => goToPage(1);
    const lastPage = () => goToPage(totalPages);

    const changePageSize = (newSize: number) => {
        setPageSize(newSize);
        setCurrentPage(1);
    };

    const updateTotalItems = (newTotal: number) => {
        setTotalItems(newTotal);
    };

    const reset = () => {
        setCurrentPage(1);
        setPageSize(initialConfig?.initialPageSize || 10);
    };

    return {
        currentPage,
        pageSize,
        totalItems,
        totalPages,
        goToPage,
        nextPage,
        prevPage,
        firstPage,
        lastPage,
        changePageSize,
        updateTotalItems,
        reset,
        paginationProps: {
            currentPage,
            totalPages,
            onPageChange: goToPage,
            pageSize,
            onPageSizeChange: changePageSize,
            totalItems,
        },
    };
};

export default Pagination;