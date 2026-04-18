// backend/src/repositories/employee.repository.ts
import { BaseRepository } from './base.repository';
import { Employee } from '../types';

export class EmployeeRepository extends BaseRepository<Employee> {
    constructor() {
        super('employees', 'id');
    }

    /**
     * Lấy tất cả nhân viên theo phòng ban
     */
    async findByDepartment(departmentId: number) {
        return this.findByCondition('department_id = ?', [departmentId]);
    }

    /**
     * Lấy tất cả nhân viên theo manager
     */
    async findByManager(managerId: number) {
        return this.findByCondition('manager_id = ?', [managerId]);
    }

    /**
     * Lọc nhân viên theo trạng thái (active, probation, on_leave, resigned, terminated)
     */
    async findByStatus(status: string) {
        return this.findByCondition('status = ?', [status]);
    }

    /**
     * Tìm nhân viên theo email hoặc employee_code
     */
    async findByIdentifier(identifier: string) {
        return this.findOneByCondition('email = ? OR employee_code = ?', [identifier, identifier]);
    }

    /**
     * Thống kê tổng số nhân viên và lương trung bình
     */
    async getEmployeeSummary() {
        const query = `
            SELECT 
                COUNT(*) as total_employees,
                AVG(salary) as avg_salary,
                SUM(salary) as total_salary
            FROM employees
        `;
        return this.getOne<{ total_employees: number; avg_salary: number; total_salary: number }>(query);
    }

    /**
     * Lấy thống kê tổng hợp nhân viên theo phòng ban
     * Sử dụng view v_employee_summary
     */
    async getEmployeeSummaryByDepartment() {
        const query = `SELECT * FROM v_employee_summary`;
        return this.getAll(query);
    }

    /**
     * Tìm kiếm nhân viên nâng cao
     */
    async searchEmployees(filters: {
        departmentId?: number;
        managerId?: number;
        status?: string;
        position?: string;
        level?: string;
    }) {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.departmentId) {
            conditions.push('department_id = ?');
            params.push(filters.departmentId);
        }
        if (filters.managerId) {
            conditions.push('manager_id = ?');
            params.push(filters.managerId);
        }
        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }
        if (filters.position) {
            conditions.push('position = ?');
            params.push(filters.position);
        }
        if (filters.level) {
            conditions.push('level = ?');
            params.push(filters.level);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.findByCondition(conditionString, params);
    }

    /**
     *  Lấy nhân viên theo employee_code (unique)
     */
    async findByEmployeeCode(employeeCode: string) {
        return this.findOneByCondition('employee_code = ?', [employeeCode]);
    }

    /**
     *  Lấy nhân viên theo email
     */
    async findByEmail(email: string) {
        return this.findOneByCondition('email = ?', [email]);
    }

    /**
     *  Lấy nhân viên theo identity_number (CMND/CCCD)
     */
    async findByIdentityNumber(identityNumber: string) {
        return this.findOneByCondition('identity_number = ?', [identityNumber]);
    }

    /**
     *  Lấy nhân viên theo position (chức danh)
     */
    async findByPosition(position: string) {
        return this.findByCondition('position = ?', [position]);
    }

    /**
     *  Lấy nhân viên theo level (cấp bậc)
     */
    async findByLevel(level: 'Intern' | 'Junior' | 'Senior' | 'Lead' | 'Manager' | 'Director') {
        return this.findByCondition('level = ?', [level]);
    }

    /**
     *  Lấy nhân viên theo contract_type
     */
    async findByContractType(contractType: 'Probation' | 'Labor Contract' | 'Indefinite' | 'Part-time') {
        return this.findByCondition('contract_type = ?', [contractType]);
    }

    /**
     *  Lấy nhân viên sắp hết hạn hợp đồng (trong vòng N ngày tới)
     */
    async findContractExpiringSoon(days: number = 30) {
        const query = `
            SELECT * FROM employees 
            WHERE status = 'active'
            AND contract_end_date IS NOT NULL
            AND contract_end_date BETWEEN date('now') AND date('now', '+' || ? || ' days')
            ORDER BY contract_end_date ASC
        `;
        return this.query(query, [days]);
    }

    /**
     *  Lấy nhân viên đang trong thời gian thử việc
     */
    async findProbationEmployees() {
        const query = `
            SELECT * FROM employees 
            WHERE status = 'probation' 
            AND probation_end_date >= date('now')
            ORDER BY probation_end_date ASC
        `;
        return this.getAll(query);
    }

    /**
     *  Lấy nhân viên theo bậc lương (salary range)
     */
    async findBySalaryRange(minSalary: number, maxSalary: number) {
        return this.findByCondition('salary BETWEEN ? AND ?', [minSalary, maxSalary]);
    }

    /**
     *  Lấy nhân viên theo ngày sinh (sinh nhật trong tháng)
     */
    async findBirthdayThisMonth() {
        const query = `
            SELECT * FROM employees 
            WHERE strftime('%m', birth_date) = strftime('%m', 'now')
            ORDER BY strftime('%d', birth_date)
        `;
        return this.getAll(query);
    }

    /**
     *  Lấy cây phân cấp quản lý (subordinates)
     */
    async getSubordinates(managerId: number, recursive: boolean = true) {
        if (recursive) {
            const query = `
                WITH RECURSIVE employee_tree AS (
                    SELECT * FROM employees WHERE id = ?
                    UNION ALL
                    SELECT e.* FROM employees e
                    INNER JOIN employee_tree et ON e.manager_id = et.id
                )
                SELECT * FROM employee_tree WHERE id != ?
            `;
            return this.query(query, [managerId, managerId]);
        } else {
            return this.findByCondition('manager_id = ?', [managerId]);
        }
    }

    /**
     *  Lấy manager chain (cấp trên trực tiếp)
     */
    async getManagerChain(employeeId: number) {
        const query = `
            WITH RECURSIVE manager_chain AS (
                SELECT * FROM employees WHERE id = ?
                UNION ALL
                SELECT e.* FROM employees e
                INNER JOIN manager_chain mc ON e.id = mc.manager_id
            )
            SELECT * FROM manager_chain WHERE id != ?
        `;
        return this.query(query, [employeeId, employeeId]);
    }

    /**
     *  Lấy thông tin chi tiết nhân viên (kèm department, manager, user account)
     */
    async getEmployeeDetails(employeeId: number) {
        const query = `
            SELECT 
                e.*,
                d.name as department_name,
                d.code as department_code,
                m.full_name as manager_name,
                m.email as manager_email,
                u.username,
                u.role as user_role,
                u.last_login,
                (
                    SELECT COUNT(*) FROM tasks WHERE assignee_id = e.id AND status != 'completed'
                ) as pending_tasks,
                (
                    SELECT COUNT(*) FROM leaves WHERE employee_id = e.id AND status = 'pending'
                ) as pending_leaves
            FROM employees e
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN employees m ON e.manager_id = m.id
            LEFT JOIN users u ON e.id = u.employee_id
            WHERE e.id = ?
        `;
        const result = await this.query(query, [employeeId]);
        return result[0];
    }

    /**
     *  Lấy danh sách nhân viên kèm thống kê công việc
     */
    async getAllEmployeesWithStats() {
        const query = `
            SELECT 
                e.*,
                d.name as department_name,
                COUNT(DISTINCT t.id) as total_tasks,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
                SUM(CASE WHEN t.due_date < date('now') AND t.status != 'completed' THEN 1 ELSE 0 END) as overdue_tasks,
                ROUND(AVG(t.completion_percent), 2) as avg_task_completion,
                (
                    SELECT COUNT(*) FROM leaves 
                    WHERE employee_id = e.id AND status = 'approved' 
                    AND start_date <= date('now') AND end_date >= date('now')
                ) as is_on_leave
            FROM employees e
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN tasks t ON e.id = t.assignee_id
            GROUP BY e.id
            ORDER BY e.full_name
        `;
        return this.getAll(query);
    }

    /**
     *  Thống kê nhân viên theo giới tính
     */
    async getGenderStats() {
        const query = `
            SELECT 
                gender,
                COUNT(*) as count,
                ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM employees), 2) as percentage
            FROM employees
            WHERE gender IS NOT NULL
            GROUP BY gender
        `;
        return this.getAll(query);
    }

    /**
     * Chuyển tất cả nhân viên từ department cũ sang department mới
     * Nếu newDepartmentId = null thì để null
     */
    async transferEmployeesToDepartment(oldDeptId: number, newDeptId: number | null) {
        const query = `
        UPDATE employees
        SET department_id = ?, updated_at = ?
        WHERE department_id = ?
    `;
        return this.query(query, [newDeptId, new Date().toISOString(), oldDeptId]);
    }

    /**
     *  Thống kê nhân viên theo độ tuổi
     */
    async getAgeStats() {
        const query = `
            SELECT 
                CASE 
                    WHEN strftime('%Y', 'now') - strftime('%Y', birth_date) < 25 THEN 'Under 25'
                    WHEN strftime('%Y', 'now') - strftime('%Y', birth_date) BETWEEN 25 AND 35 THEN '25-35'
                    WHEN strftime('%Y', 'now') - strftime('%Y', birth_date) BETWEEN 36 AND 45 THEN '36-45'
                    ELSE 'Above 45'
                END as age_group,
                COUNT(*) as count
            FROM employees
            WHERE birth_date IS NOT NULL
            GROUP BY age_group
        `;
        return this.getAll(query);
    }

    /**
     *  Tìm kiếm nhân viên theo kỹ năng (skills)
     */
    async findBySkill(skill: string) {
        const query = `SELECT * FROM employees WHERE skills LIKE ?`;
        return this.query(query, [`%${skill}%`]);
    }

    /**
     *  Cập nhật kỹ năng cho nhân viên
     */
    async addSkill(employeeId: number, skill: string) {
        const employee = await this.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }
        const currentSkills = employee.skills ? JSON.parse(employee.skills) : [];
        if (!currentSkills.includes(skill)) {
            currentSkills.push(skill);
            return this.update(employeeId, { skills: JSON.stringify(currentSkills) });
        }
        return employee;
    }

    /**
     *  Lấy danh sách nhân viên nghỉ phép hôm nay
     */
    async getEmployeesOnLeaveToday() {
        const query = `
            SELECT e.*, l.leave_type, l.reason
            FROM employees e
            INNER JOIN leaves l ON e.id = l.employee_id
            WHERE l.status = 'approved'
            AND date('now') BETWEEN l.start_date AND l.end_date
        `;
        return this.getAll(query);
    }

    /**
     *  Chuyển phòng ban cho nhân viên
     */
    async transferDepartment(employeeId: number, newDepartmentId: number, reason: string) {
        const employee = await this.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }
        const oldDepartmentId = employee.department_id;

        // Cập nhật phòng ban mới
        await this.update(employeeId, {
            department_id: newDepartmentId,
            updated_at: new Date().toISOString()
        });

        // Log chuyển phòng ban (có thể lưu vào activity_logs)
        return {
            employeeId,
            fromDepartment: oldDepartmentId,
            toDepartment: newDepartmentId,
            reason,
            transferredAt: new Date()
        };
    }

    /**
     *  Thăng chức cho nhân viên
     */
    async promoteEmployee(employeeId: number, newPosition: string, newLevel: string, newSalary?: number) {
        const updateData: any = {
            position: newPosition,
            level: newLevel,
            updated_at: new Date().toISOString()
        };

        if (newSalary) {
            updateData.salary = newSalary;
        }

        return this.update(employeeId, updateData);
    }

    /**
     *  Nghỉ việc/Terminate nhân viên
     */
    async terminateEmployee(employeeId: number, terminationDate: Date, reason: string) {
        return this.update(employeeId, {
            status: 'terminated',
            updated_at: new Date().toISOString(),
            notes: `Terminated on ${terminationDate}: ${reason}`
        });
    }

    /**
     *  Thống kê turnover rate (tỷ lệ nghỉ việc)
     */
    async getTurnoverRate(startDate: string, endDate: string) {
        const query = `
            SELECT 
                COUNT(*) as total_terminated,
                (SELECT COUNT(*) FROM employees WHERE hire_date BETWEEN ? AND ?) as total_hired,
                ROUND(COUNT(*) * 100.0 / NULLIF((SELECT COUNT(*) FROM employees), 0), 2) as turnover_rate
            FROM employees
            WHERE status = 'terminated'
            AND updated_at BETWEEN ? AND ?
        `;
        const result = await this.query(query, [startDate, endDate, startDate, endDate]);
        return result[0];
    }

    /**
     *  Lấy danh sách nhân viên theo ngày bắt đầu làm việc (hire_date)
     */
    async findByHireDateRange(startDate: string, endDate: string) {
        return this.findByCondition('hire_date BETWEEN ? AND ?', [startDate, endDate]);
    }

    /**
     *  Lấy danh sách nhân viên tiềm năng (hiệu suất cao)
     */
    async getHighPotentialEmployees(minScore: number = 4.0) {
        const query = `
            SELECT 
                e.*,
                AVG(pr.overall_score) as avg_performance_score,
                COUNT(pr.id) as review_count
            FROM employees e
            INNER JOIN performance_reviews pr ON e.id = pr.employee_id
            WHERE pr.overall_score >= ?
            GROUP BY e.id
            ORDER BY avg_performance_score DESC
        `;
        return this.query(query, [minScore]);
    }
}