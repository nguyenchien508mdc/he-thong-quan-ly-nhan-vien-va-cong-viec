import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import moment from 'moment';
import { DATE_FORMATS, TIME_UNITS, REGEX } from './constants';

// ==================== Date & Time Helpers ====================

/**
 * Format date to specified format
 */
export const formatDate = (
    date: Date | string | null,
    format: string = DATE_FORMATS.DATETIME
): string => {
    if (!date) return '';
    return moment(date).format(format);
};

/**
 * Get current date in specified format
 */
export const getCurrentDate = (format: string = DATE_FORMATS.DATE_ONLY): string => {
    return moment().format(format);
};

/**
 * Get current datetime in specified format
 */
export const getCurrentDateTime = (format: string = DATE_FORMATS.DATETIME): string => {
    return moment().format(format);
};

/**
 * Calculate days between two dates
 */
export const daysBetween = (startDate: Date | string, endDate: Date | string): number => {
    return moment(endDate).diff(moment(startDate), 'days');
};

/**
 * Add days to a date
 */
export const addDays = (date: Date | string, days: number): Date => {
    return moment(date).add(days, 'days').toDate();
};

/**
 * Check if date is valid
 */
export const isValidDate = (date: any): boolean => {
    return moment(date).isValid();
};

/**
 * Get age from birth date
 */
export const getAge = (birthDate: Date | string): number => {
    return moment().diff(moment(birthDate), 'years');
};

/**
 * Get start and end of week
 */
export const getWeekRange = (date: Date | string = new Date()): { start: Date; end: Date } => {
    const start = moment(date).startOf('week').toDate();
    const end = moment(date).endOf('week').toDate();
    return { start, end };
};

/**
 * Get start and end of month
 */
export const getMonthRange = (date: Date | string = new Date()): { start: Date; end: Date } => {
    const start = moment(date).startOf('month').toDate();
    const end = moment(date).endOf('month').toDate();
    return { start, end };
};

/**
 * Get start and end of year
 */
export const getYearRange = (date: Date | string = new Date()): { start: Date; end: Date } => {
    const start = moment(date).startOf('year').toDate();
    const end = moment(date).endOf('year').toDate();
    return { start, end };
};

// ==================== String Helpers ====================

/**
 * Generate random string
 */
export const generateRandomString = (length: number = 10): string => {
    return crypto.randomBytes(length).toString('hex').slice(0, length);
};

/**
 * Generate random number
 */
export const generateRandomNumber = (min: number = 0, max: number = 999999): number => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Slugify a string (convert to URL-friendly format)
 */
export const slugify = (text: string): string => {
    return text
        .toString()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/--+/g, '-')
        .trim();
};

/**
 * Capitalize first letter of each word
 */
export const capitalizeWords = (text: string): string => {
    return text.replace(/\b\w/g, (char) => char.toUpperCase());
};

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number = 100): string => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
};

/**
 * Remove accents from Vietnamese text
 */
export const removeAccents = (text: string): string => {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd');
};

/**
 * Convert to camelCase
 */
export const toCamelCase = (text: string): string => {
    return text.replace(/[-_](.)/g, (_, char) => char.toUpperCase());
};

/**
 * Convert to snake_case
 */
export const toSnakeCase = (text: string): string => {
    return text
        .replace(/([A-Z])/g, '_$1')
        .toLowerCase()
        .replace(/^_/, '');
};

// ==================== Validation Helpers ====================

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
    return REGEX.EMAIL.test(email);
};

/**
 * Validate phone number (Vietnam)
 */
export const isValidPhoneNumber = (phone: string): boolean => {
    return REGEX.PHONE.test(phone);
};

/**
 * Validate employee code
 */
export const isValidEmployeeCode = (code: string): boolean => {
    return REGEX.EMPLOYEE_CODE.test(code);
};

/**
 * Validate username
 */
export const isValidUsername = (username: string): boolean => {
    return REGEX.USERNAME.test(username);
};

/**
 * Validate password strength
 */
export const isStrongPassword = (password: string): boolean => {
    return REGEX.PASSWORD.test(password);
};

/**
 * Validate Vietnamese name
 */
export const isValidVietnameseName = (name: string): boolean => {
    return REGEX.VIETNAMESE_NAME.test(name);
};

/**
 * Check if string is empty or whitespace
 */
export const isEmpty = (value: any): boolean => {
    if (value === null || value === undefined) return true;
    if (typeof value === 'string') return value.trim().length === 0;
    if (Array.isArray(value)) return value.length === 0;
    if (typeof value === 'object') return Object.keys(value).length === 0;
    return false;
};

// ==================== Number Helpers ====================

/**
 * Format currency (VND)
 */
export const formatCurrency = (amount: number, currency: string = 'VND'): string => {
    if (currency === 'VND') {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND',
            minimumFractionDigits: 0
        }).format(amount);
    }
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency
    }).format(amount);
};

/**
 * Format number with commas
 */
export const formatNumber = (num: number, decimals: number = 0): string => {
    return num.toLocaleString('vi-VN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
};

/**
 * Calculate percentage
 */
export const calculatePercentage = (value: number, total: number): number => {
    if (total === 0) return 0;
    return (value / total) * 100;
};

/**
 * Round to decimal places
 */
export const roundToDecimal = (num: number, decimals: number = 2): number => {
    return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
};

// ==================== Object & Array Helpers ====================

/**
 * Deep clone an object
 */
export const deepClone = <T>(obj: T): T => {
    return JSON.parse(JSON.stringify(obj));
};

/**
 * Remove null/undefined values from object
 */
export const cleanObject = (obj: any): any => {
    const cleaned: any = {};
    Object.keys(obj).forEach((key) => {
        if (obj[key] !== null && obj[key] !== undefined && obj[key] !== '') {
            if (typeof obj[key] === 'object' && !Array.isArray(obj[key])) {
                cleaned[key] = cleanObject(obj[key]);
            } else {
                cleaned[key] = obj[key];
            }
        }
    });
    return cleaned;
};

/**
 * Pick specific fields from object
 */
export const pickFields = <T extends object, K extends keyof T>(
    obj: T,
    fields: K[]
): Pick<T, K> => {
    const result = {} as Pick<T, K>;
    fields.forEach((field) => {
        if (field in obj) {
            result[field] = obj[field];
        }
    });
    return result;
};

/**
 * Omit specific fields from object
 */
export const omitFields = <T extends object, K extends keyof T>(
    obj: T,
    fields: K[]
): Omit<T, K> => {
    const result = { ...obj };
    fields.forEach((field) => {
        delete result[field];
    });
    return result;
};

/**
 * Group array by key
 */
export const groupBy = <T>(array: T[], key: keyof T): Record<string, T[]> => {
    return array.reduce((result, item) => {
        const groupKey = String(item[key]);
        if (!result[groupKey]) {
            result[groupKey] = [];
        }
        result[groupKey].push(item);
        return result;
    }, {} as Record<string, T[]>);
};

/**
 * Unique array by key
 */
export const uniqueBy = <T>(array: T[], key: keyof T): T[] => {
    const seen = new Set();
    return array.filter((item) => {
        const value = item[key];
        if (seen.has(value)) return false;
        seen.add(value);
        return true;
    });
};

/**
 * Paginate array
 */
export const paginateArray = <T>(
    array: T[],
    page: number = 1,
    limit: number = 10
): { data: T[]; total: number; page: number; totalPages: number } => {
    const start = (page - 1) * limit;
    const end = start + limit;
    return {
        data: array.slice(start, end),
        total: array.length,
        page,
        totalPages: Math.ceil(array.length / limit)
    };
};

// ==================== File Helpers ====================

/**
 * Get file extension
 */
export const getFileExtension = (filename: string): string => {
    return path.extname(filename).toLowerCase();
};

/**
 * Generate unique filename
 */
export const generateUniqueFilename = (originalname: string): string => {
    const ext = path.extname(originalname);
    const timestamp = Date.now();
    const random = generateRandomString(8);
    return `${timestamp}-${random}${ext}`;
};

/**
 * Check if file exists
 */
export const fileExists = (filePath: string): boolean => {
    return fs.existsSync(filePath);
};

/**
 * Get file size in human readable format
 */
export const getFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Delete file if exists
 */
export const deleteFile = (filePath: string): boolean => {
    try {
        if (fileExists(filePath)) {
            fs.unlinkSync(filePath);
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error deleting file:', error);
        return false;
    }
};

// ==================== Token & ID Helpers ====================

/**
 * Generate UUID
 */
export const generateUUID = (): string => {
    return uuidv4();
};

/**
 * Generate employee code
 */
export const generateEmployeeCode = (prefix: string = 'EMP'): string => {
    const timestamp = Date.now().toString().slice(-6);
    const random = generateRandomNumber(100, 999);
    return `${prefix}${timestamp}${random}`;
};

/**
 * Generate task code
 */
export const generateTaskCode = (prefix: string = 'TASK'): string => {
    const timestamp = Date.now().toString().slice(-6);
    const random = generateRandomNumber(100, 999);
    return `${prefix}${timestamp}${random}`;
};

/**
 * Generate project code
 */
export const generateProjectCode = (prefix: string = 'PRJ'): string => {
    const timestamp = Date.now().toString().slice(-6);
    const random = generateRandomNumber(100, 999);
    return `${prefix}${timestamp}${random}`;
};

/**
 * Generate department code
 */
export const generateDepartmentCode = (prefix: string = 'DEPT'): string => {
    const timestamp = Date.now().toString().slice(-4);
    const random = generateRandomNumber(10, 99);
    return `${prefix}${timestamp}${random}`;
};

/**
 * Generate asset code
 */
export const generateAssetCode = (prefix: string = 'AST'): string => {
    const timestamp = Date.now().toString().slice(-6);
    const random = generateRandomNumber(100, 999);
    return `${prefix}${timestamp}${random}`;
};

// ==================== Response Helpers ====================

/**
 * Standard success response
 */
export const successResponse = <T>(
    data: T,
    message: string = 'Success',
    statusCode: number = 200
) => {
    return {
        success: true,
        message,
        statusCode,
        data,
        timestamp: new Date().toISOString()
    };
};

/**
 * Standard error response
 */
export const errorResponse = (
    message: string,
    statusCode: number = 400,
    errors?: any[]
) => {
    return {
        success: false,
        message,
        statusCode,
        errors: errors || [],
        timestamp: new Date().toISOString()
    };
};

/**
 * Paginated response
 */
export const paginatedResponse = <T>(
    data: T[],
    total: number,
    page: number,
    limit: number,
    message: string = 'Success'
) => {
    return {
        success: true,
        message,
        data,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page < Math.ceil(total / limit),
            hasPrevPage: page > 1
        },
        timestamp: new Date().toISOString()
    };
};

// ==================== Performance Helpers ====================

/**
 * Measure execution time of async function
 */
export const measureExecutionTime = async <T>(
    fn: () => Promise<T>
): Promise<{ result: T; executionTime: number }> => {
    const start = Date.now();
    const result = await fn();
    const executionTime = Date.now() - start;
    return { result, executionTime };
};

/**
 * Debounce function
 */
export const debounce = <T extends (...args: any[]) => any>(
    fn: T,
    delay: number
): ((...args: Parameters<T>) => void) => {
    let timeoutId: NodeJS.Timeout;
    return (...args: Parameters<T>) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn(...args), delay);
    };
};

/**
 * Throttle function
 */
export const throttle = <T extends (...args: any[]) => any>(
    fn: T,
    limit: number
): ((...args: Parameters<T>) => void) => {
    let inThrottle: boolean;
    return (...args: Parameters<T>) => {
        if (!inThrottle) {
            fn(...args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
};

// ==================== Security Helpers ====================

/**
 * Mask sensitive data (email, phone, etc.)
 */
export const maskSensitiveData = (value: string, type: 'email' | 'phone' | 'card'): string => {
    if (!value) return '';

    switch (type) {
        case 'email':
            const [username, domain] = value.split('@');
            if (username.length <= 2) return `${username[0]}***@${domain}`;
            return `${username[0]}${username[1]}***@${domain}`;

        case 'phone':
            if (value.length <= 4) return '***';
            return `${value.slice(0, 3)}****${value.slice(-3)}`;

        case 'card':
            if (value.length <= 4) return '****';
            return `****-****-****-${value.slice(-4)}`;

        default:
            return value;
    }
};

/**
 * Generate random OTP
 */
export const generateOTP = (length: number = 6): string => {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < length; i++) {
        otp += digits[Math.floor(Math.random() * 10)];
    }
    return otp;
};

/**
 * Hash string (simple hash, not for passwords)
 */
export const simpleHash = (text: string): string => {
    return crypto.createHash('sha256').update(text).digest('hex');
};

// ==================== Tree Helpers ====================

/**
 * Convert flat array to tree structure
 */
export const arrayToTree = <T extends { id: number; parent_id?: number | null }>(
    items: T[],
    parentId: number | null = null
): any[] => {
    const result: any[] = [];

    items.forEach((item) => {
        if (item.parent_id === parentId) {
            const children = arrayToTree(items, item.id);
            if (children.length > 0) {
                result.push({ ...item, children });
            } else {
                result.push(item);
            }
        }
    });

    return result;
};

/**
 * Find node in tree by ID
 */
export const findNodeById = <T extends { id: number; children?: T[] }>(
    tree: T[],
    id: number
): T | null => {
    for (const node of tree) {
        if (node.id === id) return node;
        if (node.children) {
            const found = findNodeById(node.children, id);
            if (found) return found;
        }
    }
    return null;
};

// ==================== Color Helpers ====================

/**
 * Generate random color
 */
export const generateRandomColor = (): string => {
    const letters = '0123456789ABCDEF';
    let color = '#';
    for (let i = 0; i < 6; i++) {
        color += letters[Math.floor(Math.random() * 16)];
    }
    return color;
};

/**
 * Get color by status
 */
export const getStatusColor = (status: string): string => {
    const colorMap: Record<string, string> = {
        active: '#52c41a',
        inactive: '#d9d9d9',
        pending: '#faad14',
        completed: '#52c41a',
        cancelled: '#f5222d',
        in_progress: '#1890ff',
        approved: '#52c41a',
        rejected: '#f5222d'
    };
    return colorMap[status] || '#1890ff';
};

// ==================== Export Helpers ====================

/**
 * Convert data to CSV
 */
export const toCSV = (data: any[], headers?: string[]): string => {
    if (!data || data.length === 0) return '';

    const rows: string[] = [];

    // Add headers
    if (headers) {
        rows.push(headers.join(','));
    } else {
        rows.push(Object.keys(data[0]).join(','));
    }

    // Add data rows
    data.forEach((item) => {
        const values = Object.values(item).map((value) => {
            if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
        });
        rows.push(values.join(','));
    });

    return rows.join('\n');
};

/**
 * Convert data to JSON
 */
export const toJSON = (data: any): string => {
    return JSON.stringify(data, null, 2);
};

// ==================== Sleep/Delay ====================

/**
 * Sleep for specified milliseconds
 */
export const sleep = (ms: number): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, ms));
};

// ==================== Retry Logic ====================

/**
 * Retry async function with exponential backoff
 */
export const retry = async <T>(
    fn: () => Promise<T>,
    retries: number = 3,
    delay: number = 1000
): Promise<T> => {
    try {
        return await fn();
    } catch (error) {
        if (retries === 0) throw error;
        await sleep(delay);
        return retry(fn, retries - 1, delay * 2);
    }
};

// ==================== Environment Helpers ====================

/**
 * Check if running in development environment
 */
export const isDevelopment = (): boolean => {
    return process.env.NODE_ENV === 'development';
};

/**
 * Check if running in production environment
 */
export const isProduction = (): boolean => {
    return process.env.NODE_ENV === 'production';
};

/**
 * Check if running in test environment
 */
export const isTest = (): boolean => {
    return process.env.NODE_ENV === 'test';
};

// ==================== Export all helpers ====================
export default {
    // Date & Time
    formatDate,
    getCurrentDate,
    getCurrentDateTime,
    daysBetween,
    addDays,
    isValidDate,
    getAge,
    getWeekRange,
    getMonthRange,
    getYearRange,

    // String
    generateRandomString,
    generateRandomNumber,
    slugify,
    capitalizeWords,
    truncateText,
    removeAccents,
    toCamelCase,
    toSnakeCase,

    // Validation
    isValidEmail,
    isValidPhoneNumber,
    isValidEmployeeCode,
    isValidUsername,
    isStrongPassword,
    isValidVietnameseName,
    isEmpty,

    // Number
    formatCurrency,
    formatNumber,
    calculatePercentage,
    roundToDecimal,

    // Object & Array
    deepClone,
    cleanObject,
    pickFields,
    omitFields,
    groupBy,
    uniqueBy,
    paginateArray,

    // File
    getFileExtension,
    generateUniqueFilename,
    fileExists,
    getFileSize,
    deleteFile,

    // Token & ID
    generateUUID,
    generateEmployeeCode,
    generateTaskCode,
    generateProjectCode,
    generateDepartmentCode,
    generateAssetCode,

    // Response
    successResponse,
    errorResponse,
    paginatedResponse,

    // Performance
    measureExecutionTime,
    debounce,
    throttle,

    // Security
    maskSensitiveData,
    generateOTP,
    simpleHash,

    // Tree
    arrayToTree,
    findNodeById,

    // Color
    generateRandomColor,
    getStatusColor,

    // Export
    toCSV,
    toJSON,

    // Other
    sleep,
    retry,
    isDevelopment,
    isProduction,
    isTest
};