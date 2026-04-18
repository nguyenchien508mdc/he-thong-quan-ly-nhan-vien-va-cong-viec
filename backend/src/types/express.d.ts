// backend\src\types\express.d.ts
import { User } from './index';

// ==================== Express Type Extensions ====================

declare global {
    namespace Express {
        // Extend Express.User interface
        interface User {
            id: number;
            username: string;
            email: string;
            full_name?: string;
            role: string;
            employee_id?: number;
            is_active: boolean;
            permissions?: string[];
            [key: string]: any;
        }

        // Extend Express.Request interface
        interface Request {
            // Custom user property (overrides Express.User)
            user?: User;

            // Request ID for tracing
            requestId?: string;

            // Request start time for performance tracking
            startTime?: number;

            // Uploaded files
            files?: any;
            file?: any;

            // Rate limit info
            rateLimit?: {
                limit: number;
                remaining: number;
                reset: number;
            };

            // Locals for passing data between middleware
            locals?: {
                [key: string]: any;
            };

            // API version
            apiVersion?: string;

            // Client info
            clientInfo?: {
                ip: string;
                userAgent: string;
                platform?: string;
                browser?: string;
                device?: string;
            };

            // Transaction ID for database operations
            transactionId?: string;

            // Cache control
            cache?: {
                key: string;
                ttl: number;
                hit: boolean;
            };

            // Validation results
            validatedData?: {
                body?: any;
                query?: any;
                params?: any;
            };
        }

        // Extend Express.Response interface
        interface Response {
            // Send success response
            sendSuccess: <T = any>(
                data?: T,
                message?: string,
                statusCode?: number
            ) => Response;

            // Send error response
            sendError: (
                message?: string,
                statusCode?: number,
                errors?: any[]
            ) => Response;

            // Send paginated response
            sendPaginated: <T = any>(
                data: T[],
                total: number,
                page: number,
                limit: number,
                message?: string
            ) => Response;

            // Set rate limit headers
            setRateLimitHeaders: (
                limit: number,
                remaining: number,
                reset: number
            ) => Response;

            // Set cache headers
            setCacheHeaders: (ttl?: number) => Response;

            // Set CORS headers
            setCORSHeaders: () => Response;

            // Set security headers
            setSecurityHeaders: () => Response;

            // Stream response
            sendStream: (stream: any, filename?: string) => Promise<void>;

            // Download file
            sendFile: (filepath: string, filename?: string) => Promise<void>;
        }

        // Extend Express.Application interface
        interface Application {
            // Custom application settings
            settings: {
                version?: string;
                environment?: string;
                startTime?: Date;
                [key: string]: any;
            };
        }
    }
}

// ==================== Custom Type Definitions ====================

/**
 * Pagination parameters
 */
export interface PaginationParams {
    page: number;
    limit: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    offset?: number;
}

/**
 * Pagination response
 */
export interface PaginatedResponse<T = any> {
    data: T[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPrevPage: boolean;
    };
}

/**
 * Success response structure
 */
export interface SuccessResponse<T = any> {
    success: true;
    message: string;
    statusCode: number;
    data?: T;
    timestamp: string;
    requestId?: string;
}

/**
 * Error response structure
 */
export interface ErrorResponse {
    success: false;
    message: string;
    statusCode: number;
    errors?: any[];
    timestamp: string;
    requestId?: string;
    stack?: string; // Only in development
}

/**
 * Filter parameters for queries
 */
export interface FilterParams {
    search?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    [key: string]: any;
}

/**
 * Sort parameters
 */
export interface SortParams {
    field: string;
    order: 'ASC' | 'DESC';
}

/**
 * Date range parameters
 */
export interface DateRangeParams {
    startDate: string;
    endDate: string;
}

/**
 * Bulk operation parameters
 */
export interface BulkOperationParams<T = any> {
    ids: number[];
    data: Partial<T>;
}

/**
 * Import/Export parameters
 */
export interface ImportExportParams {
    format: 'csv' | 'json' | 'xlsx';
    fields?: string[];
    filters?: FilterParams;
}

/**
 * API metadata
 */
export interface APIMetadata {
    version: string;
    environment: string;
    timestamp: string;
    uptime: number;
    memory: NodeJS.MemoryUsage;
    cpu: {
        usage: number;
        cores: number;
    };
}

/**
 * Request with authenticated user
 */
export interface AuthRequest extends Request {
    user: Express.User;
}

/**
 * Request with file upload
 */
export interface FileRequest extends Request {
    file: Express.Multer.File;
    files: Express.Multer.File[];
}

/**
 * Request with validated data
 */
export interface ValidatedRequest<T = any> extends Request {
    validatedData: {
        body: T;
        query?: any;
        params?: any;
    };
}

/**
 * WebSocket event data
 */
export interface WebSocketEvent<T = any> {
    event: string;
    data: T;
    userId?: number;
    timestamp: string;
}

// ==================== Multer Type Extensions ====================

declare module 'multer' {
    interface File {
        /** Field name */
        fieldname: string;
        /** Name of the file on the user's computer */
        originalname: string;
        /** Encoding type of the file */
        encoding: string;
        /** Mime type of the file */
        mimetype: string;
        /** Size of the file in bytes */
        size: number;
        /** The folder to which the file has been saved (DiskStorage) */
        destination: string;
        /** The name of the file within the destination (DiskStorage) */
        filename: string;
        /** Location of the uploaded file (DiskStorage) */
        path: string;
        /** A Buffer of the entire file (MemoryStorage) */
        buffer: Buffer;
    }
}

// ==================== Jest Test Types ====================

declare global {
    namespace NodeJS {
        interface Global {
            __MONGO_URI__?: string;
            __MONGO_DB_NAME__?: string;
        }
    }
}

// ==================== Environment Variables ====================

declare namespace NodeJS {
    interface ProcessEnv {
        // Server
        PORT?: string;
        NODE_ENV: 'development' | 'staging' | 'production' | 'test';

        // Database
        DB_PATH?: string;
        DB_BACKUP_PATH?: string;

        // JWT
        JWT_SECRET?: string;
        JWT_EXPIRES_IN?: string;
        JWT_REFRESH_SECRET?: string;
        JWT_REFRESH_EXPIRES_IN?: string;

        // Security
        BCRYPT_ROUNDS?: string;
        RATE_LIMIT_WINDOW_MS?: string;
        RATE_LIMIT_MAX_REQUESTS?: string;

        // Upload
        UPLOAD_PATH?: string;
        MAX_FILE_SIZE?: string;

        // Email
        SMTP_HOST?: string;
        SMTP_PORT?: string;
        SMTP_USER?: string;
        SMTP_PASS?: string;

        // Logging
        LOG_LEVEL?: string;
        LOG_PATH?: string;

        // Redis
        REDIS_URL?: string;
        REDIS_HOST?: string;
        REDIS_PORT?: string;
        REDIS_PASSWORD?: string;

        // External APIs
        API_KEY?: string;
        API_SECRET?: string;

        // CORS
        CORS_ORIGIN?: string;

        // Session
        SESSION_SECRET?: string;

        // Others
        WHITELISTED_IPS?: string;
        WHITELISTED_USER_IDS?: string;
        INTERNAL_API_TOKEN?: string;
    }
}

// ==================== Export nothing (this is a type declaration file) ====================
export { };

// ==================== Helper Types for Middleware ====================

/**
 * Middleware function type
 */
export type MiddlewareFunction = (
    req: Request,
    res: Response,
    next: NextFunction
) => void | Promise<void>;

/**
 * Error middleware function type
 */
export type ErrorMiddlewareFunction = (
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => void | Promise<void>;

/**
 * Async middleware wrapper type
 */
export type AsyncMiddleware = (
    fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => MiddlewareFunction;

// ==================== Route Handler Types ====================

/**
 * Route handler with typed request
 */
export type RouteHandler<T = any> = (
    req: ValidatedRequest<T>,
    res: Response,
    next: NextFunction
) => Promise<any> | any;

/**
 * CRUD operation types
 */
export interface CRUDOperations<T = any> {
    create: RouteHandler<T>;
    findAll: RouteHandler<T[]>;
    findOne: RouteHandler<T>;
    update: RouteHandler<T>;
    delete: RouteHandler<void>;
    bulkCreate?: RouteHandler<T[]>;
    bulkUpdate?: RouteHandler<T[]>;
    bulkDelete?: RouteHandler<void>;
}

// ==================== WebSocket Types ====================

/**
 * WebSocket client interface
 */
export interface WebSocketClient {
    id: string;
    userId?: number;
    socket: any;
    rooms: Set<string>;
    connectedAt: Date;
    lastPing: Date;
}

/**
 * WebSocket message
 */
export interface WebSocketMessage<T = any> {
    type: string;
    payload: T;
    timestamp: string;
    clientId?: string;
}

// ==================== Cache Types ====================

/**
 * Cache options
 */
export interface CacheOptions {
    key: string;
    ttl?: number;
    skipCache?: boolean;
    forceRefresh?: boolean;
}

/**
 * Cache result
 */
export interface CacheResult<T = any> {
    data: T;
    fromCache: boolean;
    cachedAt?: Date;
    expiresAt?: Date;
}

// ==================== Logger Types ====================

/**
 * Log context
 */
export interface LogContext {
    requestId?: string;
    userId?: number;
    transactionId?: string;
    [key: string]: any;
}

/**
 * Log entry
 */
export interface LogEntry {
    level: string;
    message: string;
    timestamp: string;
    context?: LogContext;
    error?: Error;
    data?: any;
}

// ==================== Rate Limit Types ====================

/**
 * Rate limit info
 */
export interface RateLimitInfo {
    limit: number;
    current: number;
    remaining: number;
    resetTime: Date;
    retryAfter?: number;
}

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
    windowMs: number;
    max: number;
    message?: string;
    statusCode?: number;
    keyGenerator?: (req: Request) => string;
    skip?: (req: Request) => boolean;
}