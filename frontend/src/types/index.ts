// backend\src\types\index.ts

// ==================== Entity Types ====================
export interface BaseEntity {
    id: number;
    created_at?: string;
    updated_at?: string;
}

export type AssetStatus = 'available' | 'assigned' | 'maintenance' | 'damaged' | 'disposed';

export interface Asset extends BaseEntity {
    asset_code: string;
    name: string;
    type?: string;
    serial_number?: string;
    purchase_date?: string;
    purchase_price?: number;
    current_value?: number;
    status: AssetStatus;
    assigned_to?: number;
    assigned_date?: string;
    location?: string;
    notes?: string;
}

export type AssignmentRole = 'leader' | 'member' | 'reviewer' | 'supporter' | 'observer';
export type AssignmentStatus = 'active' | 'completed' | 'cancelled' | 'pending';

export interface Assignment extends BaseEntity {
    task_id: number;
    employee_id: number;
    role: AssignmentRole;
    assigned_by: number;
    assigned_date: string;
    start_date?: string;
    end_date?: string;
    planned_hours?: number;
    status: AssignmentStatus;
    notes?: string;
}

export type DepartmentStatus = 'active' | 'inactive';

export interface Department extends BaseEntity {
    code: string;
    name: string;
    description?: string;
    manager_id?: number;
    parent_department_id?: number;
    budget?: number;
    location?: string;
    phone?: string;
    email?: string;
    status?: DepartmentStatus;
    created_by?: number;
}

export type EmployeeGender = 'Male' | 'Female' | 'Other';
export type EmployeeLevel = 'Intern' | 'Junior' | 'Senior' | 'Lead' | 'Manager' | 'Director';
export type EmployeeStatus = 'active' | 'probation' | 'on_leave' | 'resigned' | 'terminated';
export type ContractType = 'Probation' | 'Labor Contract' | 'Indefinite' | 'Part-time';

export interface Employee extends BaseEntity {
    employee_code: string;
    full_name: string;
    gender?: EmployeeGender;
    birth_date?: string;
    identity_number?: string;
    email: string;
    phone?: string;
    address?: string;
    position: string;
    job_title?: string;
    level?: EmployeeLevel;
    department_id?: number;
    manager_id?: number;
    hire_date: string;
    probation_end_date?: string;
    contract_type?: ContractType;
    contract_end_date?: string;
    salary?: number;
    bank_account?: string;
    bank_name?: string;
    tax_code?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    status?: EmployeeStatus;
    avatar_url?: string;
    skills?: string;
    certificates?: string;
    notes?: string;
    created_by?: number;
}

export interface Project extends BaseEntity {
    project_code: string;
    name: string;
    description?: string;
    department_id?: number;
    manager_id?: number;
    status?: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled' | 'archived';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    start_date?: string;
    end_date?: string;
    actual_end_date?: string;
    budget?: number;
    actual_cost?: number;
    progress_percent?: number;
    customer_id?: number;
    contract_value?: number;
    tags?: string;
    created_by?: number;
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled' | 'reopened';
export type TaskType = 'task' | 'bug' | 'feature' | 'improvement' | 'meeting' | 'training';

export interface Task extends BaseEntity {
    task_code: string;
    title: string;
    description?: string;
    project_id?: number;
    parent_task_id?: number;
    assignee_id?: number;
    reviewer_id?: number;
    priority?: TaskPriority;
    status?: TaskStatus;
    task_type?: TaskType;
    estimated_hours?: number;
    actual_hours?: number;
    start_date?: string;
    due_date?: string;
    completed_date?: string | null;
    completion_percent?: number;
    attachments?: string;
    comments_count?: number;
    tags?: string;
    created_by?: number;
    notes?: string | null;
}

export interface TaskProgress extends BaseEntity {
    task_id: number;
    employee_id: number;
    progress_percent?: number;
    hours_spent?: number;
    comment?: string;
    attachment?: string;
    log_date: string;
    created_by?: number;
}

export type UserRole = 'super_admin' | 'admin' | 'hr_manager' | 'project_manager' | 'team_lead' | 'employee' | 'viewer';

export interface User extends BaseEntity {
    username: string;
    email: string;
    password_hash: string;
    full_name?: string;
    employee_id?: number;
    role: UserRole;
    permissions?: string;
    is_active: boolean;
    is_locked: boolean;
    failed_login_attempts: number;
    last_login?: string;
    last_login_ip?: string;
    password_changed_at?: string;
    reset_token?: string;
    reset_token_expires?: string;
    created_by?: number;
}

export type LeaveType = 'annual' | 'sick' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'other';
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface Leave extends BaseEntity {
    employee_id: number;
    leave_type: LeaveType;
    start_date: string;
    end_date: string;
    total_days: number;
    reason?: string;
    status: LeaveStatus;
    approved_by?: number;
    approved_date?: string;
    attachments?: string;
    notes?: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'early_leave' | 'remote' | 'holiday' | 'leave';

export interface Attendance extends BaseEntity {
    employee_id: number;
    check_in?: string;
    check_out?: string;
    work_date: string;
    total_hours?: number;
    overtime_hours?: number;
    status: AttendanceStatus;
    note?: string;
}

export interface PerformanceReview extends BaseEntity {
    employee_id: number;
    reviewer_id: number;
    review_date: string;
    review_period_start?: string;
    review_period_end?: string;
    work_quality?: number;
    productivity?: number;
    teamwork?: number;
    communication?: number;
    punctuality?: number;
    overall_score?: number;
    strengths?: string;
    weaknesses?: string;
    goals?: string;
    recommendations?: string;
    status: 'draft' | 'submitted' | 'approved' | 'completed';
}

export interface Asset extends BaseEntity {
    asset_code: string;
    name: string;
    type?: string;
    serial_number?: string;
    purchase_date?: string;
    purchase_price?: number;
    current_value?: number;
    status: 'available' | 'assigned' | 'maintenance' | 'damaged' | 'disposed';
    assigned_to?: number;
    assigned_date?: string;
    location?: string;
    notes?: string;
}

export type NotificationType = 'info' | 'success' | 'warning' | 'error' | 'task' | 'leave' | 'meeting' | 'project';


export interface Notification extends BaseEntity {
    user_id: number;
    title: string;
    content?: string;
    type: NotificationType;
    is_read: boolean;
    read_at?: string;
    link?: string;
}

export interface ActivityLog extends BaseEntity {
    user_id?: number;
    action: string;
    entity_type?: string;
    entity_id?: number;
    old_values?: string;
    new_values?: string;
    ip_address?: string;
    user_agent?: string;
}

// ==================== DTO (Data Transfer Object) Types ====================

export interface CreateEmployeeDTO {
    employee_code: string;
    full_name: string;
    email: string;
    position: string;
    hire_date: string;
    department_id?: number;
    manager_id?: number;
    salary?: number;
    phone?: string;
    address?: string;
    gender?: 'Male' | 'Female' | 'Other';
    birth_date?: string;
    [key: string]: any;
}

export interface UpdateEmployeeDTO {
    full_name?: string;
    email?: string;
    phone?: string;
    address?: string;
    position?: string;
    department_id?: number;
    manager_id?: number;
    salary?: number;
    status?: string;
    [key: string]: any;
}

export interface CreateTaskDTO {
    task_code: string;
    title: string;
    description?: string;
    project_id?: number;
    assignee_id?: number;
    priority?: string;
    due_date?: string;
    estimated_hours?: number;
}

export interface UpdateTaskDTO {
    title?: string;
    description?: string;
    assignee_id?: number;
    priority?: string;
    status?: string;
    due_date?: string;
    completion_percent?: number;
}

export interface CreateProjectDTO {
    project_code: string;
    name: string;
    description?: string;
    department_id?: number;
    manager_id?: number;
    start_date?: string;
    end_date?: string;
    budget?: number;
}

export interface UpdateProjectDTO {
    name?: string;
    description?: string;
    manager_id?: number;
    status?: string;
    end_date?: string;
    actual_cost?: number;
    progress_percent?: number;
}

export interface CreateDepartmentDTO {
    code: string;
    name: string;
    description?: string;
    manager_id?: number;
    parent_department_id?: number;
    budget?: number;
    location?: string;
    phone?: string;
    email?: string;
}

export interface UpdateDepartmentDTO {
    name?: string;
    description?: string;
    manager_id?: number;
    budget?: number;
    location?: string;
    phone?: string;
    email?: string;
    status?: string;
}

export type RegisterPayload = {
    username: string;
    email: string;
    password: string;
    full_name?: string;
    role?: UserRole;
};

export interface CreateUserDTO {
    username: string;
    email: string;
    password: string;
    full_name?: string;
    employee_id?: number;
    role?: UserRole;
    permissions?: string[];
    is_active?: boolean;
    created_by?: number;
}

export interface UpdateUserDTO {
    username?: string;
    email?: string;
    full_name?: string;
    role?: UserRole;
    permissions?: string[];
    is_active?: boolean;
    is_locked?: boolean;
}

export interface LoginDTO {
    identifier: string;
    password: string;
}

export interface ChangePasswordDTO {
    current_password: string;
    new_password: string;
    confirm_password: string;
}

export interface ForgotPasswordDTO {
    email: string;
}

export interface ResetPasswordDTO {
    token: string;
    new_password: string;
    confirm_password: string;
}

export interface UpdateProfileDTO {
    full_name?: string;
    email?: string;
    phone?: string;
    address?: string;
    avatar_url?: string;
    current_password?: string;
    new_password?: string;
    username?: string;
}

export interface CreateLeaveDTO {
    employee_id: number;
    leave_type: string;
    start_date: string;
    end_date: string;
    reason?: string;
}

export interface UpdateLeaveDTO {
    status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
    approved_by?: number;
    notes?: string;
}

export interface CheckInDTO {
    employee_id: number;
    check_in?: string;
    work_date: string;
    note?: string;
}

export interface CheckOutDTO {
    employee_id: number;
    check_out: string;
    work_date: string;
    total_hours?: number;
    note?: string;
}

// ==================== Query Parameter Types ====================

export interface PaginationParams {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;

    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
}

export interface EmployeeFilterParams extends PaginationParams {
    department_id?: number;
    status?: string;
    position?: string;
    level?: string;
    search?: string;
}

export interface TaskFilterParams extends PaginationParams {
    project_id?: number;
    assignee_id?: number;
    status?: string;
    priority?: string;
    due_date_from?: string;
    due_date_to?: string;
}

export interface ProjectFilterParams extends PaginationParams {
    department_id?: number;
    manager_id?: number;
    status?: string;
    priority?: string;
}

export interface LeaveFilterParams extends PaginationParams {
    employee_id?: number;
    status?: string;
    leave_type?: string;
    from_date?: string;
    to_date?: string;
}

export interface DateRangeParams {
    start_date: string;
    end_date: string;
}

// ==================== Response Types ====================

export interface ApiResponse<T = any> {
    success: boolean;
    message: string;
    statusCode: number;
    data?: T;
    errors?: any[];
    timestamp: string;
    requestId?: string;
}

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

export interface EmployeeWithDetails extends Employee {
    department_name?: string;
    manager_name?: string;
    total_tasks?: number;
    completed_tasks?: number;
    task_completion_rate?: number;
}

export interface TaskWithDetails extends Task {
    project_name?: string;
    assignee_name?: string;
    reviewer_name?: string;
    department_name?: string;
}

export interface ProjectWithDetails extends Project {
    department_name?: string;
    manager_name?: string;
    task_count?: number;
    completed_task_count?: number;
}

export interface DashboardStats {
    total_employees: number;
    active_employees: number;
    total_projects: number;
    active_projects: number;
    total_tasks: number;
    completed_tasks: number;
    pending_tasks: number;
    overdue_tasks: number;
    total_leaves: number;
    pending_leaves: number;
    total_attendance_today: number;
    average_attendance_rate: number;
}

// ==================== Service Response Types ====================

export interface AuthResponse {
    user: {
        id: number;
        username: string;
        email: string;
        role: string;
        full_name?: string;
        employee_id?: number;
    };
    access_token: string;
    refresh_token?: string;
    expires_in: number;
}

export interface BulkOperationResult {
    total: number;
    success: number;
    failed: number;
    errors: Array<{
        id?: number;
        message: string;
    }>;
}

export interface ImportResult {
    total_rows: number;
    imported: number;
    skipped: number;
    errors: Array<{
        row: number;
        message: string;
    }>;
}

export interface ExportData {
    filename: string;
    data: any[];
    format: 'csv' | 'json' | 'xlsx';
    total_records: number;
}

// ==================== Report Types ====================

export interface EmployeeReport {
    department: string;
    total_employees: number;
    active_employees: number;
    average_salary: number;
    total_salary: number;
    by_gender: {
        male: number;
        female: number;
        other: number;
    };
    by_level: Record<string, number>;
}

export interface TaskReport {
    total_tasks: number;
    completed_tasks: number;
    in_progress_tasks: number;
    overdue_tasks: number;
    average_completion_time: number;
    by_priority: Record<string, number>;
    by_status: Record<string, number>;
}

export interface ProjectReport {
    total_projects: number;
    active_projects: number;
    completed_projects: number;
    on_hold_projects: number;
    total_budget: number;
    total_actual_cost: number;
    budget_usage_percentage: number;
    average_completion_rate: number;
}

export interface AttendanceReport {
    date: string;
    total_employees: number;
    present: number;
    absent: number;
    late: number;
    remote: number;
    attendance_rate: number;
}

// ==================== WebSocket Types ====================

export interface WebSocketMessage<T = any> {
    type: string;
    payload: T;
    timestamp: string;
    userId?: number;
}

export interface NotificationPayload {
    id: number;
    title: string;
    content: string;
    type: string;
    link?: string;
    created_at: string;
}

export interface TaskUpdatePayload {
    task_id: number;
    status: string;
    completion_percent: number;
    updated_by: number;
    updated_at: string;
}

// ==================== Cache Types ====================

export interface CacheOptions {
    ttl?: number;
    key?: string;
    skipCache?: boolean;
}

export interface CacheEntry<T = any> {
    data: T;
    cachedAt: Date;
    expiresAt: Date;
}

// ==================== Error Types ====================

export interface ValidationError {
    field: string;
    message: string;
    value?: any;
}

export interface AppErrorResponse {
    success: false;
    message: string;
    statusCode: number;
    errors?: ValidationError[];
    timestamp: string;
    requestId?: string;
    stack?: string;
}

// ==================== Event Types ====================

export interface EventPayload<T = any> {
    event: string;
    data: T;
    userId?: number;
    timestamp: string;
}

export interface EmployeeEvent {
    type: 'created' | 'updated' | 'deleted' | 'status_changed';
    employee_id: number;
    changes?: Partial<Employee>;
    performed_by: number;
}

export interface TaskEvent {
    type: 'created' | 'updated' | 'deleted' | 'assigned' | 'completed';
    task_id: number;
    changes?: Partial<Task>;
    performed_by: number;
}

// ==================== Config Types ====================

export interface DatabaseConfig {
    dbPath: string;
    foreignKeys: boolean;
    journalMode: 'WAL' | 'DELETE' | 'TRUNCATE' | 'PERSIST' | 'MEMORY';
}

export interface JWTConfig {
    secret: string;
    expiresIn: string;
    refreshSecret: string;
    refreshExpiresIn: string;
}

export interface ServerConfig {
    port: number;
    env: string;
    corsOrigin: string;
    rateLimitWindow: number;
    rateLimitMax: number;
}

// ==================== Utility Types ====================

export type PartialBy<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredBy<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type Nullable<T> = { [P in keyof T]: T[P] | null };
export type DeepPartial<T> = {
    [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

