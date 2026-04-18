// frontend/src/hooks/useApi.ts
import { useState, useCallback, useRef, useEffect } from 'react';

export interface UseApiOptions<T, P = any> {
    /** Initial data value */
    initialData?: T | null;
    /** Auto-call API on mount */
    immediate?: boolean;
    /** Parameters for immediate call */
    immediateParams?: P;
    /** Whether to keep previous data when loading */
    keepPreviousData?: boolean;
    /** Debounce time in ms */
    debounceMs?: number;
    /** Retry configuration */
    retry?: {
        count?: number;
        delay?: number;
        onRetry?: (attempt: number, error: any) => void;
    };
    /** Cache configuration */
    cache?: {
        key: string;
        ttl?: number; // Time to live in ms
    };
    /** Success callback */
    onSuccess?: (data: T) => void;
    /** Error callback */
    onError?: (error: any) => void;
    /** Finally callback */
    onFinally?: () => void;
}

export interface UseApiReturn<T, P> {
    /** Response data */
    data: T | null;
    /** Loading state */
    loading: boolean;
    /** Error message */
    error: string | null;
    /** Original error object */
    errorObject: any | null;
    /** Function to call the API */
    callApi: (params?: P, options?: { silent?: boolean }) => Promise<T>;
    /** Function to reset state */
    reset: () => void;
    /** Function to set data manually */
    setData: (data: T | null) => void;
    /** Function to refetch with last params */
    refetch: () => Promise<T>;
    /** Function to clear error */
    clearError: () => void;
    /** Whether the request was successful */
    isSuccess: boolean;
    /** Timestamp of last successful fetch */
    lastFetched: number | null;
}

// Simple in-memory cache
const cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

export const useApi = <T, P = any>(
    apiFunc: (params?: P) => Promise<T>,
    options: UseApiOptions<T, P> = {}
): UseApiReturn<T, P> => {
    const {
        initialData = null,
        immediate = false,
        immediateParams,
        keepPreviousData = false,
        debounceMs = 300,
        retry,
        cache: cacheConfig,
        onSuccess,
        onError,
        onFinally,
    } = options;

    const [data, setData] = useState<T | null>(initialData);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [errorObject, setErrorObject] = useState<any | null>(null);
    const [isSuccess, setIsSuccess] = useState(false);
    const [lastFetched, setLastFetched] = useState<number | null>(null);

    const lastParamsRef = useRef<P | undefined>(undefined);
    const abortControllerRef = useRef<AbortController | null>(null);
    const retryCountRef = useRef(0);
    const isMountedRef = useRef(true);
    const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Cleanup on unmount
    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

    // Check cache before making request
    const checkCache = useCallback(
        (params?: P): T | null => {
            if (!cacheConfig) return null;

            const cacheKey = `${cacheConfig.key}_${JSON.stringify(params)}`;
            const cached = cache.get(cacheKey);

            if (cached) {
                const isExpired = Date.now() - cached.timestamp > (cached.ttl || cacheConfig.ttl || 0);
                if (!isExpired) {
                    return cached.data as T;
                }
                cache.delete(cacheKey);
            }
            return null;
        },
        [cacheConfig]
    );

    // Save to cache
    const saveToCache = useCallback(
        (params: P | undefined, responseData: T) => {
            if (!cacheConfig) return;

            const cacheKey = `${cacheConfig.key}_${JSON.stringify(params)}`;
            cache.set(cacheKey, {
                data: responseData,
                timestamp: Date.now(),
                ttl: cacheConfig.ttl || 5 * 60 * 1000, // Default 5 minutes
            });
        },
        [cacheConfig]
    );

    // Execute API call with retry logic
    const executeApiCall = async (
        params?: P,
        silent: boolean = false
    ): Promise<T> => {
        // Check cache
        const cachedData = checkCache(params);
        if (cachedData) {
            if (!silent) {
                setData(cachedData);
                setIsSuccess(true);
            }
            return cachedData;
        }

        // Abort previous request
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }

        const abortController = new AbortController();
        abortControllerRef.current = abortController;

        try {
            const response = await apiFunc(params);

            // Check if component is still mounted
            if (!isMountedRef.current) throw new Error('Component unmounted');

            // Save to cache
            saveToCache(params, response);

            return response;
        } catch (error: any) {
            if (error?.name === 'AbortError') {
                throw new Error('Request cancelled');
            }
            throw error;
        } finally {
            if (abortControllerRef.current === abortController) {
                abortControllerRef.current = null;
            }
        }
    };

    // Retry logic
    const executeWithRetry = async (
        params?: P,
        silent: boolean = false
    ): Promise<T> => {
        const retryConfig = retry || { count: 0, delay: 1000 };
        const maxRetries = retryConfig.count || 0;
        const retryDelay = retryConfig.delay || 1000;

        try {
            return await executeApiCall(params, silent);
        } catch (error) {
            if (retryCountRef.current < maxRetries) {
                retryCountRef.current++;
                retryConfig.onRetry?.(retryCountRef.current, error);

                await new Promise(resolve => setTimeout(resolve, retryDelay * retryCountRef.current));
                return executeWithRetry(params, silent);
            }
            retryCountRef.current = 0;
            throw error;
        }
    };

    const callApi = useCallback(
        async (params?: P, { silent = false }: { silent?: boolean } = {}) => {
            // Debounce logic
            if (debounceMs > 0) {
                return new Promise<T>((resolve, reject) => {
                    if (debounceTimerRef.current) {
                        clearTimeout(debounceTimerRef.current);
                    }

                    debounceTimerRef.current = setTimeout(async () => {
                        try {
                            const result = await callApiInternal(params, silent);
                            resolve(result);
                        } catch (error) {
                            reject(error);
                        }
                    }, debounceMs);
                });
            }

            return callApiInternal(params, silent);
        },
        [debounceMs]
    );

    const callApiInternal = async (params?: P, silent: boolean = false): Promise<T> => {
        if (!silent) {
            if (!keepPreviousData) {
                setData(null);
            }
            setLoading(true);
            setError(null);
            setErrorObject(null);
            setIsSuccess(false);
        }

        lastParamsRef.current = params;

        try {
            const response = await (retry ? executeWithRetry(params, silent) : executeApiCall(params, silent));

            if (isMountedRef.current) {
                if (!silent) {
                    setData(response);
                    setError(null);
                    setErrorObject(null);
                    setIsSuccess(true);
                    setLastFetched(Date.now());
                }
                onSuccess?.(response);
            }

            return response;
        } catch (err: any) {
            if (isMountedRef.current) {
                const errorMessage = err?.response?.data?.message || err?.message || 'API Error';
                if (!silent) {
                    setError(errorMessage);
                    setErrorObject(err);
                    setIsSuccess(false);
                }
                onError?.(err);
            }
            throw err;
        } finally {
            if (isMountedRef.current && !silent) {
                setLoading(false);
                onFinally?.();
            }
        }
    };

    const reset = useCallback(() => {
        setData(initialData);
        setLoading(false);
        setError(null);
        setErrorObject(null);
        setIsSuccess(false);
        setLastFetched(null);
        retryCountRef.current = 0;
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
    }, [initialData]);

    const refetch = useCallback(async () => {
        return callApi(lastParamsRef.current);
    }, [callApi]);

    const clearError = useCallback(() => {
        setError(null);
        setErrorObject(null);
    }, []);

    // Auto-fetch on mount
    useEffect(() => {
        if (immediate) {
            callApi(immediateParams);
        }
    }, []); // Empty dependency array to run only once

    return {
        data,
        loading,
        error,
        errorObject,
        callApi,
        reset,
        setData,
        refetch,
        clearError,
        isSuccess,
        lastFetched,
    };
};

// Helper function to create a cancellable API call
export const createCancellableApi = <T>(
    apiFunc: (signal: AbortSignal, ...args: any[]) => Promise<T>
) => {
    let abortController: AbortController | null = null;

    const cancellableApi = async (...args: any[]): Promise<T> => {
        if (abortController) {
            abortController.abort();
        }
        abortController = new AbortController();
        return apiFunc(abortController.signal, ...args);
    };

    const cancel = () => {
        if (abortController) {
            abortController.abort();
            abortController = null;
        }
    };

    return { call: cancellableApi, cancel };
};

export const clearApiCache = () => {
    cache.clear();
};

export default useApi;