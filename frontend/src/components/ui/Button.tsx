import React, { forwardRef } from 'react';

export interface ButtonProps {
    variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'outline' | 'ghost';
    size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
    children: React.ReactNode;
    onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
    disabled?: boolean;
    loading?: boolean;
    fullWidth?: boolean;
    type?: 'button' | 'submit' | 'reset';
    icon?: React.ReactNode;
    iconPosition?: 'left' | 'right';
    className?: string;
    ariaLabel?: string;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
    variant = 'primary',
    size = 'md',
    children,
    onClick,
    disabled = false,
    loading = false,
    fullWidth = false,
    type = 'button',
    icon,
    iconPosition = 'left',
    className = '',
    ariaLabel,
}, ref) => {
    const getVariantClass = () => {
        switch (variant) {
            case 'primary': return 'btn-primary';
            case 'secondary': return 'btn-secondary';
            case 'success': return 'btn-success';
            case 'danger': return 'btn-danger';
            case 'warning': return 'btn-warning';
            case 'info': return 'btn-info';
            case 'outline': return 'btn-outline';
            case 'ghost': return 'btn-ghost';
            default: return 'btn-primary';
        }
    };

    const getSizeClass = () => {
        switch (size) {
            case 'xs': return 'btn-xs';
            case 'sm': return 'btn-sm';
            case 'lg': return 'btn-lg';
            case 'xl': return 'btn-xl';
            default: return 'btn-md';
        }
    };

    const widthClass = fullWidth ? 'btn-full-width' : '';
    const loadingClass = loading ? 'btn-loading' : '';

    return (
        <>
            <button
                ref={ref}
                type={type}
                onClick={onClick}
                disabled={disabled || loading}
                aria-label={ariaLabel || (typeof children === 'string' ? children : 'button')}
                aria-busy={loading}
                className={`btn ${getVariantClass()} ${getSizeClass()} ${widthClass} ${loadingClass} ${className}`}
            >
                {loading && (
                    <svg
                        className="btn-spinner"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                    >
                        <circle className="btn-spinner-circle" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="btn-spinner-path" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                )}
                {!loading && icon && iconPosition === 'left' && <span className="btn-icon-left">{icon}</span>}
                <span>{children}</span>
                {!loading && icon && iconPosition === 'right' && <span className="btn-icon-right">{icon}</span>}
            </button>

            <style>{`
                /* Base Button Styles */
                .btn {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 600;
                    border-radius: 8px;
                    transition: all 0.2s ease;
                    cursor: pointer;
                    border: none;
                }
                
                .btn:focus {
                    outline: none;
                }
                
                .btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                /* Size Variants */
                .btn-xs {
                    padding: 4px 8px;
                    font-size: 12px;
                    gap: 4px;
                }
                
                .btn-sm {
                    padding: 6px 12px;
                    font-size: 14px;
                    gap: 6px;
                }
                
                .btn-md {
                    padding: 8px 16px;
                    font-size: 16px;
                    gap: 8px;
                }
                
                .btn-lg {
                    padding: 10px 20px;
                    font-size: 18px;
                    gap: 8px;
                }
                
                .btn-xl {
                    padding: 12px 24px;
                    font-size: 20px;
                    gap: 12px;
                }
                
                /* Width Variant */
                .btn-full-width {
                    width: 100%;
                }
                
                /* Loading State */
                .btn-loading {
                    cursor: wait;
                }
                
                .btn-spinner {
                    animation: btn-spin 1s linear infinite;
                    height: 16px;
                    width: 16px;
                }
                
                .btn-spinner-circle {
                    opacity: 0.25;
                }
                
                .btn-spinner-path {
                    opacity: 0.75;
                }
                
                @keyframes btn-spin {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }
                
                /* Icon Styles */
                .btn-icon-left,
                .btn-icon-right {
                    display: inline-flex;
                }
                
                /* Color Variants */
                .btn-primary {
                    background-color: #2563eb;
                    color: white;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                .btn-primary:hover:not(:disabled) {
                    background-color: #1d4ed8;
                    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
                }
                
                .btn-primary:focus {
                    ring: 2px solid #3b82f6;
                    ring-offset: 2px;
                }
                
                .btn-secondary {
                    background-color: #4b5563;
                    color: white;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                .btn-secondary:hover:not(:disabled) {
                    background-color: #374151;
                    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
                }
                
                .btn-secondary:focus {
                    ring: 2px solid #6b7280;
                    ring-offset: 2px;
                }
                
                .btn-success {
                    background-color: #059669;
                    color: white;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                .btn-success:hover:not(:disabled) {
                    background-color: #047857;
                    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
                }
                
                .btn-success:focus {
                    ring: 2px solid #10b981;
                    ring-offset: 2px;
                }
                
                .btn-danger {
                    background-color: #dc2626;
                    color: white;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                .btn-danger:hover:not(:disabled) {
                    background-color: #b91c1c;
                    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
                }
                
                .btn-danger:focus {
                    ring: 2px solid #ef4444;
                    ring-offset: 2px;
                }
                
                .btn-warning {
                    background-color: #d97706;
                    color: white;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                .btn-warning:hover:not(:disabled) {
                    background-color: #b45309;
                    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
                }
                
                .btn-warning:focus {
                    ring: 2px solid #f59e0b;
                    ring-offset: 2px;
                }
                
                .btn-info {
                    background-color: #0891b2;
                    color: white;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                .btn-info:hover:not(:disabled) {
                    background-color: #0e7490;
                    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
                }
                
                .btn-info:focus {
                    ring: 2px solid #06b6d4;
                    ring-offset: 2px;
                }
                
                .btn-outline {
                    background-color: transparent;
                    color: #374151;
                    border: 2px solid #d1d5db;
                }
                
                .btn-outline:hover:not(:disabled) {
                    background-color: #f9fafb;
                    border-color: #9ca3af;
                }
                
                .btn-outline:focus {
                    ring: 2px solid #9ca3af;
                    ring-offset: 2px;
                }
                
                .btn-ghost {
                    background-color: transparent;
                    color: #374151;
                }
                
                .btn-ghost:hover:not(:disabled) {
                    background-color: #f3f4f6;
                    color: #111827;
                }
                
                .btn-ghost:focus {
                    ring: 2px solid #9ca3af;
                    ring-offset: 2px;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .btn-primary {
                        background-color: #1d4ed8;
                    }
                    
                    .btn-primary:hover:not(:disabled) {
                        background-color: #1e40af;
                    }
                    
                    .btn-secondary {
                        background-color: #374151;
                    }
                    
                    .btn-secondary:hover:not(:disabled) {
                        background-color: #1f2937;
                    }
                    
                    .btn-outline {
                        color: #d1d5db;
                        border-color: #4b5563;
                    }
                    
                    .btn-outline:hover:not(:disabled) {
                        background-color: #1f2937;
                        border-color: #6b7280;
                    }
                    
                    .btn-ghost {
                        color: #d1d5db;
                    }
                    
                    .btn-ghost:hover:not(:disabled) {
                        background-color: #374151;
                        color: #f9fafb;
                    }
                }
            `}</style>
        </>
    );
});

Button.displayName = 'Button';

export default Button;