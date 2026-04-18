// frontend/src/hooks/useNotification.ts
import { useState, useCallback, useRef, useEffect } from 'react';

export type NotificationType = 'success' | 'error' | 'info' | 'warning' | 'loading';
export type NotificationPosition = 'top-right' | 'top-left' | 'top-center' | 'bottom-right' | 'bottom-left' | 'bottom-center';

export interface Notification {
    id: string;
    message: string;
    type: NotificationType;
    duration?: number;
    title?: string;
    action?: {
        label: string;
        onClick: () => void;
    };
    dismissible?: boolean;
    position?: NotificationPosition;
}

export interface UseNotificationOptions {
    /** Default duration in ms (default: 3000) */
    defaultDuration?: number;
    /** Default position (default: 'top-right') */
    defaultPosition?: NotificationPosition;
    /** Maximum number of notifications to show at once */
    maxNotifications?: number;
    /** Whether to show progress bar */
    showProgress?: boolean;
}

export interface UseNotificationReturn {
    /** Current notification message */
    message: string | null;
    /** Current notification type */
    type: NotificationType;
    /** Current notification title */
    title: string | null;
    /** Queue of notifications */
    notifications: Notification[];
    /** Show a notification */
    show: (msg: string, msgType?: NotificationType, duration?: number, title?: string) => void;
    /** Show success notification */
    success: (msg: string, duration?: number, title?: string) => void;
    /** Show error notification */
    error: (msg: string, duration?: number, title?: string) => void;
    /** Show info notification */
    info: (msg: string, duration?: number, title?: string) => void;
    /** Show warning notification */
    warning: (msg: string, duration?: number, title?: string) => void;
    /** Show loading notification (doesn't auto-dismiss) */
    loading: (msg: string, title?: string) => string;
    /** Update loading notification */
    updateLoading: (id: string, msg: string, type?: Exclude<NotificationType, 'loading'>) => void;
    /** Show custom notification */
    notify: (notification: Omit<Notification, 'id'>) => string;
    /** Hide current notification */
    hide: () => void;
    /** Hide notification by id */
    hideById: (id: string) => void;
    /** Clear all notifications */
    clearAll: () => void;
    /** Promise-based notification */
    promise: <T>(
        promise: Promise<T>,
        options: {
            loading: string;
            success: string | ((data: T) => string);
            error: string | ((error: any) => string);
        }
    ) => Promise<T>;
}

export const useNotification = (options: UseNotificationOptions = {}): UseNotificationReturn => {
    const {
        defaultDuration = 3000,
        defaultPosition = 'top-right',
        maxNotifications = 5,
        showProgress = true,
    } = options;

    const [message, setMessage] = useState<string | null>(null);
    const [type, setType] = useState<NotificationType>('info');
    const [title, setTitle] = useState<string | null>(null);
    const [notifications, setNotifications] = useState<Notification[]>([]);

    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const loadingIdsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

    // Clear timeout on unmount
    useEffect(() => {
        return () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
            loadingIdsRef.current.forEach(timeout => clearTimeout(timeout));
            loadingIdsRef.current.clear();
        };
    }, []);

    // Generate unique ID
    const generateId = useCallback((): string => {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }, []);

    // Show single notification (simple mode)
    const show = useCallback((
        msg: string,
        msgType: NotificationType = 'info',
        duration: number = defaultDuration,
        notificationTitle?: string
    ) => {
        // Clear previous timeout
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        setMessage(msg);
        setType(msgType);
        setTitle(notificationTitle || null);

        if (msgType !== 'loading' && duration > 0) {
            timeoutRef.current = setTimeout(() => {
                setMessage(null);
                setTitle(null);
            }, duration);
        }
    }, [defaultDuration]);

    // Add notification to queue
    const notify = useCallback((notification: Omit<Notification, 'id'>): string => {
        const id = generateId();
        const newNotification: Notification = {
            ...notification,
            id,
            duration: notification.duration ?? defaultDuration,
            position: notification.position ?? defaultPosition,
            dismissible: notification.dismissible ?? true,
        };

        setNotifications(prev => {
            const updated = [...prev, newNotification];
            // Limit number of notifications
            if (updated.length > maxNotifications) {
                return updated.slice(-maxNotifications);
            }
            return updated;
        });

        // Auto-dismiss if duration > 0
        if (newNotification.duration && newNotification.duration > 0 && newNotification.type !== 'loading') {
            const timeout = setTimeout(() => {
                setNotifications(prev => prev.filter(n => n.id !== id));
                loadingIdsRef.current.delete(id);
            }, newNotification.duration);

            loadingIdsRef.current.set(id, timeout);
        }

        return id;
    }, [generateId, defaultDuration, defaultPosition, maxNotifications]);

    // Success notification
    const success = useCallback((msg: string, duration?: number, notificationTitle?: string) => {
        show(msg, 'success', duration, notificationTitle);
        notify({
            message: msg,
            type: 'success',
            duration,
            title: notificationTitle,
        });
    }, [show, notify]);

    // Error notification
    const error = useCallback((msg: string, duration?: number, notificationTitle?: string) => {
        show(msg, 'error', duration, notificationTitle);
        notify({
            message: msg,
            type: 'error',
            duration,
            title: notificationTitle,
        });
    }, [show, notify]);

    // Info notification
    const info = useCallback((msg: string, duration?: number, notificationTitle?: string) => {
        show(msg, 'info', duration, notificationTitle);
        notify({
            message: msg,
            type: 'info',
            duration,
            title: notificationTitle,
        });
    }, [show, notify]);

    // Warning notification
    const warning = useCallback((msg: string, duration?: number, notificationTitle?: string) => {
        show(msg, 'warning', duration, notificationTitle);
        notify({
            message: msg,
            type: 'warning',
            duration,
            title: notificationTitle,
        });
    }, [show, notify]);

    // Loading notification
    const loading = useCallback((msg: string, notificationTitle?: string): string => {
        const id = generateId();
        const newNotification: Notification = {
            id,
            message: msg,
            type: 'loading',
            title: notificationTitle,
            duration: 0, // Never auto-dismiss
            dismissible: false,
            position: defaultPosition,
        };

        setNotifications(prev => [...prev, newNotification]);
        show(msg, 'loading', 0, notificationTitle);

        return id;
    }, [generateId, defaultPosition, show]);

    // Update loading notification
    const updateLoading = useCallback((
        id: string,
        msg: string,
        newType: Exclude<NotificationType, 'loading'> = 'success'
    ) => {
        // Clear timeout
        const timeout = loadingIdsRef.current.get(id);
        if (timeout) {
            clearTimeout(timeout);
            loadingIdsRef.current.delete(id);
        }

        // Update notification
        setNotifications(prev =>
            prev.map(notif =>
                notif.id === id
                    ? { ...notif, message: msg, type: newType, duration: defaultDuration }
                    : notif
            )
        );

        // Auto-dismiss after duration
        const autoTimeout = setTimeout(() => {
            setNotifications(prev => prev.filter(n => n.id !== id));
        }, defaultDuration);

        loadingIdsRef.current.set(id, autoTimeout);

        // Update simple mode
        setMessage(msg);
        setType(newType);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
            setMessage(null);
            setTitle(null);
        }, defaultDuration);
    }, [defaultDuration]);

    // Hide current notification
    const hide = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
        setMessage(null);
        setTitle(null);
    }, []);

    // Hide notification by id
    const hideById = useCallback((id: string) => {
        const timeout = loadingIdsRef.current.get(id);
        if (timeout) {
            clearTimeout(timeout);
            loadingIdsRef.current.delete(id);
        }
        setNotifications(prev => prev.filter(n => n.id !== id));

        // Also clear simple mode if it's the current notification
        setMessage(null);
        setTitle(null);
    }, []);

    // Clear all notifications
    const clearAll = useCallback(() => {
        loadingIdsRef.current.forEach(timeout => clearTimeout(timeout));
        loadingIdsRef.current.clear();
        setNotifications([]);
        setMessage(null);
        setTitle(null);
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
    }, []);

    // Promise-based notification
    const promise = useCallback(async <T,>(
        promise: Promise<T>,
        options: {
            loading: string;
            success: string | ((data: T) => string);
            error: string | ((error: any) => string);
        }
    ): Promise<T> => {
        const id = loading(options.loading);

        try {
            const result = await promise;
            const successMsg = typeof options.success === 'function'
                ? options.success(result)
                : options.success;
            updateLoading(id, successMsg, 'success');
            return result;
        } catch (err) {
            const errorMsg = typeof options.error === 'function'
                ? options.error(err)
                : options.error;
            updateLoading(id, errorMsg, 'error');
            throw err;
        }
    }, [loading, updateLoading]);

    return {
        message,
        type,
        title,
        notifications,
        show,
        success,
        error,
        info,
        warning,
        loading,
        updateLoading,
        notify,
        hide,
        hideById,
        clearAll,
        promise,
    };
};

// Utility hook for toast notifications with auto-dismiss
export const useToast = (duration: number = 3000) => {
    const { success, error, info, warning } = useNotification({ defaultDuration: duration });

    return {
        success,
        error,
        info,
        warning,
    };
};

// Hook for sequential notifications
export const useSequentialNotifications = () => {
    const [queue, setQueue] = useState<Notification[]>([]);
    const [isShowing, setIsShowing] = useState(false);
    const { notify, hideById } = useNotification();

    const addToQueue = useCallback((notification: Omit<Notification, 'id'>) => {
        const id = `${Date.now()}-${Math.random()}`;
        setQueue(prev => [...prev, { ...notification, id }]);
    }, []);

    useEffect(() => {
        if (queue.length > 0 && !isShowing) {
            setIsShowing(true);
            const current = queue[0];

            const id = notify(current);

            const timeout = setTimeout(() => {
                hideById(id);
                setQueue(prev => prev.slice(1));
                setIsShowing(false);
            }, current.duration || 3000);

            return () => clearTimeout(timeout);
        }
    }, [queue, isShowing, notify, hideById]);

    return { addToQueue };
};

export default useNotification;