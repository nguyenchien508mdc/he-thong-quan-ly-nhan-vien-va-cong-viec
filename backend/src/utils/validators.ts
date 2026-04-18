import { body, param, query, ValidationChain } from 'express-validator';
import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationError } from 'express-validator';
import {
    USER_ROLES,
    EMPLOYEE_STATUS,
    EMPLOYEE_LEVELS,
    CONTRACT_TYPES,
    GENDERS,
    TASK_STATUS,
    TASK_PRIORITY,
    TASK_TYPES,
    PROJECT_STATUS,
    PROJECT_PRIORITY,
    DEPARTMENT_STATUS,
    LEAVE_TYPES,
    LEAVE_STATUS,
    ATTENDANCE_STATUS,
    ASSET_STATUS,
    REGEX
} from './constants';
import { AppError } from './AppError';

// ==================== Common Validation Rules ====================

/**
 * Validate ID parameter
 */
export const validateId = (field: string = 'id'): ValidationChain => {
    return param(field)
        .isInt({ min: 1 })
        .withMessage(`${field} must be a positive integer`);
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
export const validateEmail = (field: string = 'email'): ValidationChain => {
    return body(field)
        .notEmpty()
        .withMessage('Email is required')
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
        .withMessage('Invalid Vietnam phone number format')
        .isLength({ max: 15 })
        .withMessage('Phone number cannot exceed 15 characters');
};

/**
 * Validate date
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
        .withMessage(`${field} must be a valid date (YYYY-MM-DD)`);

    if (!allowPast) {
        validator = validator.custom((value) => {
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
 * Validate datetime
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
        .withMessage(`${field} must be a valid datetime`);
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
        .withMessage(`${field} must be a valid number${min !== undefined ? ` (min: ${min})` : ''}${max !== undefined ? ` (max: ${max})` : ''}`);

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
        .withMessage(`${field} must be an integer${min !== undefined ? ` (min: ${min})` : ''}${max !== undefined ? ` (max: ${max})` : ''}`);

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
        .withMessage(`${field} must be a boolean value`);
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
        .withMessage(`${field} must be an integer between 0 and 100`);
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
            .withMessage('Sort by must be a string'),
        query('sortOrder')
            .optional()
            .isIn(['ASC', 'DESC'])
            .withMessage('Sort order must be ASC or DESC')
    ];
};

// ==================== Employee Validators ====================

export const validateCreateEmployee = (): ValidationChain[] => {
    return [
        validateRequiredString('employee_code', 4, 20)
            .matches(REGEX.EMPLOYEE_CODE)
            .withMessage('Employee code can only contain letters and numbers'),
        validateRequiredString('full_name', 2, 100)
            .matches(REGEX.VIETNAMESE_NAME)
            .withMessage('Invalid name format'),
        validateEmail('email'),
        validatePhone('phone', false),
        validateRequiredString('position', 2, 50),
        validateOptionalString('job_title', 50),
        validateEnum('gender', Object.values(GENDERS), false),
        validateDate('birth_date', false, true, false),
        validateOptionalString('identity_number', 20),
        validateOptionalString('address', 500),
        validateEnum('level', Object.values(EMPLOYEE_LEVELS), false),
        validateInteger('department_id', false),
        validateInteger('manager_id', false),
        validateDate('hire_date', true, true, false),
        validateDate('probation_end_date', false, true, false),
        validateEnum('contract_type', Object.values(CONTRACT_TYPES), false),
        validateDate('contract_end_date', false, true, false),
        validateNumber('salary', false, 0),
        validateOptionalString('bank_account', 50),
        validateOptionalString('bank_name', 100),
        validateOptionalString('tax_code', 20),
        validateOptionalString('emergency_contact_name', 100),
        validatePhone('emergency_contact_phone', false),
        validateEnum('status', Object.values(EMPLOYEE_STATUS), false),
        validateOptionalString('skills', 1000),
        validateOptionalString('certificates', 1000),
        validateOptionalString('notes', 1000),
        validateInteger('created_by', false)
    ];
};

export const validateUpdateEmployee = (): ValidationChain[] => {
    return [
        validateOptionalString('full_name', 100)
            .custom((value) => {
                if (value && !REGEX.VIETNAMESE_NAME.test(value)) {
                    throw new Error('Invalid name format');
                }
                return true;
            }),
        validateEmail('email').optional(),
        validatePhone('phone', false),
        validateOptionalString('position', 50),
        validateOptionalString('job_title', 50),
        validateEnum('gender', Object.values(GENDERS), false),
        validateDate('birth_date', false, true, false),
        validateOptionalString('identity_number', 20),
        validateOptionalString('address', 500),
        validateEnum('level', Object.values(EMPLOYEE_LEVELS), false),
        validateInteger('department_id', false),
        validateInteger('manager_id', false),
        validateDate('hire_date', false, true, false),
        validateDate('probation_end_date', false, true, false),
        validateEnum('contract_type', Object.values(CONTRACT_TYPES), false),
        validateDate('contract_end_date', false, true, false),
        validateNumber('salary', false, 0),
        validateOptionalString('bank_account', 50),
        validateOptionalString('bank_name', 100),
        validateOptionalString('tax_code', 20),
        validateOptionalString('emergency_contact_name', 100),
        validatePhone('emergency_contact_phone', false),
        validateEnum('status', Object.values(EMPLOYEE_STATUS), false),
        validateOptionalString('skills', 1000),
        validateOptionalString('certificates', 1000),
        validateOptionalString('notes', 1000)
    ];
};

// ==================== Task Validators ====================

export const validateCreateTask = (): ValidationChain[] => {
    return [
        validateRequiredString('task_code', 4, 20),
        validateRequiredString('title', 3, 200),
        validateOptionalString('description', 2000),
        validateInteger('project_id', false),
        validateInteger('parent_task_id', false),
        validateInteger('assignee_id', false),
        validateInteger('reviewer_id', false),
        validateEnum('priority', Object.values(TASK_PRIORITY), false),
        validateEnum('status', Object.values(TASK_STATUS), false),
        validateEnum('task_type', Object.values(TASK_TYPES), false),
        validateNumber('estimated_hours', false, 0, 999.99),
        validateNumber('actual_hours', false, 0, 999.99),
        validateDateTime('start_date', false),
        validateDateTime('due_date', false),
        validatePercentage('completion_percent', false),
        validateOptionalString('attachments', 1000),
        validateOptionalString('tags', 500),
        validateInteger('created_by', false)
    ];
};

export const validateUpdateTask = (): ValidationChain[] => {
    return [
        validateOptionalString('title', 200),
        validateOptionalString('description', 2000),
        validateInteger('project_id', false),
        validateInteger('parent_task_id', false),
        validateInteger('assignee_id', false),
        validateInteger('reviewer_id', false),
        validateEnum('priority', Object.values(TASK_PRIORITY), false),
        validateEnum('status', Object.values(TASK_STATUS), false),
        validateEnum('task_type', Object.values(TASK_TYPES), false),
        validateNumber('estimated_hours', false, 0, 999.99),
        validateNumber('actual_hours', false, 0, 999.99),
        validateDateTime('start_date', false),
        validateDateTime('due_date', false),
        validatePercentage('completion_percent', false),
        validateOptionalString('attachments', 1000),
        validateOptionalString('tags', 500)
    ];
};

// ==================== Project Validators ====================

export const validateCreateProject = (): ValidationChain[] => {
    return [
        validateRequiredString('project_code', 4, 20),
        validateRequiredString('name', 3, 200),
        validateOptionalString('description', 2000),
        validateInteger('department_id', false),
        validateInteger('manager_id', false),
        validateEnum('status', Object.values(PROJECT_STATUS), false),
        validateEnum('priority', Object.values(PROJECT_PRIORITY), false),
        validateDate('start_date', false),
        validateDate('end_date', false),
        validateNumber('budget', false, 0),
        validateNumber('contract_value', false, 0),
        validateInteger('customer_id', false),
        validateOptionalString('tags', 500),
        validateInteger('created_by', false)
    ];
};

export const validateUpdateProject = (): ValidationChain[] => {
    return [
        validateOptionalString('name', 200),
        validateOptionalString('description', 2000),
        validateInteger('department_id', false),
        validateInteger('manager_id', false),
        validateEnum('status', Object.values(PROJECT_STATUS), false),
        validateEnum('priority', Object.values(PROJECT_PRIORITY), false),
        validateDate('start_date', false),
        validateDate('end_date', false),
        validateNumber('budget', false, 0),
        validateNumber('contract_value', false, 0),
        validateInteger('customer_id', false),
        validateOptionalString('tags', 500)
    ];
};

// ==================== Department Validators ====================

export const validateCreateDepartment = (): ValidationChain[] => {
    return [
        validateRequiredString('code', 2, 20),
        validateRequiredString('name', 2, 100),
        validateOptionalString('description', 500),
        validateInteger('manager_id', false),
        validateInteger('parent_department_id', false),
        validateNumber('budget', false, 0),
        validateOptionalString('location', 200),
        validatePhone('phone', false),
        validateEmail('email').optional(),
        validateEnum('status', Object.values(DEPARTMENT_STATUS), false),
        validateInteger('created_by', false)
    ];
};

export const validateUpdateDepartment = (): ValidationChain[] => {
    return [
        validateOptionalString('name', 100),
        validateOptionalString('description', 500),
        validateInteger('manager_id', false),
        validateInteger('parent_department_id', false),
        validateNumber('budget', false, 0),
        validateOptionalString('location', 200),
        validatePhone('phone', false),
        validateEmail('email').optional(),
        validateEnum('status', Object.values(DEPARTMENT_STATUS), false)
    ];
};

// ==================== Leave Validators ====================

export const validateCreateLeave = (): ValidationChain[] => {
    return [
        validateInteger('employee_id', true),
        validateEnum('leave_type', Object.values(LEAVE_TYPES), true),
        validateDate('start_date', true),
        validateDate('end_date', true),
        validateNumber('total_days', true, 0.5, 365),
        validateOptionalString('reason', 500),
        validateOptionalString('attachments', 1000),
        validateOptionalString('notes', 500),
        validateInteger('created_by', false)
    ];
};

export const validateUpdateLeave = (): ValidationChain[] => {
    return [
        validateEnum('leave_type', Object.values(LEAVE_TYPES), false),
        validateDate('start_date', false),
        validateDate('end_date', false),
        validateNumber('total_days', false, 0.5, 365),
        validateOptionalString('reason', 500),
        validateEnum('status', Object.values(LEAVE_STATUS), false),
        validateOptionalString('attachments', 1000),
        validateOptionalString('notes', 500)
    ];
};

// ==================== Attendance Validators ====================

export const validateCheckIn = (): ValidationChain[] => {
    return [
        validateInteger('employee_id', true),
        validateDateTime('check_in', true),
        validateDate('work_date', true),
        validateOptionalString('note', 500)
    ];
};

export const validateCheckOut = (): ValidationChain[] => {
    return [
        validateInteger('employee_id', true),
        validateDateTime('check_out', true),
        validateDate('work_date', true),
        validateNumber('total_hours', false, 0, 24),
        validateNumber('overtime_hours', false, 0, 24),
        validateEnum('status', Object.values(ATTENDANCE_STATUS), false),
        validateOptionalString('note', 500)
    ];
};

// ==================== User Validators ====================

export const validateCreateUser = (): ValidationChain[] => {
    return [
        validateRequiredString('username', 3, 50)
            .matches(REGEX.USERNAME)
            .withMessage('Username can only contain letters, numbers, and underscores'),
        validateEmail('email'),
        validateRequiredString('password', 8, 255)
            .matches(REGEX.PASSWORD)
            .withMessage('Password must contain at least 8 characters, including uppercase, lowercase, number, and special character'),
        validateOptionalString('full_name', 100),
        validateInteger('employee_id', false),
        validateEnum('role', Object.values(USER_ROLES), false),
        validateBoolean('is_active', false),
        validateInteger('created_by', false)
    ];
};

export const validateUpdateUser = (): ValidationChain[] => {
    return [
        validateOptionalString('username', 50)
            .matches(REGEX.USERNAME)
            .withMessage('Username can only contain letters, numbers, and underscores'),
        validateEmail('email').optional(),
        validateOptionalString('full_name', 100),
        validateInteger('employee_id', false),
        validateEnum('role', Object.values(USER_ROLES), false),
        validateBoolean('is_active', false),
        validateOptionalString('permissions', 1000)
    ];
};

export const validateChangePassword = (): ValidationChain[] => {
    return [
        validateRequiredString('current_password', 1, 255),
        validateRequiredString('new_password', 8, 255)
            .matches(REGEX.PASSWORD)
            .withMessage('Password must contain at least 8 characters, including uppercase, lowercase, number, and special character')
            .custom((value, { req }) => {
                if (value === req.body.current_password) {
                    throw new Error('New password must be different from current password');
                }
                return true;
            }),
        validateRequiredString('confirm_password', 1, 255)
            .custom((value, { req }) => {
                if (value !== req.body.new_password) {
                    throw new Error('Password confirmation does not match');
                }
                return true;
            })
    ];
};

export const validateForgotPassword = (): ValidationChain[] => {
    return [
        validateEmail('email')
    ];
};

export const validateResetPassword = (): ValidationChain[] => {
    return [
        validateRequiredString('token', 1, 255),
        validateRequiredString('new_password', 8, 255)
            .matches(REGEX.PASSWORD)
            .withMessage('Password must contain at least 8 characters, including uppercase, lowercase, number, and special character'),
        validateRequiredString('confirm_password', 1, 255)
            .custom((value, { req }) => {
                if (value !== req.body.new_password) {
                    throw new Error('Password confirmation does not match');
                }
                return true;
            })
    ];
};

// ==================== Login Validator ====================

export const validateLogin = (): ValidationChain[] => {
    return [
        body('email')
            .notEmpty()
            .withMessage('Email is required')
            .isEmail()
            .withMessage('Invalid email format')
            .normalizeEmail(),
        body('password')
            .notEmpty()
            .withMessage('Password is required')
            .isString()
            .withMessage('Password must be a string')
    ];
};

// ==================== Asset Validators ====================

export const validateCreateAsset = (): ValidationChain[] => {
    return [
        validateRequiredString('asset_code', 4, 50),
        validateRequiredString('name', 3, 200),
        validateOptionalString('type', 50),
        validateOptionalString('serial_number', 100),
        validateDate('purchase_date', false),
        validateNumber('purchase_price', false, 0),
        validateNumber('current_value', false, 0),
        validateEnum('status', Object.values(ASSET_STATUS), false),
        validateInteger('assigned_to', false),
        validateDate('assigned_date', false),
        validateOptionalString('location', 200),
        validateOptionalString('notes', 500)
    ];
};

// ==================== Performance Review Validators ====================

export const validateCreatePerformanceReview = (): ValidationChain[] => {
    return [
        validateInteger('employee_id', true),
        validateInteger('reviewer_id', true),
        validateDate('review_date', true),
        validateDate('review_period_start', false),
        validateDate('review_period_end', false),
        validateInteger('work_quality', false, 1, 5),
        validateInteger('productivity', false, 1, 5),
        validateInteger('teamwork', false, 1, 5),
        validateInteger('communication', false, 1, 5),
        validateInteger('punctuality', false, 1, 5),
        validateNumber('overall_score', false, 0, 5),
        validateOptionalString('strengths', 1000),
        validateOptionalString('weaknesses', 1000),
        validateOptionalString('goals', 1000),
        validateOptionalString('recommendations', 1000)
    ];
};

// ==================== Search Validators ====================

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
    ];
};

// ==================== Custom Validators ====================

/**
 * Custom validator for date range
 */
export const validateDateRange = (
    startField: string,
    endField: string
): ValidationChain => {
    return body().custom((value, { req }) => {
        const startDate = req.body[startField];
        const endDate = req.body[endField];

        if (startDate && endDate) {
            if (new Date(startDate) > new Date(endDate)) {
                throw new Error(`${startField} must be before ${endField}`);
            }
        }
        return true;
    });
};

/**
 * Custom validator for unique field (to be used with database check)
 */
export const validateUnique = async (
    value: any,
    table: string,
    field: string,
    excludeId?: number
): Promise<boolean> => {
    const db = require('../config/database').default;
    let query = `SELECT id FROM ${table} WHERE ${field} = ?`;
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
};

// ==================== Validation Result Handler ====================

/**
 * Middleware to check validation results
 */
export const validate = (req: Request, res: Response, next: NextFunction): void => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        // Ép kiểu ValidationError để TypeScript không báo lỗi
        const mappedErrors = errors.mapped() as Record<string, ValidationError>;

        const formattedErrors = Object.keys(mappedErrors).map(field => {
            const error = mappedErrors[field];
            return {
                field: field,
                message: typeof error.msg === 'string' ? error.msg : JSON.stringify(error.msg)
            };
        });

        throw new AppError(400, 'Validation failed', formattedErrors);
    }

    next();
};

// ==================== Sanitization Helpers ====================

/**
 * Sanitize HTML content (remove dangerous tags)
 */
export const sanitizeHtml = (value: string): string => {
    if (!value) return '';
    return value
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+=/gi, '')
        .trim();
};

/**
 * Sanitize object recursively
 */
export const sanitizeObject = <T extends object>(obj: T): T => {
    const result: any = {};

    for (const [key, value] of Object.entries(obj)) {
        if (typeof value === 'string') {
            result[key] = sanitizeHtml(value);
        } else if (typeof value === 'object' && value !== null) {
            result[key] = sanitizeObject(value);
        } else {
            result[key] = value;
        }
    }

    return result;
};

// ==================== Export All Validators ====================

export default {
    // Common validators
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
    validatePercentage,
    validateArrayOfIds,
    validatePagination,
    validateSearch,
    validateDateRange,
    validateUnique,

    // Entity validators
    validateCreateEmployee,
    validateUpdateEmployee,
    validateCreateTask,
    validateUpdateTask,
    validateCreateProject,
    validateUpdateProject,
    validateCreateDepartment,
    validateUpdateDepartment,
    validateCreateLeave,
    validateUpdateLeave,
    validateCheckIn,
    validateCheckOut,
    validateCreateUser,
    validateUpdateUser,
    validateChangePassword,
    validateForgotPassword,
    validateResetPassword,
    validateLogin,
    validateCreateAsset,
    validateCreatePerformanceReview,

    // Middleware
    validate,

    // Sanitization
    sanitizeHtml,
    sanitizeObject
};