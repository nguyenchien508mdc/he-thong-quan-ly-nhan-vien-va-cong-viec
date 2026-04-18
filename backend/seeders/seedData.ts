// seeders/seedData.ts
import bcrypt from 'bcryptjs';
import Database from '../src/config/database';

interface EmployeeRow {
    id: number;
}

class Seeder {
    private db: any;

    constructor() {
        this.db = Database.connect();
    }

    async seed(): Promise<void> {
        console.log('🌱 Bắt đầu seed dữ liệu...');

        await this.seedDepartments();
        await this.seedEmployees();
        await this.seedProjects();
        await this.seedTasks();
        await this.seedUsers();
        await this.seedLeaves();
        await this.seedAttendances();

        console.log('✅ Seed dữ liệu hoàn tất!');
    }

    async seedDepartments(): Promise<void> {
        const departments = [
            { code: 'IT', name: 'Công nghệ thông tin', description: 'Phát triển phần mềm và hệ thống', budget: 500000, location: 'Tầng 5' },
            { code: 'HR', name: 'Nhân sự', description: 'Quản lý nhân sự và tuyển dụng', budget: 200000, location: 'Tầng 3' },
            { code: 'SALE', name: 'Kinh doanh', description: 'Phát triển thị trường và bán hàng', budget: 300000, location: 'Tầng 2' },
            { code: 'MKT', name: 'Marketing', description: 'Quảng bá thương hiệu', budget: 250000, location: 'Tầng 4' },
            { code: 'ACC', name: 'Kế toán', description: 'Quản lý tài chính', budget: 150000, location: 'Tầng 3' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO departments (code, name, description, budget, location, status)
            VALUES (?, ?, ?, ?, ?, 'active')
        `);

        departments.forEach((dept) => {
            stmt.run(dept.code, dept.name, dept.description, dept.budget, dept.location);
        });

        stmt.finalize();
    }

    async seedEmployees(): Promise<void> {
        const employees = [
            { code: 'EMP001', name: 'Nguyễn Văn An', email: 'an.nguyen@company.com', phone: '0912345678', position: 'Giám đốc IT', level: 'Director', department: 'IT', salary: 25000000, hire_date: '2020-01-15' },
            { code: 'EMP002', name: 'Trần Thị Bình', email: 'binh.tran@company.com', phone: '0923456789', position: 'Trưởng phòng Nhân sự', level: 'Manager', department: 'HR', salary: 20000000, hire_date: '2020-03-20' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO employees (employee_code, full_name, email, phone, position, level, department_id, salary, hire_date, status)
            SELECT ?, ?, ?, ?, ?, ?, d.id, ?, ?, 'active'
            FROM departments d WHERE d.code = ?
        `);

        employees.forEach((emp) => {
            stmt.run(
                emp.code,
                emp.name,
                emp.email,
                emp.phone,
                emp.position,
                emp.level,
                emp.salary,
                emp.hire_date,
                emp.department
            );
        });

        stmt.finalize();
    }

    async seedProjects(): Promise<void> {
        const projects = [
            { code: 'PRJ001', name: 'Hệ thống ERP', description: 'Xây dựng hệ thống quản trị doanh nghiệp', priority: 'high', budget: 500000, department: 'IT', start_date: '2024-01-01', end_date: '2024-06-30' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO projects (project_code, name, description, priority, budget, department_id, start_date, end_date, status)
            SELECT ?, ?, ?, ?, ?, d.id, ?, ?, 'planning'
            FROM departments d WHERE d.code = ?
        `);

        projects.forEach((proj) => {
            stmt.run(
                proj.code,
                proj.name,
                proj.description,
                proj.priority,
                proj.budget,
                proj.start_date,
                proj.end_date,
                proj.department
            );
        });

        stmt.finalize();
    }

    async seedTasks(): Promise<void> {
        const tasks = [
            { code: 'TASK001', title: 'Thiết kế database', project: 'PRJ001', assignee: 'EMP001', priority: 'high', due_date: '2024-01-31', estimated_hours: 40 },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO tasks (task_code, title, project_id, assignee_id, priority, due_date, estimated_hours, status)
            SELECT ?, ?, p.id, e.id, ?, ?, ?, 'pending'
            FROM projects p, employees e 
            WHERE p.project_code = ? AND e.employee_code = ?
        `);

        tasks.forEach((task) => {
            stmt.run(
                task.code,
                task.title,
                task.priority,
                task.due_date,
                task.estimated_hours,
                task.project,
                task.assignee
            );
        });

        stmt.finalize();
    }

    async seedUsers(): Promise<void> {
        const users = [
            { username: 'admin', email: 'admin@company.com', password: 'Admin@123', role: 'super_admin', employee: null as string | null },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO users (username, email, password_hash, role, employee_id, is_active)
            SELECT ?, ?, ?, ?, e.id, 1
            FROM employees e WHERE e.employee_code = ? OR (? IS NULL AND ? IS NULL)
        `);

        for (const user of users) {
            const hashedPassword = await bcrypt.hash(user.password, 10);

            stmt.run(
                user.username,
                user.email,
                hashedPassword,
                user.role,
                user.employee,
                user.employee,
                user.employee
            );
        }

        stmt.finalize();
    }

    async seedLeaves(): Promise<void> {
        const stmt = this.db.prepare(`
            INSERT INTO leaves (employee_id, leave_type, start_date, end_date, total_days, reason, status)
            SELECT e.id, ?, ?, ?, ?, ?, 'pending'
            FROM employees e WHERE e.employee_code = ?
        `);

        stmt.run('annual', '2024-02-10', '2024-02-12', 3, 'Nghỉ Tết', 'EMP001');

        stmt.finalize();
    }

    async seedAttendances(): Promise<void> {
        const employees = await this.getEmployees();
        const dates = this.getLastWeekDates();

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO attendances (employee_id, work_date, check_in, check_out, total_hours, status)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        for (const emp of employees) {
            for (const date of dates) {
                stmt.run(
                    emp.id,
                    date,
                    `${date} 08:30:00`,
                    `${date} 17:30:00`,
                    8,
                    'present'
                );
            }
        }

        stmt.finalize();
    }

    getEmployees(): Promise<EmployeeRow[]> {
        return new Promise((resolve, reject) => {
            this.db.all(`SELECT id FROM employees`, (err: Error | null, rows: EmployeeRow[]) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    getLastWeekDates(): string[] {
        const dates: string[] = [];

        for (let i = 1; i <= 5; i++) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            dates.push(date.toISOString().split('T')[0]);
        }

        return dates;
    }
}

// run
const seeder = new Seeder();
seeder.seed().catch(console.error);

export default Seeder;