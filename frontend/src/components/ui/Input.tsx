// frontend/src/components/ui/Input.tsx
import React, { forwardRef, useState } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    hint?: string;
    icon?: React.ReactNode;
    iconPosition?: 'left' | 'right';
    fullWidth?: boolean;
    inputSize?: 'sm' | 'md' | 'lg';
    variant?: 'default' | 'filled' | 'outline';
    clearable?: boolean;
    onClear?: () => void;
    characterCount?: boolean;
    maxLength?: number;
    loading?: boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(({
    label,
    error,
    hint,
    icon,
    iconPosition = 'left',
    fullWidth = true,
    inputSize = 'md',
    variant = 'default',
    clearable = false,
    onClear,
    characterCount = false,
    maxLength,
    loading = false,
    disabled = false,
    className = '',
    id,
    value,
    onChange,
    ...props
}, ref) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = props.type === 'password';
    const inputValue = value as string || '';
    const characterCountValue = inputValue.length;

    const getSizeClass = () => {
        switch (inputSize) {
            case 'sm': return 'input-sm';
            case 'lg': return 'input-lg';
            default: return 'input-md';
        }
    };

    const getVariantClass = () => {
        switch (variant) {
            case 'filled': return 'input-filled';
            case 'outline': return 'input-outline';
            default: return 'input-default';
        }
    };

    const baseStyles = 'input-base';
    const errorClass = error ? 'input-error' : '';
    const widthClass = fullWidth ? 'input-full-width' : '';
    const disabledClass = disabled ? 'input-disabled' : '';

    const getIconPaddingClass = () => {
        const hasLeftIcon = icon && iconPosition === 'left';
        const hasRightElement = (icon && iconPosition === 'right') || clearable || isPassword || loading;

        let classes = '';
        if (hasLeftIcon) classes += ' input-with-left-icon';
        if (hasRightElement) classes += ' input-with-right-icon';
        return classes;
    };

    const handleClear = () => {
        if (onClear) {
            onClear();
        } else if (onChange) {
            const event = {
                target: { value: '' }
            } as React.ChangeEvent<HTMLInputElement>;
            onChange(event);
        }
    };

    const togglePasswordVisibility = () => {
        setShowPassword(!showPassword);
    };

    const inputType = isPassword ? (showPassword ? 'text' : 'password') : props.type;

    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
        <>
            <div className={`input-container ${widthClass}`}>
                {label && (
                    <label htmlFor={inputId} className="input-label">
                        {label}
                        {props.required && <span className="input-required">*</span>}
                    </label>
                )}

                <div className="input-wrapper">
                    {icon && iconPosition === 'left' && (
                        <div className="input-icon-left">
                            <span className="input-icon">{icon}</span>
                        </div>
                    )}

                    <input
                        ref={ref}
                        id={inputId}
                        type={inputType}
                        value={value}
                        onChange={onChange}
                        disabled={disabled || loading}
                        maxLength={maxLength}
                        className={`${baseStyles} ${getSizeClass()} ${getVariantClass()} ${errorClass} ${widthClass} ${disabledClass} ${getIconPaddingClass()} ${className}`}
                        aria-invalid={!!error}
                        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
                        {...props}
                    />

                    <div className="input-icons-right">
                        {loading && (
                            <svg
                                className="input-spinner"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                            >
                                <circle
                                    className="input-spinner-circle"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                />
                                <path
                                    className="input-spinner-path"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                            </svg>
                        )}

                        {isPassword && !loading && (
                            <button
                                type="button"
                                onClick={togglePasswordVisibility}
                                className="input-password-toggle"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? (
                                    <svg className="input-icon-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                    </svg>
                                ) : (
                                    <svg className="input-icon-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                    </svg>
                                )}
                            </button>
                        )}

                        {clearable && inputValue && !loading && !isPassword && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className="input-clear-button"
                                aria-label="Clear input"
                            >
                                <svg className="input-clear-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}

                        {icon && iconPosition === 'right' && !loading && !isPassword && (
                            <span className="input-icon-right">{icon}</span>
                        )}
                    </div>
                </div>

                {characterCount && maxLength && (
                    <div className="input-character-count">
                        <span className={`input-character-count-text ${characterCountValue > maxLength ? 'input-character-count-exceed' : ''}`}>
                            {characterCountValue}/{maxLength}
                        </span>
                    </div>
                )}

                {error && (
                    <span id={`${inputId}-error`} className="input-error-message">
                        <svg className="input-error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </span>
                )}

                {hint && !error && (
                    <span id={`${inputId}-hint`} className="input-hint">
                        {hint}
                    </span>
                )}
            </div>

            <style>{`
                .input-container {
                    display: flex;
                    flex-direction: column;
                    margin-bottom: 16px;
                }
                
                .input-full-width {
                    width: 100%;
                }
                
                .input-label {
                    display: block;
                    margin-bottom: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    color: #374151;
                }
                
                .input-required {
                    color: #ef4444;
                    margin-left: 4px;
                }
                
                .input-wrapper {
                    position: relative;
                    width: 100%;
                }
                
                /* Base Input Styles */
                .input-base {
                    border-radius: 8px;
                    transition: all 0.2s ease;
                    outline: none;
                }
                
                .input-base:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                /* Size Variants */
                .input-sm {
                    padding: 6px 8px;
                    font-size: 14px;
                }
                
                .input-md {
                    padding: 8px 12px;
                    font-size: 16px;
                }
                
                .input-lg {
                    padding: 10px 16px;
                    font-size: 18px;
                }
                
                /* Variant Styles */
                .input-default {
                    border: 1px solid #d1d5db;
                    background-color: white;
                }
                
                .input-default:focus {
                    border-color: #3b82f6;
                    ring: 2px solid #3b82f6;
                }
                
                .input-filled {
                    border: 1px solid transparent;
                    background-color: #f3f4f6;
                }
                
                .input-filled:focus {
                    background-color: white;
                    border-color: #3b82f6;
                }
                
                .input-outline {
                    border: 2px solid #d1d5db;
                    background-color: transparent;
                }
                
                .input-outline:focus {
                    border-color: #3b82f6;
                }
                
                /* Error State */
                .input-error {
                    border-color: #ef4444;
                }
                
                .input-error:focus {
                    border-color: #ef4444;
                    ring-color: #ef4444;
                }
                
                /* Icon Padding */
                .input-with-left-icon {
                    padding-left: 40px;
                }
                
                .input-with-right-icon {
                    padding-right: 40px;
                }
                
                /* Left Icon */
                .input-icon-left {
                    position: absolute;
                    inset-y: 0;
                    left: 0;
                    padding-left: 12px;
                    display: flex;
                    align-items: center;
                    pointer-events: none;
                }
                
                .input-icon {
                    color: #9ca3af;
                    font-size: 18px;
                }
                
                /* Right Icons Container */
                .input-icons-right {
                    position: absolute;
                    inset-y: 0;
                    right: 0;
                    padding-right: 12px;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }
                
                /* Loading Spinner */
                .input-spinner {
                    animation: input-spin 1s linear infinite;
                    height: 16px;
                    width: 16px;
                    color: #9ca3af;
                }
                
                .input-spinner-circle {
                    opacity: 0.25;
                }
                
                .input-spinner-path {
                    opacity: 0.75;
                }
                
                @keyframes input-spin {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }
                
                /* Password Toggle */
                .input-password-toggle {
                    color: #9ca3af;
                    transition: color 0.2s ease;
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 0;
                    display: flex;
                    align-items: center;
                }
                
                .input-password-toggle:hover {
                    color: #4b5563;
                }
                
                /* Clear Button */
                .input-clear-button {
                    color: #9ca3af;
                    transition: color 0.2s ease;
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 0;
                    display: flex;
                    align-items: center;
                }
                
                .input-clear-button:hover {
                    color: #4b5563;
                }
                
                .input-clear-icon,
                .input-icon-svg {
                    height: 16px;
                    width: 16px;
                }
                
                .input-icon-right {
                    color: #9ca3af;
                    display: flex;
                    align-items: center;
                }
                
                /* Character Count */
                .input-character-count {
                    display: flex;
                    justify-content: flex-end;
                    margin-top: 4px;
                }
                
                .input-character-count-text {
                    font-size: 12px;
                    color: #6b7280;
                }
                
                .input-character-count-exceed {
                    color: #ef4444;
                }
                
                /* Error Message */
                .input-error-message {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    color: #ef4444;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                .input-error-icon {
                    height: 16px;
                    width: 16px;
                }
                
                /* Hint Message */
                .input-hint {
                    color: #6b7280;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .input-label {
                        color: #d1d5db;
                    }
                    
                    .input-default {
                        border-color: #4b5563;
                        background-color: #1f2937;
                        color: white;
                    }
                    
                    .input-default:focus {
                        border-color: #60a5fa;
                    }
                    
                    .input-filled {
                        background-color: #374151;
                        color: white;
                    }
                    
                    .input-filled:focus {
                        background-color: #1f2937;
                        border-color: #60a5fa;
                    }
                    
                    .input-outline {
                        border-color: #4b5563;
                        color: white;
                    }
                    
                    .input-outline:focus {
                        border-color: #60a5fa;
                    }
                    
                    .input-icon {
                        color: #6b7280;
                    }
                    
                    .input-password-toggle {
                        color: #6b7280;
                    }
                    
                    .input-password-toggle:hover {
                        color: #9ca3af;
                    }
                    
                    .input-clear-button {
                        color: #6b7280;
                    }
                    
                    .input-clear-button:hover {
                        color: #9ca3af;
                    }
                    
                    .input-icon-right {
                        color: #6b7280;
                    }
                    
                    .input-character-count-text {
                        color: #9ca3af;
                    }
                    
                    .input-hint {
                        color: #9ca3af;
                    }
                }
            `}</style>
        </>
    );
});

Input.displayName = 'Input';

export default Input;