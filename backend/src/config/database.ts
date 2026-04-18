// src/config/database.ts
import sqlite3 from 'sqlite3';
import path from 'path';

sqlite3.verbose();

class Database {
    private dbPath: string;
    private db: sqlite3.Database | null = null;

    constructor() {
        this.dbPath = path.resolve(__dirname, '../../company.sqlite3');
    }

    // getter đảm bảo db luôn tồn tại khi dùng
    private get database(): sqlite3.Database {
        if (!this.db) {
            throw new Error('Database chưa được connect');
        }
        return this.db;
    }

    connect(): sqlite3.Database {
        this.db = new sqlite3.Database(this.dbPath, (err) => {
            if (err) {
                console.error('❌ Kết nối database thất bại:', err.message);
                process.exit(1);
            } else {
                console.log('✅ Kết nối database thành công');
                this.initDatabase();
            }
        });

        return this.db;
    }

    close(): Promise<boolean> {
        return new Promise((resolve, reject) => {
            if (this.db) {
                this.db.close((err) => {
                    if (err) {
                        console.error('❌ Đóng database thất bại:', err.message);
                        reject(err);
                    } else {
                        console.log('✅ Database đã đóng');
                        resolve(true);
                    }
                });
            } else {
                resolve(true);
            }
        });
    }

    initDatabase() {
        this.database.serialize(() => {
            // Bật foreign keys
            this.database.run('PRAGMA foreign_keys = ON');
            this.database.run('PRAGMA journal_mode = WAL'); // Tối ưu hiệu suất

            this.createAllTables();
            this.createAllIndexes();
            this.createAllTriggers();
            this.createViews();

            console.log('✅ Khởi tạo database hoàn tất');
        });
    }

    createAllTables() {
        // 1. Bảng phòng ban
        this.database.run(`
            CREATE TABLE IF NOT EXISTS departments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                code VARCHAR(20) UNIQUE NOT NULL,
                name NVARCHAR(100) NOT NULL,
                description TEXT,
                manager_id INTEGER,
                parent_department_id INTEGER,
                budget DECIMAL(15,2) DEFAULT 0,
                location NVARCHAR(200),
                phone VARCHAR(20),
                email VARCHAR(100),
                status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'inactive')),
                created_by INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(manager_id) REFERENCES employees(id) ON DELETE SET NULL,
                FOREIGN KEY(parent_department_id) REFERENCES departments(id) ON DELETE SET NULL,
                FOREIGN KEY(created_by) REFERENCES employees(id) ON DELETE SET NULL
            )
        `);

        // 2. Bảng nhân viên (mở rộng)
        this.database.run(`
            CREATE TABLE IF NOT EXISTS employees (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_code VARCHAR(20) UNIQUE NOT NULL,
                full_name NVARCHAR(100) NOT NULL,
                gender VARCHAR(10) CHECK(gender IN ('Male', 'Female', 'Other')),
                birth_date DATE,
                identity_number VARCHAR(20) UNIQUE,
                email VARCHAR(100) UNIQUE NOT NULL,
                phone VARCHAR(15),
                address TEXT,
                position NVARCHAR(50) NOT NULL,
                job_title NVARCHAR(50),
                level VARCHAR(20) CHECK(level IN ('Intern', 'Junior', 'Senior', 'Lead', 'Manager', 'Director')),
                department_id INTEGER,
                manager_id INTEGER,
                hire_date DATE NOT NULL,
                probation_end_date DATE,
                contract_type VARCHAR(20) CHECK(contract_type IN ('Probation', 'Labor Contract', 'Indefinite', 'Part-time')),
                contract_end_date DATE,
                salary DECIMAL(12,2) CHECK(salary >= 0),
                bank_account VARCHAR(50),
                bank_name NVARCHAR(100),
                tax_code VARCHAR(20),
                emergency_contact_name NVARCHAR(100),
                emergency_contact_phone VARCHAR(15),
                status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'probation', 'on_leave', 'resigned', 'terminated')),
                avatar_url TEXT,
                skills TEXT,
                certificates TEXT,
                notes TEXT,
                created_by INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(department_id) REFERENCES departments(id) ON DELETE SET NULL,
                FOREIGN KEY(manager_id) REFERENCES employees(id) ON DELETE SET NULL,
                FOREIGN KEY(created_by) REFERENCES employees(id) ON DELETE SET NULL
            )
        `);

        // 3. Bảng dự án
        this.database.run(`
            CREATE TABLE IF NOT EXISTS projects (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_code VARCHAR(20) UNIQUE NOT NULL,
                name NVARCHAR(200) NOT NULL,
                description TEXT,
                department_id INTEGER,
                manager_id INTEGER,
                status VARCHAR(20) DEFAULT 'planning' CHECK(status IN ('planning', 'active', 'on_hold', 'completed', 'cancelled', 'archived')),
                priority VARCHAR(10) DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
                start_date DATE,
                end_date DATE,
                actual_end_date DATE,
                budget DECIMAL(15,2),
                actual_cost DECIMAL(15,2),
                progress_percent INTEGER DEFAULT 0 CHECK(progress_percent BETWEEN 0 AND 100),
                customer_id INTEGER,
                contract_value DECIMAL(15,2),
                tags TEXT,
                created_by INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(department_id) REFERENCES departments(id) ON DELETE SET NULL,
                FOREIGN KEY(manager_id) REFERENCES employees(id) ON DELETE SET NULL,
                FOREIGN KEY(created_by) REFERENCES employees(id) ON DELETE SET NULL
            )
        `);

        // 4. Bảng công việc (nâng cấp)
        this.database.run(`
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                task_code VARCHAR(20) UNIQUE NOT NULL,
                title NVARCHAR(200) NOT NULL,
                description TEXT,
                project_id INTEGER,
                parent_task_id INTEGER,
                assignee_id INTEGER,
                reviewer_id INTEGER,
                priority VARCHAR(10) DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
                status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending', 'assigned', 'in_progress', 'reviewing', 'completed', 'cancelled', 'reopened')),
                task_type VARCHAR(20) DEFAULT 'task' CHECK(task_type IN ('task', 'bug', 'feature', 'improvement', 'meeting', 'training')),
                estimated_hours DECIMAL(5,2),
                actual_hours DECIMAL(5,2),
                start_date DATETIME,
                due_date DATETIME,
                completed_date DATETIME,
                completion_percent INTEGER DEFAULT 0 CHECK(completion_percent BETWEEN 0 AND 100),
                attachments TEXT,
                comments_count INTEGER DEFAULT 0,
                tags TEXT,
                notes TEXT,
                created_by INTEGER,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(project_id) REFERENCES projects(id) ON DELETE CASCADE,
                FOREIGN KEY(parent_task_id) REFERENCES tasks(id) ON DELETE CASCADE,
                FOREIGN KEY(assignee_id) REFERENCES employees(id) ON DELETE SET NULL,
                FOREIGN KEY(reviewer_id) REFERENCES employees(id) ON DELETE SET NULL,
                FOREIGN KEY(created_by) REFERENCES employees(id) ON DELETE SET NULL
            )
        `);

        this.database.run(`
            ALTER TABLE tasks
            ADD COLUMN notes TEXT
        `, (err) => {
            if (err) {
                // Nếu cột đã tồn tại, SQLite sẽ báo lỗi, bỏ qua
                if (!err.message.includes('duplicate column')) {
                    console.error('Error adding notes column:', err);
                }
            } else {
                console.log('Added notes column to tasks table');
            }
        });

        // 5. Bảng phân công công việc (nâng cấp)
        this.database.run(`
            CREATE TABLE IF NOT EXISTS assignments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                task_id INTEGER NOT NULL,
                employee_id INTEGER NOT NULL,
                role VARCHAR(20) DEFAULT 'member' CHECK(role IN ('leader', 'member', 'reviewer', 'supporter', 'observer')),
                assigned_by INTEGER,
                assigned_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                start_date DATETIME,
                end_date DATETIME,
                planned_hours DECIMAL(5,2),
                status VARCHAR(20) DEFAULT 'active' CHECK(status IN ('active', 'completed', 'cancelled', 'pending')),
                notes TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE,
                FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE,
                FOREIGN KEY(assigned_by) REFERENCES employees(id) ON DELETE SET NULL,
                UNIQUE(task_id, employee_id, role)
            )
        `);

        // 6. Bảng theo dõi tiến độ
        this.database.run(`
            CREATE TABLE IF NOT EXISTS task_progress (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                task_id INTEGER NOT NULL,
                employee_id INTEGER NOT NULL,
                progress_percent INTEGER CHECK(progress_percent BETWEEN 0 AND 100),
                hours_spent DECIMAL(5,2),
                comment TEXT,
                attachment TEXT,
                log_date DATETIME DEFAULT CURRENT_TIMESTAMP,
                created_by INTEGER,
                FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE,
                FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE,
                FOREIGN KEY(created_by) REFERENCES employees(id) ON DELETE SET NULL
            )
        `);

        // 7. Bảng ngày nghỉ phép
        this.database.run(`
            CREATE TABLE IF NOT EXISTS leaves (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id INTEGER NOT NULL,
                leave_type VARCHAR(20) CHECK(leave_type IN ('annual', 'sick', 'unpaid', 'maternity', 'paternity', 'bereavement', 'other')),
                start_date DATE NOT NULL,
                end_date DATE NOT NULL,
                total_days DECIMAL(4,1) NOT NULL,
                reason TEXT,
                status VARCHAR(20) DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected', 'cancelled')),
                approved_by INTEGER,
                approved_date DATETIME,
                attachments TEXT,
                notes TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE,
                FOREIGN KEY(approved_by) REFERENCES employees(id) ON DELETE SET NULL
            )
        `);

        // 8. Bảng chấm công
        this.database.run(`
            CREATE TABLE IF NOT EXISTS attendances (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id INTEGER NOT NULL,
                check_in DATETIME,
                check_out DATETIME,
                work_date DATE NOT NULL,
                total_hours DECIMAL(4,2),
                overtime_hours DECIMAL(4,2),
                status VARCHAR(20) DEFAULT 'present' CHECK(status IN ('present', 'absent', 'late', 'early_leave', 'remote', 'holiday', 'leave')),
                note TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE,
                UNIQUE(employee_id, work_date)
            )
        `);

        // 9. Bảng đánh giá hiệu suất
        this.database.run(`
            CREATE TABLE IF NOT EXISTS performance_reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id INTEGER NOT NULL,
                reviewer_id INTEGER NOT NULL,
                review_date DATE NOT NULL,
                review_period_start DATE,
                review_period_end DATE,
                work_quality INTEGER CHECK(work_quality BETWEEN 1 AND 5),
                productivity INTEGER CHECK(productivity BETWEEN 1 AND 5),
                teamwork INTEGER CHECK(teamwork BETWEEN 1 AND 5),
                communication INTEGER CHECK(communication BETWEEN 1 AND 5),
                punctuality INTEGER CHECK(punctuality BETWEEN 1 AND 5),
                overall_score DECIMAL(3,1),
                strengths TEXT,
                weaknesses TEXT,
                goals TEXT,
                recommendations TEXT,
                status VARCHAR(20) DEFAULT 'draft' CHECK(status IN ('draft', 'submitted', 'approved', 'completed')),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE,
                FOREIGN KEY(reviewer_id) REFERENCES employees(id) ON DELETE CASCADE
            )
        `);

        // 10. Bảng tài khoản (nâng cấp)
        this.database.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                full_name NVARCHAR(100),
                employee_id INTEGER UNIQUE,
                role VARCHAR(30) DEFAULT 'employee' CHECK(role IN ('super_admin', 'admin', 'hr_manager', 'project_manager', 'team_lead', 'employee', 'viewer')),
                permissions TEXT,
                is_active BOOLEAN DEFAULT 1,
                is_locked BOOLEAN DEFAULT 0,
                failed_login_attempts INTEGER DEFAULT 0,
                last_login DATETIME,
                last_login_ip VARCHAR(45),
                password_changed_at DATETIME,
                reset_token VARCHAR(255),
                reset_token_expires DATETIME,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(employee_id) REFERENCES employees(id) ON DELETE CASCADE
            )
        `);

        // 11. Bảng nhật ký hoạt động
        this.database.run(`
            CREATE TABLE IF NOT EXISTS activity_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                action VARCHAR(50) NOT NULL,
                entity_type VARCHAR(50),
                entity_id INTEGER,
                old_values TEXT,
                new_values TEXT,
                ip_address VARCHAR(45),
                user_agent TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE SET NULL
            )
        `);

        // 12. Bảng thông báo
        this.database.run(`
            CREATE TABLE IF NOT EXISTS notifications (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                title NVARCHAR(200) NOT NULL,
                content TEXT,
                type VARCHAR(30) DEFAULT 'info' CHECK(type IN ('info', 'success', 'warning', 'error', 'task', 'leave', 'meeting', project)),
                is_read BOOLEAN DEFAULT 0,
                read_at DATETIME,
                link VARCHAR(500),
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // 13. Bảng tài sản công ty
        this.database.run(`
            CREATE TABLE IF NOT EXISTS assets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                asset_code VARCHAR(50) UNIQUE NOT NULL,
                name NVARCHAR(200) NOT NULL,
                type VARCHAR(50),
                serial_number VARCHAR(100),
                purchase_date DATE,
                purchase_price DECIMAL(12,2),
                current_value DECIMAL(12,2),
                status VARCHAR(20) DEFAULT 'available' CHECK(status IN ('available', 'assigned', 'maintenance', 'damaged', 'disposed')),
                assigned_to INTEGER,
                assigned_date DATE,
                location NVARCHAR(200),
                notes TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY(assigned_to) REFERENCES employees(id) ON DELETE SET NULL
            )
        `);
    }

    createAllIndexes() {
        const indexes = [
            // Employees
            `CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department_id)`,
            `CREATE INDEX IF NOT EXISTS idx_employees_manager ON employees(manager_id)`,
            `CREATE INDEX IF NOT EXISTS idx_employees_status ON employees(status)`,
            `CREATE INDEX IF NOT EXISTS idx_employees_email ON employees(email)`,
            `CREATE INDEX IF NOT EXISTS idx_employees_position ON employees(position)`,
            `CREATE INDEX IF NOT EXISTS idx_employees_hire_date ON employees(hire_date)`,

            // Tasks
            `CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id)`,
            `CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON tasks(assignee_id)`,
            `CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)`,
            `CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority)`,
            `CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date)`,
            `CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at)`,

            // Projects
            `CREATE INDEX IF NOT EXISTS idx_projects_department ON projects(department_id)`,
            `CREATE INDEX IF NOT EXISTS idx_projects_manager ON projects(manager_id)`,
            `CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status)`,
            `CREATE INDEX IF NOT EXISTS idx_projects_start_date ON projects(start_date)`,

            // Leaves
            `CREATE INDEX IF NOT EXISTS idx_leaves_employee ON leaves(employee_id)`,
            `CREATE INDEX IF NOT EXISTS idx_leaves_status ON leaves(status)`,
            `CREATE INDEX IF NOT EXISTS idx_leaves_date ON leaves(start_date, end_date)`,

            // Attendances
            `CREATE INDEX IF NOT EXISTS idx_attendance_employee ON attendances(employee_id)`,
            `CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendances(work_date)`,

            // Users
            `CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)`,
            `CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`,
            `CREATE INDEX IF NOT EXISTS idx_users_role ON users(role)`,

            // Activity Logs
            `CREATE INDEX IF NOT EXISTS idx_logs_user ON activity_logs(user_id)`,
            `CREATE INDEX IF NOT EXISTS idx_logs_entity ON activity_logs(entity_type, entity_id)`,
            `CREATE INDEX IF NOT EXISTS idx_logs_created_at ON activity_logs(created_at)`,

            // Notifications
            `CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read)`,
        ];

        indexes.forEach(index => this.database.run(index));
    }

    createAllTriggers() {
        // Trigger cập nhật updated_at
        const tables = ['departments', 'employees', 'projects', 'tasks', 'users', 'leaves', 'attendances'];

        tables.forEach(table => {
            this.database.run(`
                CREATE TRIGGER IF NOT EXISTS update_${table}_timestamp 
                AFTER UPDATE ON ${table}
                BEGIN
                    UPDATE ${table} SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
                END
            `);
        });

        // Trigger tự động cập nhật completed_date khi task hoàn thành
        this.database.run(`
            CREATE TRIGGER IF NOT EXISTS task_completed_trigger 
            AFTER UPDATE ON tasks
            WHEN NEW.status = 'completed' AND OLD.status != 'completed'
            BEGIN
                UPDATE tasks SET 
                    completed_date = CURRENT_TIMESTAMP,
                    completion_percent = 100 
                WHERE id = NEW.id;
            END
        `);

        // Trigger cập nhật progress_percent cho project khi task thay đổi
        this.database.run(`
            CREATE TRIGGER IF NOT EXISTS update_project_progress
            AFTER UPDATE ON tasks
            BEGIN
                UPDATE projects SET 
                    progress_percent = (
                        SELECT AVG(completion_percent) 
                        FROM tasks 
                        WHERE project_id = NEW.project_id
                    )
                WHERE id = NEW.project_id;
            END
        `);
    }

    createViews() {
        // View tổng hợp nhân viên theo phòng ban
        this.database.run(`
            CREATE VIEW IF NOT EXISTS v_employee_summary AS
            SELECT 
                d.id as department_id,
                d.name as department_name,
                COUNT(e.id) as total_employees,
                SUM(CASE WHEN e.status = 'active' THEN 1 ELSE 0 END) as active_employees,
                AVG(e.salary) as avg_salary,
                SUM(e.salary) as total_salary
            FROM departments d
            LEFT JOIN employees e ON e.department_id = d.id
            GROUP BY d.id, d.name
        `);

        // View tổng hợp task theo nhân viên
        this.database.run(`
            CREATE VIEW IF NOT EXISTS v_task_summary AS
            SELECT 
                e.id as employee_id,
                e.full_name,
                COUNT(DISTINCT t.id) as total_tasks,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
                SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_tasks,
                SUM(CASE WHEN t.due_date < CURRENT_DATE AND t.status != 'completed' THEN 1 ELSE 0 END) as overdue_tasks,
                AVG(t.completion_percent) as avg_completion
            FROM employees e
            LEFT JOIN tasks t ON t.assignee_id = e.id
            GROUP BY e.id, e.full_name
        `);
    }
}

export default new Database();