// backend/src/repositories/project.repository.ts
import { BaseRepository } from './base.repository';
import { Project } from '../types';

export class ProjectRepository extends BaseRepository<Project> {
    constructor() {
        super('projects', 'id');
    }

    /**
     * Lấy tất cả project theo department
     */
    async findByDepartmentId(departmentId: number) {
        return this.findByCondition('department_id = ?', [departmentId]);
    }

    /**
     * Lấy tất cả project theo manager
     */
    async findByManagerId(managerId: number) {
        return this.findByCondition('manager_id = ?', [managerId]);
    }

    /**
     * Lọc project theo trạng thái (active, completed, on_hold, canceled)
     */
    async findByStatus(status: string) {
        return this.findByCondition('status = ?', [status]);
    }

    /**
     * Lấy tất cả project theo phòng ban
     */
    async findByDepartment(departmentId: number) {
        return this.findByCondition('department_id = ?', [departmentId]);
    }

    /**
     * Lấy tất cả project đang active
     */
    async findActiveProjects() {
        return this.findByCondition("status = 'active'");
    }

    /**
     * Cập nhật tiến độ project
     * @param projectId 
     * @param percent 
     */
    async updateProgress(projectId: number, percent: number) {
        return this.update(projectId, { progress_percent: percent });
    }

    /**
     * Tìm project theo nhiều điều kiện nâng cao
     */
    async searchProjects(filters: {
        departmentId?: number;
        managerId?: number;
        status?: string;
        priority?: string;
        startBefore?: string;
        endAfter?: string;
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
        if (filters.priority) {
            conditions.push('priority = ?');
            params.push(filters.priority);
        }
        if (filters.startBefore) {
            conditions.push('start_date <= ?');
            params.push(filters.startBefore);
        }
        if (filters.endAfter) {
            conditions.push('end_date >= ?');
            params.push(filters.endAfter);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.findByCondition(conditionString, params);
    }

    /**
     * Lấy tổng số project và tiến độ trung bình
     */
    async getProjectSummary() {
        const query = `
            SELECT 
                COUNT(*) as total_projects,
                AVG(progress_percent) as avg_progress
            FROM projects
        `;
        return this.getOne<{ total_projects: number; avg_progress: number }>(query);
    }

    async transferProjectsToDepartment(fromDeptId: number, toDeptId: number) {
        const query = `
        UPDATE projects 
        SET department_id = ?, updated_at = CURRENT_TIMESTAMP
        WHERE department_id = ?
    `;
        return this.query(query, [toDeptId, fromDeptId]);
    }

    /**
    *  Lấy project theo project_code (unique)
    */
    async findByCode(projectCode: string) {
        return this.findOneByCondition('project_code = ?', [projectCode]);
    }

    /**
     *  Lấy project theo priority
     */
    async findByPriority(priority: 'low' | 'medium' | 'high' | 'urgent') {
        return this.findByCondition('priority = ?', [priority]);
    }

    /**
     *  Lấy project sắp kết thúc (trong vòng N ngày tới)
     */
    async findProjectsEndingSoon(days: number = 14) {
        const query = `
            SELECT * FROM projects 
            WHERE status IN ('planning', 'active')
            AND end_date BETWEEN date('now') AND date('now', '+' || ? || ' days')
            ORDER BY end_date ASC
        `;
        return this.query(query, [days]);
    }

    /**
     *  Lấy project đã quá hạn (end_date đã qua mà chưa completed)
     */
    async findOverdueProjects() {
        const query = `
            SELECT * FROM projects 
            WHERE status IN ('planning', 'active', 'on_hold')
            AND end_date < date('now')
            ORDER BY end_date ASC
        `;
        return this.getAll(query);
    }

    /**
     *  Lấy project kèm thông tin chi tiết (join với departments, employees)
     */
    async getProjectWithDetails(projectId: number) {
        const query = `
            SELECT 
                p.*,
                d.name as department_name,
                d.code as department_code,
                e.full_name as manager_name,
                e.email as manager_email,
                c.full_name as created_by_name,
                (
                    SELECT COUNT(*) FROM tasks WHERE project_id = p.id
                ) as total_tasks,
                (
                    SELECT COUNT(*) FROM tasks 
                    WHERE project_id = p.id AND status = 'completed'
                ) as completed_tasks,
                (
                    SELECT COUNT(*) FROM tasks 
                    WHERE project_id = p.id AND status IN ('pending', 'assigned', 'in_progress')
                ) as active_tasks
            FROM projects p
            LEFT JOIN departments d ON p.department_id = d.id
            LEFT JOIN employees e ON p.manager_id = e.id
            LEFT JOIN employees c ON p.created_by = c.id
            WHERE p.id = ?
        `;
        const result = await this.query(query, [projectId]);
        return result[0];
    }

    /**
     *  Lấy tất cả project kèm thống kê số lượng task
     */
    async getAllProjectsWithTaskStats() {
        const query = `
            SELECT 
                p.*,
                d.name as department_name,
                e.full_name as manager_name,
                COUNT(DISTINCT t.id) as total_tasks,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
                SUM(CASE WHEN t.status IN ('pending', 'assigned', 'in_progress') THEN 1 ELSE 0 END) as active_tasks,
                ROUND(AVG(t.completion_percent), 2) as avg_task_completion
            FROM projects p
            LEFT JOIN departments d ON p.department_id = d.id
            LEFT JOIN employees e ON p.manager_id = e.id
            LEFT JOIN tasks t ON p.id = t.project_id
            GROUP BY p.id
            ORDER BY p.created_at DESC
        `;
        return this.getAll(query);
    }

    /**
     *  Thống kê ngân sách project theo department
     */
    async getBudgetStatsByDepartment() {
        const query = `
            SELECT 
                d.id as department_id,
                d.name as department_name,
                COUNT(p.id) as total_projects,
                SUM(p.budget) as total_budget,
                SUM(p.actual_cost) as total_actual_cost,
                SUM(p.budget - p.actual_cost) as budget_variance,
                ROUND(AVG(p.progress_percent), 2) as avg_progress
            FROM departments d
            LEFT JOIN projects p ON d.id = p.department_id
            WHERE p.status != 'cancelled' OR p.status IS NULL
            GROUP BY d.id, d.name
            HAVING total_projects > 0
        `;
        return this.getAll(query);
    }

    /**
     *  Cập nhật actual_cost cho project dựa trên tasks
     */
    async updateActualCost(projectId: number) {
        const query = `
            UPDATE projects 
            SET actual_cost = (
                SELECT COALESCE(SUM(actual_hours * 500000), 0) 
                FROM tasks 
                WHERE project_id = ?
            )
            WHERE id = ?
        `;
        return this.query(query, [projectId, projectId]);
    }

    /**
     *  Lấy dashboard thống kê cho project manager
     */
    async getManagerDashboard(managerId: number) {
        const query = `
            SELECT 
                COUNT(*) as total_projects,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_projects,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_projects,
                SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END) as on_hold_projects,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_projects,
                ROUND(AVG(progress_percent), 2) as avg_progress,
                SUM(budget) as total_budget,
                SUM(actual_cost) as total_actual_cost,
                SUM(budget - actual_cost) as total_variance
            FROM projects
            WHERE manager_id = ?
        `;
        const result = await this.query(query, [managerId]);
        return result[0];
    }

    /**
     *  Tìm project theo tags
     */
    async findByTag(tag: string) {
        const query = `SELECT * FROM projects WHERE tags LIKE ?`;
        return this.query(query, [`%${tag}%`]);
    }

    /**
     *  Lấy project có budget vượt quá ngưỡng
     */
    async findProjectsExceedingBudget(thresholdPercent: number = 100) {
        const query = `
            SELECT * FROM projects 
            WHERE actual_cost > budget * (? / 100)
            AND status != 'completed'
            ORDER BY (actual_cost / NULLIF(budget, 0)) DESC
        `;
        return this.query(query, [thresholdPercent]);
    }

    /**
     *  Archive project (đánh dấu đã lưu trữ)
     */
    async archiveProject(projectId: number) {
        return this.update(projectId, {
            status: 'archived',
            updated_at: new Date().toISOString()
        });
    }

    /**
     * Khôi phục project từ archive
     */
    async restoreProject(projectId: number) {
        const project = await this.findById(projectId);
        if (!project) {
            throw new Error('Project not found');
        }
        if (project.status === 'archived') {
            return this.update(projectId, { status: 'on_hold' });
        }
        throw new Error('Project is not archived');
    }

    /**
     *  Clone project (tạo bản sao)
     */
    async cloneProject(projectId: number, newCode: string, newName: string) {
        const original = await this.findById(projectId);
        if (!original) throw new Error('Project not found');

        const clonedData = {
            project_code: newCode,
            name: newName,
            description: `Cloned from ${original.name}: ${original.description}`,
            department_id: original.department_id,
            manager_id: original.manager_id,
            status: 'planning' as Project['status'],
            priority: original.priority,
            budget: original.budget,
            customer_id: original.customer_id,
            tags: original.tags,
            created_by: original.created_by
        };

        return this.create(clonedData);
    }

    /**
     *  Thống kê tiến độ project theo thời gian
     */
    async getProgressHistory(projectId: number) {
        const query = `
            SELECT 
                DATE(t.created_at) as date,
                AVG(t.completion_percent) as avg_progress,
                COUNT(t.id) as tasks_updated
            FROM tasks t
            WHERE t.project_id = ?
            GROUP BY DATE(t.created_at)
            ORDER BY date ASC
        `;
        return this.query(query, [projectId]);
    }

    /**
     *  Lấy project có customer (khách hàng)
     */
    async findProjectsWithCustomer() {
        const query = `
            SELECT p.*, 
                   COUNT(DISTINCT t.id) as total_tasks
            FROM projects p
            LEFT JOIN tasks t ON p.id = t.project_id
            WHERE p.customer_id IS NOT NULL
            GROUP BY p.id
        `;
        return this.getAll(query);
    }

    /**
     *  Cập nhật project progress tự động từ tasks
     */
    async autoUpdateProgress(projectId: number) {
        const query = `
            UPDATE projects 
            SET progress_percent = (
                SELECT AVG(completion_percent)
                FROM tasks
                WHERE project_id = ?
            ),
            updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        return this.query(query, [projectId, projectId]);
    }

    /**
     *  Lấy top project có hiệu suất cao nhất
     */
    async getTopPerformingProjects(limit: number = 10) {
        const query = `
            SELECT 
                p.*,
                d.name as department_name,
                COUNT(t.id) as total_tasks,
                SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed_tasks,
                ROUND(
                    SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) * 100.0 / COUNT(t.id), 
                    2
                ) as completion_rate
            FROM projects p
            LEFT JOIN tasks t ON p.id = t.project_id
            WHERE p.status = 'completed'
            GROUP BY p.id
            HAVING total_tasks > 0
            ORDER BY completion_rate DESC, p.progress_percent DESC
            LIMIT ?
        `;
        return this.query(query, [limit]);
    }

    /**
     *  Kiểm tra project có thể đóng hay không
     */
    async canCloseProject(projectId: number): Promise<boolean> {
        const query = `
            SELECT COUNT(*) as incomplete_tasks
            FROM tasks
            WHERE project_id = ? 
            AND status != 'completed'
        `;
        const result = await this.query(query, [projectId]);
        return result[0].incomplete_tasks === 0;
    }

    /**
     *  Đóng project (khi tất cả tasks đã hoàn thành)
     */
    async closeProject(projectId: number) {
        const canClose = await this.canCloseProject(projectId);
        if (!canClose) {
            throw new Error('Cannot close project: Some tasks are not completed');
        }

        return this.update(projectId, {
            status: 'completed',
            actual_end_date: new Date().toISOString(),
            progress_percent: 100
        });
    }
}