// frontend/src/components/common/ToastNotification.tsx
import React, { useEffect, useState } from 'react';

export type ToastType = 'success' | 'error' | 'info' | 'warning' | 'loading';
export type ToastPosition = 'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center';

export interface ToastNotificationProps {
    message: string;
    type?: ToastType;
    position?: ToastPosition;
    duration?: number;
    onClose?: () => void;
    title?: string;
    icon?: React.ReactNode;
    action?: {
        label: string;
        onClick: () => void;
    };
    dismissible?: boolean;
    animation?: 'slide' | 'fade' | 'scale';
    showProgress?: boolean;
}

const ToastNotification: React.FC<ToastNotificationProps> = ({
    message,
    type = 'info',
    position = 'top-right',
    duration = 3000,
    onClose,
    title,
    icon,
    action,
    dismissible = true,
    animation = 'slide',
    showProgress = true,
}) => {
    const [isVisible, setIsVisible] = useState(true);
    const [progress, setProgress] = useState(100);

    const colors = {
        success: {
            bg: '#f0fdf4',
            border: '#bbf7d0',
            text: '#166534',
            icon: '#22c55e',
            progress: '#22c55e',
            darkBg: '#14532d',
            darkBorder: '#166534',
            darkText: '#bbf7d0',
        },
        error: {
            bg: '#fef2f2',
            border: '#fecaca',
            text: '#991b1b',
            icon: '#ef4444',
            progress: '#ef4444',
            darkBg: '#7f1d1d',
            darkBorder: '#991b1b',
            darkText: '#fecaca',
        },
        warning: {
            bg: '#fefce8',
            border: '#fef08a',
            text: '#854d0e',
            icon: '#eab308',
            progress: '#eab308',
            darkBg: '#422006',
            darkBorder: '#854d0e',
            darkText: '#fef08a',
        },
        info: {
            bg: '#eff6ff',
            border: '#bfdbfe',
            text: '#1e40af',
            icon: '#3b82f6',
            progress: '#3b82f6',
            darkBg: '#1e3a8a',
            darkBorder: '#1e40af',
            darkText: '#bfdbfe',
        },
        loading: {
            bg: '#f9fafb',
            border: '#e5e7eb',
            text: '#1f2937',
            icon: '#6b7280',
            progress: '#6b7280',
            darkBg: '#111827',
            darkBorder: '#374151',
            darkText: '#e5e7eb',
        },
    };

    const icons = {
        success: (
            <svg className="toast-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
        ),
        error: (
            <svg className="toast-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
        ),
        warning: (
            <svg className="toast-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
        ),
        info: (
            <svg className="toast-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
        loading: (
            <svg className="toast-icon toast-icon-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle className="toast-spinner-circle" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="toast-spinner-path" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
        ),
    };

    const getPositionStyles = (pos: ToastPosition): React.CSSProperties => {
        const baseStyles: React.CSSProperties = {
            position: 'fixed',
            zIndex: 50,
            minWidth: '320px',
            maxWidth: '448px',
        };

        switch (pos) {
            case 'top-right':
                return { ...baseStyles, top: '20px', right: '20px' };
            case 'top-left':
                return { ...baseStyles, top: '20px', left: '20px' };
            case 'top-center':
                return { ...baseStyles, top: '20px', left: '50%', transform: 'translateX(-50%)' };
            case 'bottom-right':
                return { ...baseStyles, bottom: '20px', right: '20px' };
            case 'bottom-left':
                return { ...baseStyles, bottom: '20px', left: '20px' };
            case 'bottom-center':
                return { ...baseStyles, bottom: '20px', left: '50%', transform: 'translateX(-50%)' };
            default:
                return { ...baseStyles, top: '20px', right: '20px' };
        }
    };

    useEffect(() => {
        if (duration > 0 && type !== 'loading') {
            const timer = setTimeout(() => {
                handleClose();
            }, duration);

            if (showProgress) {
                const interval = setInterval(() => {
                    setProgress((prev) => Math.max(0, prev - (100 / (duration / 100))));
                }, 100);
                return () => clearInterval(interval);
            }

            return () => clearTimeout(timer);
        }
    }, [duration, showProgress]);

    const handleClose = () => {
        setIsVisible(false);
        setTimeout(() => {
            onClose?.();
        }, 300);
    };

    if (!isVisible) return null;

    const colorScheme = colors[type];
    const positionStyles = getPositionStyles(position);

    const getAnimationClass = () => {
        if (!isVisible) return 'toast-exit';
        switch (animation) {
            case 'slide':
                return 'toast-slide-in';
            case 'fade':
                return 'toast-fade-in';
            case 'scale':
                return 'toast-scale-in';
            default:
                return 'toast-slide-in';
        }
    };

    return (
        <div
            style={positionStyles}
            className={`toast-container ${getAnimationClass()}`}
            role="alert"
            aria-live="polite"
        >
            <div
                className="toast-content"
                style={{
                    backgroundColor: colorScheme.bg,
                    borderColor: colorScheme.border,
                    color: colorScheme.text,
                }}
            >
                <div className="toast-inner">
                    <div className="toast-header">
                        {/* Icon */}
                        <div style={{ color: colorScheme.icon }} className="toast-icon-wrapper">
                            {icon || icons[type]}
                        </div>

                        {/* Content */}
                        <div className="toast-message-wrapper">
                            {title && (
                                <h3 className="toast-title">
                                    {title}
                                </h3>
                            )}
                            <p className="toast-message">{message}</p>

                            {/* Action Button */}
                            {action && (
                                <button
                                    onClick={() => {
                                        action.onClick();
                                        if (duration > 0) handleClose();
                                    }}
                                    className="toast-action-button"
                                >
                                    {action.label}
                                </button>
                            )}
                        </div>

                        {/* Close Button */}
                        {dismissible && (
                            <button
                                onClick={handleClose}
                                className="toast-close-button"
                                aria-label="Close notification"
                            >
                                <svg className="toast-close-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>

                {/* Progress Bar */}
                {showProgress && duration > 0 && type !== 'loading' && (
                    <div className="toast-progress-bar">
                        <div
                            className="toast-progress-fill"
                            style={{
                                backgroundColor: colorScheme.progress,
                                width: `${progress}%`,
                            }}
                        />
                    </div>
                )}
            </div>

            <style>{`
                /* Toast Container Styles */
                .toast-container {
                    position: fixed;
                    z-index: 50;
                    min-width: 320px;
                    max-width: 448px;
                }

                /* Toast Content Styles */
                .toast-content {
                    position: relative;
                    overflow: hidden;
                    border-radius: 8px;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                    border-width: 1px;
                    border-style: solid;
                    transition: all 0.3s ease;
                }

                .toast-inner {
                    padding: 16px;
                }

                .toast-header {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                }

                .toast-icon-wrapper {
                    flex-shrink: 0;
                }

                .toast-icon {
                    width: 20px;
                    height: 20px;
                }

                .toast-icon-spin {
                    animation: spin 1s linear infinite;
                }

                @keyframes spin {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }

                .toast-spinner-circle {
                    opacity: 0.25;
                }

                .toast-spinner-path {
                    opacity: 0.75;
                }

                .toast-message-wrapper {
                    flex: 1;
                    min-width: 0;
                }

                .toast-title {
                    font-weight: 600;
                    font-size: 14px;
                    margin-bottom: 4px;
                }

                .toast-message {
                    font-size: 14px;
                    margin: 0;
                }

                .toast-action-button {
                    margin-top: 8px;
                    font-size: 14px;
                    font-weight: 500;
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #2563eb;
                    transition: color 0.2s ease;
                }

                .toast-action-button:hover {
                    color: #1d4ed8;
                }

                .toast-close-button {
                    flex-shrink: 0;
                    margin-left: 8px;
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #9ca3af;
                    transition: color 0.2s ease;
                }

                .toast-close-button:hover {
                    color: #4b5563;
                }

                .toast-close-icon {
                    width: 16px;
                    height: 16px;
                }

                /* Progress Bar Styles */
                .toast-progress-bar {
                    position: absolute;
                    bottom: 0;
                    left: 0;
                    right: 0;
                    height: 4px;
                    background-color: #e5e7eb;
                }

                .toast-progress-fill {
                    height: 100%;
                    transition: width 0.1s ease-linear;
                }

                /* Animation Styles */
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                
                @keyframes slideOutRight {
                    from {
                        transform: translateX(0);
                        opacity: 1;
                    }
                    to {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                }
                
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }
                
                @keyframes fadeOut {
                    from {
                        opacity: 1;
                    }
                    to {
                        opacity: 0;
                    }
                }
                
                @keyframes scaleIn {
                    from {
                        transform: scale(0.95);
                        opacity: 0;
                    }
                    to {
                        transform: scale(1);
                        opacity: 1;
                    }
                }
                
                @keyframes scaleOut {
                    from {
                        transform: scale(1);
                        opacity: 1;
                    }
                    to {
                        transform: scale(0.95);
                        opacity: 0;
                    }
                }

                .toast-slide-in {
                    animation: slideInRight 0.3s ease-out;
                }

                .toast-exit {
                    animation: slideOutRight 0.3s ease-out forwards;
                }

                .toast-fade-in {
                    animation: fadeIn 0.2s ease-out;
                }

                .toast-fade-out {
                    animation: fadeOut 0.2s ease-out forwards;
                }

                .toast-scale-in {
                    animation: scaleIn 0.2s ease-out;
                }

                .toast-scale-out {
                    animation: scaleOut 0.2s ease-out forwards;
                }

                /* Dark mode styles */
                @media (prefers-color-scheme: dark) {
                    .toast-content[data-type="success"] {
                        background-color: #14532d;
                        border-color: #166534;
                        color: #bbf7d0;
                    }
                    
                    .toast-content[data-type="error"] {
                        background-color: #7f1d1d;
                        border-color: #991b1b;
                        color: #fecaca;
                    }
                    
                    .toast-content[data-type="warning"] {
                        background-color: #422006;
                        border-color: #854d0e;
                        color: #fef08a;
                    }
                    
                    .toast-content[data-type="info"] {
                        background-color: #1e3a8a;
                        border-color: #1e40af;
                        color: #bfdbfe;
                    }
                    
                    .toast-content[data-type="loading"] {
                        background-color: #111827;
                        border-color: #374151;
                        color: #e5e7eb;
                    }

                    .toast-progress-bar {
                        background-color: #374151;
                    }

                    .toast-close-button {
                        color: #6b7280;
                    }

                    .toast-close-button:hover {
                        color: #9ca3af;
                    }

                    .toast-action-button {
                        color: #60a5fa;
                    }

                    .toast-action-button:hover {
                        color: #93c5fd;
                    }
                }
            `}</style>
        </div>
    );
};

// Toast Container for managing multiple toasts
export interface ToastItem {
    id: string;
    message: string;
    type?: ToastType;
    duration?: number;
    title?: string;
    action?: {
        label: string;
        onClick: () => void;
    };
}

interface ToastContainerProps {
    toasts: ToastItem[];
    onRemove: (id: string) => void;
    position?: ToastPosition;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({
    toasts,
    onRemove,
    position = 'top-right',
}) => {
    return (
        <>
            {toasts.map((toast) => (
                <ToastNotification
                    key={toast.id}
                    message={toast.message}
                    type={toast.type}
                    duration={toast.duration}
                    title={toast.title}
                    action={toast.action}
                    position={position}
                    onClose={() => onRemove(toast.id)}
                />
            ))}
        </>
    );
};

export default ToastNotification;