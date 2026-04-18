// frontend/src/components/ui/Modal.tsx
import React, { useEffect, useRef, useCallback } from 'react';
import Button from './Button';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';
export type ModalPosition = 'center' | 'top' | 'bottom';
export type ModalAnimation = 'fade' | 'slide' | 'scale';

export interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: React.ReactNode;
    size?: ModalSize;
    position?: ModalPosition;
    animation?: ModalAnimation;
    showCloseIcon?: boolean;
    closeOnBackdropClick?: boolean;
    closeOnEscape?: boolean;
    showFooter?: boolean;
    confirmText?: string;
    cancelText?: string;
    confirmVariant?: 'primary' | 'success' | 'danger' | 'warning';
    onConfirm?: () => void;
    onCancel?: () => void;
    isLoading?: boolean;
    disableConfirm?: boolean;
    footer?: React.ReactNode;
    className?: string;
    zIndex?: number;
    onOpen?: () => void;
    onAfterClose?: () => void;
    preventScroll?: boolean;
    noPadding?: boolean;
    closeIcon?: React.ReactNode;
}

const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    size = 'md',
    position = 'center',
    animation = 'fade',
    showCloseIcon = true,
    closeOnBackdropClick = true,
    closeOnEscape = true,
    showFooter = false,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    confirmVariant = 'primary',
    onConfirm,
    onCancel,
    isLoading = false,
    disableConfirm = false,
    footer,
    className = '',
    zIndex = 50,
    onOpen,
    onAfterClose,
    preventScroll = true,
    noPadding = false,
    closeIcon,
}) => {
    const [isAnimating, setIsAnimating] = React.useState(false);
    const [shouldRender, setShouldRender] = React.useState(false);
    const modalRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'modal-sm';
            case 'lg': return 'modal-lg';
            case 'xl': return 'modal-xl';
            case 'full': return 'modal-full';
            default: return 'modal-md';
        }
    };

    const getPositionClass = () => {
        switch (position) {
            case 'top': return 'modal-position-top';
            case 'bottom': return 'modal-position-bottom';
            default: return 'modal-position-center';
        }
    };

    useEffect(() => {
        if (isOpen) {
            setShouldRender(true);
            setTimeout(() => setIsAnimating(true), 10);
            onOpen?.();

            previousFocusRef.current = document.activeElement as HTMLElement;
            setTimeout(() => {
                modalRef.current?.focus();
            }, 100);
        } else {
            setIsAnimating(false);
            const timer = setTimeout(() => {
                setShouldRender(false);
                onAfterClose?.();
                previousFocusRef.current?.focus();
            }, 200);
            return () => clearTimeout(timer);
        }
    }, [isOpen, onOpen, onAfterClose]);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (closeOnEscape && e.key === 'Escape' && isOpen && !isLoading) {
                handleClose();
            }
        };
        document.addEventListener('keydown', handleEscape);
        return () => document.removeEventListener('keydown', handleEscape);
    }, [closeOnEscape, isOpen, isLoading]);

    useEffect(() => {
        if (preventScroll && shouldRender) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [shouldRender, preventScroll]);

    const handleClose = () => {
        if (!isLoading) {
            onCancel?.();
            onClose();
        }
    };

    const handleConfirm = () => {
        if (!isLoading && !disableConfirm && onConfirm) {
            onConfirm();
        }
    };

    const handleBackdropClick = (e: React.MouseEvent) => {
        if (closeOnBackdropClick && e.target === e.currentTarget && !isLoading) {
            handleClose();
        }
    };

    if (!shouldRender) return null;

    return (
        <>
            <div
                className={`modal-overlay modal-overlay-${position} modal-animation-${animation} ${isAnimating ? 'modal-overlay-visible' : 'modal-overlay-hidden'}`}
                style={{ zIndex, backgroundColor: `rgba(0, 0, 0, ${isAnimating ? 0.5 : 0})` }}
                onClick={handleBackdropClick}
            >
                <div
                    ref={modalRef}
                    className={`modal-container ${getSizeClass()} ${getPositionClass()} modal-animation-content-${animation} ${isAnimating ? 'modal-content-enter' : 'modal-content-exit'} ${className}`}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={title ? 'modal-title' : undefined}
                    tabIndex={-1}
                >
                    {(title || showCloseIcon) && (
                        <div className="modal-header">
                            {title && (
                                <h3 id="modal-title" className="modal-title">
                                    {title}
                                </h3>
                            )}
                            {showCloseIcon && (
                                <button
                                    onClick={handleClose}
                                    disabled={isLoading}
                                    className="modal-close-button"
                                    aria-label="Close modal"
                                >
                                    {closeIcon || (
                                        <svg className="modal-close-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    )}
                                </button>
                            )}
                        </div>
                    )}

                    <div className={noPadding ? 'modal-content-no-padding' : 'modal-content'}>
                        {children}
                    </div>

                    {(showFooter || footer) && (
                        <div className="modal-footer">
                            {footer ? (
                                footer
                            ) : (
                                <>
                                    <Button
                                        variant="outline"
                                        onClick={handleClose}
                                        disabled={isLoading}
                                    >
                                        {cancelText}
                                    </Button>
                                    {onConfirm && (
                                        <Button
                                            variant={confirmVariant}
                                            onClick={handleConfirm}
                                            loading={isLoading}
                                            disabled={disableConfirm}
                                        >
                                            {confirmText}
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                /* Overlay */
                .modal-overlay {
                    position: fixed;
                    inset: 0;
                    display: flex;
                    justify-content: center;
                    transition: all 0.2s ease;
                }
                
                .modal-overlay-center {
                    align-items: center;
                }
                
                .modal-overlay-top {
                    align-items: flex-start;
                    padding-top: 80px;
                }
                
                .modal-overlay-bottom {
                    align-items: flex-end;
                    padding-bottom: 80px;
                }
                
                .modal-overlay-visible {
                    background-color: rgba(0, 0, 0, 0.5);
                }
                
                .modal-overlay-hidden {
                    background-color: rgba(0, 0, 0, 0);
                }
                
                /* Container */
                .modal-container {
                    background-color: white;
                    border-radius: 12px;
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
                    width: 100%;
                    margin: 16px;
                    outline: none;
                    transition: all 0.2s ease;
                }
                
                /* Sizes */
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
                
                .modal-full {
                    max-width: 90vw;
                    max-height: 90vh;
                }
                
                /* Position */
                .modal-position-center {
                    transform: translateY(0);
                }
                
                .modal-position-top {
                    transform: translateY(0);
                }
                
                .modal-position-bottom {
                    transform: translateY(0);
                }
                
                /* Animations */
                .modal-animation-fade.modal-overlay-visible {
                    background-color: rgba(0, 0, 0, 0.5);
                }
                
                .modal-animation-content-fade.modal-content-enter {
                    opacity: 1;
                }
                
                .modal-animation-content-fade.modal-content-exit {
                    opacity: 0;
                }
                
                .modal-animation-content-slide.modal-content-enter {
                    transform: translateY(0);
                    opacity: 1;
                }
                
                .modal-animation-content-slide.modal-content-exit {
                    transform: translateY(10px);
                    opacity: 0;
                }
                
                .modal-animation-content-scale.modal-content-enter {
                    transform: scale(1);
                    opacity: 1;
                }
                
                .modal-animation-content-scale.modal-content-exit {
                    transform: scale(0.95);
                    opacity: 0;
                }
                
                .modal-content-enter {
                    transition: all 0.2s ease;
                }
                
                .modal-content-exit {
                    transition: all 0.2s ease;
                }
                
                /* Header */
                .modal-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 24px 24px 16px 24px;
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .modal-title {
                    font-size: 20px;
                    font-weight: 600;
                    color: #111827;
                }
                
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
                
                /* Content */
                .modal-content {
                    padding: 24px;
                }
                
                .modal-content-no-padding {
                    padding: 0;
                }
                
                /* Footer */
                .modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    padding: 16px 24px 24px 24px;
                    border-top: 1px solid #e5e7eb;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .modal-container {
                        background-color: #1f2937;
                    }
                    
                    .modal-title {
                        color: #f9fafb;
                    }
                    
                    .modal-header {
                        border-bottom-color: #374151;
                    }
                    
                    .modal-close-button {
                        color: #6b7280;
                    }
                    
                    .modal-close-button:hover {
                        color: #9ca3af;
                    }
                    
                    .modal-footer {
                        border-top-color: #374151;
                    }
                }
                
                /* Responsive */
                @media (max-width: 640px) {
                    .modal-sm, .modal-md, .modal-lg, .modal-xl {
                        max-width: calc(100% - 32px);
                    }
                    
                    .modal-header {
                        padding: 20px 20px 12px 20px;
                    }
                    
                    .modal-content {
                        padding: 20px;
                    }
                    
                    .modal-footer {
                        padding: 12px 20px 20px 20px;
                    }
                    
                    .modal-title {
                        font-size: 18px;
                    }
                }
            `}</style>
        </>
    );
};

// Modal sub-components for more granular control
export const ModalHeader: React.FC<{
    children: React.ReactNode;
    onClose?: () => void;
    className?: string;
}> = ({ children, onClose, className = '' }) => (
    <>
        <div className={`modal-sub-header ${className}`}>
            <div className="modal-sub-header-content">{children}</div>
            {onClose && (
                <button onClick={onClose} className="modal-sub-close-button" aria-label="Close">
                    <svg className="modal-close-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            )}
        </div>
        <style>{`
            .modal-sub-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 24px 24px 16px 24px;
                border-bottom: 1px solid #e5e7eb;
            }
            
            .modal-sub-header-content {
                flex: 1;
            }
            
            .modal-sub-close-button {
                margin-left: 16px;
                color: #9ca3af;
                background: none;
                border: none;
                cursor: pointer;
                padding: 4px;
                border-radius: 8px;
                transition: color 0.2s ease;
            }
            
            .modal-sub-close-button:hover {
                color: #6b7280;
            }
            
            @media (prefers-color-scheme: dark) {
                .modal-sub-header {
                    border-bottom-color: #374151;
                }
                
                .modal-sub-close-button {
                    color: #6b7280;
                }
                
                .modal-sub-close-button:hover {
                    color: #9ca3af;
                }
            }
        `}</style>
    </>
);

export const ModalTitle: React.FC<{
    children: React.ReactNode;
    className?: string;
}> = ({ children, className = '' }) => (
    <>
        <h3 className={`modal-sub-title ${className}`}>{children}</h3>
        <style>{`
            .modal-sub-title {
                font-size: 20px;
                font-weight: 600;
                color: #111827;
            }
            
            @media (prefers-color-scheme: dark) {
                .modal-sub-title {
                    color: #f9fafb;
                }
            }
        `}</style>
    </>
);

export const ModalBody: React.FC<{
    children: React.ReactNode;
    className?: string;
    noPadding?: boolean;
}> = ({ children, className = '', noPadding = false }) => (
    <div className={`modal-sub-body ${noPadding ? 'modal-sub-body-no-padding' : ''} ${className}`}>
        {children}
        <style>{`
            .modal-sub-body {
                padding: 24px;
            }
            
            .modal-sub-body-no-padding {
                padding: 0;
            }
            
            @media (max-width: 640px) {
                .modal-sub-body {
                    padding: 20px;
                }
            }
        `}</style>
    </div>
);

export const ModalFooter: React.FC<{
    children: React.ReactNode;
    className?: string;
}> = ({ children, className = '' }) => (
    <>
        <div className={`modal-sub-footer ${className}`}>{children}</div>
        <style>{`
            .modal-sub-footer {
                display: flex;
                justify-content: flex-end;
                gap: 12px;
                padding: 16px 24px 24px 24px;
                border-top: 1px solid #e5e7eb;
            }
            
            @media (prefers-color-scheme: dark) {
                .modal-sub-footer {
                    border-top-color: #374151;
                }
            }
            
            @media (max-width: 640px) {
                .modal-sub-footer {
                    padding: 12px 20px 20px 20px;
                }
            }
        `}</style>
    </>
);

// Hook for managing modal state
export const useModal = (initialState: boolean = false) => {
    const [isOpen, setIsOpen] = React.useState(initialState);

    const open = () => setIsOpen(true);
    const close = () => setIsOpen(false);
    const toggle = () => setIsOpen(!isOpen);

    return { isOpen, open, close, toggle };
};

// Confirmation modal wrapper
export interface ConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'primary' | 'danger' | 'warning';
    isLoading?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    variant = 'primary',
    isLoading = false,
}) => (
    <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={title}
        showFooter
        confirmText={confirmText}
        cancelText={cancelText}
        confirmVariant={variant}
        onConfirm={onConfirm}
        onCancel={onClose}
        isLoading={isLoading}
        size="sm"
    >
        <p className="modal-confirm-message">{message}</p>
        <style>{`
            .modal-confirm-message {
                color: #4b5563;
            }
            
            @media (prefers-color-scheme: dark) {
                .modal-confirm-message {
                    color: #d1d5db;
                }
            }
        `}</style>
    </Modal>
);

// Form modal wrapper
export const FormModal: React.FC<ModalProps & { onSubmit?: () => void }> = ({
    children,
    onSubmit,
    ...props
}) => (
    <Modal
        {...props}
        showFooter
        confirmText="Submit"
        onConfirm={onSubmit}
    >
        <form onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}>
            {children}
        </form>
    </Modal>
);

export default Modal;