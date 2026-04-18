// database-fields.ts

export const DB_FIELDS: Record<string, string[]> = {
    // 1. Bảng phòng ban
    departments: [
        'id', 'code', 'name', 'description', 'manager_id',
        'parent_department_id', 'budget', 'location', 'phone',
        'email', 'status', 'created_by', 'created_at', 'updated_at'
    ],

    // 2. Bảng nhân viên
    employees: [
        'id', 'employee_code', 'full_name', 'gender', 'birth_date',
        'identity_number', 'email', 'phone', 'address', 'position',
        'job_title', 'level', 'department_id', 'manager_id',
        'hire_date', 'probation_end_date', 'contract_type',
        'contract_end_date', 'salary', 'bank_account', 'bank_name',
        'tax_code', 'emergency_contact_name', 'emergency_contact_phone',
        'status', 'avatar_url', 'skills', 'certificates', 'notes',
        'created_by', 'created_at', 'updated_at'
    ],

    // 3. Bảng dự án
    projects: [
        'id', 'project_code', 'name', 'description', 'department_id',
        'manager_id', 'status', 'priority', 'start_date', 'end_date',
        'actual_end_date', 'budget', 'actual_cost', 'progress_percent',
        'customer_id', 'contract_value', 'tags', 'created_by',
        'created_at', 'updated_at'
    ],

    // 4. Bảng công việc
    tasks: [
        'id', 'task_code', 'title', 'description', 'project_id',
        'parent_task_id', 'assignee_id', 'reviewer_id', 'priority',
        'status', 'task_type', 'estimated_hours', 'actual_hours',
        'start_date', 'due_date', 'completed_date', 'completion_percent',
        'attachments', 'comments_count', 'tags', 'notes',
        'created_by', 'created_at', 'updated_at'
    ],

    // 5. Bảng phân công công việc
    assignments: [
        'id', 'task_id', 'employee_id', 'role', 'assigned_by',
        'assigned_date', 'start_date', 'end_date', 'planned_hours',
        'status', 'notes', 'created_at', 'updated_at'
    ],

    // 6. Bảng theo dõi tiến độ
    task_progress: [
        'id', 'task_id', 'employee_id', 'progress_percent',
        'hours_spent', 'comment', 'attachment', 'log_date', 'created_by'
    ],

    // 7. Bảng ngày nghỉ phép
    leaves: [
        'id', 'employee_id', 'leave_type', 'start_date', 'end_date',
        'total_days', 'reason', 'status', 'approved_by', 'approved_date',
        'attachments', 'notes', 'created_at', 'updated_at'
    ],

    // 8. Bảng chấm công
    attendances: [
        'id', 'employee_id', 'check_in', 'check_out', 'work_date',
        'total_hours', 'overtime_hours', 'status', 'note',
        'created_at', 'updated_at'
    ],

    // 9. Bảng đánh giá hiệu suất
    performance_reviews: [
        'id', 'employee_id', 'reviewer_id', 'review_date',
        'review_period_start', 'review_period_end', 'work_quality',
        'productivity', 'teamwork', 'communication', 'punctuality',
        'overall_score', 'strengths', 'weaknesses', 'goals',
        'recommendations', 'status', 'created_at', 'updated_at'
    ],

    // 10. Bảng tài khoản người dùng
    users: [
        'id', 'username', 'email', 'password_hash', 'full_name',
        'employee_id', 'role', 'permissions', 'is_active',
        'is_locked', 'failed_login_attempts', 'last_login',
        'last_login_ip', 'password_changed_at', 'reset_token',
        'reset_token_expires', 'created_at', 'updated_at'
    ],

    // 11. Bảng nhật ký hoạt động
    activity_logs: [
        'id', 'user_id', 'action', 'entity_type', 'entity_id',
        'old_values', 'new_values', 'ip_address', 'user_agent', 'created_at'
    ],

    // 12. Bảng thông báo
    notifications: [
        'id', 'user_id', 'title', 'content', 'type', 'is_read',
        'read_at', 'link', 'created_at'
    ],

    // 13. Bảng tài sản công ty
    assets: [
        'id', 'asset_code', 'name', 'type', 'serial_number',
        'purchase_date', 'purchase_price', 'current_value', 'status',
        'assigned_to', 'assigned_date', 'location', 'notes',
        'created_at', 'updated_at'
    ]
};

// Export danh sách các bảng
export const ALL_TABLES = Object.keys(DB_FIELDS);

// Export thông tin chi tiết về số lượng trường của mỗi bảng
export const TABLE_FIELD_COUNTS: Record<string, number> = {};
for (const [table, fields] of Object.entries(DB_FIELDS)) {
    TABLE_FIELD_COUNTS[table] = fields.length;
}

// Export tổng số trường của toàn bộ database
export const TOTAL_FIELDS = Object.values(DB_FIELDS).reduce(
    (total, fields) => total + fields.length,
    0
);

// Export helper function để lấy fields của một bảng
export function getTableFields(tableName: string): string[] {
    return DB_FIELDS[tableName] || [];
}

// Export helper function để kiểm tra field có tồn tại trong bảng không
export function isValidField(tableName: string, fieldName: string): boolean {
    const fields = DB_FIELDS[tableName];
    return fields ? fields.includes(fieldName) : false;
}

// Export helper function để lấy tất cả fields dưới dạng câu lệnh SELECT
export function getSelectQuery(tableName: string): string {
    const fields = getTableFields(tableName);
    if (fields.length === 0) return '';
    return `SELECT ${fields.join(', ')} FROM ${tableName}`;
}

// Export thông tin chi tiết về các bảng
export const DATABASE_SCHEMA_INFO = {
    totalTables: ALL_TABLES.length,
    totalFields: TOTAL_FIELDS,
    tables: ALL_TABLES.map(table => ({
        name: table,
        fieldCount: TABLE_FIELD_COUNTS[table],
        fields: DB_FIELDS[table]
    }))
};

// Export danh sách các trường theo từng nhóm (tiện cho việc tạo form)
export const FIELD_GROUPS = {
    // Các trường cơ bản thường dùng trong select
    basicFields: ['id', 'name', 'code', 'status', 'created_at', 'updated_at'],

    // Các trường liên quan đến nhân sự
    employeeFields: ['employee_id', 'manager_id', 'assignee_id', 'reviewer_id', 'created_by', 'approved_by'],

    // Các trường liên quan đến thời gian
    dateFields: ['created_at', 'updated_at', 'start_date', 'end_date', 'due_date', 'hire_date', 'birth_date'],

    // Các trường liên quan đến số tiền
    moneyFields: ['budget', 'salary', 'purchase_price', 'current_value', 'contract_value', 'actual_cost'],

    // Các trường liên quan đến trạng thái
    statusFields: ['status', 'is_active', 'is_locked', 'is_read']
};

// Export helper để lấy các trường hiển thị cho từng bảng (mặc định)
export const DEFAULT_DISPLAY_FIELDS: Record<string, string[]> = {
    departments: ['id', 'code', 'name', 'manager_id', 'status'],
    employees: ['id', 'employee_code', 'full_name', 'email', 'position', 'department_id', 'status'],
    projects: ['id', 'project_code', 'name', 'manager_id', 'status', 'progress_percent'],
    tasks: ['id', 'task_code', 'title', 'assignee_id', 'status', 'priority', 'completion_percent'],
    users: ['id', 'username', 'email', 'full_name', 'role', 'is_active']
};

// In thông tin database ra console (dùng cho debug)
export function printDatabaseInfo(): void {
    console.log('='.repeat(80));
    console.log('DATABASE SCHEMA INFORMATION');
    console.log('='.repeat(80));
    console.log(`Total Tables: ${DATABASE_SCHEMA_INFO.totalTables}`);
    console.log(`Total Fields: ${DATABASE_SCHEMA_INFO.totalFields}`);
    console.log('\nDetails:');
    console.log('-'.repeat(80));

    for (const table of DATABASE_SCHEMA_INFO.tables) {
        console.log(`\n📋 ${table.name.toUpperCase()}: ${table.fieldCount} fields`);
        console.log(`   Fields: ${table.fields.join(', ')}`);
    }

    console.log('\n' + '='.repeat(80));
}