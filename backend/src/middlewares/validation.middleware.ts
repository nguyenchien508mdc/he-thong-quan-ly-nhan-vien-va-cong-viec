import { Request, Response, NextFunction, RequestHandler } from 'express';
import { body, param, query, validationResult, ValidationChain, ValidationError } from 'express-validator';
import { AppError, logger, isDevelopment } from '../utils';
import { REGEX } from '../utils/constants';

// ==================== Types ====================

interface ValidationErrorDetail {
    field: string;
    message: string;
    value?: any;
    location?: 'body' | 'params' | 'query';
}

type ValidationSchema = Record<string, ValidationChain[]>;

// ==================== Core Validation Middleware ====================

/**
 * Main validation middleware to check validation results
 */
export const validate = (req: Request, res: Response, next: NextFunction): void => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        const formattedErrors: ValidationErrorDetail[] = errors.array().map((error: ValidationError) => {
            const err = error as any;
            return {
                field: err.param || err.path,
                message: err.msg,
                value: isDevelopment() ? err.value : undefined,
                location: err.location
            };
        });

        logger.warn('Validation failed', {
            url: req.originalUrl,
            method: req.method,
            errors: formattedErrors,
            body: isDevelopment() ? req.body : undefined
        });

        throw new AppError(400, 'Validation failed', formattedErrors);
    }

    next();
};

/**
 * Validate request body against schema
 */
export const validateBody = (schema: ValidationChain[]): Array<ValidationChain | RequestHandler> => {
    return [...schema, validate];
};

/**
 * Validate request params against schema
 */
export const validateParams = (schema: ValidationChain[]): Array<ValidationChain | RequestHandler> => {
    return [...schema, validate];
};

/**
 * Validate request query against schema
 */
export const validateQuery = (schema: ValidationChain[]): Array<ValidationChain | RequestHandler> => {
    return [...schema, validate];
};

// ==================== Common Validation Rules ====================

/**
 * Validate ID parameter
 */
export const validateId = (field: string = 'id'): ValidationChain => {
    return param(field)
        .isInt({ min: 1 })
        .withMessage(`${field} must be a positive integer`)
        .toInt();
};

/**
 * Validate required string
 */
export const validateRequiredString = (
    field: string,
    minLength: number = 1,
    maxLength: number = 255
): ValidationChain => {
    return body(field)
        .notEmpty()
        .withMessage(`${field} is required`)
        .isString()
        .withMessage(`${field} must be a string`)
        .trim()
        .isLength({ min: minLength, max: maxLength })
        .withMessage(`${field} must be between ${minLength} and ${maxLength} characters`);
};

/**
 * Validate optional string
 */
export const validateOptionalString = (
    field: string,
    maxLength: number = 255
): ValidationChain => {
    return body(field)
        .optional()
        .isString()
        .withMessage(`${field} must be a string`)
        .trim()
        .isLength({ max: maxLength })
        .withMessage(`${field} cannot exceed ${maxLength} characters`);
};

/**
 * Validate email
 */
export const validateEmail = (field: string = 'email', required: boolean = true): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage('Email is required');
    } else {
        validator = validator.optional();
    }

    return validator
        .isEmail()
        .withMessage('Invalid email format')
        .normalizeEmail()
        .isLength({ max: 100 })
        .withMessage('Email cannot exceed 100 characters');
};

/**
 * Validate phone number (Vietnam)
 */
export const validatePhone = (field: string = 'phone', required: boolean = false): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage('Phone number is required');
    } else {
        validator = validator.optional();
    }

    return validator
        .isString()
        .withMessage('Phone number must be a string')
        .matches(REGEX.PHONE)
        .withMessage('Invalid Vietnam phone number format (e.g., 0987654321 or 84987654321)')
        .isLength({ max: 15 })
        .withMessage('Phone number cannot exceed 15 characters');
};

/**
 * Validate date (YYYY-MM-DD)
 */
export const validateDate = (
    field: string,
    required: boolean = true,
    allowPast: boolean = true,
    allowFuture: boolean = true
): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    validator = validator
        .isISO8601()
        .withMessage(`${field} must be a valid date (YYYY-MM-DD)`)
        .custom((value) => {
            if (!value) return true;
            const date = new Date(value);
            if (isNaN(date.getTime())) {
                throw new Error(`${field} is not a valid date`);
            }
            return true;
        });

    if (!allowPast) {
        validator = validator.custom((value) => {
            if (!value) return true;
            const date = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (date < today) {
                throw new Error(`${field} cannot be in the past`);
            }
            return true;
        });
    }

    if (!allowFuture) {
        validator = validator.custom((value) => {
            if (!value) return true;
            const date = new Date(value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (date > today) {
                throw new Error(`${field} cannot be in the future`);
            }
            return true;
        });
    }

    return validator;
};

/**
 * Validate datetime (ISO8601)
 */
export const validateDateTime = (field: string, required: boolean = true): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    return validator
        .isISO8601()
        .withMessage(`${field} must be a valid datetime (ISO8601 format)`)
        .toDate();
};

/**
 * Validate number
 */
export const validateNumber = (
    field: string,
    required: boolean = true,
    min?: number,
    max?: number
): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    validator = validator
        .isFloat({ min, max })
        .withMessage(`${field} must be a valid number${min !== undefined ? ` (min: ${min})` : ''}${max !== undefined ? ` (max: ${max})` : ''}`)
        .toFloat();

    return validator;
};

/**
 * Validate integer
 */
export const validateInteger = (
    field: string,
    required: boolean = true,
    min?: number,
    max?: number
): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    validator = validator
        .isInt({ min, max })
        .withMessage(`${field} must be an integer${min !== undefined ? ` (min: ${min})` : ''}${max !== undefined ? ` (max: ${max})` : ''}`)
        .toInt();

    return validator;
};

/**
 * Validate boolean
 */
export const validateBoolean = (field: string, required: boolean = false): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    return validator
        .isBoolean()
        .withMessage(`${field} must be a boolean value`)
        .toBoolean();
};

/**
 * Validate enum value
 */
export const validateEnum = (
    field: string,
    enumValues: readonly string[],
    required: boolean = true
): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    return validator
        .isIn(enumValues)
        .withMessage(`${field} must be one of: ${enumValues.join(', ')}`);
};

/**
 * Validate array
 */
export const validateArray = (
    field: string,
    required: boolean = false,
    minLength?: number,
    maxLength?: number
): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    validator = validator
        .isArray()
        .withMessage(`${field} must be an array`);

    if (minLength !== undefined) {
        validator = validator.custom((value) => {
            if (value && value.length < minLength) {
                throw new Error(`${field} must have at least ${minLength} items`);
            }
            return true;
        });
    }

    if (maxLength !== undefined) {
        validator = validator.custom((value) => {
            if (value && value.length > maxLength) {
                throw new Error(`${field} cannot have more than ${maxLength} items`);
            }
            return true;
        });
    }

    return validator;
};

/**
 * Validate array of IDs
 */
export const validateArrayOfIds = (field: string, required: boolean = false): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    return validator
        .isArray()
        .withMessage(`${field} must be an array`)
        .custom((value) => {
            if (!Array.isArray(value)) return true;
            for (const item of value) {
                if (!Number.isInteger(item) || item <= 0) {
                    throw new Error(`${field} must contain positive integers`);
                }
            }
            return true;
        });
};

/**
 * Validate percentage (0-100)
 */
export const validatePercentage = (field: string, required: boolean = false): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    return validator
        .isInt({ min: 0, max: 100 })
        .withMessage(`${field} must be an integer between 0 and 100`)
        .toInt();
};

/**
 * Validate URL
 */
export const validateURL = (field: string, required: boolean = false): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    return validator
        .isURL()
        .withMessage(`${field} must be a valid URL`);
};

// ==================== Complex Validators ====================

/**
 * Validate date range (start_date <= end_date)
 */
export const validateDateRange = (
    startField: string,
    endField: string,
    required: boolean = true
): ValidationChain => {
    return body().custom((value, { req }) => {
        const startDate = req.body[startField];
        const endDate = req.body[endField];

        if (!required && (!startDate || !endDate)) {
            return true;
        }

        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);

            if (start > end) {
                throw new Error(`${startField} must be before or equal to ${endField}`);
            }
        }

        return true;
    });
};

/**
 * Validate password strength
 */
export const validatePassword = (field: string = 'password', required: boolean = true): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage('Password is required');
    } else {
        validator = validator.optional();
    }

    return validator
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/[A-Z]/)
        .withMessage('Password must contain at least one uppercase letter')
        .matches(/[a-z]/)
        .withMessage('Password must contain at least one lowercase letter')
        .matches(/[0-9]/)
        .withMessage('Password must contain at least one number')
        .matches(/[@$!%*?&]/)
        .withMessage('Password must contain at least one special character (@$!%*?&)');
};

/**
 * Validate password confirmation
 */
export const validatePasswordConfirmation = (
    passwordField: string = 'password',
    confirmField: string = 'confirm_password'
): ValidationChain => {
    return body(confirmField)
        .notEmpty()
        .withMessage('Password confirmation is required')
        .custom((value, { req }) => {
            if (value !== req.body[passwordField]) {
                throw new Error('Password confirmation does not match');
            }
            return true;
        });
};

/**
 * Validate unique field (async validation)
 */
export const validateUnique = (
    field: string,
    table: string,
    column: string,
    excludeId?: number
): ValidationChain => {
    return body(field)
        .custom(async (value) => {
            if (!value) return true;

            const db = require('../config/database').default;
            let query = `SELECT id FROM ${table} WHERE ${column} = ?`;
            const params = [value];

            if (excludeId) {
                query += ` AND id != ?`;
                params.push(excludeId);
            }

            const result = await db.getOne(query, params);

            if (result) {
                throw new Error(`${field} already exists`);
            }

            return true;
        });
};

/**
 * Validate exists in database
 */
export const validateExists = (
    field: string,
    table: string,
    column: string = 'id',
    required: boolean = true
): ValidationChain => {
    let validator = body(field);

    if (required) {
        validator = validator.notEmpty().withMessage(`${field} is required`);
    } else {
        validator = validator.optional();
    }

    return validator
        .custom(async (value) => {
            if (!value) return true;

            const db = require('../config/database').default;
            const query = `SELECT id FROM ${table} WHERE ${column} = ?`;
            const result = await db.getOne(query, [value]);

            if (!result) {
                throw new Error(`${field} with value ${value} does not exist in ${table}`);
            }

            return true;
        });
};

// ==================== Pagination Validators ====================

/**
 * Validate pagination parameters
 */
export const validatePagination = (): ValidationChain[] => {
    return [
        query('page')
            .optional()
            .isInt({ min: 1 })
            .withMessage('Page must be a positive integer')
            .toInt(),
        query('limit')
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage('Limit must be between 1 and 100')
            .toInt(),
        query('sortBy')
            .optional()
            .isString()
            .withMessage('Sort by must be a string')
            .trim(),
        query('sortOrder')
            .optional()
            .isIn(['ASC', 'DESC'])
            .withMessage('Sort order must be ASC or DESC')
            .toUpperCase()
    ];
};

// ==================== Search Validators ====================

/**
 * Validate search parameters
 */
export const validateSearch = (): ValidationChain[] => {
    return [
        query('keyword')
            .optional()
            .isString()
            .withMessage('Keyword must be a string')
            .trim()
            .isLength({ min: 2, max: 100 })
            .withMessage('Keyword must be between 2 and 100 characters'),
        query('fields')
            .optional()
            .isString()
            .withMessage('Fields must be a string')
            .trim(),
        query('page')
            .optional()
            .isInt({ min: 1 })
            .withMessage('Page must be a positive integer')
            .toInt(),
        query('limit')
            .optional()
            .isInt({ min: 1, max: 100 })
            .withMessage('Limit must be between 1 and 100')
            .toInt()
    ];
};

// ==================== Sanitization Middleware ====================

/**
 * Sanitize HTML content (XSS prevention)
 */
export const sanitizeHtml = (fields: string[] = []) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        const sanitize = (value: any): any => {
            if (typeof value === 'string') {
                return value
                    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
                    .replace(/javascript:/gi, '')
                    .replace(/on\w+=/gi, '')
                    .trim();
            }
            if (typeof value === 'object' && value !== null) {
                for (const key in value) {
                    if (fields.length === 0 || fields.includes(key)) {
                        value[key] = sanitize(value[key]);
                    }
                }
            }
            return value;
        };

        req.body = sanitize(req.body);
        next();
    };
};

/**
 * Trim all string fields
 */
export const trimStrings = (req: Request, res: Response, next: NextFunction): void => {
    const trim = (obj: any): any => {
        if (typeof obj === 'string') {
            return obj.trim();
        }
        if (typeof obj === 'object' && obj !== null) {
            for (const key in obj) {
                obj[key] = trim(obj[key]);
            }
        }
        return obj;
    };

    req.body = trim(req.body);
    req.query = trim(req.query);
    req.params = trim(req.params);
    next();
};

/**
 * Convert empty strings to null
 */
export const emptyToNull = (fields: string[] = []) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        const convert = (obj: any): any => {
            if (typeof obj === 'object' && obj !== null) {
                for (const key in obj) {
                    if (fields.length === 0 || fields.includes(key)) {
                        if (obj[key] === '') {
                            obj[key] = null;
                        } else if (typeof obj[key] === 'object') {
                            obj[key] = convert(obj[key]);
                        }
                    }
                }
            }
            return obj;
        };

        req.body = convert(req.body);
        next();
    };
};

// ==================== Conditional Validation ====================

/**
 * Conditional validation based on field value
 */
export const conditionalValidate = (
    conditionField: string,
    conditionValue: any,
    validators: ValidationChain[]
): ValidationChain[] => {
    return validators.map(validator => {
        return validator.if(body(conditionField).equals(conditionValue));
    });
};

/**
 * Validate based on user role
 */
export const roleBasedValidation = (
    roleValidations: Record<string, ValidationChain[]>
): ValidationChain[] => {
    return [
        body().custom((value, { req }) => {
            const userRole = (req as any).user?.role || 'employee';
            const validations = roleValidations[userRole] || roleValidations.default || [];

            // Execute validations based on role
            return Promise.all(validations.map(v => v.run(req)));
        })
    ];
};

// ==================== Custom Error Messages ====================

/**
 * Custom validation error formatter
 */
export const formatValidationErrors = (errors: ValidationError[]): ValidationErrorDetail[] => {
    return errors.map((error: any) => ({
        field: error.param || error.path,
        message: error.msg,
        value: error.value,
        location: error.location
    }));
};

// ==================== Export All ====================

// ==================== Interface ====================

export interface ValidationMiddleware {
    validate: (req: Request, res: Response, next: NextFunction) => void;

    validateBody: (schema: ValidationChain[]) => Array<ValidationChain | RequestHandler>;
    validateParams: (schema: ValidationChain[]) => Array<ValidationChain | RequestHandler>;
    validateQuery: (schema: ValidationChain[]) => Array<ValidationChain | RequestHandler>;

    validateId: (field?: string) => ValidationChain;
    validateRequiredString: (field: string, minLength?: number, maxLength?: number) => ValidationChain;
    validateOptionalString: (field: string, maxLength?: number) => ValidationChain;
    validateEmail: (field?: string, required?: boolean) => ValidationChain;
    validatePhone: (field?: string, required?: boolean) => ValidationChain;
    validateDate: (
        field: string,
        required?: boolean,
        allowPast?: boolean,
        allowFuture?: boolean
    ) => ValidationChain;
    validateDateTime: (field: string, required?: boolean) => ValidationChain;
    validateNumber: (field: string, required?: boolean, min?: number, max?: number) => ValidationChain;
    validateInteger: (field: string, required?: boolean, min?: number, max?: number) => ValidationChain;
    validateBoolean: (field: string, required?: boolean) => ValidationChain;
    validateEnum: (field: string, enumValues: readonly string[], required?: boolean) => ValidationChain;
    validateArray: (field: string, required?: boolean, minLength?: number, maxLength?: number) => ValidationChain;
    validateArrayOfIds: (field: string, required?: boolean) => ValidationChain;
    validatePercentage: (field: string, required?: boolean) => ValidationChain;
    validateURL: (field: string, required?: boolean) => ValidationChain;

    validateDateRange: (startField: string, endField: string, required?: boolean) => ValidationChain;
    validatePassword: (field?: string, required?: boolean) => ValidationChain;
    validatePasswordConfirmation: (passwordField?: string, confirmField?: string) => ValidationChain;
    validateUnique: (field: string, table: string, column: string, excludeId?: number) => ValidationChain;
    validateExists: (field: string, table: string, column?: string, required?: boolean) => ValidationChain;

    validatePagination: () => ValidationChain[];
    validateSearch: () => ValidationChain[];

    sanitizeHtml: (fields?: string[]) => RequestHandler;
    trimStrings: (req: Request, res: Response, next: NextFunction) => void;
    emptyToNull: (fields?: string[]) => RequestHandler;

    conditionalValidate: (
        conditionField: string,
        conditionValue: any,
        validators: ValidationChain[]
    ) => ValidationChain[];

    roleBasedValidation: (roleValidations: Record<string, ValidationChain[]>) => ValidationChain[];

    formatValidationErrors: (errors: ValidationError[]) => ValidationErrorDetail[];
}

// ==================== Object ====================

const validation: ValidationMiddleware = {
    validate,

    validateBody,
    validateParams,
    validateQuery,

    validateId,
    validateRequiredString,
    validateOptionalString,
    validateEmail,
    validatePhone,
    validateDate,
    validateDateTime,
    validateNumber,
    validateInteger,
    validateBoolean,
    validateEnum,
    validateArray,
    validateArrayOfIds,
    validatePercentage,
    validateURL,

    validateDateRange,
    validatePassword,
    validatePasswordConfirmation,
    validateUnique,
    validateExists,

    validatePagination,
    validateSearch,

    sanitizeHtml,
    trimStrings,
    emptyToNull,

    conditionalValidate,
    roleBasedValidation,

    formatValidationErrors
};

export default validation;