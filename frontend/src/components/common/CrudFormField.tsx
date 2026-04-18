// components/common/CrudFormField.tsx
import React from 'react';
import type { ColumnConfig } from './CrudTable';

interface CrudFormFieldProps {
    column: ColumnConfig;
    value: any;
    modalMode: 'create' | 'edit' | 'view';
    dynamicOptions: Record<string, any[]>;
    onInputChange: (field: string, value: any) => void;
}

export const CrudFormField: React.FC<CrudFormFieldProps> = ({
    column,
    value,
    modalMode,
    dynamicOptions,
    onInputChange
}) => {
    if (column.readonly && modalMode !== 'view') return null;
    if (column.hiddenInForm) return null;

    const isDisabled = modalMode === 'view';
    const fieldValue = value ?? '';

    const getOptionsForField = () => {
        if (Array.isArray(column.options)) {
            return column.options;
        }
        return dynamicOptions[column.field] || [];
    };

    const renderFileField = () => (
        <div>
            {typeof fieldValue === 'string' && fieldValue && (
                <div style={{ marginBottom: 8 }}>
                    <a href={fieldValue} target="_blank" rel="noreferrer">
                        Xem file hiện tại
                    </a>
                </div>
            )}
            <input
                type="file"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    onInputChange(column.field, file);
                }}
                disabled={isDisabled}
                className="crud-input"
            />
        </div>
    );

    const renderTextareaField = () => (
        <textarea
            value={fieldValue}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            rows={4}
            className="crud-textarea"
            required={column.required}
        />
    );

    const renderSelectField = () => {
        const options = getOptionsForField();
        return (
            <select
                value={fieldValue}
                onChange={(e) => onInputChange(column.field, e.target.value)}
                disabled={isDisabled}
                className="crud-select"
                required={column.required}
            >
                <option value="">Chọn...</option>
                {options.map(opt => (
                    <option key={opt.value} value={String(opt.value)}>
                        {opt.label}
                    </option>
                ))}
            </select>
        );
    };

    const renderMultiSelectField = () => {
        const options = getOptionsForField();
        let selected: string[] = [];

        if (Array.isArray(fieldValue)) {
            selected = fieldValue.map(v => (typeof v === 'object' ? v.value : v));
        } else if (typeof fieldValue === 'string') {
            try {
                const parsed = JSON.parse(fieldValue || '[]');
                selected = Array.isArray(parsed) ? parsed : [];
            } catch {
                selected = [];
            }
        }

        return (
            <select
                multiple
                value={selected.map(String)}
                onChange={(e) => {
                    const selectedValues = Array.from(e.target.selectedOptions).map(
                        opt => opt.value
                    );
                    onInputChange(column.field, selectedValues);
                }}
                disabled={isDisabled}
                className="crud-select"
                required={column.required}
                size={Math.min(5, options.length)}
            >
                {options.map(opt => (
                    <option key={opt.value} value={String(opt.value)}>
                        {opt.label}
                    </option>
                ))}
            </select>
        );
    };

    const renderDateField = () => (
        <input
            type="date"
            value={fieldValue}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            className="crud-input"
            required={column.required}
        />
    );

    const renderDateTimeField = () => (
        <input
            type="datetime-local"
            value={fieldValue}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            className="crud-input"
            required={column.required}
        />
    );

    const renderNumberField = () => (
        <input
            type="number"
            value={fieldValue}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            className="crud-input"
            required={column.required}
        />
    );

    const renderEmailField = () => (
        <input
            type="email"
            value={fieldValue}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            className="crud-input"
            required={column.required}
        />
    );

    const renderTelField = () => (
        <input
            type="tel"
            value={fieldValue}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            className="crud-input"
            required={column.required}
        />
    );

    const renderPasswordField = () => (
        <input
            type="password"
            value={fieldValue}
            placeholder={modalMode === 'edit' ? 'Để trống nếu không đổi mật khẩu' : ''}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            className="crud-input"
            required={modalMode === 'create' && column.required}
        />
    );

    const renderTextField = () => (
        <input
            type="text"
            value={fieldValue}
            onChange={(e) => onInputChange(column.field, e.target.value)}
            disabled={isDisabled}
            className="crud-input"
            required={column.required}
        />
    );

    switch (column.type) {
        case 'file':
            return renderFileField();
        case 'textarea':
            return renderTextareaField();
        case 'select':
            return renderSelectField();
        case 'multi-select':
            return renderMultiSelectField();
        case 'date':
            return renderDateField();
        case 'datetime':
            return renderDateTimeField();
        case 'number':
            return renderNumberField();
        case 'email':
            return renderEmailField();
        case 'tel':
            return renderTelField();
        case 'password':
            return renderPasswordField();
        default:
            return renderTextField();
    }
};

// Helper function để render form field trong modal
export const renderFormField = (
    column: ColumnConfig,
    formData: Record<string, any>,
    modalMode: 'create' | 'edit' | 'view',
    dynamicOptions: Record<string, any[]>,
    onInputChange: (field: string, value: any) => void
) => {
    return (
        <CrudFormField
            key={column.field}
            column={column}
            value={formData[column.field]}
            modalMode={modalMode}
            dynamicOptions={dynamicOptions}
            onInputChange={onInputChange}
        />
    );
};