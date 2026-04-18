// frontend/src/components/common/EmptyState.tsx
import React from 'react';
import Button from '@/components/ui/Button';

export type EmptyStateSize = 'sm' | 'md' | 'lg' | 'xl';
export type EmptyStateVariant = 'default' | 'card' | 'minimal';

export interface EmptyStateProps {
    message: string;
    icon?: React.ReactNode;
    title?: string;
    description?: string;
    actionText?: string;
    onAction?: () => void;
    secondaryActionText?: string;
    onSecondaryAction?: () => void;
    size?: EmptyStateSize;
    variant?: EmptyStateVariant;
    className?: string;
    illustration?: boolean;
    customIllustration?: React.ReactNode;
    isLoading?: boolean;
}

const EmptyState: React.FC<EmptyStateProps> = ({
    message,
    icon,
    title,
    description,
    actionText,
    onAction,
    secondaryActionText,
    onSecondaryAction,
    size = 'md',
    variant = 'default',
    className = '',
    illustration = true,
    customIllustration,
    isLoading = false,
}) => {
    const getSizeClasses = () => {
        switch (size) {
            case 'sm':
                return {
                    container: 'empty-state-sm',
                    icon: 'empty-state-icon-sm',
                    title: 'empty-state-title-sm',
                    message: 'empty-state-message-sm',
                    description: 'empty-state-description-sm',
                    button: 'sm'
                };
            case 'lg':
                return {
                    container: 'empty-state-lg',
                    icon: 'empty-state-icon-lg',
                    title: 'empty-state-title-lg',
                    message: 'empty-state-message-lg',
                    description: 'empty-state-description-lg',
                    button: 'lg'
                };
            case 'xl':
                return {
                    container: 'empty-state-xl',
                    icon: 'empty-state-icon-xl',
                    title: 'empty-state-title-xl',
                    message: 'empty-state-message-xl',
                    description: 'empty-state-description-xl',
                    button: 'lg'
                };
            default:
                return {
                    container: 'empty-state-md',
                    icon: 'empty-state-icon-md',
                    title: 'empty-state-title-md',
                    message: 'empty-state-message-md',
                    description: 'empty-state-description-md',
                    button: 'md'
                };
        }
    };

    const getVariantClasses = () => {
        switch (variant) {
            case 'card':
                return 'empty-state-card';
            case 'minimal':
                return 'empty-state-minimal';
            default:
                return 'empty-state-default';
        }
    };

    const defaultIllustrations = {
        empty: (
            <svg
                className="empty-state-illustration"
                width="120"
                height="120"
                viewBox="0 0 120 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <circle cx="60" cy="60" r="54" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" className="empty-state-illustration-circle" />
                <path d="M40 50 L80 50" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-line" />
                <path d="M40 60 L70 60" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-line" />
                <path d="M40 70 L60 70" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-line" />
                <circle cx="60" cy="60" r="6" fill="currentColor" className="empty-state-illustration-dot" />
                <path d="M45 85 C50 95, 70 95, 75 85" stroke="currentColor" strokeWidth="2" fill="none" className="empty-state-illustration-curve" />
            </svg>
        ),
        search: (
            <svg
                className="empty-state-illustration"
                width="120"
                height="120"
                viewBox="0 0 120 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="2" className="empty-state-illustration-search-circle" />
                <path d="M72 72 L90 90" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="empty-state-illustration-search-line" />
                <circle cx="50" cy="50" r="4" fill="currentColor" className="empty-state-illustration-search-dot" />
                <path d="M35 35 L40 40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-search-handle" />
                <path d="M65 35 L60 40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-search-handle" />
            </svg>
        ),
        error: (
            <svg
                className="empty-state-illustration"
                width="120"
                height="120"
                viewBox="0 0 120 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <circle cx="60" cy="60" r="50" stroke="currentColor" strokeWidth="2" className="empty-state-illustration-error-circle" />
                <path d="M60 40 L60 65" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="empty-state-illustration-error-line" />
                <circle cx="60" cy="80" r="3" fill="currentColor" className="empty-state-illustration-error-dot" />
                <path d="M45 45 L75 75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-error-cross" />
                <path d="M75 45 L45 75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-error-cross" />
            </svg>
        ),
        noData: (
            <svg
                className="empty-state-illustration"
                width="120"
                height="120"
                viewBox="0 0 120 120"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
            >
                <rect x="30" y="35" width="60" height="50" rx="4" stroke="currentColor" strokeWidth="2" className="empty-state-illustration-rect" />
                <path d="M45 50 L75 50" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-line" />
                <path d="M45 60 L65 60" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-line" />
                <path d="M45 70 L55 70" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-line" />
                <path d="M85 45 L95 40" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="empty-state-illustration-corner" />
            </svg>
        ),
    };

    const getIllustration = () => {
        if (customIllustration) return customIllustration;
        if (!illustration) return null;

        const lowerMessage = message.toLowerCase();
        if (lowerMessage.includes('search') || lowerMessage.includes('not found')) {
            return defaultIllustrations.search;
        }
        if (lowerMessage.includes('error') || lowerMessage.includes('failed')) {
            return defaultIllustrations.error;
        }
        if (lowerMessage.includes('data') || lowerMessage.includes('record')) {
            return defaultIllustrations.noData;
        }
        return defaultIllustrations.empty;
    };

    const currentSize = getSizeClasses();
    const currentVariant = getVariantClasses();

    return (
        <>
            <div
                className={`empty-state-container ${currentSize.container} ${currentVariant} ${className}`}
            >
                <div className="empty-state-inner">
                    {/* Icon or Illustration */}
                    {isLoading ? (
                        <div className="empty-state-loading">
                            <div className="empty-state-spinner"></div>
                        </div>
                    ) : (
                        <>
                            {customIllustration !== undefined && (
                                <div className={currentSize.icon}>
                                    {customIllustration}
                                </div>
                            )}
                            {illustration && !customIllustration && (
                                <div className="empty-state-illustration-wrapper">
                                    {getIllustration()}
                                </div>
                            )}
                            {icon && !illustration && (
                                <div className={`${currentSize.icon} empty-state-icon`}>
                                    {icon}
                                </div>
                            )}
                        </>
                    )}

                    {/* Title */}
                    {title && (
                        <h3 className={`empty-state-title ${currentSize.title}`}>
                            {title}
                        </h3>
                    )}

                    {/* Message */}
                    <p className={`empty-state-message ${currentSize.message}`}>
                        {message}
                    </p>

                    {/* Description */}
                    {description && (
                        <p className={`empty-state-description ${currentSize.description}`}>
                            {description}
                        </p>
                    )}

                    {/* Actions */}
                    {(actionText || secondaryActionText) && (
                        <div className="empty-state-actions">
                            {secondaryActionText && onSecondaryAction && (
                                <Button
                                    variant="outline"
                                    size={currentSize.button as any}
                                    onClick={onSecondaryAction}
                                >
                                    {secondaryActionText}
                                </Button>
                            )}
                            {actionText && onAction && (
                                <Button
                                    variant="primary"
                                    size={currentSize.button as any}
                                    onClick={onAction}
                                >
                                    {actionText}
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                /* Container Styles */
                .empty-state-container {
                    transition: all 0.2s ease;
                }

                .empty-state-inner {
                    max-width: 448px;
                    margin: 0 auto;
                }

                /* Size Variants */
                .empty-state-sm {
                    padding: 32px 0;
                }

                .empty-state-md {
                    padding: 48px 0;
                }

                .empty-state-lg {
                    padding: 64px 0;
                }

                .empty-state-xl {
                    padding: 80px 0;
                }

                /* Variant Styles */
                .empty-state-default {
                    text-align: center;
                }

                .empty-state-card {
                    text-align: center;
                    background-color: white;
                    border-radius: 8px;
                    border: 1px solid #e5e7eb;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                    padding: 32px;
                }

                .empty-state-minimal {
                    text-align: left;
                }

                /* Icon Sizes */
                .empty-state-icon-sm {
                    font-size: 30px;
                    margin-bottom: 8px;
                }

                .empty-state-icon-md {
                    font-size: 36px;
                    margin-bottom: 12px;
                }

                .empty-state-icon-lg {
                    font-size: 48px;
                    margin-bottom: 16px;
                }

                .empty-state-icon-xl {
                    font-size: 60px;
                    margin-bottom: 20px;
                }

                .empty-state-icon {
                    color: #9ca3af;
                }

                /* Title Sizes */
                .empty-state-title-sm {
                    font-size: 16px;
                    font-weight: 600;
                    margin-bottom: 8px;
                }

                .empty-state-title-md {
                    font-size: 18px;
                    font-weight: 600;
                    margin-bottom: 8px;
                }

                .empty-state-title-lg {
                    font-size: 20px;
                    font-weight: 600;
                    margin-bottom: 8px;
                }

                .empty-state-title-xl {
                    font-size: 24px;
                    font-weight: 600;
                    margin-bottom: 8px;
                }

                .empty-state-title {
                    color: #111827;
                }

                /* Message Sizes */
                .empty-state-message-sm {
                    font-size: 14px;
                }

                .empty-state-message-md {
                    font-size: 16px;
                }

                .empty-state-message-lg {
                    font-size: 18px;
                }

                .empty-state-message-xl {
                    font-size: 20px;
                }

                .empty-state-message {
                    color: #6b7280;
                    margin: 0;
                }

                /* Description Sizes */
                .empty-state-description-sm {
                    font-size: 12px;
                    margin-top: 8px;
                }

                .empty-state-description-md {
                    font-size: 14px;
                    margin-top: 8px;
                }

                .empty-state-description-lg {
                    font-size: 16px;
                    margin-top: 8px;
                }

                .empty-state-description-xl {
                    font-size: 18px;
                    margin-top: 8px;
                }

                .empty-state-description {
                    color: #9ca3af;
                }

                /* Actions */
                .empty-state-actions {
                    margin-top: 24px;
                    display: flex;
                    gap: 12px;
                    justify-content: center;
                }

                /* Loading Spinner */
                .empty-state-loading {
                    display: flex;
                    justify-content: center;
                    margin-bottom: 16px;
                }

                .empty-state-spinner {
                    animation: spin 1s linear infinite;
                    border-radius: 9999px;
                    height: 48px;
                    width: 48px;
                    border-bottom: 2px solid #3b82f6;
                }

                @keyframes spin {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }

                /* Illustration Styles */
                .empty-state-illustration-wrapper {
                    color: #d1d5db;
                    margin-bottom: 16px;
                    text-align: center;
                }

                .empty-state-illustration {
                    margin: 0 auto;
                    display: block;
                }

                /* Illustration Colors */
                .empty-state-illustration-circle {
                    stroke: #d1d5db;
                }

                .empty-state-illustration-line {
                    stroke: #9ca3af;
                }

                .empty-state-illustration-dot {
                    fill: #d1d5db;
                }

                .empty-state-illustration-curve {
                    stroke: #9ca3af;
                }

                .empty-state-illustration-search-circle {
                    stroke: #d1d5db;
                }

                .empty-state-illustration-search-line {
                    stroke: #9ca3af;
                }

                .empty-state-illustration-search-dot {
                    fill: #d1d5db;
                }

                .empty-state-illustration-search-handle {
                    stroke: #9ca3af;
                }

                .empty-state-illustration-error-circle {
                    stroke: #fca5a5;
                }

                .empty-state-illustration-error-line {
                    stroke: #f87171;
                }

                .empty-state-illustration-error-dot {
                    fill: #f87171;
                }

                .empty-state-illustration-error-cross {
                    stroke: #fca5a5;
                }

                .empty-state-illustration-rect {
                    stroke: #d1d5db;
                }

                .empty-state-illustration-corner {
                    stroke: #9ca3af;
                }

                /* Dark Mode Styles */
                @media (prefers-color-scheme: dark) {
                    .empty-state-card {
                        background-color: #1f2937;
                        border-color: #374151;
                    }

                    .empty-state-title {
                        color: #f9fafb;
                    }

                    .empty-state-message {
                        color: #9ca3af;
                    }

                    .empty-state-description {
                        color: #6b7280;
                    }

                    .empty-state-icon {
                        color: #6b7280;
                    }

                    .empty-state-illustration-wrapper {
                        color: #4b5563;
                    }

                    .empty-state-illustration-circle {
                        stroke: #4b5563;
                    }

                    .empty-state-illustration-line {
                        stroke: #6b7280;
                    }

                    .empty-state-illustration-dot {
                        fill: #4b5563;
                    }

                    .empty-state-illustration-curve {
                        stroke: #6b7280;
                    }

                    .empty-state-illustration-search-circle {
                        stroke: #4b5563;
                    }

                    .empty-state-illustration-search-line {
                        stroke: #6b7280;
                    }

                    .empty-state-illustration-search-dot {
                        fill: #4b5563;
                    }

                    .empty-state-illustration-search-handle {
                        stroke: #6b7280;
                    }

                    .empty-state-illustration-error-circle {
                        stroke: #7f1d1d;
                    }

                    .empty-state-illustration-error-line {
                        stroke: #ef4444;
                    }

                    .empty-state-illustration-error-dot {
                        fill: #ef4444;
                    }

                    .empty-state-illustration-error-cross {
                        stroke: #7f1d1d;
                    }

                    .empty-state-illustration-rect {
                        stroke: #4b5563;
                    }

                    .empty-state-illustration-corner {
                        stroke: #6b7280;
                    }
                }

                /* Responsive Styles */
                @media (max-width: 640px) {
                    .empty-state-card {
                        padding: 24px;
                    }

                    .empty-state-actions {
                        flex-direction: column;
                    }

                    .empty-state-actions button {
                        width: 100%;
                    }
                }
            `}</style>
        </>
    );
};

// Predefined empty state components for common use cases
export const NoDataEmptyState: React.FC<Partial<EmptyStateProps>> = (props) => (
    <EmptyState
        title="No Data Available"
        message="There is no data to display at the moment"
        description="Try adjusting your filters or create new data"
        illustration={true}
        {...props}
    />
);

export const NoSearchResultsEmptyState: React.FC<Partial<EmptyStateProps>> = (props) => (
    <EmptyState
        title="No Results Found"
        message="We couldn't find what you're looking for"
        description="Try adjusting your search or filter criteria"
        illustration={true}
        {...props}
    />
);

export const ErrorEmptyState: React.FC<Partial<EmptyStateProps>> = (props) => (
    <EmptyState
        title="Something Went Wrong"
        message="An error occurred while loading data"
        description="Please try again or contact support if the problem persists"
        variant="card"
        illustration={true}
        {...props}
    />
);

export const NetworkErrorEmptyState: React.FC<Partial<EmptyStateProps>> = (props) => (
    <EmptyState
        title="Network Error"
        message="Unable to connect to the server"
        description="Please check your internet connection and try again"
        actionText="Retry"
        illustration={true}
        {...props}
    />
);

export const EmptyCartEmptyState: React.FC<Partial<EmptyStateProps>> = (props) => (
    <EmptyState
        title="Your Cart is Empty"
        message="Looks like you haven't added any items yet"
        description="Browse our products and add items to get started"
        actionText="Start Shopping"
        icon="🛒"
        {...props}
    />
);

export const EmptyInboxEmptyState: React.FC<Partial<EmptyStateProps>> = (props) => (
    <EmptyState
        title="Inbox Empty"
        message="No messages in your inbox"
        description="When you receive messages, they will appear here"
        icon="📬"
        {...props}
    />
);

export default EmptyState;