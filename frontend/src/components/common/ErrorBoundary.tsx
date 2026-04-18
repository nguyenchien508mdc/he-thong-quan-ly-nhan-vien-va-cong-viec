// frontend/src/components/common/ErrorBoundary.tsx
import React, { Component } from 'react';
import type { ErrorInfo } from 'react';
import Button from '../ui/Button';

export interface ErrorBoundaryProps {
    children: React.ReactNode;
    fallback?: React.ReactNode;
    fallbackRender?: (props: { error: Error; resetErrorBoundary: () => void }) => React.ReactNode;
    onError?: (error: Error, errorInfo: ErrorInfo) => void;
    onReset?: () => void;
    resetKeys?: any[];
    showDetails?: boolean;
}

export interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
        };
    }

    static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
        return {
            hasError: true,
            error,
        };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
        this.setState({ errorInfo });

        if (process.env.NODE_ENV === 'development') {
            console.error('ErrorBoundary caught an error:', error, errorInfo);
        }

        this.props.onError?.(error, errorInfo);
    }

    componentDidUpdate(prevProps: ErrorBoundaryProps): void {
        const { resetKeys } = this.props;
        const { hasError } = this.state;

        if (hasError && resetKeys && prevProps.resetKeys) {
            if (resetKeys.some((key, index) => key !== prevProps.resetKeys?.[index])) {
                this.reset();
            }
        }
    }

    reset = (): void => {
        this.setState({
            hasError: false,
            error: null,
            errorInfo: null,
        });
        this.props.onReset?.();
    };

    handleRefresh = (): void => {
        window.location.reload();
    };

    handleGoBack = (): void => {
        window.history.back();
    };

    handleReset = (): void => {
        this.reset();
    };

    renderDefaultFallback(): React.ReactNode {
        const { error, errorInfo } = this.state;
        const { showDetails = process.env.NODE_ENV === 'development' } = this.props;
        const isDevelopment = process.env.NODE_ENV === 'development';

        return (
            <>
                <div className="error-boundary-container">
                    <div className="error-boundary-card">
                        {/* Header */}
                        <div className="error-boundary-header">
                            <div className="error-boundary-header-content">
                                <div className="error-boundary-icon-wrapper">
                                    <svg className="error-boundary-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                </div>
                                <h2 className="error-boundary-title">
                                    Something went wrong
                                </h2>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="error-boundary-content">
                            <p className="error-boundary-message">
                                An unexpected error occurred. Our team has been notified and is working on a fix.
                            </p>

                            {/* Error details (development only) */}
                            {showDetails && error && (
                                <div className="error-boundary-details">
                                    <details className="error-boundary-details-summary">
                                        <summary className="error-boundary-summary">
                                            Error Details
                                        </summary>
                                        <div className="error-boundary-error-info">
                                            <p className="error-boundary-error-text">
                                                {error.toString()}
                                            </p>
                                            {errorInfo && isDevelopment && (
                                                <pre className="error-boundary-stack-trace">
                                                    {errorInfo.componentStack}
                                                </pre>
                                            )}
                                        </div>
                                    </details>
                                </div>
                            )}
                        </div>

                        {/* Actions */}
                        <div className="error-boundary-actions">
                            <Button variant="outline" onClick={this.handleGoBack}>
                                Go Back
                            </Button>
                            <Button variant="primary" onClick={this.handleRefresh}>
                                Refresh Page
                            </Button>
                        </div>
                    </div>
                </div>

                <style>{`
                    .error-boundary-container {
                        min-height: 100vh;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        background-color: #f9fafb;
                        padding: 16px;
                    }

                    .error-boundary-card {
                        max-width: 448px;
                        width: 100%;
                        background-color: white;
                        border-radius: 8px;
                        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                        overflow: hidden;
                    }

                    .error-boundary-header {
                        background-color: #fef2f2;
                        padding: 24px 24px 16px 24px;
                        border-bottom: 1px solid #fecaca;
                    }

                    .error-boundary-header-content {
                        display: flex;
                        align-items: center;
                        gap: 12px;
                    }

                    .error-boundary-icon-wrapper {
                        flex-shrink: 0;
                    }

                    .error-boundary-icon {
                        height: 32px;
                        width: 32px;
                        color: #dc2626;
                    }

                    .error-boundary-title {
                        font-size: 20px;
                        font-weight: 600;
                        color: #991b1b;
                        margin: 0;
                    }

                    .error-boundary-content {
                        padding: 24px;
                    }

                    .error-boundary-message {
                        color: #4b5563;
                        margin-bottom: 16px;
                        line-height: 1.5;
                    }

                    .error-boundary-details {
                        margin-top: 16px;
                    }

                    .error-boundary-details-summary {
                        background-color: #f9fafb;
                        border-radius: 8px;
                        padding: 12px;
                    }

                    .error-boundary-summary {
                        font-size: 14px;
                        font-weight: 500;
                        color: #374151;
                        cursor: pointer;
                    }

                    .error-boundary-error-info {
                        margin-top: 8px;
                        display: flex;
                        flex-direction: column;
                        gap: 8px;
                    }

                    .error-boundary-error-text {
                        font-size: 14px;
                        color: #dc2626;
                        font-family: monospace;
                    }

                    .error-boundary-stack-trace {
                        font-size: 12px;
                        color: #6b7280;
                        overflow: auto;
                        max-height: 192px;
                        padding: 8px;
                        background-color: #f3f4f6;
                        border-radius: 4px;
                        font-family: monospace;
                    }

                    .error-boundary-actions {
                        background-color: #f9fafb;
                        padding: 16px 24px;
                        display: flex;
                        gap: 12px;
                    }

                    /* Dark Mode */
                    @media (prefers-color-scheme: dark) {
                        .error-boundary-container {
                            background-color: #111827;
                        }

                        .error-boundary-card {
                            background-color: #1f2937;
                        }

                        .error-boundary-header {
                            background-color: rgba(127, 29, 29, 0.2);
                            border-bottom-color: #991b1b;
                        }

                        .error-boundary-icon {
                            color: #f87171;
                        }

                        .error-boundary-title {
                            color: #fecaca;
                        }

                        .error-boundary-message {
                            color: #d1d5db;
                        }

                        .error-boundary-details-summary {
                            background-color: #111827;
                        }

                        .error-boundary-summary {
                            color: #9ca3af;
                        }

                        .error-boundary-error-text {
                            color: #f87171;
                        }

                        .error-boundary-stack-trace {
                            color: #9ca3af;
                            background-color: #374151;
                        }

                        .error-boundary-actions {
                            background-color: rgba(17, 24, 39, 0.5);
                        }
                    }

                    @media (max-width: 640px) {
                        .error-boundary-header {
                            padding: 20px;
                        }

                        .error-boundary-content {
                            padding: 20px;
                        }

                        .error-boundary-actions {
                            flex-direction: column;
                        }

                        .error-boundary-actions button {
                            width: 100%;
                        }
                    }
                `}</style>
            </>
        );
    }

    renderMinimalFallback(): React.ReactNode {
        const { error } = this.state;

        return (
            <>
                <div className="error-minimal-container">
                    <div className="error-minimal-content">
                        <div className="error-minimal-header">
                            <svg className="error-minimal-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <span className="error-minimal-text">Failed to load component</span>
                        </div>
                        {error && process.env.NODE_ENV === 'development' && (
                            <p className="error-minimal-error">{error.message}</p>
                        )}
                    </div>
                </div>

                <style>{`
                    .error-minimal-container {
                        padding: 16px;
                        background-color: #fef2f2;
                        border: 1px solid #fecaca;
                        border-radius: 8px;
                    }

                    .error-minimal-content {
                        display: flex;
                        flex-direction: column;
                        gap: 8px;
                    }

                    .error-minimal-header {
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        color: #991b1b;
                    }

                    .error-minimal-icon {
                        height: 20px;
                        width: 20px;
                    }

                    .error-minimal-text {
                        font-size: 14px;
                        font-weight: 500;
                    }

                    .error-minimal-error {
                        margin-top: 8px;
                        font-size: 12px;
                        color: #dc2626;
                        font-family: monospace;
                    }

                    @media (prefers-color-scheme: dark) {
                        .error-minimal-container {
                            background-color: rgba(127, 29, 29, 0.2);
                            border-color: #991b1b;
                        }

                        .error-minimal-header {
                            color: #fecaca;
                        }

                        .error-minimal-error {
                            color: #f87171;
                        }
                    }
                `}</style>
            </>
        );
    }

    renderCardFallback(): React.ReactNode {
        const { error } = this.state;

        return (
            <>
                <div className="error-card-container">
                    <div className="error-card-icon-wrapper">
                        <svg className="error-card-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h3 className="error-card-title">Component Error</h3>
                    <p className="error-card-message">There was an error loading this component.</p>
                    {error && process.env.NODE_ENV === 'development' && (
                        <p className="error-card-error">{error.message}</p>
                    )}
                    <Button variant="outline" onClick={this.handleReset} size="sm">
                        Try Again
                    </Button>
                </div>

                <style>{`
                    .error-card-container {
                        text-align: center;
                        padding: 48px 16px;
                    }

                    .error-card-icon-wrapper {
                        margin: 0 auto;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        height: 96px;
                        width: 96px;
                        border-radius: 9999px;
                        background-color: #fef2f2;
                        margin-bottom: 16px;
                    }

                    .error-card-icon {
                        height: 48px;
                        width: 48px;
                        color: #dc2626;
                    }

                    .error-card-title {
                        font-size: 18px;
                        font-weight: 500;
                        color: #111827;
                        margin-bottom: 8px;
                    }

                    .error-card-message {
                        color: #6b7280;
                        margin-bottom: 16px;
                    }

                    .error-card-error {
                        font-size: 14px;
                        color: #dc2626;
                        margin-bottom: 16px;
                        font-family: monospace;
                    }

                    @media (prefers-color-scheme: dark) {
                        .error-card-icon-wrapper {
                            background-color: rgba(127, 29, 29, 0.2);
                        }

                        .error-card-icon {
                            color: #f87171;
                        }

                        .error-card-title {
                            color: #f9fafb;
                        }

                        .error-card-message {
                            color: #9ca3af;
                        }

                        .error-card-error {
                            color: #f87171;
                        }
                    }
                `}</style>
            </>
        );
    }

    render(): React.ReactNode {
        const { hasError } = this.state;
        const { children, fallback, fallbackRender } = this.props;

        if (!hasError) {
            return children;
        }

        if (fallbackRender) {
            return fallbackRender({
                error: this.state.error!,
                resetErrorBoundary: this.reset,
            });
        }

        if (fallback) {
            return fallback;
        }

        if (typeof window !== 'undefined' && window.location.pathname.includes('/embed')) {
            return this.renderMinimalFallback();
        }

        if (typeof window !== 'undefined' && window.location.pathname.includes('/card')) {
            return this.renderCardFallback();
        }

        return this.renderDefaultFallback();
    }
}

// HOC to wrap components with ErrorBoundary
export const withErrorBoundary = <P extends object>(
    Component: React.ComponentType<P>,
    errorBoundaryProps?: Omit<ErrorBoundaryProps, 'children'>
): React.FC<P> => {
    const displayName = Component.displayName || Component.name || 'Component';

    const WrappedComponent: React.FC<P> = (props) => (
        <ErrorBoundary {...errorBoundaryProps}>
            <Component {...props} />
        </ErrorBoundary>
    );

    WrappedComponent.displayName = `withErrorBoundary(${displayName})`;

    return WrappedComponent;
};

// Hook to use ErrorBoundary context
export const useErrorBoundary = () => {
    const [error, setError] = React.useState<Error | null>(null);

    const showError = React.useCallback((err: Error) => {
        setError(err);
    }, []);

    const resetError = React.useCallback(() => {
        setError(null);
    }, []);

    return { error, showError, resetError };
};

// Component for testing error boundaries
export const ErrorThrower: React.FC<{ shouldThrow?: boolean; message?: string }> = ({
    shouldThrow = true,
    message = 'Test error'
}) => {
    if (shouldThrow) {
        throw new Error(message);
    }
    return null;
};

export default ErrorBoundary;