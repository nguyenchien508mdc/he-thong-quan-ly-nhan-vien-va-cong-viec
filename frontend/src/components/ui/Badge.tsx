// frontend/src/components/ui/Badge.tsx
import React from 'react';

export interface BadgeProps {
    children: React.ReactNode;
    variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'default' | 'light';
    color?: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'default' | 'light';
    size?: 'xs' | 'sm' | 'md' | 'lg';
    rounded?: 'full' | 'lg' | 'md';
    icon?: React.ReactNode;
    onClose?: () => void;
    className?: string;
    animated?: boolean;
}

const Badge: React.FC<BadgeProps> = ({
    children,
    variant = 'default',
    color = 'default',
    size = 'md',
    rounded = 'full',
    icon,
    onClose,
    className = '',
    animated = false,
}) => {
    const getVariantClass = () => {
        const v = color || variant;
        switch (v) {
            case 'primary': return 'badge-primary';
            case 'secondary': return 'badge-secondary';
            case 'success': return 'badge-success';
            case 'danger': return 'badge-danger';
            case 'warning': return 'badge-warning';
            case 'info': return 'badge-info';
            case 'light': return 'badge-light';
            default: return 'badge-default';
        }
    };

    const getSizeClass = () => {
        switch (size) {
            case 'xs': return 'badge-xs';
            case 'sm': return 'badge-sm';
            case 'lg': return 'badge-lg';
            default: return 'badge-md';
        }
    };

    const getRoundedClass = () => {
        switch (rounded) {
            case 'lg': return 'badge-rounded-lg';
            case 'md': return 'badge-rounded-md';
            default: return 'badge-rounded-full';
        }
    };

    const animationClass = animated ? 'badge-animated' : '';

    return (
        <>
            <span
                className={`badge ${getVariantClass()} ${getSizeClass()} ${getRoundedClass()} ${animationClass} ${className}`}
            >
                {icon && (
                    <span className="badge-icon">
                        {icon}
                    </span>
                )}

                <span className="badge-text">{children}</span>

                {onClose && (
                    <button
                        onClick={onClose}
                        className="badge-close"
                        aria-label="Remove badge"
                    >
                        <svg
                            className="badge-close-icon"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </button>
                )}
            </span>

            <style>{`
                /* Base Badge Styles */
                .badge {
                    display: inline-flex;
                    align-items: center;
                    font-weight: 500;
                    transition: all 0.2s ease;
                }
                
                .badge-text {
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                
                /* Icon Styles */
                .badge-icon {
                    display: inline-flex;
                    flex-shrink: 0;
                }
                
                /* Size Variants */
                .badge-xs {
                    padding: 2px 4px;
                    font-size: 10px;
                    gap: 2px;
                }
                
                .badge-sm {
                    padding: 2px 6px;
                    font-size: 12px;
                    gap: 4px;
                }
                
                .badge-md {
                    padding: 4px 10px;
                    font-size: 14px;
                    gap: 6px;
                }
                
                .badge-lg {
                    padding: 6px 12px;
                    font-size: 16px;
                    gap: 8px;
                }
                
                /* Rounded Variants */
                .badge-rounded-full {
                    border-radius: 9999px;
                }
                
                .badge-rounded-lg {
                    border-radius: 8px;
                }
                
                .badge-rounded-md {
                    border-radius: 6px;
                }
                
                /* Color Variants */
                .badge-primary {
                    background-color: #dbeafe;
                    color: #1e40af;
                    border: 1px solid #bfdbfe;
                }
                
                .badge-secondary {
                    background-color: #f3f4f6;
                    color: #1f2937;
                    border: 1px solid #e5e7eb;
                }
                
                .badge-success {
                    background-color: #d1fae5;
                    color: #065f46;
                    border: 1px solid #a7f3d0;
                }
                
                .badge-danger {
                    background-color: #fee2e2;
                    color: #991b1b;
                    border: 1px solid #fecaca;
                }
                
                .badge-warning {
                    background-color: #fef3c7;
                    color: #854d0e;
                    border: 1px solid #fde68a;
                }
                
                .badge-info {
                    background-color: #cffafe;
                    color: #155e75;
                    border: 1px solid #a5f3fc;
                }
                
                .badge-default {
                    background-color: #f3f4f6;
                    color: #1f2937;
                    border: 1px solid #e5e7eb;
                }
                
                .badge-light {
                    background-color: #f9fafb;
                    color: #1f2937;
                    border: 1px solid #d1d5db;
                }
                
                /* Close Button */
                .badge-close {
                    margin-left: 4px;
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 0;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 9999px;
                    transition: opacity 0.2s ease;
                }
                
                .badge-close:hover {
                    opacity: 0.7;
                }
                
                .badge-close:focus {
                    outline: none;
                    ring: 2px solid #9ca3af;
                    ring-offset: 1px;
                }
                
                .badge-close-icon {
                    width: 12px;
                    height: 12px;
                }
                
                /* Animation */
                .badge-animated {
                    animation: badge-pulse 2s ease-in-out infinite;
                }
                
                @keyframes badge-pulse {
                    0%, 100% {
                        opacity: 1;
                    }
                    50% {
                        opacity: 0.6;
                    }
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .badge-primary {
                        background-color: #1e3a8a;
                        color: #bfdbfe;
                        border-color: #1e40af;
                    }
                    
                    .badge-secondary {
                        background-color: #374151;
                        color: #d1d5db;
                        border-color: #4b5563;
                    }
                    
                    .badge-success {
                        background-color: #064e3b;
                        color: #a7f3d0;
                        border-color: #065f46;
                    }
                    
                    .badge-danger {
                        background-color: #7f1d1d;
                        color: #fecaca;
                        border-color: #991b1b;
                    }
                    
                    .badge-warning {
                        background-color: #713f12;
                        color: #fde68a;
                        border-color: #854d0e;
                    }
                    
                    .badge-info {
                        background-color: #164e63;
                        color: #a5f3fc;
                        border-color: #155e75;
                    }
                    
                    .badge-default {
                        background-color: #374151;
                        color: #d1d5db;
                        border-color: #4b5563;
                    }
                    
                    .badge-light {
                        background-color: #1f2937;
                        color: #f3f4f6;
                        border-color: #374151;
                    }
                }
            `}</style>
        </>
    );
};

// Helper component for badge groups
export const BadgeGroup: React.FC<{
    children: React.ReactNode;
    spacing?: 'sm' | 'md' | 'lg';
    className?: string;
}> = ({ children, spacing = 'md', className = '' }) => {
    const getSpacingClass = () => {
        switch (spacing) {
            case 'sm': return 'badge-group-sm';
            case 'lg': return 'badge-group-lg';
            default: return 'badge-group-md';
        }
    };

    return (
        <>
            <div className={`badge-group ${getSpacingClass()} ${className}`}>
                {children}
            </div>
            <style>{`
                .badge-group {
                    display: flex;
                    flex-wrap: wrap;
                }
                
                .badge-group-sm {
                    gap: 4px;
                }
                
                .badge-group-md {
                    gap: 8px;
                }
                
                .badge-group-lg {
                    gap: 12px;
                }
            `}</style>
        </>
    );
};

export default Badge;