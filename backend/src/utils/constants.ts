/**
 * Application Constants
 * Centralized constants for the entire application
 */

// ==================== HTTP Status Codes ====================
export const HTTP_STATUS = {
    // 2xx Success
    OK: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NO_CONTENT: 204,

    // 3xx Redirection
    MOVED_PERMANENTLY: 301,
    FOUND: 302,
    NOT_MODIFIED: 304,

    // 4xx Client Errors
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    METHOD_NOT_ALLOWED: 405,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,

    // 5xx Server Errors
    INTERNAL_SERVER_ERROR: 500,
    NOT_IMPLEMENTED: 501,
    BAD_GATEWAY: 502,
    SERVICE_UNAVAILABLE: 503,
    GATEWAY_TIMEOUT: 504
} as const;

// ==================== User Roles ====================
export const USER_ROLES = {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    HR_MANAGER: 'hr_manager',
    PROJECT_MANAGER: 'project_manager',
    TEAM_LEAD: 'team_lead',
    EMPLOYEE: 'employee',
    VIEWER: 'viewer'
} as const;

export type UserRole = typeof USER_ROLES[keyof typeof USER_ROLES];

export const USER_ROLES_LIST = Object.values(USER_ROLES);

// ==================== Employee Status ====================
export const EMPLOYEE_STATUS = {
    ACTIVE: 'active',
    PROBATION: 'probation',
    ON_LEAVE: 'on_leave',
    RESIGNED: 'resigned',
    TERMINATED: 'terminated'
} as const;

export type EmployeeStatus = typeof EMPLOYEE_STATUS[keyof typeof EMPLOYEE_STATUS];

export const EMPLOYEE_STATUS_LIST = Object.values(EMPLOYEE_STATUS);

// ==================== Employee Levels ====================
export const EMPLOYEE_LEVELS = {
    INTERN: 'Intern',
    JUNIOR: 'Junior',
    SENIOR: 'Senior',
    LEAD: 'Lead',
    MANAGER: 'Manager',
    DIRECTOR: 'Director'
} as const;

export type EmployeeLevel = typeof EMPLOYEE_LEVELS[keyof typeof EMPLOYEE_LEVELS];

export const EMPLOYEE_LEVELS_LIST = Object.values(EMPLOYEE_LEVELS);

// ==================== Contract Types ====================
export const CONTRACT_TYPES = {
    PROBATION: 'Probation',
    LABOR_CONTRACT: 'Labor Contract',
    INDEFINITE: 'Indefinite',
    PART_TIME: 'Part-time'
} as const;

export type ContractType = typeof CONTRACT_TYPES[keyof typeof CONTRACT_TYPES];

export const CONTRACT_TYPES_LIST = Object.values(CONTRACT_TYPES);

// ==================== Genders ====================
export const GENDERS = {
    MALE: 'Male',
    FEMALE: 'Female',
    OTHER: 'Other'
} as const;

export type Gender = typeof GENDERS[keyof typeof GENDERS];

export const GENDERS_LIST = Object.values(GENDERS);

// ==================== Task Status ====================
export const TASK_STATUS = {
    PENDING: 'pending',
    ASSIGNED: 'assigned',
    IN_PROGRESS: 'in_progress',
    REVIEWING: 'reviewing',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    REOPENED: 'reopened'
} as const;

export type TaskStatus = typeof TASK_STATUS[keyof typeof TASK_STATUS];

export const TASK_STATUS_LIST = Object.values(TASK_STATUS);

// ==================== Task Priority ====================
export const TASK_PRIORITY = {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    URGENT: 'urgent'
} as const;

export type TaskPriority = typeof TASK_PRIORITY[keyof typeof TASK_PRIORITY];

export const TASK_PRIORITY_LIST = Object.values(TASK_PRIORITY);

// ==================== Task Types ====================
export const TASK_TYPES = {
    TASK: 'task',
    BUG: 'bug',
    FEATURE: 'feature',
    IMPROVEMENT: 'improvement',
    MEETING: 'meeting',
    TRAINING: 'training'
} as const;

export type TaskType = typeof TASK_TYPES[keyof typeof TASK_TYPES];

export const TASK_TYPES_LIST = Object.values(TASK_TYPES);

// ==================== Project Status ====================
export const PROJECT_STATUS = {
    PLANNING: 'planning',
    ACTIVE: 'project_active',
    ON_HOLD: 'on_hold',
    COMPLETED: 'completed',
    CANCELLED: 'project_cancelled',
    ARCHIVED: 'archived'
} as const;

export type ProjectStatus = typeof PROJECT_STATUS[keyof typeof PROJECT_STATUS];

export const PROJECT_STATUS_LIST = Object.values(PROJECT_STATUS);

// ==================== Project Priority ====================
export const PROJECT_PRIORITY = {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    URGENT: 'urgent'
} as const;

export type ProjectPriority = typeof PROJECT_PRIORITY[keyof typeof PROJECT_PRIORITY];

export const PROJECT_PRIORITY_LIST = Object.values(PROJECT_PRIORITY);

// ==================== Department Status ====================
export const DEPARTMENT_STATUS = {
    ACTIVE: 'active',
    INACTIVE: 'inactive'
} as const;

export type DepartmentStatus = typeof DEPARTMENT_STATUS[keyof typeof DEPARTMENT_STATUS];

export const DEPARTMENT_STATUS_LIST = Object.values(DEPARTMENT_STATUS);

// ==================== Leave Types ====================
export const LEAVE_TYPES = {
    ANNUAL: 'annual',
    SICK: 'sick',
    UNPAID: 'unpaid',
    MATERNITY: 'maternity',
    PATERNITY: 'paternity',
    BEREAVEMENT: 'bereavement',
    OTHER: 'other'
} as const;

export type LeaveType = typeof LEAVE_TYPES[keyof typeof LEAVE_TYPES];

export const LEAVE_TYPES_LIST = Object.values(LEAVE_TYPES);

// ==================== Leave Status ====================
export const LEAVE_STATUS = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    CANCELLED: 'leave_cancelled'
} as const;

export type LeaveStatus = typeof LEAVE_STATUS[keyof typeof LEAVE_STATUS];

export const LEAVE_STATUS_LIST = Object.values(LEAVE_STATUS);

// ==================== Attendance Status ====================
export const ATTENDANCE_STATUS = {
    PRESENT: 'present',
    ABSENT: 'absent',
    LATE: 'late',
    EARLY_LEAVE: 'early_leave',
    REMOTE: 'remote',
    HOLIDAY: 'holiday',
    LEAVE: 'leave'
} as const;

export type AttendanceStatus = typeof ATTENDANCE_STATUS[keyof typeof ATTENDANCE_STATUS];

export const ATTENDANCE_STATUS_LIST = Object.values(ATTENDANCE_STATUS);

// ==================== Assignment Roles ====================
export const ASSIGNMENT_ROLES = {
    LEADER: 'leader',
    MEMBER: 'member',
    REVIEWER: 'reviewer',
    SUPPORTER: 'supporter',
    OBSERVER: 'observer'
} as const;

export type AssignmentRole = typeof ASSIGNMENT_ROLES[keyof typeof ASSIGNMENT_ROLES];

export const ASSIGNMENT_ROLES_LIST = Object.values(ASSIGNMENT_ROLES);

// ==================== Assignment Status ====================
export const ASSIGNMENT_STATUS = {
    ACTIVE: 'active',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    PENDING: 'pending'
} as const;

export type AssignmentStatus = typeof ASSIGNMENT_STATUS[keyof typeof ASSIGNMENT_STATUS];

export const ASSIGNMENT_STATUS_LIST = Object.values(ASSIGNMENT_STATUS);

// ==================== Performance Review Status ====================
export const REVIEW_STATUS = {
    DRAFT: 'draft',
    SUBMITTED: 'submitted',
    APPROVED: 'approved',
    COMPLETED: 'completed'
} as const;

export type ReviewStatus = typeof REVIEW_STATUS[keyof typeof REVIEW_STATUS];

export const REVIEW_STATUS_LIST = Object.values(REVIEW_STATUS);

// ==================== Asset Status ====================
export const ASSET_STATUS = {
    AVAILABLE: 'available',
    ASSIGNED: 'assigned',
    MAINTENANCE: 'maintenance',
    DAMAGED: 'damaged',
    DISPOSED: 'disposed'
} as const;

export type AssetStatus = typeof ASSET_STATUS[keyof typeof ASSET_STATUS];

export const ASSET_STATUS_LIST = Object.values(ASSET_STATUS);

// ==================== Notification Types ====================
export const NOTIFICATION_TYPES = {
    INFO: 'info',
    SUCCESS: 'success',
    WARNING: 'warning',
    ERROR: 'error',
    TASK: 'task',
    LEAVE: 'leave',
    MEETING: 'meeting'
} as const;

export type NotificationType = typeof NOTIFICATION_TYPES[keyof typeof NOTIFICATION_TYPES];

export const NOTIFICATION_TYPES_LIST = Object.values(NOTIFICATION_TYPES);

// ==================== Action Types for Activity Logs ====================
export const ACTION_TYPES = {
    CREATE: 'CREATE',
    UPDATE: 'UPDATE',
    DELETE: 'DELETE',
    VIEW: 'VIEW',
    LOGIN: 'LOGIN',
    LOGOUT: 'LOGOUT',
    APPROVE: 'APPROVE',
    REJECT: 'REJECT',
    ASSIGN: 'ASSIGN',
    COMPLETE: 'COMPLETE',
    CANCEL: 'CANCEL',
    UPLOAD: 'UPLOAD',
    DOWNLOAD: 'DOWNLOAD',
    EXPORT: 'EXPORT',
    IMPORT: 'IMPORT'
} as const;

export type ActionType = typeof ACTION_TYPES[keyof typeof ACTION_TYPES];

export const ACTION_TYPES_LIST = Object.values(ACTION_TYPES);

// ==================== Entity Types for Activity Logs ====================
export const ENTITY_TYPES = {
    EMPLOYEE: 'employee',
    DEPARTMENT: 'department',
    PROJECT: 'project',
    TASK: 'task',
    LEAVE: 'leave',
    ATTENDANCE: 'attendance',
    USER: 'user',
    ASSET: 'asset',
    PERFORMANCE_REVIEW: 'performance_review',
    NOTIFICATION: 'notification'
} as const;

export type EntityType = typeof ENTITY_TYPES[keyof typeof ENTITY_TYPES];

export const ENTITY_TYPES_LIST = Object.values(ENTITY_TYPES);

// ==================== Pagination ====================
export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
    DEFAULT_OFFSET: 0
} as const;

// ==================== Date Formats ====================
export const DATE_FORMATS = {
    ISO: 'YYYY-MM-DDTHH:mm:ss.sssZ',
    DATE_ONLY: 'YYYY-MM-DD',
    TIME_ONLY: 'HH:mm:ss',
    DATETIME: 'YYYY-MM-DD HH:mm:ss',
    VIETNAMESE_DATE: 'DD/MM/YYYY',
    VIETNAMESE_DATETIME: 'DD/MM/YYYY HH:mm:ss',
    API_DATE: 'YYYY-MM-DD',
    API_DATETIME: 'YYYY-MM-DD HH:mm:ss'
} as const;

// ==================== File Upload ====================
export const UPLOAD = {
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    ALLOWED_DOCUMENT_TYPES: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ],
    AVATAR_PATH: 'uploads/avatars/',
    DOCUMENT_PATH: 'uploads/documents/',
    ATTACHMENT_PATH: 'uploads/attachments/'
} as const;

// ==================== Regular Expressions ====================
export const REGEX = {
    EMAIL: /^[^\s@]+@([^\s@.,]+\.)+[^\s@.,]{2,}$/,
    PHONE: /(84|0[3|5|7|8|9])+([0-9]{8})\b/,
    EMPLOYEE_CODE: /^[A-Za-z0-9]{4,20}$/,
    USERNAME: /^[a-zA-Z0-9_]{3,50}$/,
    PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    VIETNAMESE_NAME: /^[A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]*(?:[ ][A-ZÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ][a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]*)*$/,
    DATE: /^\d{4}-\d{2}-\d{2}$/,
    DATETIME: /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
} as const;

// ==================== Cache Keys ====================
export const CACHE_KEYS = {
    EMPLOYEES: 'employees',
    EMPLOYEE_DETAIL: (id: number) => `employee:${id}`,
    TASKS: 'tasks',
    TASK_DETAIL: (id: number) => `task:${id}`,
    PROJECTS: 'projects',
    PROJECT_DETAIL: (id: number) => `project:${id}`,
    DEPARTMENTS: 'departments',
    DEPARTMENT_DETAIL: (id: number) => `department:${id}`,
    USER_SESSION: (userId: number) => `session:${userId}`,
    STATISTICS: 'statistics',
    REPORTS: 'reports'
} as const;

// ==================== Cache TTL (seconds) ====================
export const CACHE_TTL = {
    SHORT: 60, // 1 minute
    MEDIUM: 300, // 5 minutes
    LONG: 3600, // 1 hour
    VERY_LONG: 86400, // 24 hours
    SESSION: 1800 // 30 minutes
} as const;

// ==================== Rate Limiting ====================
export const RATE_LIMIT = {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 100,
    AUTH_WINDOW_MS: 60 * 60 * 1000, // 1 hour
    AUTH_MAX_REQUESTS: 5,
    API_WINDOW_MS: 60 * 1000, // 1 minute
    API_MAX_REQUESTS: 60
} as const;

// ==================== JWT ====================
export const JWT = {
    ACCESS_TOKEN_EXPIRY: '7d',
    REFRESH_TOKEN_EXPIRY: '30d',
    RESET_TOKEN_EXPIRY: 3600000, // 1 hour in milliseconds
    VERIFY_TOKEN_EXPIRY: 86400000 // 24 hours in milliseconds
} as const;

// ==================== Messages ====================
export const MESSAGES = {
    // Success Messages
    SUCCESS: {
        CREATED: 'Resource created successfully',
        UPDATED: 'Resource updated successfully',
        DELETED: 'Resource deleted successfully',
        FETCHED: 'Data fetched successfully',
        LOGIN_SUCCESS: 'Login successful',
        LOGOUT_SUCCESS: 'Logout successful',
        UPLOAD_SUCCESS: 'File uploaded successfully',
        EXPORT_SUCCESS: 'Data exported successfully'
    },

    // Error Messages
    ERROR: {
        NOT_FOUND: 'Resource not found',
        UNAUTHORIZED: 'Unauthorized access',
        FORBIDDEN: 'Access forbidden',
        BAD_REQUEST: 'Invalid request',
        VALIDATION_ERROR: 'Validation failed',
        DUPLICATE_ENTRY: 'Duplicate entry found',
        DATABASE_ERROR: 'Database operation failed',
        FILE_TOO_LARGE: 'File size exceeds limit',
        INVALID_FILE_TYPE: 'Invalid file type',
        TOKEN_EXPIRED: 'Token has expired',
        TOKEN_INVALID: 'Invalid token',
        LOGIN_FAILED: 'Invalid credentials',
        ACCOUNT_LOCKED: 'Account has been locked',
        ACCOUNT_INACTIVE: 'Account is inactive',
        PERMISSION_DENIED: 'Insufficient permissions'
    }
} as const;

// ==================== Default Values ====================
export const DEFAULTS = {
    STATUS: {
        ACTIVE: 'active',
        INACTIVE: 'inactive'
    },
    ROLE: USER_ROLES.EMPLOYEE,
    PAGE: 1,
    LIMIT: 10,
    SORT_ORDER: 'DESC',
    SORT_BY: 'created_at',
    LANGUAGE: 'vi',
    TIMEZONE: 'Asia/Ho_Chi_Minh',
    DATE_FORMAT: DATE_FORMATS.DATE_ONLY,
    DATETIME_FORMAT: DATE_FORMATS.DATETIME
} as const;

// ==================== Environment ====================
export const ENVIRONMENTS = {
    DEVELOPMENT: 'development',
    STAGING: 'staging',
    PRODUCTION: 'production',
    TEST: 'test'
} as const;

export type Environment = typeof ENVIRONMENTS[keyof typeof ENVIRONMENTS];

// ==================== Database ====================
export const DATABASE = {
    FOREIGN_KEYS: 'ON',
    JOURNAL_MODE: 'WAL',
    SYNCHRONOUS: 'NORMAL',
    CACHE_SIZE: -2000, // 2MB
    TEMP_STORE: 'MEMORY'
} as const;

// ==================== Log Levels ====================
export const LOG_LEVELS = {
    ERROR: 'error',
    WARN: 'warn',
    INFO: 'info',
    HTTP: 'http',
    VERBOSE: 'verbose',
    DEBUG: 'debug',
    SILLY: 'silly'
} as const;

export type LogLevel = typeof LOG_LEVELS[keyof typeof LOG_LEVELS];

// ==================== API Version ====================
export const API = {
    VERSION: 'v1',
    PREFIX: '/api',
    DOCS_PATH: '/api/docs'
} as const;

// ==================== Time Units (in milliseconds) ====================
export const TIME_UNITS = {
    SECOND: 1000,
    MINUTE: 60 * 1000,
    HOUR: 60 * 60 * 1000,
    DAY: 24 * 60 * 60 * 1000,
    WEEK: 7 * 24 * 60 * 60 * 1000,
    MONTH: 30 * 24 * 60 * 60 * 1000,
    YEAR: 365 * 24 * 60 * 60 * 1000
} as const;

// ==================== Sort Directions ====================
export const SORT_DIRECTIONS = {
    ASC: 'ASC',
    DESC: 'DESC'
} as const;

export type SortDirection = typeof SORT_DIRECTIONS[keyof typeof SORT_DIRECTIONS];

export const SORT_DIRECTIONS_LIST = Object.values(SORT_DIRECTIONS);

// ==================== Operator Mapping for Queries ====================
export const QUERY_OPERATORS = {
    EQUAL: '=',
    NOT_EQUAL: '!=',
    GREATER_THAN: '>',
    LESS_THAN: '<',
    GREATER_THAN_OR_EQUAL: '>=',
    LESS_THAN_OR_EQUAL: '<=',
    LIKE: 'LIKE',
    IN: 'IN',
    NOT_IN: 'NOT IN',
    BETWEEN: 'BETWEEN',
    IS_NULL: 'IS NULL',
    IS_NOT_NULL: 'IS NOT NULL'
} as const;

export type QueryOperator = typeof QUERY_OPERATORS[keyof typeof QUERY_OPERATORS];

// ==================== Helper Functions ====================
export const getStatusBadge = (status: string): { color: string; text: string } => {
    const statusMap: Record<string, { color: string; text: string }> = {
        // Employee
        [`EMPLOYEE_${EMPLOYEE_STATUS.ACTIVE}`]: { color: 'success', text: 'Đang làm việc' },
        [`EMPLOYEE_${EMPLOYEE_STATUS.PROBATION}`]: { color: 'warning', text: 'Thử việc' },
        [`EMPLOYEE_${EMPLOYEE_STATUS.ON_LEAVE}`]: { color: 'info', text: 'Nghỉ phép' },
        [`EMPLOYEE_${EMPLOYEE_STATUS.RESIGNED}`]: { color: 'default', text: 'Đã nghỉ' },
        [`EMPLOYEE_${EMPLOYEE_STATUS.TERMINATED}`]: { color: 'error', text: 'Bị sa thải' },

        // Task
        [`TASK_${TASK_STATUS.PENDING}`]: { color: 'warning', text: 'Chờ xử lý' },
        [`TASK_${TASK_STATUS.IN_PROGRESS}`]: { color: 'processing', text: 'Đang thực hiện' },
        [`TASK_${TASK_STATUS.COMPLETED}`]: { color: 'success', text: 'Hoàn thành' },
        [`TASK_${TASK_STATUS.CANCELLED}`]: { color: 'error', text: 'Đã hủy' },

        // Project
        [`PROJECT_${PROJECT_STATUS.PLANNING}`]: { color: 'default', text: 'Lên kế hoạch' },
        [`PROJECT_${PROJECT_STATUS.ACTIVE}`]: { color: 'processing', text: 'Đang thực hiện' },
        [`PROJECT_${PROJECT_STATUS.COMPLETED}`]: { color: 'success', text: 'Hoàn thành' },
        [`PROJECT_${PROJECT_STATUS.ON_HOLD}`]: { color: 'warning', text: 'Tạm dừng' },
        [`PROJECT_${PROJECT_STATUS.CANCELLED}`]: { color: 'error', text: 'Đã hủy' },
        [`PROJECT_${PROJECT_STATUS.ARCHIVED}`]: { color: 'default', text: 'Đã lưu trữ' },

        // Leave
        [`LEAVE_${LEAVE_STATUS.PENDING}`]: { color: 'warning', text: 'Chờ duyệt' },
        [`LEAVE_${LEAVE_STATUS.APPROVED}`]: { color: 'success', text: 'Đã duyệt' },
        [`LEAVE_${LEAVE_STATUS.REJECTED}`]: { color: 'error', text: 'Từ chối' },
        [`LEAVE_${LEAVE_STATUS.CANCELLED}`]: { color: 'error', text: 'Đã hủy' },
    };

    return statusMap[status] || { color: 'default', text: status };
};

export const getPriorityConfig = (priority: string): { color: string; icon: string; level: number } => {
    const priorityMap: Record<string, { color: string; icon: string; level: number }> = {
        [TASK_PRIORITY.LOW]: { color: 'blue', icon: '🔵', level: 1 },
        [TASK_PRIORITY.MEDIUM]: { color: 'green', icon: '🟢', level: 2 },
        [TASK_PRIORITY.HIGH]: { color: 'orange', icon: '🟠', level: 3 },
        [TASK_PRIORITY.URGENT]: { color: 'red', icon: '🔴', level: 4 }
    };

    return priorityMap[priority] || { color: 'gray', icon: '⚪', level: 0 };
};

export const getVietnameseRoleName = (role: string): string => {
    const roleMap: Record<string, string> = {
        [USER_ROLES.SUPER_ADMIN]: 'Siêu quản trị viên',
        [USER_ROLES.ADMIN]: 'Quản trị viên',
        [USER_ROLES.HR_MANAGER]: 'Quản lý nhân sự',
        [USER_ROLES.PROJECT_MANAGER]: 'Quản lý dự án',
        [USER_ROLES.TEAM_LEAD]: 'Trưởng nhóm',
        [USER_ROLES.EMPLOYEE]: 'Nhân viên',
        [USER_ROLES.VIEWER]: 'Người xem'
    };

    return roleMap[role] || role;
};

export const getVietnameseLeaveType = (type: string): string => {
    const typeMap: Record<string, string> = {
        [LEAVE_TYPES.ANNUAL]: 'Nghỉ phép năm',
        [LEAVE_TYPES.SICK]: 'Nghỉ ốm',
        [LEAVE_TYPES.UNPAID]: 'Nghỉ không lương',
        [LEAVE_TYPES.MATERNITY]: 'Nghỉ thai sản',
        [LEAVE_TYPES.PATERNITY]: 'Nghỉ thai sản (nam)',
        [LEAVE_TYPES.BEREAVEMENT]: 'Nghỉ tang lễ',
        [LEAVE_TYPES.OTHER]: 'Loại khác'
    };

    return typeMap[type] || type;
};

const Constants = {
    HTTP_STATUS,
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
    ASSIGNMENT_ROLES,
    ASSIGNMENT_STATUS,
    REVIEW_STATUS,
    ASSET_STATUS,
    NOTIFICATION_TYPES,
    ACTION_TYPES,
    ENTITY_TYPES,
    PAGINATION,
    DATE_FORMATS,
    UPLOAD,
    REGEX,
    CACHE_KEYS,
    CACHE_TTL,
    RATE_LIMIT,
    JWT,
    MESSAGES,
    DEFAULTS,
    ENVIRONMENTS,
    DATABASE,
    LOG_LEVELS,
    API,
    TIME_UNITS,
    SORT_DIRECTIONS,
    QUERY_OPERATORS,
    // Helper functions
    getStatusBadge,
    getPriorityConfig,
    getVietnameseRoleName,
    getVietnameseLeaveType
};

export default Constants;