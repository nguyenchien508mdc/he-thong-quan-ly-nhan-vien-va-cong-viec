import winston from 'winston';
import path from 'path';
import fs from 'fs';
import { LOG_LEVELS, ENVIRONMENTS } from './constants';

// ==================== Configuration ====================

const LOG_DIR = process.env.LOG_PATH || path.join(process.cwd(), 'logs');
const LOG_LEVEL = process.env.LOG_LEVEL || LOG_LEVELS.INFO;
const NODE_ENV = process.env.NODE_ENV || ENVIRONMENTS.DEVELOPMENT;

// Ensure log directory exists
if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
}

// ==================== Custom Log Formats ====================

/**
 * Custom format for console logging (colorized)
 */
const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...meta }) => {
        let log = `${timestamp} ${level}: ${message}`;

        // Add metadata if exists and not empty
        if (Object.keys(meta).length > 0 && meta.stack !== undefined) {
            log += `\n${meta.stack}`;
        } else if (Object.keys(meta).length > 0) {
            log += `\n${JSON.stringify(meta, null, 2)}`;
        }

        return log;
    })
);

/**
 * Custom format for file logging (JSON format)
 */
const fileFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
);

/**
 * Custom format for error logging (detailed)
 */
const errorFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
        let log = `${timestamp} ${level.toUpperCase()}: ${message}`;

        if (stack) {
            log += `\nStack Trace:\n${stack}`;
        }

        if (Object.keys(meta).length > 0) {
            log += `\nMetadata: ${JSON.stringify(meta, null, 2)}`;
        }

        return log;
    })
);

/**
 * Custom format for access logs
 */
const accessFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, method, url, status, responseTime, ip, userAgent }) => {
        return `${timestamp} | ${method} | ${url} | ${status} | ${responseTime}ms | ${ip} | ${userAgent}`;
    })
);

// ==================== Winston Logger Configuration ====================

const transports: winston.transport[] = [];

// Console transport for all environments
transports.push(
    new winston.transports.Console({
        format: consoleFormat,
        level: LOG_LEVEL
    })
);

// File transports for production/staging environments
if (NODE_ENV !== ENVIRONMENTS.TEST) {
    // Combined log file (all logs)
    transports.push(
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'combined.log'),
            format: fileFormat,
            level: LOG_LEVEL,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 5,
            tailable: true
        })
    );

    // Error log file (only errors)
    transports.push(
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'error.log'),
            format: errorFormat,
            level: LOG_LEVELS.ERROR,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 5,
            tailable: true
        })
    );

    // Warning log file (only warnings)
    transports.push(
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'warn.log'),
            format: fileFormat,
            level: LOG_LEVELS.WARN,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 3,
            tailable: true
        })
    );

    // Info log file (only info and above)
    transports.push(
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'info.log'),
            format: fileFormat,
            level: LOG_LEVELS.INFO,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 3,
            tailable: true
        })
    );

    // Debug log file (only in development)
    if (NODE_ENV === ENVIRONMENTS.DEVELOPMENT) {
        transports.push(
            new winston.transports.File({
                filename: path.join(LOG_DIR, 'debug.log'),
                format: fileFormat,
                level: LOG_LEVELS.DEBUG,
                maxsize: 10 * 1024 * 1024, // 10MB
                maxFiles: 3,
                tailable: true
            })
        );
    }

    // HTTP access log file
    transports.push(
        new winston.transports.File({
            filename: path.join(LOG_DIR, 'access.log'),
            format: accessFormat,
            level: LOG_LEVELS.HTTP,
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 5,
            tailable: true
        })
    );
}

// ==================== Create Logger Instance ====================

const logger = winston.createLogger({
    level: LOG_LEVEL,
    levels: {
        error: 0,
        warn: 1,
        info: 2,
        http: 3,
        verbose: 4,
        debug: 5,
        silly: 6
    },
    transports,
    exitOnError: false // Don't exit on handled exceptions
});

// ==================== Custom Logger Methods ====================

/**
 * Log HTTP request/response
 */
export const logHTTP = (
    method: string,
    url: string,
    status: number,
    responseTime: number,
    ip: string,
    userAgent: string
): void => {
    logger.http({
        method,
        url,
        status,
        responseTime,
        ip,
        userAgent
    });
};

/**
 * Log database query
 */
export const logQuery = (query: string, params?: any[], duration?: number): void => {
    if (NODE_ENV === ENVIRONMENTS.DEVELOPMENT) {
        logger.debug(`SQL Query: ${query}`, { params, duration });
    }
};

/**
 * Log API request/response details
 */
export const logAPIRequest = (
    req: any,
    res: any,
    duration: number
): void => {
    const logData = {
        method: req.method,
        url: req.originalUrl,
        query: req.query,
        params: req.params,
        body: NODE_ENV === ENVIRONMENTS.DEVELOPMENT ? req.body : undefined,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        userId: req.user?.id,
        statusCode: res.statusCode,
        duration: `${duration}ms`
    };

    if (res.statusCode >= 400) {
        logger.warn('API Request Failed', logData);
    } else {
        logger.info('API Request', logData);
    }
};

/**
 * Log user action
 */
export const logUserAction = (
    userId: number,
    action: string,
    entityType?: string,
    entityId?: number,
    details?: any
): void => {
    logger.info(`User Action: ${action}`, {
        userId,
        action,
        entityType,
        entityId,
        details,
        timestamp: new Date().toISOString()
    });
};

/**
 * Log authentication events
 */
export const logAuth = (
    event: 'login' | 'logout' | 'register' | 'password_reset' | 'failed_login',
    userId?: number,
    email?: string,
    ip?: string,
    reason?: string
): void => {
    const logData = {
        event,
        userId,
        email,
        ip,
        reason,
        timestamp: new Date().toISOString()
    };

    if (event === 'failed_login') {
        logger.warn(`Authentication ${event}`, logData);
    } else {
        logger.info(`Authentication ${event}`, logData);
    }
};

/**
 * Log database operation
 */
export const logDatabase = (
    operation: 'create' | 'update' | 'delete' | 'select',
    table: string,
    id?: number,
    details?: any
): void => {
    if (NODE_ENV === ENVIRONMENTS.DEVELOPMENT) {
        logger.debug(`Database ${operation}`, {
            operation,
            table,
            id,
            details,
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Log performance metrics
 */
export const logPerformance = (
    operation: string,
    duration: number,
    metadata?: any
): void => {
    if (duration > 1000) {
        logger.warn(`Slow operation detected: ${operation} took ${duration}ms`, metadata);
    } else {
        logger.verbose(`Performance: ${operation} completed in ${duration}ms`, metadata);
    }
};

/**
 * Log business events
 */
export const logBusinessEvent = (
    event: string,
    data: any,
    userId?: number
): void => {
    logger.info(`Business Event: ${event}`, {
        event,
        data,
        userId,
        timestamp: new Date().toISOString()
    });
};

/**
 * Log email events
 */
export const logEmail = (
    type: 'send' | 'receive' | 'failed',
    to: string,
    subject: string,
    status: 'success' | 'failed',
    error?: string
): void => {
    const logData = {
        type,
        to,
        subject,
        status,
        error,
        timestamp: new Date().toISOString()
    };

    if (status === 'failed') {
        logger.error(`Email ${type} failed`, logData);
    } else {
        logger.info(`Email ${type}`, logData);
    }
};

/**
 * Log file operations
 */
export const logFile = (
    operation: 'upload' | 'download' | 'delete',
    filename: string,
    userId?: number,
    size?: number,
    status?: string
): void => {
    logger.info(`File ${operation}: ${filename}`, {
        operation,
        filename,
        userId,
        size,
        status,
        timestamp: new Date().toISOString()
    });
};

/**
 * Log system events
 */
export const logSystem = (
    event: 'startup' | 'shutdown' | 'error' | 'warning' | 'info',
    message: string,
    details?: any
): void => {
    const logData = {
        event,
        message,
        details,
        timestamp: new Date().toISOString()
    };

    switch (event) {
        case 'error':
            logger.error(`System ${event}: ${message}`, logData);
            break;
        case 'warning':
            logger.warn(`System ${event}: ${message}`, logData);
            break;
        default:
            logger.info(`System ${event}: ${message}`, logData);
    }
};

// ==================== Child Loggers ====================

/**
 * Create a child logger with additional context
 */
export const createChildLogger = (context: Record<string, any>): winston.Logger => {
    return logger.child(context);
};

/**
 * Create a module-specific logger
 */
export const getModuleLogger = (moduleName: string): winston.Logger => {
    return logger.child({ module: moduleName });
};

// ==================== Stream for Morgan ====================

/**
 * Stream for Morgan HTTP logger middleware
 */
export const stream = {
    write: (message: string): void => {
        const parts = message.trim().split(' ');
        const method = parts[0];
        const url = parts[1];
        const status = parseInt(parts[2]);
        const responseTime = parseInt(parts[3]?.replace('ms', '') || '0');

        logHTTP(method, url, status, responseTime, '-', '-');
    }
};

// ==================== Error Logging Helpers ====================

/**
 * Log uncaught exceptions
 */
export const logUncaughtException = (error: Error): void => {
    logger.error('Uncaught Exception:', {
        error: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
    });
};

/**
 * Log unhandled rejections
 */
export const logUnhandledRejection = (reason: any, promise: Promise<any>): void => {
    logger.error('Unhandled Rejection:', {
        reason: reason?.message || reason,
        stack: reason?.stack,
        promise: promise.toString(),
        timestamp: new Date().toISOString()
    });
};

// ==================== Log Rotation and Cleanup ====================

/**
 * Clean old log files (keep only specified number of days)
 */
export const cleanOldLogs = (daysToKeep: number = 30): void => {
    try {
        const files = fs.readdirSync(LOG_DIR);
        const now = Date.now();

        files.forEach(file => {
            const filePath = path.join(LOG_DIR, file);
            const stats = fs.statSync(filePath);
            const daysOld = (now - stats.mtimeMs) / (1000 * 60 * 60 * 24);

            if (daysOld > daysToKeep) {
                fs.unlinkSync(filePath);
                logger.info(`Deleted old log file: ${file} (${Math.floor(daysOld)} days old)`);
            }
        });
    } catch (error) {
        logger.error('Error cleaning old logs:', error);
    }
};

// ==================== Log Analysis Helpers ====================

/**
 * Get log statistics
 */
export const getLogStats = (): Record<string, any> => {
    try {
        const files = fs.readdirSync(LOG_DIR);
        const stats: Record<string, any> = {
            totalFiles: 0,
            totalSize: 0,
            files: []
        };

        files.forEach(file => {
            if (file.endsWith('.log')) {
                const filePath = path.join(LOG_DIR, file);
                const fileStats = fs.statSync(filePath);

                stats.totalFiles++;
                stats.totalSize += fileStats.size;
                stats.files.push({
                    name: file,
                    size: fileStats.size,
                    sizeFormatted: (fileStats.size / 1024 / 1024).toFixed(2) + ' MB',
                    modified: fileStats.mtime
                });
            }
        });

        stats.totalSizeFormatted = (stats.totalSize / 1024 / 1024).toFixed(2) + ' MB';
        return stats;
    } catch (error) {
        logger.error('Error getting log stats:', error);
        return {};
    }
};

// ==================== Export Main Logger ====================

export default logger;

// ==================== Convenience Exports ====================
export const log = {
    error: logger.error.bind(logger),
    warn: logger.warn.bind(logger),
    info: logger.info.bind(logger),
    http: logger.http.bind(logger),
    verbose: logger.verbose.bind(logger),
    debug: logger.debug.bind(logger),
    silly: logger.silly.bind(logger)
};