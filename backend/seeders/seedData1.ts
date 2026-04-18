import bcrypt from 'bcryptjs';
import Database from '../src/config/database';

interface EmployeeRow {
    id: number;
    employee_code: string;
}

interface TaskRow {
    id: number;
    task_code: string;
    assignee_code: string;
}

interface ProgressItem {
    task: string;
    employee: string;
    progress: number;
    hours: number;
    comment: string;
    date: string;
}

interface LogItem {
    user: string;
    action: string;
    entity: string;
    entity_id: number;
    ip: string;
    date: string;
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
        await this.seedAssignments();
        await this.seedTaskProgress();
        await this.seedPerformanceReviews();
        await this.seedActivityLogs();
        await this.seedNotifications();
        await this.seedAssets();

        console.log('✅ Seed dữ liệu hoàn tất!');
    }

    async seedDepartments(): Promise<void> {
        const departments = [
            { code: 'IT', name: 'Công nghệ thông tin', description: 'Phát triển phần mềm và hệ thống', budget: 500000, location: 'Tầng 5, Tòa nhà A', phone: '024-1234567', email: 'it@company.com' },
            { code: 'HR', name: 'Nhân sự', description: 'Quản lý nhân sự và tuyển dụng', budget: 200000, location: 'Tầng 3, Tòa nhà A', phone: '024-1234568', email: 'hr@company.com' },
            { code: 'SALE', name: 'Kinh doanh', description: 'Phát triển thị trường và bán hàng', budget: 300000, location: 'Tầng 2, Tòa nhà B', phone: '024-1234569', email: 'sale@company.com' },
            { code: 'MKT', name: 'Marketing', description: 'Quảng bá thương hiệu', budget: 250000, location: 'Tầng 4, Tòa nhà B', phone: '024-1234570', email: 'mkt@company.com' },
            { code: 'ACC', name: 'Kế toán', description: 'Quản lý tài chính', budget: 150000, location: 'Tầng 3, Tòa nhà A', phone: '024-1234571', email: 'acc@company.com' },
            { code: 'RND', name: 'Nghiên cứu & Phát triển', description: 'Nghiên cứu công nghệ mới', budget: 400000, location: 'Tầng 6, Tòa nhà C', phone: '024-1234572', email: 'rnd@company.com' },
            { code: 'CS', name: 'Chăm sóc khách hàng', description: 'Hỗ trợ khách hàng', budget: 180000, location: 'Tầng 1, Tòa nhà B', phone: '024-1234573', email: 'cs@company.com' },
            { code: 'QA', name: 'Đảm bảo chất lượng', description: 'Kiểm thử và đảm bảo chất lượng', budget: 220000, location: 'Tầng 5, Tòa nhà C', phone: '024-1234574', email: 'qa@company.com' },
            { code: 'OPS', name: 'Vận hành', description: 'Quản lý vận hành hệ thống', budget: 280000, location: 'Tầng 2, Tòa nhà C', phone: '024-1234575', email: 'ops@company.com' },
            { code: 'LEGAL', name: 'Pháp chế', description: 'Tư vấn pháp lý', budget: 160000, location: 'Tầng 4, Tòa nhà A', phone: '024-1234576', email: 'legal@company.com' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO departments (code, name, description, budget, location, phone, email, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'active')
        `);

        for (const dept of departments) {
            stmt.run(dept.code, dept.name, dept.description, dept.budget, dept.location, dept.phone, dept.email);
        }

        stmt.finalize();
        console.log(`  📁 Đã seed ${departments.length} phòng ban`);
    }

    async seedEmployees(): Promise<void> {
        const employees = [
            { code: 'EMP001', name: 'Nguyễn Văn An', email: 'an.nguyen@company.com', phone: '0912345678', position: 'Giám đốc IT', level: 'Director', department: 'IT', salary: 25000000, hire_date: '2020-01-15', gender: 'Male', birth_date: '1985-05-10', identity: '001234567891' },
            { code: 'EMP002', name: 'Trần Thị Bình', email: 'binh.tran@company.com', phone: '0923456789', position: 'Trưởng phòng Nhân sự', level: 'Manager', department: 'HR', salary: 20000000, hire_date: '2020-03-20', gender: 'Female', birth_date: '1988-08-22', identity: '001234567892' },
            { code: 'EMP003', name: 'Lê Văn Cường', email: 'cuong.le@company.com', phone: '0934567890', position: 'Trưởng phòng Kinh doanh', level: 'Manager', department: 'SALE', salary: 22000000, hire_date: '2019-11-10', gender: 'Male', birth_date: '1987-03-15', identity: '001234567893' },
            { code: 'EMP004', name: 'Phạm Thị Dung', email: 'dung.pham@company.com', phone: '0945678901', position: 'Trưởng phòng Marketing', level: 'Manager', department: 'MKT', salary: 21000000, hire_date: '2020-02-01', gender: 'Female', birth_date: '1986-12-05', identity: '001234567894' },
            { code: 'EMP005', name: 'Hoàng Văn Em', email: 'em.hoang@company.com', phone: '0956789012', position: 'Trưởng phòng Kế toán', level: 'Manager', department: 'ACC', salary: 19000000, hire_date: '2020-06-15', gender: 'Male', birth_date: '1989-07-19', identity: '001234567895' },
            { code: 'EMP006', name: 'Ngô Thị Phương', email: 'phuong.ngo@company.com', phone: '0967890123', position: 'Senior Developer', level: 'Senior', department: 'IT', salary: 18000000, hire_date: '2021-01-10', gender: 'Female', birth_date: '1992-03-25', identity: '001234567896' },
            { code: 'EMP007', name: 'Đỗ Văn Giang', email: 'giang.do@company.com', phone: '0978901234', position: 'Developer', level: 'Junior', department: 'IT', salary: 12000000, hire_date: '2022-05-20', gender: 'Male', birth_date: '1995-11-08', identity: '001234567897' },
            { code: 'EMP008', name: 'Vũ Thị Hà', email: 'ha.vu@company.com', phone: '0989012345', position: 'Tester', level: 'Junior', department: 'QA', salary: 11000000, hire_date: '2022-06-15', gender: 'Female', birth_date: '1996-04-12', identity: '001234567898' },
            { code: 'EMP009', name: 'Bùi Văn Inh', email: 'inh.bui@company.com', phone: '0990123456', position: 'Business Analyst', level: 'Senior', department: 'IT', salary: 17000000, hire_date: '2021-03-18', gender: 'Male', birth_date: '1990-09-30', identity: '001234567899' },
            { code: 'EMP010', name: 'Đặng Thị Khánh', email: 'khanh.dang@company.com', phone: '0901234567', position: 'Nhân viên kinh doanh', level: 'Junior', department: 'SALE', salary: 10000000, hire_date: '2022-07-22', gender: 'Female', birth_date: '1997-01-15', identity: '001234567900' },
            { code: 'EMP011', name: 'Hồ Văn Linh', email: 'linh.ho@company.com', phone: '0912345670', position: 'Nhân viên Marketing', level: 'Junior', department: 'MKT', salary: 10000000, hire_date: '2022-08-10', gender: 'Male', birth_date: '1998-05-20', identity: '001234567901' },
            { code: 'EMP012', name: 'Kiều Thị Mai', email: 'mai.kieu@company.com', phone: '0923456781', position: 'Nhân viên kế toán', level: 'Junior', department: 'ACC', salary: 9500000, hire_date: '2022-09-05', gender: 'Female', birth_date: '1999-02-28', identity: '001234567902' },
            { code: 'EMP013', name: 'Lâm Văn Nam', email: 'nam.lam@company.com', phone: '0934567892', position: 'Nhân viên hỗ trợ', level: 'Junior', department: 'CS', salary: 9000000, hire_date: '2023-01-15', gender: 'Male', birth_date: '2000-07-12', identity: '001234567903' },
            { code: 'EMP014', name: 'Mạc Thị Oanh', email: 'oanh.mac@company.com', phone: '0945678903', position: 'Researcher', level: 'Senior', department: 'RND', salary: 19000000, hire_date: '2021-04-20', gender: 'Female', birth_date: '1991-10-08', identity: '001234567904' },
            { code: 'EMP015', name: 'Nguyễn Văn Phúc', email: 'phuc.nguyen@company.com', phone: '0956789014', position: 'System Admin', level: 'Senior', department: 'OPS', salary: 18500000, hire_date: '2021-05-25', gender: 'Male', birth_date: '1992-12-15', identity: '001234567905' },
            { code: 'EMP016', name: 'Phan Thị Quỳnh', email: 'quynh.phan@company.com', phone: '0967890125', position: 'Legal Specialist', level: 'Senior', department: 'LEGAL', salary: 17500000, hire_date: '2021-06-30', gender: 'Female', birth_date: '1993-03-18', identity: '001234567906' },
            { code: 'EMP017', name: 'Quách Văn Sơn', email: 'son.quach@company.com', phone: '0978901236', position: 'Developer', level: 'Senior', department: 'IT', salary: 18500000, hire_date: '2021-07-12', gender: 'Male', birth_date: '1990-08-22', identity: '001234567907' },
            { code: 'EMP018', name: 'Trịnh Thị Thủy', email: 'thuy.trinh@company.com', phone: '0989012347', position: 'Tester Lead', level: 'Lead', department: 'QA', salary: 16500000, hire_date: '2021-08-19', gender: 'Female', birth_date: '1989-11-30', identity: '001234567908' },
            { code: 'EMP019', name: 'Vương Văn Tuấn', email: 'tuan.vuong@company.com', phone: '0990123458', position: 'Sales Manager', level: 'Manager', department: 'SALE', salary: 23000000, hire_date: '2019-12-05', gender: 'Male', birth_date: '1984-06-14', identity: '001234567909' },
            { code: 'EMP020', name: 'Viên Thị Út', email: 'ut.vien@company.com', phone: '0901234569', position: 'HR Specialist', level: 'Junior', department: 'HR', salary: 11000000, hire_date: '2022-10-08', gender: 'Female', birth_date: '1996-09-25', identity: '001234567910' },
            { code: 'EMP021', name: 'Lý Văn Vinh', email: 'vinh.ly@company.com', phone: '0912345680', position: 'DevOps Engineer', level: 'Senior', department: 'OPS', salary: 19500000, hire_date: '2021-11-15', gender: 'Male', birth_date: '1991-04-05', identity: '001234567911' },
            { code: 'EMP022', name: 'Đinh Thị Xuân', email: 'xuan.dinh@company.com', phone: '0923456791', position: 'Marketing Specialist', level: 'Junior', department: 'MKT', salary: 10500000, hire_date: '2022-11-20', gender: 'Female', birth_date: '1997-07-18', identity: '001234567912' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO employees (employee_code, full_name, email, phone, position, level, department_id, salary, hire_date, gender, birth_date, identity_number, status)
            SELECT ?, ?, ?, ?, ?, ?, d.id, ?, ?, ?, ?, ?, 'active'
            FROM departments d WHERE d.code = ?
        `);

        for (const emp of employees) {
            stmt.run(
                emp.code,
                emp.name,
                emp.email,
                emp.phone,
                emp.position,
                emp.level,
                emp.salary,
                emp.hire_date,
                emp.gender,
                emp.birth_date,
                emp.identity,
                emp.department
            );
        }

        stmt.finalize();
        console.log(`  👥 Đã seed ${employees.length} nhân viên`);
    }

    async seedProjects(): Promise<void> {
        const projects = [
            { code: 'PRJ001', name: 'Hệ thống ERP', description: 'Xây dựng hệ thống quản trị doanh nghiệp toàn diện', priority: 'high', budget: 500000, department: 'IT', start_date: '2024-01-01', end_date: '2024-06-30' },
            { code: 'PRJ002', name: 'Website bán hàng', description: 'Phát triển website thương mại điện tử', priority: 'urgent', budget: 300000, department: 'IT', start_date: '2024-02-01', end_date: '2024-05-31' },
            { code: 'PRJ003', name: 'App mobile CRM', description: 'Ứng dụng quản lý khách hàng trên mobile', priority: 'high', budget: 350000, department: 'IT', start_date: '2024-03-01', end_date: '2024-07-31' },
            { code: 'PRJ004', name: 'Chiến dịch Marketing Q1', description: 'Quảng bá sản phẩm mới', priority: 'high', budget: 200000, department: 'MKT', start_date: '2024-01-15', end_date: '2024-03-30' },
            { code: 'PRJ005', name: 'Tuyển dụng Q1', description: 'Tuyển dụng nhân sự cho dự án mới', priority: 'medium', budget: 50000, department: 'HR', start_date: '2024-01-10', end_date: '2024-03-31' },
            { code: 'PRJ006', name: 'Nâng cấp hệ thống', description: 'Nâng cấp cơ sở hạ tầng CNTT', priority: 'urgent', budget: 400000, department: 'OPS', start_date: '2024-02-15', end_date: '2024-04-30' },
            { code: 'PRJ007', name: 'Research AI', description: 'Nghiên cứu ứng dụng AI trong kinh doanh', priority: 'high', budget: 450000, department: 'RND', start_date: '2024-01-20', end_date: '2024-08-31' },
            { code: 'PRJ008', name: 'Training program', description: 'Đào tạo nội bộ cho nhân viên', priority: 'medium', budget: 80000, department: 'HR', start_date: '2024-02-01', end_date: '2024-12-31' },
            { code: 'PRJ009', name: 'Security audit', description: 'Kiểm tra an ninh hệ thống', priority: 'urgent', budget: 150000, department: 'OPS', start_date: '2024-03-01', end_date: '2024-04-15' },
            { code: 'PRJ010', name: 'Customer portal', description: 'Cổng thông tin khách hàng', priority: 'high', budget: 280000, department: 'IT', start_date: '2024-04-01', end_date: '2024-08-31' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO projects (project_code, name, description, priority, budget, department_id, start_date, end_date, status)
            SELECT ?, ?, ?, ?, ?, d.id, ?, ?, 'planning'
            FROM departments d WHERE d.code = ?
        `);

        for (const proj of projects) {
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
        }

        stmt.finalize();
        console.log(`  📊 Đã seed ${projects.length} dự án`);
    }

    async seedTasks(): Promise<void> {
        const tasks = [
            // Project PRJ001 tasks
            { code: 'TASK001', title: 'Thiết kế database', project: 'PRJ001', assignee: 'EMP001', priority: 'high', due_date: '2024-01-31', estimated_hours: 40, task_type: 'task' },
            { code: 'TASK002', title: 'Xây dựng API backend', project: 'PRJ001', assignee: 'EMP006', priority: 'high', due_date: '2024-02-15', estimated_hours: 80, task_type: 'task' },
            { code: 'TASK003', title: 'Phát triển giao diện admin', project: 'PRJ001', assignee: 'EMP007', priority: 'medium', due_date: '2024-02-28', estimated_hours: 60, task_type: 'task' },
            { code: 'TASK004', title: 'Testing module báo cáo', project: 'PRJ001', assignee: 'EMP008', priority: 'medium', due_date: '2024-03-15', estimated_hours: 30, task_type: 'task' },
            { code: 'TASK005', title: 'Deploy lên production', project: 'PRJ001', assignee: 'EMP015', priority: 'urgent', due_date: '2024-06-15', estimated_hours: 20, task_type: 'task' },

            // Project PRJ002 tasks
            { code: 'TASK006', title: 'Thiết kế UI/UX', project: 'PRJ002', assignee: 'EMP004', priority: 'high', due_date: '2024-02-15', estimated_hours: 50, task_type: 'task' },
            { code: 'TASK007', title: 'Phát triển giỏ hàng', project: 'PRJ002', assignee: 'EMP017', priority: 'high', due_date: '2024-03-20', estimated_hours: 70, task_type: 'feature' },
            { code: 'TASK008', title: 'Tích hợp thanh toán', project: 'PRJ002', assignee: 'EMP006', priority: 'urgent', due_date: '2024-04-10', estimated_hours: 40, task_type: 'feature' },
            { code: 'TASK009', title: 'Fix bug hiển thị', project: 'PRJ002', assignee: 'EMP007', priority: 'medium', due_date: '2024-04-25', estimated_hours: 20, task_type: 'bug' },

            // Project PRJ003 tasks
            { code: 'TASK010', title: 'Xây dựng API mobile', project: 'PRJ003', assignee: 'EMP009', priority: 'high', due_date: '2024-04-15', estimated_hours: 60, task_type: 'task' },
            { code: 'TASK011', title: 'Phát triển app iOS', project: 'PRJ003', assignee: 'EMP006', priority: 'high', due_date: '2024-05-20', estimated_hours: 100, task_type: 'feature' },
            { code: 'TASK012', title: 'Phát triển app Android', project: 'PRJ003', assignee: 'EMP017', priority: 'high', due_date: '2024-05-20', estimated_hours: 100, task_type: 'feature' },
            { code: 'TASK013', title: 'Testing trên thiết bị thật', project: 'PRJ003', assignee: 'EMP018', priority: 'medium', due_date: '2024-06-30', estimated_hours: 40, task_type: 'task' },

            // Project PRJ004 tasks
            { code: 'TASK014', title: 'Lên kế hoạch content', project: 'PRJ004', assignee: 'EMP011', priority: 'high', due_date: '2024-01-25', estimated_hours: 30, task_type: 'task' },
            { code: 'TASK015', title: 'Chạy quảng cáo Facebook', project: 'PRJ004', assignee: 'EMP022', priority: 'high', due_date: '2024-02-28', estimated_hours: 60, task_type: 'task' },
            { code: 'TASK016', title: 'SEO website', project: 'PRJ004', assignee: 'EMP011', priority: 'medium', due_date: '2024-03-15', estimated_hours: 40, task_type: 'task' },

            // Project PRJ006 tasks
            { code: 'TASK017', title: 'Nâng cấp server', project: 'PRJ006', assignee: 'EMP015', priority: 'urgent', due_date: '2024-03-15', estimated_hours: 30, task_type: 'task' },
            { code: 'TASK018', title: 'Cập nhật database', project: 'PRJ006', assignee: 'EMP021', priority: 'high', due_date: '2024-03-20', estimated_hours: 25, task_type: 'task' },
            { code: 'TASK019', title: 'Backup và migration data', project: 'PRJ006', assignee: 'EMP015', priority: 'high', due_date: '2024-04-10', estimated_hours: 35, task_type: 'task' },

            // Project PRJ007 tasks
            { code: 'TASK020', title: 'Research NLP models', project: 'PRJ007', assignee: 'EMP014', priority: 'high', due_date: '2024-03-31', estimated_hours: 80, task_type: 'task' },
            { code: 'TASK021', title: 'Xây dựng POC chatbot', project: 'PRJ007', assignee: 'EMP017', priority: 'high', due_date: '2024-05-15', estimated_hours: 60, task_type: 'task' },
            { code: 'TASK022', title: 'Đánh giá kết quả research', project: 'PRJ007', assignee: 'EMP014', priority: 'medium', due_date: '2024-07-31', estimated_hours: 40, task_type: 'task' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO tasks (task_code, title, project_id, assignee_id, priority, due_date, estimated_hours, status, task_type)
            SELECT ?, ?, p.id, e.id, ?, ?, ?, 'pending', ?
            FROM projects p, employees e 
            WHERE p.project_code = ? AND e.employee_code = ?
        `);

        for (const task of tasks) {
            stmt.run(
                task.code,
                task.title,
                task.priority,
                task.due_date,
                task.estimated_hours,
                task.task_type,
                task.project,
                task.assignee
            );
        }

        stmt.finalize();
        console.log(`  ✅ Đã seed ${tasks.length} công việc`);
    }

    async seedUsers(): Promise<void> {
        const users = [
            { username: 'admin', email: 'admin@company.com', password: 'Admin@123', role: 'super_admin', employee: null },
            { username: 'an.nguyen', email: 'an.nguyen@company.com', password: 'Employee@123', role: 'project_manager', employee: 'EMP001' },
            { username: 'binh.tran', email: 'binh.tran@company.com', password: 'Employee@123', role: 'hr_manager', employee: 'EMP002' },
            { username: 'cuong.le', email: 'cuong.le@company.com', password: 'Employee@123', role: 'admin', employee: 'EMP003' },
            { username: 'dung.pham', email: 'dung.pham@company.com', password: 'Employee@123', role: 'admin', employee: 'EMP004' },
            { username: 'phuong.ngo', email: 'phuong.ngo@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP006' },
            { username: 'giang.do', email: 'giang.do@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP007' },
            { username: 'ha.vu', email: 'ha.vu@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP008' },
            { username: 'inh.bui', email: 'inh.bui@company.com', password: 'Employee@123', role: 'team_lead', employee: 'EMP009' },
            { username: 'khanh.dang', email: 'khanh.dang@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP010' },
            { username: 'linh.ho', email: 'linh.ho@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP011' },
            { username: 'mai.kieu', email: 'mai.kieu@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP012' },
            { username: 'nam.lam', email: 'nam.lam@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP013' },
            { username: 'oanh.mac', email: 'oanh.mac@company.com', password: 'Employee@123', role: 'team_lead', employee: 'EMP014' },
            { username: 'phuc.nguyen', email: 'phuc.nguyen@company.com', password: 'Employee@123', role: 'team_lead', employee: 'EMP015' },
            { username: 'quynh.phan', email: 'quynh.phan@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP016' },
            { username: 'son.quach', email: 'son.quach@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP017' },
            { username: 'thuy.trinh', email: 'thuy.trinh@company.com', password: 'Employee@123', role: 'team_lead', employee: 'EMP018' },
            { username: 'tuan.vuong', email: 'tuan.vuong@company.com', password: 'Employee@123', role: 'admin', employee: 'EMP019' },
            { username: 'ut.vien', email: 'ut.vien@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP020' },
            { username: 'vinh.ly', email: 'vinh.ly@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP021' },
            { username: 'xuan.dinh', email: 'xuan.dinh@company.com', password: 'Employee@123', role: 'employee', employee: 'EMP022' },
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
        console.log(`  👤 Đã seed ${users.length} tài khoản`);
    }

    async seedLeaves(): Promise<void> {
        const leaves = [
            { employee: 'EMP001', type: 'annual', start: '2024-02-10', end: '2024-02-12', days: 3, reason: 'Nghỉ Tết Nguyên Đán', status: 'approved' },
            { employee: 'EMP002', type: 'sick', start: '2024-01-15', end: '2024-01-16', days: 2, reason: 'Ốm đau', status: 'approved' },
            { employee: 'EMP003', type: 'annual', start: '2024-03-05', end: '2024-03-10', days: 6, reason: 'Du lịch cùng gia đình', status: 'pending' },
            { employee: 'EMP006', type: 'unpaid', start: '2024-02-20', end: '2024-02-25', days: 6, reason: 'Việc riêng', status: 'approved' },
            { employee: 'EMP007', type: 'sick', start: '2024-01-20', end: '2024-01-22', days: 3, reason: 'Sốt cao', status: 'approved' },
            { employee: 'EMP008', type: 'annual', start: '2024-04-01', end: '2024-04-05', days: 5, reason: 'Nghỉ phép năm', status: 'pending' },
            { employee: 'EMP009', type: 'annual', start: '2024-02-28', end: '2024-03-02', days: 3, reason: 'Cưới em trai', status: 'approved' },
            { employee: 'EMP010', type: 'sick', start: '2024-03-15', end: '2024-03-16', days: 2, reason: 'Đau bụng', status: 'pending' },
            { employee: 'EMP011', type: 'bereavement', start: '2024-01-25', end: '2024-01-27', days: 3, reason: 'Tang lễ', status: 'approved' },
            { employee: 'EMP014', type: 'maternity', start: '2024-05-01', end: '2024-09-30', days: 152, reason: 'Nghỉ thai sản', status: 'approved' },
            { employee: 'EMP017', type: 'annual', start: '2024-06-10', end: '2024-06-15', days: 6, reason: 'Du lịch nước ngoài', status: 'pending' },
            { employee: 'EMP018', type: 'sick', start: '2024-02-05', end: '2024-02-07', days: 3, reason: 'Sốt xuất huyết', status: 'approved' },
            { employee: 'EMP020', type: 'unpaid', start: '2024-03-20', end: '2024-03-22', days: 3, reason: 'Việc gia đình', status: 'pending' },
            { employee: 'EMP021', type: 'annual', start: '2024-04-15', end: '2024-04-20', days: 6, reason: 'Nghỉ dưỡng', status: 'pending' },
            { employee: 'EMP022', type: 'sick', start: '2024-01-28', end: '2024-01-30', days: 3, reason: 'Cảm cúm', status: 'approved' },
        ];

        const stmt = this.db.prepare(`
            INSERT INTO leaves (employee_id, leave_type, start_date, end_date, total_days, reason, status)
            SELECT e.id, ?, ?, ?, ?, ?, ?
            FROM employees e WHERE e.employee_code = ?
        `);

        for (const leave of leaves) {
            stmt.run(leave.type, leave.start, leave.end, leave.days, leave.reason, leave.status, leave.employee);
        }

        stmt.finalize();
        console.log(`  📅 Đã seed ${leaves.length} đơn nghỉ phép`);
    }

    async seedAttendances(): Promise<void> {
        const employees = await this.getEmployees();
        const dates = this.getLastMonthDates();

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO attendances (employee_id, work_date, check_in, check_out, total_hours, status)
            VALUES (?, ?, ?, ?, ?, ?)
        `);

        let count = 0;
        for (const emp of employees) {
            for (const date of dates) {
                const status = this.getRandomAttendanceStatus();
                let checkIn = `${date} 08:30:00`;
                let checkOut = `${date} 17:30:00`;
                let totalHours = 8;

                if (status === 'late') {
                    checkIn = `${date} 09:15:00`;
                    totalHours = 7.25;
                } else if (status === 'early_leave') {
                    checkOut = `${date} 16:30:00`;
                    totalHours = 7;
                } else if (status === 'absent') {
                    checkIn = '';
                    checkOut = '';
                    totalHours = 0;
                } else if (status === 'remote') {
                    checkIn = `${date} 08:45:00`;
                    checkOut = `${date} 17:45:00`;
                    totalHours = 8;
                }

                stmt.run(emp.id, date, checkIn, checkOut, totalHours, status);
                count++;
            }
        }

        stmt.finalize();
        console.log(`  ⏰ Đã seed ${count} bản ghi chấm công`);
    }

    async seedAssignments(): Promise<void> {
        const assignments = [
            { task: 'TASK001', employee: 'EMP001', role: 'leader' },
            { task: 'TASK001', employee: 'EMP006', role: 'member' },
            { task: 'TASK002', employee: 'EMP006', role: 'leader' },
            { task: 'TASK002', employee: 'EMP007', role: 'member' },
            { task: 'TASK002', employee: 'EMP017', role: 'member' },
            { task: 'TASK003', employee: 'EMP007', role: 'leader' },
            { task: 'TASK003', employee: 'EMP006', role: 'reviewer' },
            { task: 'TASK004', employee: 'EMP008', role: 'leader' },
            { task: 'TASK004', employee: 'EMP018', role: 'reviewer' },
            { task: 'TASK006', employee: 'EMP004', role: 'leader' },
            { task: 'TASK006', employee: 'EMP011', role: 'member' },
            { task: 'TASK006', employee: 'EMP022', role: 'member' },
            { task: 'TASK007', employee: 'EMP017', role: 'leader' },
            { task: 'TASK007', employee: 'EMP006', role: 'reviewer' },
            { task: 'TASK008', employee: 'EMP006', role: 'leader' },
            { task: 'TASK010', employee: 'EMP009', role: 'leader' },
            { task: 'TASK010', employee: 'EMP006', role: 'member' },
            { task: 'TASK011', employee: 'EMP006', role: 'leader' },
            { task: 'TASK012', employee: 'EMP017', role: 'leader' },
            { task: 'TASK014', employee: 'EMP011', role: 'leader' },
            { task: 'TASK014', employee: 'EMP022', role: 'member' },
            { task: 'TASK015', employee: 'EMP022', role: 'leader' },
            { task: 'TASK017', employee: 'EMP015', role: 'leader' },
            { task: 'TASK017', employee: 'EMP021', role: 'member' },
            { task: 'TASK020', employee: 'EMP014', role: 'leader' },
            { task: 'TASK020', employee: 'EMP017', role: 'member' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO assignments (task_id, employee_id, role, status)
            SELECT t.id, e.id, ?, 'active'
            FROM tasks t, employees e
            WHERE t.task_code = ? AND e.employee_code = ?
        `);

        for (const assign of assignments) {
            stmt.run(assign.role, assign.task, assign.employee);
        }

        stmt.finalize();
        console.log(`  📋 Đã seed ${assignments.length} phân công công việc`);
    }

    async seedTaskProgress(): Promise<void> {
        const tasks = await this.getTasks();
        const progresses: ProgressItem[] = [];

        for (const task of tasks) {
            const numUpdates = Math.floor(Math.random() * 5) + 1;
            for (let i = 0; i < numUpdates; i++) {
                const progress = Math.min(100, Math.floor(Math.random() * 100));
                const hoursSpent = Math.random() * 20;
                progresses.push({
                    task: task.task_code,
                    employee: task.assignee_code,
                    progress: progress,
                    hours: Math.round(hoursSpent * 10) / 10,
                    comment: `Cập nhật tiến độ: ${progress}% hoàn thành`,
                    date: this.getRandomDate(new Date('2024-01-01'), new Date('2024-03-31'))
                });
            }
        }

        const stmt = this.db.prepare(`
            INSERT INTO task_progress (task_id, employee_id, progress_percent, hours_spent, comment, log_date)
            SELECT t.id, e.id, ?, ?, ?, ?
            FROM tasks t, employees e
            WHERE t.task_code = ? AND e.employee_code = ?
        `);

        for (const progress of progresses) {
            stmt.run(progress.progress, progress.hours, progress.comment, progress.date, progress.task, progress.employee);
        }

        stmt.finalize();
        console.log(`  📈 Đã seed ${progresses.length} bản ghi tiến độ công việc`);
    }

    async seedPerformanceReviews(): Promise<void> {
        const reviews = [
            { employee: 'EMP006', reviewer: 'EMP001', date: '2024-01-15', quality: 4, productivity: 4, teamwork: 5, communication: 4, punctuality: 5, strengths: 'Kỹ thuật tốt, chủ động trong công việc', weaknesses: 'Cần cải thiện kỹ năng thuyết trình' },
            { employee: 'EMP007', reviewer: 'EMP001', date: '2024-01-16', quality: 3, productivity: 3, teamwork: 4, communication: 3, punctuality: 4, strengths: 'Học hỏi nhanh', weaknesses: 'Cần thêm kinh nghiệm' },
            { employee: 'EMP008', reviewer: 'EMP018', date: '2024-01-17', quality: 4, productivity: 4, teamwork: 4, communication: 4, punctuality: 4, strengths: 'Cẩn thận, tỉ mỉ', weaknesses: 'Tốc độ xử lý còn chậm' },
            { employee: 'EMP009', reviewer: 'EMP001', date: '2024-01-18', quality: 5, productivity: 4, teamwork: 5, communication: 5, punctuality: 5, strengths: 'Phân tích tốt, giao tiếp hiệu quả', weaknesses: 'Đôi khi quá chi tiết' },
            { employee: 'EMP010', reviewer: 'EMP003', date: '2024-01-19', quality: 4, productivity: 4, teamwork: 4, communication: 3, punctuality: 4, strengths: 'Nhiệt tình, năng động', weaknesses: 'Kỹ năng đàm phán' },
            { employee: 'EMP011', reviewer: 'EMP004', date: '2024-01-20', quality: 3, productivity: 3, teamwork: 4, communication: 4, punctuality: 3, strengths: 'Sáng tạo', weaknesses: 'Quản lý thời gian' },
            { employee: 'EMP014', reviewer: 'EMP001', date: '2024-01-21', quality: 5, productivity: 5, teamwork: 4, communication: 4, punctuality: 5, strengths: 'Nghiên cứu xuất sắc', weaknesses: 'Thiếu kỹ năng làm việc nhóm' },
            { employee: 'EMP015', reviewer: 'EMP001', date: '2024-01-22', quality: 4, productivity: 4, teamwork: 4, communication: 4, punctuality: 4, strengths: 'Xử lý sự cố tốt', weaknesses: 'Cần cập nhật công nghệ mới' },
            { employee: 'EMP017', reviewer: 'EMP001', date: '2024-01-23', quality: 4, productivity: 5, teamwork: 4, communication: 3, punctuality: 4, strengths: 'Code sạch, hiệu suất cao', weaknesses: 'Giao tiếp tiếng Anh' },
            { employee: 'EMP018', reviewer: 'EMP001', date: '2024-01-24', quality: 4, productivity: 4, teamwork: 5, communication: 4, punctuality: 4, strengths: 'Quản lý team tốt', weaknesses: 'Kỹ năng technical' },
        ];

        const stmt = this.db.prepare(`
            INSERT INTO performance_reviews (employee_id, reviewer_id, review_date, work_quality, productivity, teamwork, communication, punctuality, overall_score, strengths, weaknesses, status)
            SELECT e1.id, e2.id, ?, ?, ?, ?, ?, ?, ((? + ? + ? + ? + ?) / 5.0), ?, ?, 'completed'
            FROM employees e1, employees e2
            WHERE e1.employee_code = ? AND e2.employee_code = ?
        `);

        for (const review of reviews) {
            const overall = (review.quality + review.productivity + review.teamwork + review.communication + review.punctuality) / 5;
            stmt.run(
                review.date,
                review.quality,
                review.productivity,
                review.teamwork,
                review.communication,
                review.punctuality,
                review.quality,
                review.productivity,
                review.teamwork,
                review.communication,
                review.punctuality,
                review.strengths,
                review.weaknesses,
                review.employee,
                review.reviewer
            );
        }

        stmt.finalize();
        console.log(`  ⭐ Đã seed ${reviews.length} đánh giá hiệu suất`);
    }

    async seedActivityLogs(): Promise<void> {
        const actions = ['login', 'logout', 'create', 'update', 'delete', 'view', 'export'];
        const entities = ['user', 'employee', 'project', 'task', 'department', 'leave', 'attendance'];

        const logs: LogItem[] = [];
        for (let i = 0; i < 50; i++) {
            logs.push({
                user: this.getRandomEmployeeCode(),
                action: actions[Math.floor(Math.random() * actions.length)],
                entity: entities[Math.floor(Math.random() * entities.length)],
                entity_id: Math.floor(Math.random() * 100) + 1,
                ip: `192.168.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`,
                date: this.getRandomDate(new Date('2024-01-01'), new Date())
            });
        }

        const stmt = this.db.prepare(`
            INSERT INTO activity_logs (user_id, action, entity_type, entity_id, ip_address, created_at)
            SELECT u.id, ?, ?, ?, ?, ?
            FROM users u
            WHERE u.employee_id = (SELECT id FROM employees WHERE employee_code = ?)
            LIMIT 1
        `);

        for (const log of logs) {
            stmt.run(log.action, log.entity, log.entity_id, log.ip, log.date, log.user);
        }

        stmt.finalize();
        console.log(`  📝 Đã seed ${logs.length} bản ghi hoạt động`);
    }

    async seedNotifications(): Promise<void> {
        const notifications = [
            // Thông báo cho EMP001 (Giám đốc IT)
            { user: 'EMP001', title: 'Dự án mới được giao', content: 'Bạn được phân công làm leader dự án ERP', type: 'info', link: '/projects/PRJ001' },
            { user: 'EMP001', title: 'Đánh giá hiệu suất', content: 'Đã đến kỳ đánh giá hiệu suất Q1/2024', type: 'info', link: '/performance' },
            { user: 'EMP001', title: 'Ngân sách dự án', content: 'Dự án ERP đã sử dụng 60% ngân sách', type: 'warning', link: '/projects/PRJ001/budget' },

            // Thông báo cho EMP002 (Trưởng phòng HR)
            { user: 'EMP002', title: 'Đơn nghỉ phép chờ duyệt', content: 'Có 3 đơn nghỉ phép mới cần duyệt', type: 'leave', link: '/leaves/pending' },
            { user: 'EMP002', title: 'Tuyển dụng', content: 'Đã có 50 ứng viên nộp hồ sơ tuần này', type: 'info', link: '/recruitment' },
            { user: 'EMP002', title: 'Hợp đồng sắp hết hạn', content: '5 nhân viên có hợp đồng sắp hết hạn trong tháng', type: 'warning', link: '/employees/contracts' },

            // Thông báo cho EMP003 (Trưởng phòng Kinh doanh)
            { user: 'EMP003', title: 'Doanh số tháng', content: 'Doanh số tháng này đạt 85% chỉ tiêu', type: 'info', link: '/sales/reports' },
            { user: 'EMP003', title: 'Khách hàng tiềm năng', content: 'Có 10 khách hàng mới cần chăm sóc', type: 'success', link: '/customers/leads' },

            // Thông báo cho EMP004 (Trưởng phòng Marketing)
            { user: 'EMP004', title: 'Chiến dịch mới', content: 'Chiến dịch Marketing Q1 sắp bắt đầu', type: 'info', link: '/projects/PRJ004' },
            { user: 'EMP004', title: 'Bài viết được duyệt', content: 'Bài viết blog mới đã được xuất bản', type: 'success', link: '/blog/posts' },

            // Thông báo cho EMP006 (Senior Developer)
            { user: 'EMP006', title: 'Task mới được giao', content: 'Bạn có task mới: Thiết kế database cho ERP', type: 'task', link: '/tasks/TASK001' },
            { user: 'EMP006', title: 'Deadline sắp đến', content: 'Task TASK002 còn 3 ngày đến hạn', type: 'task', link: '/tasks/TASK002' },
            { user: 'EMP006', title: 'Code review', content: 'Bạn có 2 pull request cần review', type: 'task', link: '/code-reviews' },
            { user: 'EMP006', title: 'Meeting', content: 'Có meeting dự án ERP lúc 14h hôm nay', type: 'meeting', link: '/calendar' },

            // Thông báo cho EMP007 (Developer)
            { user: 'EMP007', title: 'Bug được gán', content: 'Bạn được gán bug #1234 cần fix gấp', type: 'task', link: '/tasks/TASK009' },
            { user: 'EMP007', title: 'Cập nhật hệ thống', content: 'Hệ thống sẽ bảo trì lúc 22h tối nay', type: 'warning', link: '/system-status' },

            // Thông báo cho EMP008 (Tester)
            { user: 'EMP008', title: 'Test case mới', content: 'Có 10 test case mới cần thực hiện', type: 'task', link: '/testing/test-cases' },
            { user: 'EMP008', title: 'Bug được tạo', content: 'Bug #1235 vừa được tạo từ QA', type: 'info', link: '/bugs/1235' },

            // Thông báo cho EMP009 (Business Analyst)
            { user: 'EMP009', title: 'Yêu cầu phân tích', content: 'Khách hàng gửi yêu cầu mới cần phân tích', type: 'task', link: '/requirements/new' },
            { user: 'EMP009', title: 'Tài liệu dự án', content: 'Tài liệu dự án cần cập nhật', type: 'info', link: '/projects/PRJ003/docs' },

            // Thông báo cho EMP010 (Nhân viên kinh doanh)
            { user: 'EMP010', title: 'Khách hàng mới', content: 'Bạn vừa có khách hàng mới liên hệ', type: 'success', link: '/customers/new' },
            { user: 'EMP010', title: 'Báo cáo doanh số', content: 'Hãy cập nhật báo cáo doanh số tuần', type: 'info', link: '/sales/reports' },

            // Thông báo cho EMP011 (Nhân viên Marketing)
            { user: 'EMP011', title: 'Nội dung được duyệt', content: 'Bài viết Facebook của bạn đã được duyệt', type: 'success', link: '/social-media/posts' },
            { user: 'EMP011', title: 'Chiến dịch mới', content: 'Chiến dịch quảng cáo mới sẵn sàng chạy', type: 'info', link: '/campaigns/new' },

            // Thông báo cho EMP014 (Researcher)
            { user: 'EMP014', title: 'Nghiên cứu AI', content: 'Có tài liệu mới về AI cần đọc', type: 'info', link: '/research/papers' },
            { user: 'EMP014', title: 'Hội thảo', content: 'Hội thảo về Machine Learning tuần tới', type: 'meeting', link: '/events/workshop' },

            // Thông báo cho EMP015 (System Admin)
            { user: 'EMP015', title: 'Cảnh báo hệ thống', content: 'Server CPU usage đạt 85%', type: 'warning', link: '/monitoring' },
            { user: 'EMP015', title: 'Backup hoàn tất', content: 'Backup database đêm qua thành công', type: 'success', link: '/backup/logs' },
            { user: 'EMP015', title: 'Cập nhật bảo mật', content: 'Có 5 bản vá bảo mật cần cài đặt', type: 'warning', link: '/security/updates' },

            // Thông báo cho EMP017 (Senior Developer)
            { user: 'EMP017', title: 'Pull request', content: 'Bạn có 3 pull request cần review', type: 'task', link: '/code-reviews' },
            { user: 'EMP017', title: 'Deployment', content: 'Code của bạn đã được deploy lên staging', type: 'success', link: '/deployments' },

            // Thông báo cho EMP018 (Tester Lead)
            { user: 'EMP018', title: 'Kết quả test', content: 'Regression test pass 95%', type: 'success', link: '/testing/results' },
            { user: 'EMP018', title: 'Bug critical', content: 'Phát hiện bug critical cần fix ngay', type: 'error', link: '/bugs/critical' },

            // Thông báo chung cho nhiều người
            { user: 'EMP020', title: 'Đào tạo', content: 'Khóa học mới về kỹ năng mềm', type: 'info', link: '/training/courses' },
            { user: 'EMP021', title: 'Hệ thống CI/CD', content: 'Pipeline build thất bại, cần kiểm tra', type: 'error', link: '/ci-cd/pipelines' },
            { user: 'EMP022', title: 'Kết quả chiến dịch', content: 'Chiến dịch Facebook đạt 10k likes', type: 'success', link: '/campaigns/results' },

            // Thông báo hàng loạt (cùng lúc cho nhiều người)
            { user: 'EMP001', title: '🎉 Chúc mừng năm mới', content: 'Chúc mừng năm mới 2024! Công ty thưởng Tết 2 tháng lương', type: 'success', link: '/bonus' },
            { user: 'EMP002', title: '🎉 Chúc mừng năm mới', content: 'Chúc mừng năm mới 2024! Công ty thưởng Tết 2 tháng lương', type: 'success', link: '/bonus' },
            { user: 'EMP003', title: '🎉 Chúc mừng năm mới', content: 'Chúc mừng năm mới 2024! Công ty thưởng Tết 2 tháng lương', type: 'success', link: '/bonus' },
            { user: 'EMP006', title: '🎉 Chúc mừng năm mới', content: 'Chúc mừng năm mới 2024! Công ty thưởng Tết 2 tháng lương', type: 'success', link: '/bonus' },
            { user: 'EMP007', title: '🎉 Chúc mừng năm mới', content: 'Chúc mừng năm mới 2024! Công ty thưởng Tết 2 tháng lương', type: 'success', link: '/bonus' },
            { user: 'EMP008', title: '🎉 Chúc mừng năm mới', content: 'Chúc mừng năm mới 2024! Công ty thưởng Tết 2 tháng lương', type: 'success', link: '/bonus' },
        ];

        const stmt = this.db.prepare(`
        INSERT INTO notifications (user_id, title, content, type, link, created_at)
        SELECT u.id, ?, ?, ?, ?, datetime('now', '-' || ? || ' days')
        FROM users u
        WHERE u.employee_id = (SELECT id FROM employees WHERE employee_code = ?)
        LIMIT 1
    `);

        let index = 0;
        for (const notif of notifications) {
            // Tạo ngày tạo thông báo khác nhau (từ 0-30 ngày trước)
            const daysAgo = Math.floor(Math.random() * 30);
            stmt.run(notif.title, notif.content, notif.type, notif.link || null, daysAgo, notif.user);
            index++;
        }

        stmt.finalize();
        console.log(`  🔔 Đã seed ${notifications.length} thông báo`);
    }

    async seedAssets(): Promise<void> {
        const assets = [
            { code: 'AST001', name: 'Laptop Dell XPS 15', type: 'Laptop', serial: 'DELL-XPS-001', price: 35000000, assigned: 'EMP001' },
            { code: 'AST002', name: 'Laptop MacBook Pro', type: 'Laptop', serial: 'MBP-002', price: 45000000, assigned: 'EMP006' },
            { code: 'AST003', name: 'Màn hình Dell 27"', type: 'Monitor', serial: 'MON-DELL-003', price: 8000000, assigned: 'EMP007' },
            { code: 'AST004', name: 'Bàn phím cơ', type: 'Keyboard', serial: 'KB-004', price: 2000000, assigned: 'EMP008' },
            { code: 'AST005', name: 'Chuột không dây', type: 'Mouse', serial: 'M-005', price: 500000, assigned: 'EMP009' },
            { code: 'AST006', name: 'Tai nghe Sony', type: 'Headphone', serial: 'HP-006', price: 3000000, assigned: 'EMP010' },
            { code: 'AST007', name: 'Webcam Logitech', type: 'Webcam', serial: 'WC-007', price: 1500000, assigned: 'EMP011' },
            { code: 'AST008', name: 'Laptop HP EliteBook', type: 'Laptop', serial: 'HP-008', price: 28000000, assigned: 'EMP014' },
            { code: 'AST009', name: 'Máy chiếu', type: 'Projector', serial: 'PROJ-009', price: 12000000, assigned: null },
            { code: 'AST010', name: 'Bàn họp thông minh', type: 'Furniture', serial: 'TABLE-010', price: 15000000, assigned: null },
            { code: 'AST011', name: 'Điện thoại IP', type: 'Phone', serial: 'IP-011', price: 2000000, assigned: 'EMP015' },
            { code: 'AST012', name: 'USB 3.0 64GB', type: 'Storage', serial: 'USB-012', price: 500000, assigned: 'EMP017' },
            { code: 'AST013', name: 'Ổ cứng SSD 1TB', type: 'Storage', serial: 'SSD-013', price: 2500000, assigned: 'EMP018' },
            { code: 'AST014', name: 'Bàn phím cơ gaming', type: 'Keyboard', serial: 'KB-GAMING-014', price: 3500000, assigned: 'EMP021' },
            { code: 'AST015', name: 'Chuột gaming', type: 'Mouse', serial: 'M-GAMING-015', price: 1200000, assigned: 'EMP022' },
        ];

        const stmt = this.db.prepare(`
            INSERT OR IGNORE INTO assets (asset_code, name, type, serial_number, purchase_price, assigned_to, status)
            SELECT ?, ?, ?, ?, ?, e.id, 'assigned'
            FROM employees e WHERE e.employee_code = ? OR (? IS NULL AND ? IS NULL)
        `);

        for (const asset of assets) {
            stmt.run(asset.code, asset.name, asset.type, asset.serial, asset.price, asset.assigned, asset.assigned, asset.assigned);
        }

        stmt.finalize();
        console.log(`  💼 Đã seed ${assets.length} tài sản`);
    }

    // Helper methods
    getEmployees(): Promise<EmployeeRow[]> {
        return new Promise((resolve, reject) => {
            this.db.all(`SELECT id, employee_code FROM employees`, (err: Error | null, rows: EmployeeRow[]) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    getTasks(): Promise<TaskRow[]> {
        return new Promise((resolve, reject) => {
            this.db.all(`
                SELECT t.id, t.task_code, e.employee_code as assignee_code 
                FROM tasks t
                LEFT JOIN employees e ON t.assignee_id = e.id
            `, (err: Error | null, rows: TaskRow[]) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    getLastMonthDates(): string[] {
        const dates: string[] = [];
        const today = new Date();
        const startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const endDate = new Date(today.getFullYear(), today.getMonth(), 0);

        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            if (d.getDay() !== 0 && d.getDay() !== 6) {
                dates.push(d.toISOString().split('T')[0]);
            }
        }

        return dates.slice(0, 30);
    }

    getRandomAttendanceStatus(): string {
        const statuses = ['present', 'present', 'present', 'present', 'present', 'late', 'present', 'present', 'present', 'remote', 'present', 'present', 'absent'];
        return statuses[Math.floor(Math.random() * statuses.length)];
    }

    getRandomEmployeeCode(): string {
        const codes = ['EMP001', 'EMP002', 'EMP003', 'EMP006', 'EMP007', 'EMP008', 'EMP009', 'EMP010', 'EMP011', 'EMP014', 'EMP015', 'EMP017', 'EMP018', 'EMP020', 'EMP021', 'EMP022'];
        return codes[Math.floor(Math.random() * codes.length)];
    }

    getRandomDate(start: Date, end: Date): string {
        const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
        return date.toISOString().split('T')[0];
    }
}

// run
const seeder = new Seeder();
seeder.seed().catch(console.error);

export default Seeder;