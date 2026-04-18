// backend/src/middlewares/index.ts
import auth from './auth.middleware';
import validation from './validation.middleware';
import rateLimit from './rateLimit.middleware';
import logger from './logging.middleware';
import error from './error.middleware';

/**
 * Interface tổng hợp cho tất cả middleware
 */
export interface Middlewares {
    auth: typeof auth;
    validation: typeof validation;
    rateLimit: typeof rateLimit;
    logger: typeof logger;
    error: typeof error;
}

/**
 * Export mặc định một object duy nhất
 */
const middleware: Middlewares = {
    auth,
    validation,
    rateLimit,
    logger,
    error
};

export default middleware;