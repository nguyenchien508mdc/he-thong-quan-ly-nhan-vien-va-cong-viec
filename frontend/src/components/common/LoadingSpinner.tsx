// frontend/src/components/common/LoadingSpinner.tsx
import React from 'react';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type SpinnerVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'white';
export type SpinnerMode = 'light' | 'dark' | 'auto';

export interface LoadingSpinnerProps {
    size?: SpinnerSize;
    variant?: SpinnerVariant;
    label?: string;
    showLabel?: boolean;
    labelPosition?: 'right' | 'bottom' | 'left' | 'top';
    fullScreen?: boolean;
    overlayOpacity?: number;
    className?: string;
    labelClassName?: string;
    speed?: number;
    thickness?: 'thin' | 'normal' | 'thick';
    mode?: SpinnerMode;
    inline?: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
    size = 'md',
    variant = 'primary',
    label,
    showLabel = false,
    labelPosition = 'bottom',
    fullScreen = false,
    overlayOpacity = 0.5,
    className = '',
    labelClassName = '',
    speed = 0.8,
    thickness = 'normal',
    mode = 'auto',
    inline = false,
}) => {
    const getSizeClass = () => {
        switch (size) {
            case 'xs': return 'spinner-xs';
            case 'sm': return 'spinner-sm';
            case 'lg': return 'spinner-lg';
            case 'xl': return 'spinner-xl';
            case '2xl': return 'spinner-2xl';
            default: return 'spinner-md';
        }
    };

    const getThicknessClass = () => {
        switch (thickness) {
            case 'thin': return 'spinner-thin';
            case 'thick': return 'spinner-thick';
            default: return 'spinner-normal';
        }
    };

    const getVariantClass = () => {
        if (mode === 'auto') {
            switch (variant) {
                case 'primary': return 'spinner-primary';
                case 'secondary': return 'spinner-secondary';
                case 'success': return 'spinner-success';
                case 'danger': return 'spinner-danger';
                case 'warning': return 'spinner-warning';
                case 'info': return 'spinner-info';
                case 'white': return 'spinner-white';
                default: return 'spinner-primary';
            }
        }
        return `spinner-${variant}-${mode}`;
    };

    const getLabelColorClass = () => {
        if (mode === 'light') return 'spinner-label-light';
        if (mode === 'dark') return 'spinner-label-dark';
        if (variant === 'white') return 'spinner-label-white';
        return 'spinner-label-default';
    };

    const getPositionClass = () => {
        switch (labelPosition) {
            case 'right': return 'spinner-flex-row';
            case 'left': return 'spinner-flex-row-reverse';
            case 'top': return 'spinner-flex-col-reverse';
            default: return 'spinner-flex-col';
        }
    };

    const containerClasses = inline
        ? `spinner-inline ${getPositionClass()}`
        : `spinner-flex ${getPositionClass()}`;

    const spinnerElement = (
        <div
            className={`spinner ${getSizeClass()} ${getThicknessClass()} ${getVariantClass()} ${className}`}
            style={{ animationDuration: `${speed}s` }}
            role="status"
            aria-label={label || 'Loading'}
        />
    );

    const labelElement = (showLabel || label) && (
        <span className={`spinner-label ${getLabelColorClass()} ${labelClassName}`}>
            {label || 'Loading...'}
        </span>
    );

    const content = (
        <div className={containerClasses}>
            {spinnerElement}
            {labelElement}
        </div>
    );

    if (fullScreen) {
        return (
            <>
                <div
                    className="spinner-fullscreen"
                    style={{ backgroundColor: `rgba(0, 0, 0, ${overlayOpacity})` }}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Loading overlay"
                >
                    {content}
                </div>
                <style>{`
                    .spinner-fullscreen {
                        position: fixed;
                        inset: 0;
                        z-index: 50;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        transition: all 0.2s ease;
                    }
                `}</style>
            </>
        );
    }

    return (
        <>
            {content}
            <style>{`
                /* Container Styles */
                .spinner-flex {
                    display: flex;
                }
                
                .spinner-inline {
                    display: inline-flex;
                }
                
                .spinner-flex-col {
                    flex-direction: column;
                    align-items: center;
                    gap: 8px;
                }
                
                .spinner-flex-col-reverse {
                    flex-direction: column-reverse;
                    align-items: center;
                    gap: 8px;
                }
                
                .spinner-flex-row {
                    flex-direction: row;
                    align-items: center;
                    gap: 12px;
                }
                
                .spinner-flex-row-reverse {
                    flex-direction: row-reverse;
                    align-items: center;
                    gap: 12px;
                }
                
                /* Spinner Base Styles */
                .spinner {
                    position: relative;
                    border-radius: 9999px;
                    animation: spin linear infinite;
                    border-style: solid;
                    border-color: transparent;
                }
                
                @keyframes spin {
                    to {
                        transform: rotate(360deg);
                    }
                }
                
                /* Size Variants */
                .spinner-xs {
                    width: 16px;
                    height: 16px;
                }
                
                .spinner-sm {
                    width: 24px;
                    height: 24px;
                }
                
                .spinner-md {
                    width: 32px;
                    height: 32px;
                }
                
                .spinner-lg {
                    width: 48px;
                    height: 48px;
                }
                
                .spinner-xl {
                    width: 64px;
                    height: 64px;
                }
                
                .spinner-2xl {
                    width: 96px;
                    height: 96px;
                }
                
                /* Thickness Variants */
                .spinner-thin {
                    border-width: 1px;
                }
                
                .spinner-normal {
                    border-width: 2px;
                }
                
                .spinner-thick {
                    border-width: 4px;
                }
                
                /* Color Variants - Auto Mode */
                .spinner-primary {
                    border-top-color: #3b82f6;
                    border-right-color: #3b82f6;
                    border-bottom-color: #3b82f6;
                }
                
                .spinner-secondary {
                    border-top-color: #6b7280;
                    border-right-color: #6b7280;
                    border-bottom-color: #6b7280;
                }
                
                .spinner-success {
                    border-top-color: #10b981;
                    border-right-color: #10b981;
                    border-bottom-color: #10b981;
                }
                
                .spinner-danger {
                    border-top-color: #ef4444;
                    border-right-color: #ef4444;
                    border-bottom-color: #ef4444;
                }
                
                .spinner-warning {
                    border-top-color: #f59e0b;
                    border-right-color: #f59e0b;
                    border-bottom-color: #f59e0b;
                }
                
                .spinner-info {
                    border-top-color: #06b6d4;
                    border-right-color: #06b6d4;
                    border-bottom-color: #06b6d4;
                }
                
                .spinner-white {
                    border-top-color: #ffffff;
                    border-right-color: #ffffff;
                    border-bottom-color: #ffffff;
                }
                
                /* Label Styles */
                .spinner-label {
                    font-size: 14px;
                    font-weight: 500;
                }
                
                .spinner-label-default {
                    color: #4b5563;
                }
                
                .spinner-label-light {
                    color: #374151;
                }
                
                .spinner-label-dark {
                    color: #d1d5db;
                }
                
                .spinner-label-white {
                    color: #ffffff;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .spinner-primary {
                        border-top-color: #60a5fa;
                        border-right-color: #60a5fa;
                        border-bottom-color: #60a5fa;
                    }
                    
                    .spinner-secondary {
                        border-top-color: #9ca3af;
                        border-right-color: #9ca3af;
                        border-bottom-color: #9ca3af;
                    }
                    
                    .spinner-success {
                        border-top-color: #34d399;
                        border-right-color: #34d399;
                        border-bottom-color: #34d399;
                    }
                    
                    .spinner-danger {
                        border-top-color: #f87171;
                        border-right-color: #f87171;
                        border-bottom-color: #f87171;
                    }
                    
                    .spinner-warning {
                        border-top-color: #fbbf24;
                        border-right-color: #fbbf24;
                        border-bottom-color: #fbbf24;
                    }
                    
                    .spinner-info {
                        border-top-color: #22d3ee;
                        border-right-color: #22d3ee;
                        border-bottom-color: #22d3ee;
                    }
                    
                    .spinner-label-default {
                        color: #9ca3af;
                    }
                }
            `}</style>
        </>
    );
};

// Sub-component: Loading overlay for containers
export interface LoadingOverlayProps extends LoadingSpinnerProps {
    isLoading: boolean;
    children: React.ReactNode;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
    isLoading,
    children,
    ...spinnerProps
}) => {
    return (
        <>
            <div className="loading-overlay-container">
                {children}
                {isLoading && (
                    <div className="loading-overlay">
                        <LoadingSpinner {...spinnerProps} />
                    </div>
                )}
            </div>
            <style>{`
                .loading-overlay-container {
                    position: relative;
                }
                
                .loading-overlay {
                    position: absolute;
                    inset: 0;
                    background-color: rgba(255, 255, 255, 0.75);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10;
                    border-radius: 8px;
                    transition: all 0.2s ease;
                }
                
                @media (prefers-color-scheme: dark) {
                    .loading-overlay {
                        background-color: rgba(17, 24, 39, 0.75);
                    }
                }
            `}</style>
        </>
    );
};

// Sub-component: Skeleton loader
export interface SkeletonLoaderProps {
    variant?: 'text' | 'circular' | 'rectangular';
    width?: number | string;
    height?: number | string;
    count?: number;
    className?: string;
    animation?: 'pulse' | 'wave' | 'none';
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
    variant = 'text',
    width,
    height,
    count = 1,
    className = '',
    animation = 'pulse',
}) => {
    const getDimensions = () => {
        if (variant === 'text') {
            return { width: width || '100%', height: height || '1rem' };
        }
        if (variant === 'circular') {
            const size = width || height || '3rem';
            return { width: size, height: size, borderRadius: '50%' };
        }
        return { width: width || '100%', height: height || '6rem' };
    };

    const dimensions = getDimensions();

    const SkeletonItem = () => (
        <div
            className={`skeleton-item skeleton-${animation} ${className}`}
            style={{
                width: dimensions.width,
                height: dimensions.height,
                borderRadius: variant === 'circular' ? '50%' : '0.375rem',
            }}
        >
            {animation === 'wave' && <div className="skeleton-wave" />}
        </div>
    );

    return (
        <>
            <div className="skeleton-container">
                {count === 1 ? (
                    <SkeletonItem />
                ) : (
                    <div className="skeleton-list">
                        {Array.from({ length: count }).map((_, index) => (
                            <SkeletonItem key={index} />
                        ))}
                    </div>
                )}
            </div>
            <style>{`
                .skeleton-container {
                    width: 100%;
                }
                
                .skeleton-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                
                .skeleton-item {
                    background-color: #e5e7eb;
                }
                
                /* Pulse Animation */
                .skeleton-pulse {
                    animation: pulse 1.5s ease-in-out infinite;
                }
                
                @keyframes pulse {
                    0%, 100% {
                        opacity: 1;
                    }
                    50% {
                        opacity: 0.5;
                    }
                }
                
                /* Wave Animation */
                .skeleton-wave {
                    position: absolute;
                    inset: 0;
                    transform: translateX(-100%);
                    animation: shimmer 1.5s infinite;
                    background: linear-gradient(
                        90deg,
                        transparent,
                        rgba(255, 255, 255, 0.2),
                        transparent
                    );
                }
                
                @keyframes shimmer {
                    100% {
                        transform: translateX(100%);
                    }
                }
                
                .skeleton-wave {
                    position: relative;
                    overflow: hidden;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .skeleton-item {
                        background-color: #374151;
                    }
                    
                    .skeleton-wave {
                        background: linear-gradient(
                            90deg,
                            transparent,
                            rgba(255, 255, 255, 0.05),
                            transparent
                        );
                    }
                }
            `}</style>
        </>
    );
};

// Predefined spinners for common use cases
export const PageSpinner: React.FC<Partial<LoadingSpinnerProps>> = (props) => (
    <LoadingSpinner size="xl" variant="primary" fullScreen {...props} />
);

export const ButtonSpinner: React.FC<Partial<LoadingSpinnerProps>> = (props) => (
    <LoadingSpinner size="sm" variant="white" inline {...props} />
);

export const CardSpinner: React.FC<Partial<LoadingSpinnerProps>> = (props) => (
    <LoadingSpinner size="lg" variant="primary" label="Loading content..." showLabel {...props} />
);

export const InlineSpinner: React.FC<Partial<LoadingSpinnerProps>> = (props) => (
    <LoadingSpinner size="sm" variant="secondary" inline labelPosition="right" {...props} />
);

// Hook for managing loading state
export const useLoading = (initialState: boolean = false) => {
    const [isLoading, setIsLoading] = React.useState(initialState);
    const [loadingText, setLoadingText] = React.useState<string>('');

    const startLoading = (text?: string) => {
        setIsLoading(true);
        if (text) setLoadingText(text);
    };

    const stopLoading = () => {
        setIsLoading(false);
        setLoadingText('');
    };

    const withLoading = async <T,>(
        promise: Promise<T>,
        text?: string
    ): Promise<T> => {
        startLoading(text);
        try {
            const result = await promise;
            return result;
        } finally {
            stopLoading();
        }
    };

    return {
        isLoading,
        loadingText,
        startLoading,
        stopLoading,
        withLoading,
        LoadingComponent: (props: Partial<LoadingSpinnerProps>) => (
            <>
                {isLoading && (
                    <LoadingSpinner label={loadingText || props.label} {...props} />
                )}
            </>
        ),
    };
};

export default LoadingSpinner;