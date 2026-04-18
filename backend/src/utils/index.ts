/**
 * Utils Index
 * Centralized export for all utility modules
 */

// ==================== Constants ====================
export * from './constants';
export { default as Constants } from './constants';

// ==================== Helpers ====================
export * from './helpers';
export { default as Helpers } from './helpers';

// ==================== Logger ====================
export * from './logger';
export { default as logger, log, stream, logHTTP, logUserAction, logAuth, logPerformance, getModuleLogger } from './logger';

// ==================== Validators ====================
export * from './validators';
export { default as Validators } from './validators';

// ==================== App Error ====================
export { AppError } from './AppError';

// ==================== Combined Export Object ====================
import * as Constants from './constants';
import * as Helpers from './helpers';
import * as Validators from './validators';
import logger, { log, stream, logHTTP, logUserAction, logAuth, logPerformance, getModuleLogger } from './logger';
import { AppError } from './AppError';

/**
 * Utility modules bundled together for convenient importing
 */
export const Utils = {
    // Constants
    Constants,

    // Helpers
    Helpers,

    // Validators
    Validators,

    // Logger
    logger,
    log,
    stream,
    logHTTP,
    logUserAction,
    logAuth,
    logPerformance,
    getModuleLogger,

    // Error
    AppError
};

// ==================== Default Export ====================
export default {
    Constants,
    Helpers,
    Validators,
    logger,
    log,
    stream,
    logHTTP,
    logUserAction,
    logAuth,
    logPerformance,
    getModuleLogger,
    AppError
};