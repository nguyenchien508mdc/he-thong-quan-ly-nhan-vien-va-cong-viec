// components/common/CrudTableView.tsx
import React from 'react';
import {
    PlusIcon,
    PencilIcon,
    TrashIcon,
    EyeIcon,
    XMarkIcon,
    CheckIcon,
    MagnifyingGlassIcon,
    ChevronLeftIcon,
    ChevronRightIcon
} from '@heroicons/react/24/outline';
import ToastNotification from '@/components/common/ToastNotification';
import type { ColumnConfig } from './CrudTable';
import { getApiKey, formatMultiSelect, getVisiblePages } from '@/utils/crudHelpers';

interface CrudTableViewProps {
    // Data
    title: string;
    columns: ColumnConfig[];
    data: any[];
    loading: boolean;
    searchTerm: string;
    total: number;
    currentPage: number;
    itemsPerPage: number;
    totalPages: number;

    // Modal
    showModal: boolean;
    modalMode: 'create' | 'edit' | 'view';
    formData: Record<string, any>;

    // Options
    dynamicOptions: Record<string, any[]>;

    // Toast
    toastVisible: boolean;
    toastMessage: string;
    toastType: 'success' | 'error' | 'info';

    // Handlers
    onNavigateBack: () => void;
    onSearchChange: (value: string) => void;
    onCreate: () => void;
    onEdit: (item: any) => void;
    onView: (item: any) => void;
    onDelete: (item: any) => void;
    onModalClose: () => void;
    onSubmit: (e: React.FormEvent) => void;
    onInputChange: (field: string, value: any) => void;
    onPageChange: (page: number) => void;
    onToastClose: () => void;

    // Render functions
    renderFormField: (column: ColumnConfig) => React.ReactNode;
    getOptionsForField: (column: ColumnConfig) => any[];
    isDirty?: boolean;
}

export const CrudTableView: React.FC<CrudTableViewProps> = ({
    title,
    columns,
    data,
    loading,
    searchTerm,
    total,
    currentPage,
    totalPages,
    showModal,
    modalMode,
    formData,
    dynamicOptions,
    toastVisible,
    toastMessage,
    toastType,
    onNavigateBack,
    onSearchChange,
    onCreate,
    onEdit,
    onView,
    onDelete,
    onModalClose,
    onSubmit,
    onInputChange,
    onPageChange,
    onToastClose,
    renderFormField,
    getOptionsForField,
    isDirty = true
}) => {
    const paginatedData = data;

    return (
        <>
            <div className="crud-wrapper">
                <div className="crud-header">
                    <button onClick={onNavigateBack} className="btn-back">
                        ← Quay lại
                    </button>

                    <h1 className="crud-title">{title}</h1>

                    <div className="crud-actions">
                        <div className="search-box">
                            <MagnifyingGlassIcon className="search-icon" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm..."
                                value={searchTerm}
                                onChange={(e) => onSearchChange(e.target.value)}
                            />
                        </div>

                        <button className="btn-primary" onClick={onCreate}>
                            <PlusIcon className="btn-icon" />
                            Thêm mới
                        </button>
                    </div>
                </div>

                <div className="crud-table">
                    <table>
                        <thead>
                            <tr>
                                {columns.filter(col => !col.hiddenInTable).map(col => (
                                    <th key={getApiKey(col)} style={{ width: col.width }}>{col.header}</th>
                                ))}
                                <th style={{ width: '120px' }}>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={columns.filter(col => !col.hiddenInTable).length + 1} style={{ textAlign: 'center', padding: '3rem' }}>
                                        Đang tải...
                                    </td>
                                </tr>
                            ) : paginatedData.length === 0 ? (
                                <tr>
                                    <td colSpan={columns.filter(col => !col.hiddenInTable).length + 1} style={{ textAlign: 'center', padding: '3rem' }}>
                                        Không có dữ liệu
                                    </td>
                                </tr>
                            ) : (
                                paginatedData.map((item, index) => (
                                    <tr key={item.id || index}>
                                        {columns.filter(col => !col.hiddenInTable).map(col => (
                                            <td key={getApiKey(col)}>
                                                {(() => {
                                                    const apiKey = getApiKey(col);
                                                    const value = item[apiKey];
                                                    if (value == null || value === '') return '—';
                                                    let displayValue = value;

                                                    if (
                                                        typeof value === 'string' &&
                                                        (value.startsWith('[') || value.startsWith('{'))
                                                    ) {
                                                        try {
                                                            displayValue = JSON.parse(value);
                                                        } catch {
                                                            displayValue = value;
                                                        }
                                                    }

                                                    if (col.type === 'file') {
                                                        if (!value) return '—';

                                                        if (typeof value === 'string' && value.startsWith('[')) {
                                                            try {
                                                                const files = JSON.parse(value);
                                                                return (
                                                                    <div className="file-list">
                                                                        {files.map((f: any, idx: number) => (
                                                                            <a
                                                                                key={idx}
                                                                                href={f.url || f}
                                                                                target="_blank"
                                                                                rel="noreferrer"
                                                                            >
                                                                                📎 File {idx + 1}
                                                                            </a>
                                                                        ))}
                                                                    </div>
                                                                );
                                                            } catch {
                                                                return (
                                                                    <a href={value} target="_blank" rel="noreferrer">
                                                                        📎 Open file
                                                                    </a>
                                                                );
                                                            }
                                                        }

                                                        return (
                                                            <a href={value} target="_blank" rel="noreferrer">
                                                                📎 Open file
                                                            </a>
                                                        );
                                                    }

                                                    if (col.type === 'date' && value) {
                                                        return new Date(value).toLocaleDateString('vi-VN');
                                                    }

                                                    if (col.type === 'datetime' && value) {
                                                        return new Date(value).toLocaleString('vi-VN');
                                                    }

                                                    if (col.type === 'select') {
                                                        const options = getOptionsForField(col);
                                                        const found = options.find(o => String(o.value) === String(value));
                                                        return found?.label || value;
                                                    }

                                                    if (col.type === 'multi-select') {
                                                        const options = getOptionsForField(col);
                                                        return (
                                                            <span className="multi-select-cell">
                                                                {formatMultiSelect(value, options) || '—'}
                                                            </span>
                                                        );
                                                    }

                                                    return String(displayValue);
                                                })()}
                                            </td>
                                        ))}
                                        <td>
                                            <button className="btn-view" onClick={() => onView(item)}>
                                                <EyeIcon style={{ width: '16px', height: '16px' }} />
                                            </button>
                                            <button className="btn-edit" onClick={() => onEdit(item)}>
                                                <PencilIcon style={{ width: '16px', height: '16px' }} />
                                            </button>
                                            <button className="btn-delete" onClick={() => onDelete(item)}>
                                                <TrashIcon style={{ width: '16px', height: '16px' }} />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="pagination">
                        <button
                            className="page-btn"
                            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                            disabled={currentPage === 1}
                        >
                            <ChevronLeftIcon style={{ width: '16px', height: '16px' }} />
                        </button>

                        {getVisiblePages(currentPage, totalPages).map((page, index) =>
                            page === '...' ? (
                                <span key={index} className="page-dots">...</span>
                            ) : (
                                <button
                                    key={page}
                                    className={`page-btn ${currentPage === page ? 'active' : ''}`}
                                    onClick={() => onPageChange(Number(page))}
                                >
                                    {page}
                                </button>
                            )
                        )}

                        <button
                            className="page-btn"
                            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage === totalPages}
                        >
                            <ChevronRightIcon style={{ width: '16px', height: '16px' }} />
                        </button>
                    </div>
                )}
            </div>

            {showModal && (
                <div className="modal-overlay" onClick={onModalClose}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2 className="modal-title">
                                {modalMode === 'create' && 'Thêm mới'}
                                {modalMode === 'edit' && 'Chỉnh sửa'}
                                {modalMode === 'view' && 'Xem chi tiết'}
                            </h2>
                            <button className="close-btn" onClick={onModalClose}>
                                <XMarkIcon style={{ width: '24px', height: '24px' }} />
                            </button>
                        </div>
                        <form onSubmit={onSubmit}>
                            <div className="modal-body">
                                <div className="form-grid">
                                    {columns.filter(col => !col.hiddenInForm && (modalMode !== 'view' ? !col.readonly : true)).map(col => (
                                        <div key={col.field} className="form-group">
                                            <label>
                                                {col.header}
                                                {col.required && modalMode !== 'view' && <span style={{ color: '#ef4444' }}> *</span>}
                                            </label>
                                            {renderFormField(col)}
                                        </div>
                                    ))}
                                </div>
                            </div>
                            {modalMode !== 'view' && (
                                <div className="modal-footer">
                                    <button type="button" className="btn-cancel" onClick={onModalClose}>
                                        Hủy
                                    </button>
                                    <button type="submit" className="btn-save" disabled={modalMode === 'edit' && !isDirty}>
                                        <CheckIcon style={{ width: '16px', height: '16px', display: 'inline', marginRight: '0.5rem' }} />
                                        Lưu lại
                                    </button>
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            )}

            {toastVisible && (
                <ToastNotification
                    message={toastMessage}
                    type={toastType}
                    onClose={onToastClose}
                    duration={3000}
                />
            )}
        </>
    );
};