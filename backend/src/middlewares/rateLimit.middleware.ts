import { Request, Response, NextFunction } from 'express';
import { RateLimiterMemory, RateLimiterRedis, RateLimiterRes } from 'rate-limiter-flexible';
import Redis from 'ioredis';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { logger, AppError, isProduction, RATE_LIMIT } from '../utils';

// ==================== Types ====================

interface RateLimitConfig {
    windowMs: number;
    max: number;
    message?: string;
    statusCode?: number;
    keyGenerator?: (req: Request) => string;
    skip?: (req: Request) => boolean;
}

// ==================== Redis Configuration ====================

let redisClient: Redis | null = null;

if (isProduction() && process.env.REDIS_URL) {
    try {
        redisClient = new Redis(process.env.REDIS_URL, {
            enableOfflineQueue: false,
            retryStrategy: (times) => {
                const delay = Math.min(times * 50, 2000);
                return delay;
            }
        });

        redisClient.on('error', (err) => {
            logger.error('Redis rate limit error:', err);
        });

        logger.info('Redis rate limiter initialized');
    } catch (error) {
        logger.warn('Failed to initialize Redis, falling back to memory store');
        redisClient = null;
    }
}

// ==================== Rate Limiter Instances ====================

/**
 * Generate a safe rate limit key using user ID if available, otherwise IP address
 */
export const getRateLimitKey = (req: Request): string => {
    const ip = ipKeyGenerator(req.ip ?? '');

    return (req as any).user?.id?.toString() || ip;
};

/**
 * General API rate limiter (default)
 */
export const generalRateLimiter = rateLimit({
    windowMs: RATE_LIMIT.WINDOW_MS,
    max: RATE_LIMIT.MAX_REQUESTS,
    message: {
        success: false,
        message: 'Too many requests, please try again later.',
        statusCode: 429,
        retryAfter: Math.ceil(RATE_LIMIT.WINDOW_MS / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
    skip: (req: Request) => {
        // Skip rate limiting for health checks
        return req.path === '/health' || req.path === '/healthz';
    },
    handler: (req: Request, res: Response) => {
        logger.warn('Rate limit exceeded', {
            ip: ipKeyGenerator(req.ip ?? ''),
            url: req.originalUrl,
            method: req.method,
            userId: (req as any).user?.id
        });

        res.status(429).json({
            success: false,
            message: 'Too many requests, please try again later.',
            statusCode: 429,
            retryAfter: Math.ceil(RATE_LIMIT.WINDOW_MS / 1000)
        });
    }
});

/**
 * Strict rate limiter for authentication endpoints
 */
export const authRateLimiter = rateLimit({
    windowMs: RATE_LIMIT.AUTH_WINDOW_MS,
    max: RATE_LIMIT.AUTH_MAX_REQUESTS,
    message: {
        success: false,
        message: 'Too many authentication attempts, please try again later.',
        statusCode: 429,
        retryAfter: Math.ceil(RATE_LIMIT.AUTH_WINDOW_MS / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
        // Use email from body or IP
        return req.body.email || getRateLimitKey(req);
    },
    skip: (req: Request) => {
        // Don't skip authentication rate limiting
        return false;
    },
    handler: (req: Request, res: Response) => {
        logger.warn('Auth rate limit exceeded', {
            ip: ipKeyGenerator(req.ip ?? ''),
            email: req.body.email,
            url: req.originalUrl
        });

        res.status(429).json({
            success: false,
            message: 'Too many authentication attempts. Please try again after 1 hour.',
            statusCode: 429,
            retryAfter: 3600
        });
    }
});

/**
 * API rate limiter for specific endpoints (e.g., search, export)
 */
export const apiRateLimiter = rateLimit({
    windowMs: RATE_LIMIT.API_WINDOW_MS,
    max: RATE_LIMIT.API_MAX_REQUESTS,
    message: {
        success: false,
        message: 'Too many API requests, please slow down.',
        statusCode: 429,
        retryAfter: Math.ceil(RATE_LIMIT.API_WINDOW_MS / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
});

/**
 * Flexible rate limiter for sensitive operations
 */
export const createFlexibleRateLimiter = (points: number, duration: number) => {
    let limiter: any;

    if (redisClient) {
        limiter = new RateLimiterRedis({
            storeClient: redisClient,
            points,
            duration,
            keyPrefix: 'rl_flexible'
        });
    } else {
        limiter = new RateLimiterMemory({
            points,
            duration
        });
    }

    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const key = getRateLimitKey(req);
            await limiter.consume(key);
            next();
        } catch (rejRes) {
            const rateLimitInfo = rejRes as RateLimiterRes;
            const retryAfter = Math.ceil(rateLimitInfo.msBeforeNext / 1000) || 1;

            logger.warn('Flexible rate limit exceeded', {
                key: (req as any).user?.id || ipKeyGenerator(req.ip ?? ''),
                url: req.originalUrl,
                remainingPoints: rateLimitInfo.remainingPoints,
                retryAfter
            });

            res.status(429).json({
                success: false,
                message: 'Too many requests, please try again later.',
                statusCode: 429,
                retryAfter,
                limit: points,
                remaining: rateLimitInfo.remainingPoints
            });
        }
    };
};

// ==================== Specific Rate Limiters ====================

/**
 * Login rate limiter (stricter)
 */
export const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 attempts
    message: {
        success: false,
        message: 'Too many login attempts. Please try again after 15 minutes.',
        statusCode: 429,
        retryAfter: 900
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => (req.body?.email as string) || getRateLimitKey(req),
    skip: (req: Request) => {
        // Skip for whitelisted IPs
        const whitelistedIPs = process.env.WHITELISTED_IPS?.split(',') || [];
        return whitelistedIPs.includes(ipKeyGenerator(req.ip ?? '') || '');
    }
});

/**
 * Registration rate limiter
 */
export const registerRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 registrations per hour
    message: {
        success: false,
        message: 'Too many registration attempts. Please try again later.',
        statusCode: 429,
        retryAfter: 3600
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
        return ipKeyGenerator(req.ip ?? '') || 'unknown';
    }
});

/**
 * Password reset rate limiter
 */
export const passwordResetRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 reset requests per hour
    message: {
        success: false,
        message: 'Too many password reset requests. Please try again later.',
        statusCode: 429,
        retryAfter: 3600
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
        return req.body.email || ipKeyGenerator(req.ip ?? '') || 'unknown';
    }
});

/**
 * API key rate limiter (for external integrations)
 */
export const apiKeyRateLimiter = (maxRequests: number = 1000, windowMs: number = 60 * 1000) => {
    return rateLimit({
        windowMs,
        max: maxRequests,
        message: {
            success: false,
            message: 'API key rate limit exceeded.',
            statusCode: 429,
            retryAfter: Math.ceil(windowMs / 1000)
        },
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator: (req: Request) => {
            const apiKey = req.headers['x-api-key'] as string;
            return apiKey || ipKeyGenerator(req.ip ?? '') || 'unknown';
        },
        handler: (req: Request, res: Response) => {
            logger.warn('API key rate limit exceeded', {
                apiKey: req.headers['x-api-key'],
                ip: ipKeyGenerator(req.ip ?? ''),
                url: req.originalUrl
            });

            res.status(429).json({
                success: false,
                message: 'API key rate limit exceeded. Please upgrade your plan.',
                statusCode: 429
            });
        }
    });
};

/**
 * Download/Export rate limiter
 */
export const downloadRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 downloads per hour
    message: {
        success: false,
        message: 'Too many download requests. Please try again later.',
        statusCode: 429,
        retryAfter: 3600
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
});

/**
 * Upload rate limiter
 */
export const uploadRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 20, // 20 uploads per hour
    message: {
        success: false,
        message: 'Too many upload requests. Please try again later.',
        statusCode: 429,
        retryAfter: 3600
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
});

/**
 * Search rate limiter
 */
export const searchRateLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 searches per minute
    message: {
        success: false,
        message: 'Too many search requests. Please wait a moment.',
        statusCode: 429,
        retryAfter: 60
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
});

/**
 * Bulk operation rate limiter
 */
export const bulkOperationRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // 5 bulk operations per hour
    message: {
        success: false,
        message: 'Too many bulk operations. Please try again later.',
        statusCode: 429,
        retryAfter: 3600
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
});

// ==================== Dynamic Rate Limiter ====================

/**
 * Create a custom rate limiter with dynamic configuration
 */
export const createDynamicRateLimiter = (getConfig: (req: Request) => RateLimitConfig) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const config = getConfig(req);

        const limiter = rateLimit({
            windowMs: config.windowMs,
            max: config.max,
            message: config.message || {
                success: false,
                message: 'Too many requests, please try again later.',
                statusCode: 429,
                retryAfter: Math.ceil(config.windowMs / 1000)
            },
            statusCode: config.statusCode || 429,
            standardHeaders: true,
            legacyHeaders: false,
            keyGenerator: config.keyGenerator || getRateLimitKey,
            skip: config.skip,
            handler: (req: Request, res: Response) => {
                logger.warn('Dynamic rate limit exceeded', {
                    ip: ipKeyGenerator(req.ip ?? ''),
                    url: req.originalUrl,
                    userId: (req as any).user?.id,
                    config
                });

                res.status(config.statusCode || 429).json({
                    success: false,
                    message: config.message || 'Too many requests, please try again later.',
                    statusCode: config.statusCode || 429,
                    retryAfter: Math.ceil(config.windowMs / 1000)
                });
            }
        });

        limiter(req, res, next);
    };
};

// ==================== Role-based Rate Limiter ====================

/**
 * Rate limiter based on user role
 */
export const roleBasedRateLimiter = (limits: Record<string, number>) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        const userRole = (req as any).user?.role || 'employee';
        const maxRequests = limits[userRole] || limits.default || 100;

        const limiter = rateLimit({
            windowMs: 60 * 1000, // 1 minute
            max: maxRequests,
            message: {
                success: false,
                message: `Rate limit exceeded for ${userRole} role. Maximum ${maxRequests} requests per minute.`,
                statusCode: 429,
                retryAfter: 60
            },
            standardHeaders: true,
            legacyHeaders: false,
            keyGenerator: getRateLimitKey,
        });

        limiter(req, res, next);
    };
};

// ==================== IP-based Rate Limiter ====================

/**
 * Rate limiter by IP address with whitelist support
 */
export const ipBasedRateLimiter = (maxRequests: number = 100, windowMs: number = 60 * 1000) => {
    const whitelistedIPs = process.env.WHITELISTED_IPS?.split(',') || [];

    return rateLimit({
        windowMs,
        max: maxRequests,
        message: {
            success: false,
            message: 'Too many requests from this IP address.',
            statusCode: 429,
            retryAfter: Math.ceil(windowMs / 1000)
        },
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator: (req: Request) => {
            return ipKeyGenerator(req.ip ?? '') || 'unknown';
        },
        skip: (req: Request) => {
            // Skip rate limiting for whitelisted IPs
            return whitelistedIPs.includes(ipKeyGenerator(req.ip ?? '') || '');
        }
    });
};

// ==================== Endpoint-specific Rate Limiters ====================

/**
 * Rate limiter for report generation endpoints
 */
export const reportRateLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    max: 5, // 5 reports per 5 minutes
    message: {
        success: false,
        message: 'Too many report generation requests. Please wait.',
        statusCode: 429,
        retryAfter: 300
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
});

/**
 * Rate limiter for email sending endpoints
 */
export const emailRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 50, // 50 emails per hour
    message: {
        success: false,
        message: 'Too many email requests. Please try again later.',
        statusCode: 429,
        retryAfter: 3600
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitKey,
});

/**
 * Rate limiter for SMS sending endpoints
 */
export const smsRateLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 SMS per hour
    message: {
        success: false,
        message: 'Too many SMS requests. Please try again later.',
        statusCode: 429,
        retryAfter: 3600
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
        return req.body.phoneNumber || ipKeyGenerator(req.ip ?? '') || 'unknown';
    }
});

// ==================== Helper Functions ====================

/**
 * Get rate limit info for a specific key
 */
export const getRateLimitInfo = async (key: string): Promise<RateLimiterRes | null> => {
    if (!redisClient) return null;

    try {
        // limiter instance giống với createFlexibleRateLimiter
        const limiter = new RateLimiterRedis({
            storeClient: redisClient,
            points: RATE_LIMIT.MAX_REQUESTS, // số points tuỳ bạn
            duration: RATE_LIMIT.WINDOW_MS / 1000, // duration in seconds
            keyPrefix: 'rl_flexible'
        });

        const res = await limiter.get(key); // res là RateLimiterRes | null

        return res;
    } catch (error) {
        logger.error('Error getting rate limit info:', error);
        return null;
    }
};

/**
 * Reset rate limit for a specific key
 */
export const resetRateLimit = async (key: string): Promise<boolean> => {
    if (!redisClient) return false;

    try {
        await redisClient.del(`rl_flexible_${key}`);
        return true;
    } catch (error) {
        logger.error('Error resetting rate limit:', error);
        return false;
    }
};

/**
 * Skip rate limiter for specific IPs or users
 */
export const skipRateLimiter = (req: Request): boolean => {
    const whitelistedIPs = process.env.WHITELISTED_IPS?.split(',') || [];
    const whitelistedUserIds = process.env.WHITELISTED_USER_IDS?.split(',') || [];

    const isWhitelistedIP = whitelistedIPs.includes(ipKeyGenerator(req.ip ?? '') || '');
    const isWhitelistedUser = whitelistedUserIds.includes((req as any).user?.id?.toString() || '');

    return isWhitelistedIP || isWhitelistedUser;
};


// ==================== Export All ====================

export interface RateLimitMiddleware {
    // Basic limiters
    generalRateLimiter: typeof generalRateLimiter;
    authRateLimiter: typeof authRateLimiter;
    apiRateLimiter: typeof apiRateLimiter;

    // Specific limiters
    loginRateLimiter: typeof loginRateLimiter;
    registerRateLimiter: typeof registerRateLimiter;
    passwordResetRateLimiter: typeof passwordResetRateLimiter;
    downloadRateLimiter: typeof downloadRateLimiter;
    uploadRateLimiter: typeof uploadRateLimiter;
    searchRateLimiter: typeof searchRateLimiter;
    bulkOperationRateLimiter: typeof bulkOperationRateLimiter;
    reportRateLimiter: typeof reportRateLimiter;
    emailRateLimiter: typeof emailRateLimiter;
    smsRateLimiter: typeof smsRateLimiter;

    // Advanced limiters
    apiKeyRateLimiter: (maxRequests?: number, windowMs?: number) => ReturnType<typeof rateLimit>;
    createFlexibleRateLimiter: (points: number, duration: number) =>
        (req: Request, res: Response, next: NextFunction) => Promise<void>;
    createDynamicRateLimiter: (getConfig: (req: Request) => RateLimitConfig) =>
        (req: Request, res: Response, next: NextFunction) => Promise<void>;
    roleBasedRateLimiter: (limits: Record<string, number>) =>
        (req: Request, res: Response, next: NextFunction) => Promise<void>;
    ipBasedRateLimiter: (maxRequests?: number, windowMs?: number) => ReturnType<typeof rateLimit>;

    // Helper functions
    getRateLimitInfo: (key: string) => Promise<RateLimiterRes | null>;
    resetRateLimit: (key: string) => Promise<boolean>;
    skipRateLimiter: (req: Request) => boolean;
}
const rateLimiter: RateLimitMiddleware = {
    // Basic
    generalRateLimiter,
    authRateLimiter,
    apiRateLimiter,

    // Specific
    loginRateLimiter,
    registerRateLimiter,
    passwordResetRateLimiter,
    downloadRateLimiter,
    uploadRateLimiter,
    searchRateLimiter,
    bulkOperationRateLimiter,
    reportRateLimiter,
    emailRateLimiter,
    smsRateLimiter,

    // Advanced
    apiKeyRateLimiter,
    createFlexibleRateLimiter,
    createDynamicRateLimiter,
    roleBasedRateLimiter,
    ipBasedRateLimiter,

    // Helpers
    getRateLimitInfo,
    resetRateLimit,
    skipRateLimiter
};

export default rateLimiter;