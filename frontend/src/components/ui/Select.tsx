// frontend/src/components/ui/Select.tsx
import React, { forwardRef, useState } from 'react';

export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
    icon?: React.ReactNode;
}

export interface SelectProps {
    options: string[] | SelectOption[];
    placeholder?: string;
    label?: string;
    error?: string;
    hint?: string;
    value?: string;
    defaultValue?: string;
    onChange?: (value: string, option?: SelectOption) => void;
    onBlur?: () => void;
    disabled?: boolean;
    required?: boolean;
    fullWidth?: boolean;
    size?: 'sm' | 'md' | 'lg';
    variant?: 'default' | 'filled' | 'outline';
    icon?: React.ReactNode;
    clearable?: boolean;
    searchable?: boolean;
    loading?: boolean;
    className?: string;
    id?: string;
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(({
    options,
    placeholder = 'Select an option',
    label,
    error,
    hint,
    value,
    defaultValue,
    onChange,
    onBlur,
    disabled = false,
    required = false,
    fullWidth = true,
    size = 'md',
    variant = 'default',
    icon,
    clearable = false,
    searchable = false,
    loading = false,
    className = '',
    id,
}, ref) => {
    const [isFocused, setIsFocused] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    const normalizedOptions: SelectOption[] = options.map(opt => {
        if (typeof opt === 'string') {
            return { value: opt, label: opt };
        }
        return opt;
    });

    const filteredOptions = searchable && searchTerm
        ? normalizedOptions.filter(opt =>
            opt.label.toLowerCase().includes(searchTerm.toLowerCase())
        )
        : normalizedOptions;

    const selectedOption = normalizedOptions.find(opt => opt.value === value);
    const displayValue = selectedOption?.label || '';

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'select-sm';
            case 'lg': return 'select-lg';
            default: return 'select-md';
        }
    };

    const getVariantClass = () => {
        switch (variant) {
            case 'filled': return 'select-filled';
            case 'outline': return 'select-outline';
            default: return 'select-default';
        }
    };

    const baseStyles = 'select-base';
    const errorClass = error ? 'select-error' : '';
    const widthClass = fullWidth ? 'select-full-width' : '';
    const iconClass = icon ? 'select-with-icon' : '';
    const clearableClass = clearable ? 'select-with-clear' : '';

    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedValue = e.target.value;
        const selected = normalizedOptions.find(opt => opt.value === selectedValue);
        onChange?.(selectedValue, selected);
    };

    const handleClear = () => {
        onChange?.('', undefined);
    };

    if (searchable) {
        return (
            <>
                <div className={`select-container ${widthClass}`}>
                    {label && (
                        <label htmlFor={selectId} className="select-label">
                            {label}
                            {required && <span className="select-required">*</span>}
                        </label>
                    )}

                    <div className="select-wrapper">
                        <div
                            className={`select-trigger ${getSizeClass()} ${getVariantClass()} ${errorClass} ${widthClass} ${iconClass} ${disabled ? 'select-disabled' : ''}`}
                            onClick={() => !disabled && setIsOpen(!isOpen)}
                        >
                            {icon && (
                                <div className="select-icon-left">
                                    <span className="select-icon">{icon}</span>
                                </div>
                            )}

                            <div className="select-value">
                                {displayValue || <span className="select-placeholder">{placeholder}</span>}
                            </div>

                            <div className="select-icons-right">
                                {clearable && value && !disabled && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleClear();
                                        }}
                                        className="select-clear-button"
                                    >
                                        <svg className="select-clear-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                )}
                                <svg
                                    className={`select-chevron ${isOpen ? 'select-chevron-open' : ''}`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                            </div>
                        </div>

                        {isOpen && !disabled && (
                            <>
                                <div className="select-backdrop" onClick={() => setIsOpen(false)} />
                                <div className="select-dropdown">
                                    <div className="select-search">
                                        <input
                                            type="text"
                                            className="select-search-input"
                                            placeholder="Search..."
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            onClick={(e) => e.stopPropagation()}
                                        />
                                    </div>

                                    <div className="select-options-list">
                                        {filteredOptions.length === 0 ? (
                                            <div className="select-no-options">
                                                No options found
                                            </div>
                                        ) : (
                                            filteredOptions.map((option) => (
                                                <div
                                                    key={option.value}
                                                    className={`select-option ${value === option.value ? 'select-option-selected' : ''} ${option.disabled ? 'select-option-disabled' : ''}`}
                                                    onClick={() => {
                                                        if (!option.disabled) {
                                                            onChange?.(option.value, option);
                                                            setIsOpen(false);
                                                            setSearchTerm('');
                                                        }
                                                    }}
                                                >
                                                    <div className="select-option-content">
                                                        {option.icon && <span className="select-option-icon">{option.icon}</span>}
                                                        <span>{option.label}</span>
                                                        {option.disabled && (
                                                            <span className="select-option-disabled-badge">(disabled)</span>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {error && (
                        <span className="select-error-message">
                            <svg className="select-error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {error}
                        </span>
                    )}

                    {hint && !error && (
                        <span className="select-hint">{hint}</span>
                    )}
                </div>

                <style>{`
                    .select-container {
                        display: flex;
                        flex-direction: column;
                        margin-bottom: 16px;
                    }
                    
                    .select-full-width {
                        width: 100%;
                    }
                    
                    .select-label {
                        display: block;
                        margin-bottom: 6px;
                        font-size: 14px;
                        font-weight: 500;
                        color: #374151;
                    }
                    
                    .select-required {
                        color: #ef4444;
                        margin-left: 4px;
                    }
                    
                    .select-wrapper {
                        position: relative;
                    }
                    
                    .select-trigger {
                        position: relative;
                        display: flex;
                        align-items: center;
                        border-radius: 8px;
                        transition: all 0.2s ease;
                        cursor: pointer;
                    }
                    
                    .select-trigger.select-disabled {
                        opacity: 0.5;
                        cursor: not-allowed;
                    }
                    
                    .select-sm {
                        padding: 6px 8px;
                        font-size: 14px;
                    }
                    
                    .select-md {
                        padding: 8px 12px;
                        font-size: 16px;
                    }
                    
                    .select-lg {
                        padding: 10px 16px;
                        font-size: 18px;
                    }
                    
                    .select-default {
                        border: 1px solid #d1d5db;
                        background-color: white;
                    }
                    
                    .select-default:hover:not(.select-disabled) {
                        border-color: #9ca3af;
                    }
                    
                    .select-filled {
                        border: 1px solid transparent;
                        background-color: #f3f4f6;
                    }
                    
                    .select-filled:hover:not(.select-disabled) {
                        background-color: #e5e7eb;
                    }
                    
                    .select-outline {
                        border: 2px solid #d1d5db;
                        background-color: transparent;
                    }
                    
                    .select-error {
                        border-color: #ef4444;
                    }
                    
                    .select-with-icon {
                        padding-left: 40px;
                    }
                    
                    .select-icon-left {
                        position: absolute;
                        inset-y: 0;
                        left: 0;
                        padding-left: 12px;
                        display: flex;
                        align-items: center;
                        pointer-events: none;
                    }
                    
                    .select-icon {
                        color: #9ca3af;
                    }
                    
                    .select-value {
                        flex: 1;
                        white-space: nowrap;
                        overflow: hidden;
                        text-overflow: ellipsis;
                    }
                    
                    .select-placeholder {
                        color: #9ca3af;
                    }
                    
                    .select-icons-right {
                        position: absolute;
                        inset-y: 0;
                        right: 0;
                        padding-right: 12px;
                        display: flex;
                        align-items: center;
                        gap: 4px;
                    }
                    
                    .select-clear-button {
                        color: #9ca3af;
                        transition: color 0.2s ease;
                        background: none;
                        border: none;
                        cursor: pointer;
                        padding: 0;
                        display: flex;
                        align-items: center;
                    }
                    
                    .select-clear-button:hover {
                        color: #6b7280;
                    }
                    
                    .select-clear-icon {
                        height: 16px;
                        width: 16px;
                    }
                    
                    .select-chevron {
                        height: 16px;
                        width: 16px;
                        color: #9ca3af;
                        transition: transform 0.2s ease;
                    }
                    
                    .select-chevron-open {
                        transform: rotate(180deg);
                    }
                    
                    .select-backdrop {
                        position: fixed;
                        inset: 0;
                        z-index: 10;
                    }
                    
                    .select-dropdown {
                        position: absolute;
                        z-index: 20;
                        width: 100%;
                        margin-top: 4px;
                        background-color: white;
                        border: 1px solid #d1d5db;
                        border-radius: 8px;
                        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
                        overflow: hidden;
                    }
                    
                    .select-search {
                        padding: 8px;
                        border-bottom: 1px solid #e5e7eb;
                    }
                    
                    .select-search-input {
                        width: 100%;
                        padding: 6px 12px;
                        font-size: 14px;
                        border: 1px solid #d1d5db;
                        border-radius: 6px;
                        outline: none;
                    }
                    
                    .select-search-input:focus {
                        ring: 2px solid #3b82f6;
                    }
                    
                    .select-options-list {
                        max-height: 240px;
                        overflow-y: auto;
                    }
                    
                    .select-no-options {
                        padding: 8px 16px;
                        font-size: 14px;
                        color: #6b7280;
                        text-align: center;
                    }
                    
                    .select-option {
                        padding: 8px 16px;
                        cursor: pointer;
                        transition: background-color 0.2s ease;
                    }
                    
                    .select-option:hover:not(.select-option-disabled) {
                        background-color: #eff6ff;
                    }
                    
                    .select-option-selected {
                        background-color: #dbeafe;
                    }
                    
                    .select-option-disabled {
                        opacity: 0.5;
                        cursor: not-allowed;
                    }
                    
                    .select-option-content {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                    }
                    
                    .select-option-icon {
                        display: inline-flex;
                    }
                    
                    .select-option-disabled-badge {
                        font-size: 12px;
                        color: #9ca3af;
                    }
                    
                    .select-error-message {
                        display: flex;
                        align-items: center;
                        gap: 4px;
                        color: #ef4444;
                        font-size: 14px;
                        margin-top: 4px;
                    }
                    
                    .select-error-icon {
                        height: 16px;
                        width: 16px;
                    }
                    
                    .select-hint {
                        color: #6b7280;
                        font-size: 14px;
                        margin-top: 4px;
                    }
                    
                    /* Dark Mode */
                    @media (prefers-color-scheme: dark) {
                        .select-label {
                            color: #d1d5db;
                        }
                        
                        .select-default {
                            border-color: #4b5563;
                            background-color: #1f2937;
                            color: white;
                        }
                        
                        .select-filled {
                            background-color: #374151;
                            color: white;
                        }
                        
                        .select-filled:hover:not(.select-disabled) {
                            background-color: #4b5563;
                        }
                        
                        .select-outline {
                            border-color: #4b5563;
                            color: white;
                        }
                        
                        .select-placeholder {
                            color: #6b7280;
                        }
                        
                        .select-dropdown {
                            background-color: #1f2937;
                            border-color: #4b5563;
                        }
                        
                        .select-search {
                            border-bottom-color: #374151;
                        }
                        
                        .select-search-input {
                            background-color: #374151;
                            border-color: #4b5563;
                            color: white;
                        }
                        
                        .select-no-options {
                            color: #9ca3af;
                        }
                        
                        .select-option:hover:not(.select-option-disabled) {
                            background-color: #1e3a8a;
                        }
                        
                        .select-option-selected {
                            background-color: #1e40af;
                        }
                        
                        .select-hint {
                            color: #9ca3af;
                        }
                    }
                `}</style>
            </>
        );
    }

    return (
        <>
            <div className={`select-container ${widthClass}`}>
                {label && (
                    <label htmlFor={selectId} className="select-label">
                        {label}
                        {required && <span className="select-required">*</span>}
                    </label>
                )}

                <div className="select-wrapper">
                    {icon && (
                        <div className="select-icon-left">
                            <span className="select-icon">{icon}</span>
                        </div>
                    )}

                    <select
                        ref={ref}
                        id={selectId}
                        value={value || defaultValue || ''}
                        onChange={handleChange}
                        onBlur={onBlur}
                        disabled={disabled || loading}
                        required={required}
                        className={`select-native ${getSizeClass()} ${getVariantClass()} ${errorClass} ${widthClass} ${iconClass} ${clearableClass}`}
                        aria-invalid={!!error}
                        aria-describedby={error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined}
                    >
                        <option value="">{placeholder}</option>
                        {normalizedOptions.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                                disabled={option.disabled}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <div className="select-native-icons">
                        {loading ? (
                            <svg className="select-spinner" fill="none" viewBox="0 0 24 24">
                                <circle className="select-spinner-circle" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="select-spinner-path" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                        ) : (
                            <svg className="select-chevron" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        )}
                    </div>
                </div>

                {error && (
                    <span id={`${selectId}-error`} className="select-error-message">
                        <svg className="select-error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </span>
                )}

                {hint && !error && (
                    <span id={`${selectId}-hint`} className="select-hint">
                        {hint}
                    </span>
                )}
            </div>

            <style>{`
                .select-native {
                    border-radius: 8px;
                    transition: all 0.2s ease;
                    outline: none;
                    appearance: none;
                }
                
                .select-native:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                .select-with-clear {
                    padding-right: 40px;
                }
                
                .select-native-icons {
                    position: absolute;
                    inset-y: 0;
                    right: 0;
                    padding-right: 12px;
                    display: flex;
                    align-items: center;
                    pointer-events: none;
                }
                
                .select-spinner {
                    animation: select-spin 1s linear infinite;
                    height: 16px;
                    width: 16px;
                    color: #9ca3af;
                }
                
                .select-spinner-circle {
                    opacity: 0.25;
                }
                
                .select-spinner-path {
                    opacity: 0.75;
                }
                
                @keyframes select-spin {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }
                
                @media (prefers-color-scheme: dark) {
                    .select-native {
                        background-color: #1f2937;
                        color: white;
                    }
                    
                    .select-native option {
                        background-color: #1f2937;
                        color: white;
                    }
                }
            `}</style>
        </>
    );
});

Select.displayName = 'Select';

export default Select;