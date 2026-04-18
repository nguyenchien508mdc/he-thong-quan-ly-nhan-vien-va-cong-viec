// backend/src/repositories/department.repository.ts
import { BaseRepository } from './base.repository';
import { Department } from '../types';

export class DepartmentRepository extends BaseRepository<Department> {
    constructor() {
        super('departments', 'id');
    }

    /**
     * Tìm phòng ban theo mã code
     */
    async findByCode(code: string) {
        return this.findOneByCondition('code = ?', [code]);
    }

    /**
     * Tìm phòng ban theo tên (partial match)
     */
    async findByName(name: string) {
        const query = `
            SELECT * FROM ${this.tableName} 
            WHERE name LIKE ?
        `;
        return this.getAll(query, [`%${name}%`]);
    }

    /**
     * Tìm tất cả phòng ban theo manager
     */
    async findByManager(managerId: number) {
        return this.findByCondition('manager_id = ?', [managerId]);
    }

    /**
     * Lọc phòng ban theo trạng thái (active, inactive)
     */
    async findByStatus(status: string) {
        return this.findByCondition('status = ?', [status]);
    }

    /**
     * Lấy tất cả phòng ban con của một phòng ban cha
     */
    async findByParentDepartment(parentDepartmentId: number) {
        return this.findByCondition('parent_department_id = ?', [parentDepartmentId]);
    }

    /**
     * Lấy thống kê tổng số nhân viên và lương trung bình theo từng phòng ban
     */
    async getDepartmentSummary() {
        const query = `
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
        `;
        return this.getAll(query);
    }

    /**
     *  Lấy cây phân cấp phòng ban (tất cả phòng ban con - đệ quy)
     */
    async getDepartmentTree(parentId: number | null = null) {
        const query = `
            WITH RECURSIVE dept_tree AS (
                SELECT 
                    d.*,
                    0 as level,
                    CAST(d.id AS TEXT) as path
                FROM departments d
                WHERE d.parent_department_id ${parentId === null ? 'IS NULL' : '= ?'}
                
                UNION ALL
                
                SELECT 
                    d.*,
                    dt.level + 1 as level,
                    dt.path || '->' || CAST(d.id AS TEXT) as path
                FROM departments d
                INNER JOIN dept_tree dt ON d.parent_department_id = dt.id
            )
            SELECT * FROM dept_tree
            ORDER BY path
        `;

        const params = parentId !== null ? [parentId] : [];
        return this.getAll(query, params);
    }

    /**
     *  Lấy tất cả phòng ban kèm thống kê chi tiết (projects, budget, employees)
     */
    async getAllDepartmentsWithDetailedStats() {
        const query = `
            SELECT 
                d.*,
                m.full_name as manager_name,
                m.email as manager_email,
                parent.name as parent_department_name,
                COUNT(DISTINCT e.id) as total_employees,
                COUNT(DISTINCT CASE WHEN e.status = 'active' THEN e.id END) as active_employees,
                COUNT(DISTINCT p.id) as total_projects,
                COUNT(DISTINCT CASE WHEN p.status = 'active' THEN p.id END) as active_projects,
                SUM(p.budget) as total_project_budget,
                SUM(p.actual_cost) as total_actual_cost,
                ROUND(AVG(e.salary), 2) as avg_salary,
                SUM(e.salary) as total_salary_expense,
                (
                    SELECT COUNT(*) FROM tasks t
                    INNER JOIN projects p2 ON t.project_id = p2.id
                    WHERE p2.department_id = d.id
                    AND t.status != 'completed'
                ) as pending_tasks
            FROM departments d
            LEFT JOIN employees m ON d.manager_id = m.id
            LEFT JOIN departments parent ON d.parent_department_id = parent.id
            LEFT JOIN employees e ON d.id = e.department_id
            LEFT JOIN projects p ON d.id = p.department_id
            GROUP BY d.id
            ORDER BY d.name
        `;
        return this.getAll(query);
    }

    /**
     *  Lấy chi tiết 1 phòng ban (kèm thông tin liên quan)
     */
    async getDepartmentDetails(departmentId: number) {
        const query = `
            SELECT 
                d.*,
                m.full_name as manager_name,
                m.email as manager_email,
                m.phone as manager_phone,
                parent.name as parent_department_name,
                (
                    SELECT COUNT(*) FROM employees WHERE department_id = d.id
                ) as total_employees,
                (
                    SELECT COUNT(*) FROM employees 
                    WHERE department_id = d.id AND status = 'active'
                ) as active_employees,
                (
                    SELECT COUNT(*) FROM projects WHERE department_id = d.id
                ) as total_projects,
                (
                    SELECT SUM(budget) FROM projects WHERE department_id = d.id
                ) as total_budget,
                (
                    SELECT SUM(actual_cost) FROM projects WHERE department_id = d.id
                ) as total_actual_cost
            FROM departments d
            LEFT JOIN employees m ON d.manager_id = m.id
            LEFT JOIN departments parent ON d.parent_department_id = parent.id
            WHERE d.id = ?
        `;
        const result = await this.query(query, [departmentId]);
        return result[0];
    }

    /**
     *  Lấy danh sách nhân viên theo phòng ban (kèm thông tin chi tiết)
     */
    async getEmployeesByDepartment(departmentId: number) {
        const query = `
            SELECT 
                e.*,
                u.username,
                u.role,
                u.last_login,
                (
                    SELECT COUNT(*) FROM tasks 
                    WHERE assignee_id = e.id AND status != 'completed'
                ) as pending_tasks
            FROM employees e
            LEFT JOIN users u ON e.id = u.employee_id
            WHERE e.department_id = ?
            ORDER BY e.full_name
        `;
        return this.query(query, [departmentId]);
    }

    /**
     *  Lấy danh sách dự án theo phòng ban
     */
    async getProjectsByDepartment(departmentId: number) {
        const query = `
            SELECT 
                p.*,
                COUNT(t.id) as total_tasks,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
                ROUND(AVG(t.completion_percent), 2) as avg_progress
            FROM projects p
            LEFT JOIN tasks t ON p.id = t.project_id
            WHERE p.department_id = ?
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `;
        return this.query(query, [departmentId]);
    }

    /**
     *  Thống kê ngân sách phòng ban
     */
    async getBudgetStats(departmentId?: number) {
        let query = `
            SELECT 
                d.id,
                d.name,
                d.code,
                d.budget as department_budget,
                COALESCE(SUM(p.budget), 0) as project_budget_allocated,
                COALESCE(SUM(p.actual_cost), 0) as actual_spent,
                d.budget - COALESCE(SUM(p.budget), 0) as remaining_budget,
                ROUND(COALESCE(SUM(p.actual_cost), 0) * 100.0 / NULLIF(d.budget, 0), 2) as budget_usage_percent
            FROM departments d
            LEFT JOIN projects p ON d.id = p.department_id
        `;

        const params: any[] = [];

        if (departmentId) {
            query += ` WHERE d.id = ?`;
            params.push(departmentId);
        }

        query += ` GROUP BY d.id ORDER BY d.name`;

        return this.getAll(query, params);
    }

    /**
     *  Chuyển nhân viên sang phòng ban khác (mass update)
     */
    async transferEmployeesToDepartment(fromDepartmentId: number, toDepartmentId: number) {
        const query = `
            UPDATE employees 
            SET department_id = ?, updated_at = CURRENT_TIMESTAMP
            WHERE department_id = ?
        `;
        return this.query(query, [toDepartmentId, fromDepartmentId]);
    }

    /**
     *  Cập nhật ngân sách phòng ban
     */
    async updateBudget(departmentId: number, newBudget: number) {
        return this.update(departmentId, { budget: newBudget });
    }

    /**
     *  Thống kê hiệu suất phòng ban (dựa trên tasks completed)
     */
    async getDepartmentPerformance(startDate: string, endDate: string) {
        const query = `
            SELECT 
                d.id,
                d.name,
                d.code,
                COUNT(DISTINCT t.id) as total_tasks,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
                SUM(CASE WHEN t.created_at BETWEEN ? AND ? THEN 1 ELSE 0 END) as new_tasks,
                ROUND(AVG(t.completion_percent), 2) as avg_completion,
                SUM(t.actual_hours) as total_hours_spent,
                SUM(t.estimated_hours) as total_estimated_hours,
                ROUND(SUM(t.actual_hours) * 100.0 / NULLIF(SUM(t.estimated_hours), 0), 2) as efficiency
            FROM departments d
            LEFT JOIN projects p ON d.id = p.department_id
            LEFT JOIN tasks t ON p.id = t.project_id
            WHERE t.created_at BETWEEN ? AND ?
            GROUP BY d.id
            HAVING total_tasks > 0
            ORDER BY completed_tasks DESC
        `;
        return this.query(query, [startDate, endDate, startDate, endDate]);
    }

    /**
     *  Lấy phòng ban có nhiều nhân viên nhất
     */
    async getLargestDepartments(limit: number = 5) {
        const query = `
            SELECT 
                d.id,
                d.name,
                d.code,
                COUNT(e.id) as employee_count,
                d.budget,
                ROUND(d.budget / NULLIF(COUNT(e.id), 0), 2) as budget_per_employee
            FROM departments d
            LEFT JOIN employees e ON d.id = e.department_id
            GROUP BY d.id
            ORDER BY employee_count DESC
            LIMIT ?
        `;
        return this.query(query, [limit]);
    }

    /**
     *  Tìm kiếm phòng ban nâng cao
     */
    async searchDepartments(filters: {
        code?: string;
        name?: string;
        status?: string;
        managerId?: number;
        minBudget?: number;
        maxBudget?: number;
        hasParent?: boolean;
    }) {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.code) {
            conditions.push('code LIKE ?');
            params.push(`%${filters.code}%`);
        }
        if (filters.name) {
            conditions.push('name LIKE ?');
            params.push(`%${filters.name}%`);
        }
        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }
        if (filters.managerId) {
            conditions.push('manager_id = ?');
            params.push(filters.managerId);
        }
        if (filters.minBudget !== undefined) {
            conditions.push('budget >= ?');
            params.push(filters.minBudget);
        }
        if (filters.maxBudget !== undefined) {
            conditions.push('budget <= ?');
            params.push(filters.maxBudget);
        }
        if (filters.hasParent !== undefined) {
            if (filters.hasParent) {
                conditions.push('parent_department_id IS NOT NULL');
            } else {
                conditions.push('parent_department_id IS NULL');
            }
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.findByCondition(conditionString, params);
    }

    /**
     *  Kiểm tra phòng ban có thể xóa không (không có nhân viên, dự án)
     */
    async canDeleteDepartment(departmentId: number): Promise<boolean> {
        const query = `
            SELECT 
                (SELECT COUNT(*) FROM employees WHERE department_id = ?) as employee_count,
                (SELECT COUNT(*) FROM projects WHERE department_id = ?) as project_count
        `;
        const result = await this.query(query, [departmentId, departmentId]);
        return result[0].employee_count === 0 && result[0].project_count === 0;
    }

    /**
     *  Thống kê chi phí lương theo phòng ban
     */
    async getSalaryCostStats(year: number, month?: number) {
        let query = `
            SELECT 
                d.id,
                d.name,
                d.code,
                COUNT(e.id) as employee_count,
                SUM(e.salary) as monthly_salary_cost,
                SUM(e.salary) * 12 as yearly_salary_cost,
                AVG(e.salary) as avg_salary
            FROM departments d
            LEFT JOIN employees e ON d.id = e.department_id
            WHERE e.status = 'active'
        `;

        if (month) {
            query += ` AND strftime('%Y', e.hire_date) <= ? AND strftime('%m', e.hire_date) <= ?`;
        } else {
            query += ` AND strftime('%Y', e.hire_date) <= ?`;
        }

        query += ` GROUP BY d.id ORDER BY monthly_salary_cost DESC`;

        const params = month ? [year, month] : [year];
        return this.getAll(query, params);
    }

    /**
     *  Lấy lịch sử thay đổi trưởng phòng
     */
    async getManagerHistory(departmentId: number) {
        const query = `
            SELECT 
                al.*,
                e.full_name as changed_by_name
            FROM activity_logs al
            LEFT JOIN employees e ON al.user_id = e.id
            WHERE al.entity_type = 'department'
            AND al.entity_id = ?
            AND al.action LIKE '%manager%'
            ORDER BY al.created_at DESC
        `;
        return this.query(query, [departmentId]);
    }

    /**
     *  Gộp phòng ban (merge)
     */
    async mergeDepartments(sourceDeptId: number, targetDeptId: number) {
        // Chuyển tất cả nhân viên từ source sang target
        await this.transferEmployeesToDepartment(sourceDeptId, targetDeptId);

        // Chuyển tất cả dự án từ source sang target
        const updateProjectsQuery = `
            UPDATE projects 
            SET department_id = ?, updated_at = CURRENT_TIMESTAMP
            WHERE department_id = ?
        `;
        await this.query(updateProjectsQuery, [targetDeptId, sourceDeptId]);

        // Xóa phòng ban nguồn
        await this.delete(sourceDeptId);

        return { message: `Department ${sourceDeptId} merged into ${targetDeptId}` };
    }
}