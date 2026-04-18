import { Request, Response, NextFunction } from 'express';
import morgan from 'morgan';
import { logger, logHTTP, logAPIRequest, isDevelopment, isProduction } from '../utils';

// ==================== Types ====================

interface RequestLogInfo {
    method: string;
    url: string;
    query: any;
    params: any;
    body: any;
    headers: any;
    ip: string;
    userAgent: string;
    userId?: number;
    timestamp: string;
}

interface ResponseLogInfo {
    statusCode: number;
    responseTime: number;
    contentLength: string;
    timestamp: string;
}

// ==================== Morgan Configuration ====================

/**
 * Morgan token for response time
 */
morgan.token('response-time-ms', (req: Request, res: Response) => {
    const responseTime = res.getHeader('X-Response-Time');
    return responseTime ? `${responseTime}ms` : '-';
});

/**
 * Morgan token for user ID
 */
morgan.token('user-id', (req: Request & { user?: any }) => {
    return req.user?.id || '-';
});

/**
 * Morgan token for request body (development only)
 */
morgan.token('body', (req: Request) => {
    if (isDevelopment() && req.method !== 'GET') {
        return JSON.stringify(req.body);
    }
    return '-';
});

/**
 * Morgan token for query parameters
 */
morgan.token('query', (req: Request) => {
    if (Object.keys(req.query).length > 0) {
        return JSON.stringify(req.query);
    }
    return '-';
});

/**
 * Morgan format for development
 */
const devFormat = ':method :url :status :response-time-ms - :response-time ms - :user-id - :body';

/**
 * Morgan format for production (combined format with additional fields)
 */
const prodFormat = ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" :response-time-ms - :user-id';

/**
 * Morgan format for detailed logging
 */
const detailedFormat = ':method :url :status :response-time-ms :user-id - :query - :body';

// ==================== Morgan Stream ====================

/**
 * Custom stream for morgan to use Winston logger
 */
export const morganStream = {
    write: (message: string) => {
        // Remove newline character
        const cleanMessage = message.trim();

        // Parse morgan message and log to Winston
        const parts = cleanMessage.split(' ');
        if (parts.length >= 3) {
            const method = parts[0];
            const url = parts[1];
            const status = parseInt(parts[2]);
            const responseTime = parseInt(parts[3]?.replace('ms', '') || '0');

            logHTTP(method, url, status, responseTime, '-', '-');
        }

        // Also log as info for debugging
        if (isDevelopment()) {
            logger.debug(`Morgan: ${cleanMessage}`);
        }
    }
};

// ==================== Morgan Middleware ====================

/**
 * Morgan middleware for HTTP request logging
 */
export const morganMiddleware = morgan(
    isProduction() ? prodFormat : devFormat,
    { stream: morganStream }
);

// ==================== Request Logging Middleware ====================

/**
 * Log detailed request information
 */
export const logRequest = (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();

    // Store start time in request object for later use
    (req as any).startTime = startTime;

    // Log request
    const requestInfo: RequestLogInfo = {
        method: req.method,
        url: req.originalUrl,
        query: req.query,
        params: req.params,
        body: isDevelopment() ? req.body : undefined,
        headers: isDevelopment() ? {
            'user-agent': req.get('user-agent'),
            'content-type': req.get('content-type'),
            'referer': req.get('referer')
        } : undefined,
        ip: req.ip || '',
        userAgent: req.get('user-agent') || '-',
        userId: (req as any).user?.id,
        timestamp: new Date().toISOString()
    };

    // Log based on request method
    if (req.method === 'GET') {
        logger.debug(`📖 GET Request: ${req.method} ${req.originalUrl}`, requestInfo);
    } else if (req.method === 'POST') {
        logger.info(`📝 POST Request: ${req.method} ${req.originalUrl}`, requestInfo);
    } else if (req.method === 'PUT' || req.method === 'PATCH') {
        logger.info(`✏️ ${req.method} Request: ${req.method} ${req.originalUrl}`, requestInfo);
    } else if (req.method === 'DELETE') {
        logger.warn(`🗑️ DELETE Request: ${req.method} ${req.originalUrl}`, requestInfo);
    } else {
        logger.info(`🔄 ${req.method} Request: ${req.method} ${req.originalUrl}`, requestInfo);
    }

    next();
};

// ==================== Response Logging Middleware ====================

/**
 * Log detailed response information
 */
export const logResponse = (req: Request, res: Response, next: NextFunction): void => {
    // Store original send function
    const originalSend = res.json;
    const originalSendStatus = res.sendStatus;
    const originalEnd = res.end;

    // Override json method
    res.json = function (body: any): Response {
        (res as any).responseBody = body;
        return originalSend.call(this, body);
    };

    // Override sendStatus method
    res.sendStatus = function (statusCode: number): Response {
        (res as any).responseBody = { status: statusCode };
        return originalSendStatus.call(this, statusCode);
    };

    // Override end method
    res.end = function (chunk?: any, encoding?: any, cb?: any): any {
        if (chunk) {
            (res as any).responseBody = chunk;
        }
        return originalEnd.call(this, chunk, encoding, cb);
    };

    // Log when response is finished
    res.on('finish', () => {
        const responseTime = Date.now() - ((req as any).startTime || Date.now());
        const statusCode = res.statusCode;

        const responseInfo: ResponseLogInfo = {
            statusCode,
            responseTime,
            contentLength: res.get('content-length') || '0',
            timestamp: new Date().toISOString()
        };

        // Log based on status code
        if (statusCode >= 500) {
            logger.error(`❌ Response Error: ${statusCode} - ${responseTime}ms`, {
                ...responseInfo,
                url: req.originalUrl,
                method: req.method,
                responseBody: isDevelopment() ? (res as any).responseBody : undefined
            });
        } else if (statusCode >= 400) {
            logger.warn(`⚠️ Response Warning: ${statusCode} - ${responseTime}ms`, {
                ...responseInfo,
                url: req.originalUrl,
                method: req.method,
                responseBody: isDevelopment() ? (res as any).responseBody : undefined
            });
        } else {
            logger.info(`✅ Response Success: ${statusCode} - ${responseTime}ms`, {
                ...responseInfo,
                url: req.originalUrl,
                method: req.method
            });
        }

        // Log API request complete
        logAPIRequest(req, res, responseTime);
    });

    next();
};

// ==================== Performance Logging Middleware ====================

/**
 * Log slow requests (response time > threshold)
 */
export const logSlowRequests = (threshold: number = 1000) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        const startTime = Date.now();

        res.on('finish', () => {
            const responseTime = Date.now() - startTime;

            if (responseTime > threshold) {
                logger.warn(`🐌 Slow Request Detected: ${responseTime}ms`, {
                    method: req.method,
                    url: req.originalUrl,
                    statusCode: res.statusCode,
                    threshold,
                    responseTime,
                    ip: req.ip,
                    userId: (req as any).user?.id
                });
            }
        });

        next();
    };
};

// ==================== Database Query Logging Middleware ====================

/**
 * Log database queries (for debugging)
 */
export const logDatabaseQuery = (query: string, params?: any[], duration?: number): void => {
    if (isDevelopment()) {
        logger.debug(`📊 Database Query: ${query}`, { params, duration });
    }
};

// ==================== Authentication Logging Middleware ====================

/**
 * Log authentication attempts
 */
export const logAuthAttempt = (
    email: string,
    success: boolean,
    ip: string,
    userAgent: string,
    reason?: string
): void => {
    if (success) {
        logger.info(`🔐 Successful login: ${email}`, { email, ip, userAgent });
    } else {
        logger.warn(`🔒 Failed login attempt: ${email}`, {
            email,
            ip,
            userAgent,
            reason: reason || 'Invalid credentials'
        });
    }
};

// ==================== API Usage Logging Middleware ====================

/**
 * Log API usage statistics
 */
export const logAPIUsage = (req: Request, res: Response, next: NextFunction): void => {
    const startTime = Date.now();
    const apiEndpoint = `${req.method} ${req.route?.path || req.originalUrl}`;

    res.on('finish', () => {
        const duration = Date.now() - startTime;

        // Log API usage for analytics
        logger.info(`📊 API Usage: ${apiEndpoint}`, {
            endpoint: apiEndpoint,
            method: req.method,
            statusCode: res.statusCode,
            duration,
            userId: (req as any).user?.id,
            ip: req.ip,
            userAgent: req.get('user-agent'),
            timestamp: new Date().toISOString()
        });
    });

    next();
};

// ==================== Error Logging Middleware ====================

/**
 * Log errors with additional context
 */
export const logError = (err: Error, req: Request, res: Response, next: NextFunction): void => {
    logger.error(`❌ Error: ${err.message}`, {
        error: {
            name: err.name,
            message: err.message,
            stack: isDevelopment() ? err.stack : undefined,
            code: (err as any).code
        },
        request: {
            method: req.method,
            url: req.originalUrl,
            query: req.query,
            params: req.params,
            body: isDevelopment() ? req.body : undefined,
            ip: req.ip,
            userAgent: req.get('user-agent'),
            userId: (req as any).user?.id
        }
    });

    next(err);
};

// ==================== Request Body Logging Middleware ====================

/**
 * Log request body for specific endpoints (useful for debugging)
 */
export const logRequestBody = (endpoints: string[] = []) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        const shouldLog = endpoints.length === 0 || endpoints.some(endpoint => req.originalUrl.includes(endpoint));

        if (shouldLog && req.method !== 'GET' && isDevelopment()) {
            logger.debug(`📦 Request Body for ${req.method} ${req.originalUrl}:`, {
                body: req.body,
                contentType: req.get('content-type')
            });
        }

        next();
    };
};

// ==================== Session Logging Middleware ====================

/**
 * Log session creation and destruction
 */
export const logSession = (userId: number, action: 'create' | 'destroy' | 'expire', sessionId?: string): void => {
    logger.info(`🔄 Session ${action}: User ${userId}`, {
        userId,
        action,
        sessionId,
        timestamp: new Date().toISOString()
    });
};

// ==================== File Upload Logging Middleware ====================

/**
 * Log file uploads
 */
export const logFileUpload = (
    filename: string,
    size: number,
    userId: number,
    fileType: string,
    success: boolean
): void => {
    const logLevel = success ? 'info' : 'warn';
    const emoji = success ? '📁' : '❌';

    logger[logLevel](`${emoji} File Upload ${success ? 'Success' : 'Failed'}: ${filename}`, {
        filename,
        size,
        sizeFormatted: (size / 1024).toFixed(2) + ' KB',
        userId,
        fileType,
        success,
        timestamp: new Date().toISOString()
    });
};

// ==================== External API Call Logging Middleware ====================

/**
 * Log external API calls
 */
export const logExternalAPI = (
    service: string,
    endpoint: string,
    method: string,
    duration: number,
    statusCode: number,
    success: boolean
): void => {
    const emoji = success ? '🌐' : '⚠️';
    const logLevel = success ? 'info' : 'error';

    logger[logLevel](`${emoji} External API Call: ${service} - ${method} ${endpoint}`, {
        service,
        endpoint,
        method,
        duration: `${duration}ms`,
        statusCode,
        success,
        timestamp: new Date().toISOString()
    });
};

// ==================== Business Event Logging Middleware ====================

/**
 * Log business events (e.g., employee created, task completed)
 */
export const logBusinessEvent = (
    event: string,
    entityType: string,
    entityId: number,
    userId: number,
    details?: any
): void => {
    logger.info(`💼 Business Event: ${event}`, {
        event,
        entityType,
        entityId,
        userId,
        details,
        timestamp: new Date().toISOString()
    });
};

// ==================== Security Event Logging Middleware ====================

/**
 * Log security events (e.g., suspicious activity, permission denied)
 */
export const logSecurityEvent = (
    event: string,
    userId: number | null,
    ip: string,
    details?: any,
    severity: 'low' | 'medium' | 'high' = 'medium'
): void => {
    const emoji = severity === 'high' ? '🚨' : severity === 'medium' ? '⚠️' : 'ℹ️';
    const logLevel = severity === 'high' ? 'error' : severity === 'medium' ? 'warn' : 'info';

    logger[logLevel](`${emoji} Security Event: ${event}`, {
        event,
        userId,
        ip,
        severity,
        details,
        timestamp: new Date().toISOString()
    });
};

// ==================== Health Check Logging Middleware ====================

/**
 * Log health check requests (reduce logging noise)
 */
export const logHealthCheck = (req: Request, res: Response, next: NextFunction): void => {
    if (req.originalUrl === '/health' || req.originalUrl === '/healthz') {
        // Don't log health checks in production to reduce noise
        if (!isProduction()) {
            logger.debug(`💚 Health Check: ${req.method} ${req.originalUrl}`);
        }
        next();
    } else {
        next();
    }
};

// ==================== Combined Logging Middleware ====================

/**
 * Combined logging middleware that includes all logging features
 */
export const combinedLoggingMiddleware = [
    logHealthCheck,
    morganMiddleware,
    logRequest,
    logResponse,
    logSlowRequests(2000), // Log requests slower than 2 seconds
    logAPIUsage,
    logRequestBody(['/api/employees', '/api/tasks']) // Log body for specific endpoints
];

export interface LoggingMiddleware {
    morganMiddleware: typeof morganMiddleware;
    morganStream: typeof morganStream;

    logRequest: (req: Request, res: Response, next: NextFunction) => void;
    logResponse: (req: Request, res: Response, next: NextFunction) => void;
    logSlowRequests: (threshold?: number) => (req: Request, res: Response, next: NextFunction) => void;

    logDatabaseQuery: (query: string, params?: any[], duration?: number) => void;
    logAuthAttempt: (email: string, success: boolean, ip: string, userAgent: string, reason?: string) => void;

    logAPIUsage: (req: Request, res: Response, next: NextFunction) => void;
    logError: (err: Error, req: Request, res: Response, next: NextFunction) => void;

    logRequestBody: (endpoints?: string[]) => (req: Request, res: Response, next: NextFunction) => void;

    logSession: (userId: number, action: 'create' | 'destroy' | 'expire', sessionId?: string) => void;

    logFileUpload: (filename: string, size: number, userId: number, fileType: string, success: boolean) => void;

    logExternalAPI: (
        service: string,
        endpoint: string,
        method: string,
        duration: number,
        statusCode: number,
        success: boolean
    ) => void;

    logBusinessEvent: (
        event: string,
        entityType: string,
        entityId: number,
        userId: number,
        details?: any
    ) => void;

    logSecurityEvent: (
        event: string,
        userId: number | null,
        ip: string,
        details?: any,
        severity?: 'low' | 'medium' | 'high'
    ) => void;

    logHealthCheck: (req: Request, res: Response, next: NextFunction) => void;

    combinedLoggingMiddleware: any[];
}

// ==================== Export All ====================

const logging: LoggingMiddleware = {
    morganMiddleware,
    morganStream,
    logRequest,
    logResponse,
    logSlowRequests,
    logDatabaseQuery,
    logAuthAttempt,
    logAPIUsage,
    logError,
    logRequestBody,
    logSession,
    logFileUpload,
    logExternalAPI,
    logBusinessEvent,
    logSecurityEvent,
    logHealthCheck,
    combinedLoggingMiddleware
};

export default logging;
