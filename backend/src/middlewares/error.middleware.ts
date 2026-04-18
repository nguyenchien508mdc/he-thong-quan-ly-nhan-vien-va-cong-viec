import { Request, Response, NextFunction } from 'express';
import { logger, AppError, errorResponse, isDevelopment, isProduction } from '../utils';

// ==================== Error Types ====================

export interface ValidationError {
    field: string;
    message: string;
    value?: any;
}

export interface DatabaseError extends Error {
    code?: string;
    errno?: number;
    sql?: string;
    sqlState?: string;
    sqlMessage?: string;
}

// ==================== Interface ====================

export interface ErrorMiddleware {
    handleJWTError: (err: Error) => AppError;
    handleValidationError: (err: any) => AppError;
    handleDatabaseErrorApp: (err: DatabaseError) => AppError;
    handleDuplicateKeyError: (err: any) => AppError;
    handleNotFoundError: (err: any) => AppError;
    handleRateLimitError: (err: any) => AppError;
    handleFileUploadError: (err: any) => AppError;
    errorHandler: (err: Error | AppError, req: Request, res: Response, next: NextFunction) => void;
    catchAsync: (fn: Function) => (req: Request, res: Response, next: NextFunction) => void;
    notFoundHandler: (req: Request, res: Response, next: NextFunction) => void;
    handleUncaughtException: (error: Error) => void;
    handleUnhandledRejection: (reason: any, promise: Promise<any>) => void;
    handleDatabaseConnectionError: (error: Error) => void;
    rateLimitErrorHandler: (req: Request, res: Response) => void;
    formatValidationErrors: (errors: any[]) => ValidationError[];
    handleBusinessError: (message: string, statusCode?: number, details?: any[]) => AppError;
    errorLogger: (err: Error, req: Request, res: Response, next: NextFunction) => void;
    enrichErrorResponse: (err: AppError, req: Request) => any;
}

// ==================== Implementation ====================

const errors: ErrorMiddleware = {
    handleJWTError: (err) => {
        if (err.name === 'JsonWebTokenError') {
            return new AppError(401, 'Invalid token. Please log in again.');
        }
        if (err.name === 'TokenExpiredError') {
            return new AppError(401, 'Your token has expired. Please log in again.');
        }
        return new AppError(401, 'Authentication error');
    },

    handleValidationError: (err) => {
        const errors: ValidationError[] = err.errors?.map((error: any) => ({
            field: error.param || error.path,
            message: error.msg,
            value: error.value
        })) || [{ field: 'unknown', message: err.message }];

        return new AppError(400, 'Validation failed', errors);
    },

    handleDatabaseErrorApp: (err) => {
        const errorMap: Record<string, { status: number; message: string }> = {
            'SQLITE_CONSTRAINT': { status: 409, message: 'Duplicate entry or constraint violation' },
            'SQLITE_CONSTRAINT_UNIQUE': { status: 409, message: 'Duplicate entry. This value already exists.' },
            'SQLITE_CONSTRAINT_FOREIGNKEY': { status: 400, message: 'Referenced record does not exist' },
            'SQLITE_CONSTRAINT_NOTNULL': { status: 400, message: 'Required field cannot be null' },
            'SQLITE_BUSY': { status: 503, message: 'Database is busy. Please try again.' },
            'SQLITE_CORRUPT': { status: 500, message: 'Database file is corrupted' },
            'SQLITE_FULL': { status: 507, message: 'Database is full' }
        };

        const errorInfo = errorMap[err.code || ''] || { status: 500, message: 'Database error occurred' };

        return new AppError(errorInfo.status, errorInfo.message, [{
            code: err.code,
            sql: isDevelopment() ? err.sql : undefined
        }]);
    },

    handleDuplicateKeyError: (err) => {
        const match = err.message.match(/UNIQUE constraint failed: (.*)/);
        const field = match ? match[1] : 'field';
        return new AppError(409, `Duplicate entry for ${field}. This value already exists.`);
    },

    handleNotFoundError: (err) => new AppError(404, err.message || 'Resource not found'),

    handleRateLimitError: (err) => new AppError(429, 'Too many requests. Please try again later.'),

    handleFileUploadError: (err) => {
        const errorMap: Record<string, { status: number; message: string }> = {
            'LIMIT_FILE_SIZE': { status: 400, message: 'File too large. Maximum file size is 5MB.' },
            'LIMIT_FILE_COUNT': { status: 400, message: 'Too many files uploaded.' },
            'LIMIT_UNEXPECTED_FILE': { status: 400, message: 'Unexpected file field.' },
            'MIME_TYPE_NOT_ALLOWED': { status: 400, message: 'File type not allowed.' }
        };
        const errorInfo = errorMap[err.code] || { status: 400, message: err.message || 'File upload error' };
        return new AppError(errorInfo.status, errorInfo.message);
    },

    errorHandler: (err, req, res, next) => {
        let appError: AppError;

        if (err instanceof AppError) appError = err;
        else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') appError = errors.handleJWTError(err);
        else if (err.name === 'ValidationError' || err.name === 'ValidatorError') appError = errors.handleValidationError(err);
        else if (err.name === 'MulterError') appError = errors.handleFileUploadError(err);
        else if (err.message?.includes('UNIQUE constraint failed')) appError = errors.handleDuplicateKeyError(err);
        else if (err.message?.includes('not found')) appError = errors.handleNotFoundError(err);
        else if (err.message?.includes('Too Many Requests')) appError = errors.handleRateLimitError(err);
        else if ((err as DatabaseError).code?.startsWith('SQLITE_')) appError = errors.handleDatabaseErrorApp(err as DatabaseError);
        else appError = new AppError(500, 'Internal server error');

        const responseDetails = isProduction() && !appError.isOperational ? [] : appError.details || [];

        res.status(appError.statusCode).json(errorResponse(appError.message, appError.statusCode, responseDetails));
    },

    catchAsync: (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next),

    notFoundHandler: (req, res, next) => {
        const error = new AppError(404, `Cannot ${req.method} ${req.originalUrl} - Route not found`);
        next(error);
    },

    handleUncaughtException: (error) => {
        logger.error('Uncaught Exception:', { error: error.message, stack: error.stack, timestamp: new Date().toISOString() });
        process.exit(1);
    },

    handleUnhandledRejection: (reason, promise) => {
        logger.error('Unhandled Rejection:', { reason: reason?.message || reason, stack: reason?.stack, promise: promise.toString(), timestamp: new Date().toISOString() });
        process.exit(1);
    },

    handleDatabaseConnectionError: (error) => {
        logger.error('Database connection error:', { error: error.message, stack: error.stack, timestamp: new Date().toISOString() });
        setTimeout(() => logger.info('Attempting to reconnect to database...'), 5000);
    },

    rateLimitErrorHandler: (req, res) => {
        logger.warn('Rate limit exceeded', { ip: req.ip, url: req.originalUrl, method: req.method });
        res.status(429).json(errorResponse('Too many requests. Please try again later.', 429, [{ retryAfter: 60 }]));
    },

    formatValidationErrors: (errors) => errors.map(e => ({ field: e.param || e.path, message: e.msg, value: e.value })),

    handleBusinessError: (message, statusCode = 400, details) => new AppError(statusCode, message, details),

    errorLogger: (err, req, res, next) => {
        logger.error(`${err.name}: ${err.message}`, { url: req.originalUrl, method: req.method, ip: req.ip, userId: (req as any).user?.id, stack: err.stack });
        next(err);
    },

    enrichErrorResponse: (err, req) => {
        const response: any = { success: false, message: err.message, statusCode: err.statusCode, timestamp: new Date().toISOString() };
        if (isDevelopment()) {
            response.debug = { stack: err.stack, url: req.originalUrl, method: req.method, body: req.body, query: req.query, params: req.params };
        }
        if (err.details?.length) response.errors = err.details;
        return response;
    }
};

export default errors;