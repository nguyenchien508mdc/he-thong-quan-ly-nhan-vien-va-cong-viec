// frontend/src/components/common/ConfirmModal.tsx
import React, { useEffect, useRef } from 'react';
import Button from '@/components/ui/Button';

export type ModalVariant = 'danger' | 'warning' | 'info' | 'success';
export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description?: string;
    children?: React.ReactNode;
    variant?: ModalVariant;
    size?: ModalSize;
    confirmText?: string;
    cancelText?: string;
    isLoading?: boolean;
    disableConfirm?: boolean;
    disableCancel?: boolean;
    showCloseIcon?: boolean;
    closeOnBackdropClick?: boolean;
    closeOnEscape?: boolean;
    icon?: React.ReactNode;
    className?: string;
    onOpen?: () => void;
    onAfterClose?: () => void;
    zIndex?: number;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    description,
    children,
    variant = 'danger',
    size = 'md',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    isLoading = false,
    disableConfirm = false,
    disableCancel = false,
    showCloseIcon = true,
    closeOnBackdropClick = true,
    closeOnEscape = true,
    icon,
    className = '',
    onOpen,
    onAfterClose,
    zIndex = 50,
}) => {
    const [isAnimating, setIsAnimating] = React.useState(false);
    const [shouldRender, setShouldRender] = React.useState(false);
    const modalRef = useRef<HTMLDivElement>(null);
    const confirmButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (isOpen) {
            setShouldRender(true);
            setTimeout(() => setIsAnimating(true), 10);
            onOpen?.();
            setTimeout(() => confirmButtonRef.current?.focus(), 100);
        } else {
            setIsAnimating(false);
            const timer = setTimeout(() => {
                setShouldRender(false);
                onAfterClose?.();
            }, 200);
            return () => clearTimeout(timer);
        }
    }, [isOpen, onOpen, onAfterClose]);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (closeOnEscape && e.key === 'Escape' && isOpen && !isLoading) {
                onClose();
            }
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [closeOnEscape, isOpen, isLoading, onClose]);

    useEffect(() => {
        if (shouldRender) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [shouldRender]);

    if (!shouldRender) return null;

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'modal-sm';
            case 'lg': return 'modal-lg';
            case 'xl': return 'modal-xl';
            default: return 'modal-md';
        }
    };

    const variantConfig = {
        danger: {
            icon: (
                <svg className="modal-icon-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
            ),
            confirmButtonVariant: 'danger' as const,
        },
        warning: {
            icon: (
                <svg className="modal-icon-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            confirmButtonVariant: 'warning' as const,
        },
        info: {
            icon: (
                <svg className="modal-icon-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            confirmButtonVariant: 'info' as const,
        },
        success: {
            icon: (
                <svg className="modal-icon-svg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ),
            confirmButtonVariant: 'success' as const,
        },
    };

    const config = variantConfig[variant];

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (closeOnBackdropClick && e.target === e.currentTarget && !isLoading) {
            onClose();
        }
    };

    const handleConfirm = () => {
        if (!isLoading && !disableConfirm) {
            onConfirm();
        }
    };

    return (
        <>
            <div
                className={`modal-overlay ${isAnimating ? 'modal-overlay-visible' : ''}`}
                style={{ zIndex }}
                onClick={handleBackdropClick}
            >
                <div
                    ref={modalRef}
                    className={`modal-container ${getSizeClass()} ${isAnimating ? 'modal-enter' : 'modal-exit'} ${className}`}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-title"
                    aria-describedby={description || children ? 'modal-description' : undefined}
                >
                    {/* Header */}
                    <div className="modal-header">
                        <div className="modal-header-content">
                            {(icon || config.icon) && (
                                <div className={`modal-icon-wrapper modal-icon-${variant}`}>
                                    {icon || config.icon}
                                </div>
                            )}
                            <h2 id="modal-title" className="modal-title">
                                {title}
                            </h2>
                        </div>
                        {showCloseIcon && (
                            <button
                                onClick={onClose}
                                disabled={isLoading}
                                className="modal-close-button"
                                aria-label="Close modal"
                            >
                                <svg className="modal-close-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        )}
                    </div>

                    {/* Content */}
                    <div className="modal-content">
                        {children ? (
                            <div className="modal-children">
                                {children}
                            </div>
                        ) : description ? (
                            <p id="modal-description" className="modal-description">
                                {description}
                            </p>
                        ) : null}
                    </div>

                    {/* Footer */}
                    <div className="modal-footer">
                        <Button
                            variant="outline"
                            onClick={onClose}
                            disabled={disableCancel || isLoading}
                        >
                            {cancelText}
                        </Button>
                        <Button
                            ref={confirmButtonRef}
                            variant={config.confirmButtonVariant}
                            onClick={handleConfirm}
                            loading={isLoading}
                            disabled={disableConfirm}
                        >
                            {confirmText}
                        </Button>
                    </div>
                </div>
            </div>

            <style>{`
                /* Modal Overlay */
                .modal-overlay {
                    position: fixed;
                    inset: 0;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s ease;
                    background-color: rgba(0, 0, 0, 0);
                }

                .modal-overlay-visible {
                    background-color: rgba(0, 0, 0, 0.5);
                }

                /* Modal Container */
                .modal-container {
                    background-color: white;
                    border-radius: 12px;
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
                    transform: scale(0.95);
                    opacity: 0;
                    transition: all 0.2s ease;
                    width: 100%;
                    margin: 0 16px;
                }

                .modal-enter {
                    transform: scale(1);
                    opacity: 1;
                }

                .modal-exit {
                    transform: scale(0.95);
                    opacity: 0;
                }

                /* Modal Sizes */
                .modal-sm {
                    max-width: 384px;
                }

                .modal-md {
                    max-width: 448px;
                }

                .modal-lg {
                    max-width: 512px;
                }

                .modal-xl {
                    max-width: 576px;
                }

                /* Modal Header */
                .modal-header {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                    padding: 24px 24px 16px 24px;
                }

                .modal-header-content {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                /* Modal Icon */
                .modal-icon-wrapper {
                    flex-shrink: 0;
                    width: 40px;
                    height: 40px;
                    border-radius: 9999px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .modal-icon-danger {
                    background-color: #fee2e2;
                    color: #dc2626;
                }

                .modal-icon-warning {
                    background-color: #fef3c7;
                    color: #d97706;
                }

                .modal-icon-info {
                    background-color: #dbeafe;
                    color: #2563eb;
                }

                .modal-icon-success {
                    background-color: #d1fae5;
                    color: #059669;
                }

                .modal-icon-svg {
                    width: 24px;
                    height: 24px;
                }

                /* Modal Title */
                .modal-title {
                    font-size: 20px;
                    font-weight: 600;
                    color: #111827;
                    margin: 0;
                }

                /* Close Button */
                .modal-close-button {
                    color: #9ca3af;
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 8px;
                    transition: all 0.2s ease;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .modal-close-button:hover {
                    color: #6b7280;
                }

                .modal-close-button:focus {
                    outline: none;
                    ring: 2px solid #3b82f6;
                }

                .modal-close-button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .modal-close-icon {
                    width: 20px;
                    height: 20px;
                }

                /* Modal Content */
                .modal-content {
                    padding: 0 24px 16px 24px;
                }

                .modal-description {
                    color: #4b5563;
                    margin: 0;
                    line-height: 1.5;
                }

                .modal-children {
                    color: #4b5563;
                }

                /* Modal Footer */
                .modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    padding: 16px 24px 24px 24px;
                }

                /* Dark Mode Styles */
                @media (prefers-color-scheme: dark) {
                    .modal-container {
                        background-color: #1f2937;
                    }

                    .modal-title {
                        color: #f9fafb;
                    }

                    .modal-description {
                        color: #d1d5db;
                    }

                    .modal-children {
                        color: #d1d5db;
                    }

                    .modal-icon-danger {
                        background-color: rgba(127, 29, 29, 0.2);
                        color: #f87171;
                    }

                    .modal-icon-warning {
                        background-color: rgba(113, 63, 18, 0.2);
                        color: #fbbf24;
                    }

                    .modal-icon-info {
                        background-color: rgba(30, 58, 138, 0.2);
                        color: #60a5fa;
                    }

                    .modal-icon-success {
                        background-color: rgba(6, 78, 59, 0.2);
                        color: #34d399;
                    }

                    .modal-close-button {
                        color: #6b7280;
                    }

                    .modal-close-button:hover {
                        color: #9ca3af;
                    }
                }

                /* Responsive Styles */
                @media (max-width: 640px) {
                    .modal-sm, .modal-md, .modal-lg, .modal-xl {
                        max-width: calc(100% - 32px);
                    }

                    .modal-header {
                        padding: 20px 20px 12px 20px;
                    }

                    .modal-content {
                        padding: 0 20px 12px 20px;
                    }

                    .modal-footer {
                        padding: 12px 20px 20px 20px;
                    }

                    .modal-title {
                        font-size: 18px;
                    }

                    .modal-icon-wrapper {
                        width: 32px;
                        height: 32px;
                    }

                    .modal-icon-svg {
                        width: 18px;
                        height: 18px;
                    }
                }
            `}</style>
        </>
    );
};

// Hook for managing confirm modal state
export const useConfirmModal = () => {
    const [isOpen, setIsOpen] = React.useState(false);
    type ConfirmModalConfig = Omit<ConfirmModalProps, 'isOpen'>;

    const [config, setConfig] = React.useState<Partial<ConfirmModalConfig>>({});

    const confirm = (options: Omit<ConfirmModalProps, 'isOpen' | 'onClose' | 'onConfirm'>): Promise<boolean> => {
        return new Promise((resolve) => {
            setConfig(options);
            setIsOpen(true);

            const handleConfirm = () => {
                resolve(true);
                setIsOpen(false);
            };

            const handleClose = () => {
                resolve(false);
                setIsOpen(false);
            };

            setConfig({
                ...options,
                onConfirm: handleConfirm,
                onClose: handleClose,
            });
        });
    };

    const ModalComponent = () => (
        <ConfirmModal
            isOpen={isOpen}
            onClose={() => {
                config.onClose?.();
                setIsOpen(false);
            }}
            onConfirm={() => {
                config.onConfirm?.();
                setIsOpen(false);
            }}
            title={config.title || 'Confirmation'}
            {...config}
        />
    );

    return { confirm, ModalComponent };
};

export default ConfirmModal;