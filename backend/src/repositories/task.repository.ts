// backend/src/repositories/task.repository.ts
import { BaseRepository } from './base.repository';
import { Task } from '../types';

export class TaskRepository extends BaseRepository<Task> {
    constructor() {
        super('tasks', 'id');
    }

    /**
     * Lấy tất cả task theo project
     */
    async findByProjectId(projectId: number) {
        return this.findByCondition('project_id = ?', [projectId]);
    }

    /**
     * Lấy tổng hợp task theo nhân viên
     * Sử dụng view v_task_summary
     */
    async getTaskSummaryByEmployee() {
        const query = `SELECT * FROM v_task_summary`;
        return this.getAll(query);
    }

    /**
     * Lấy tất cả task theo assignee
     */
    async findByAssigneeId(assigneeId: number) {
        return this.findByCondition('assignee_id = ?', [assigneeId]);
    }

    /**
     * Tìm các task chưa hoàn thành
     */
    async findPendingTasks() {
        return this.findByCondition("status != 'completed'");
    }

    /**
     * Gán task cho nhân viên
     */
    async assignTask(taskId: number, assigneeId: number) {
        return this.update(taskId, { assignee_id: assigneeId, status: 'assigned' });
    }

    /**
     * Đánh dấu task hoàn thành
     */
    async markCompleted(taskId: number) {
        return this.update(taskId, { status: 'completed', completion_percent: 100, completed_date: new Date().toISOString() });
    }

    /**
     * Cập nhật tiến độ task
     */
    async updateProgress(taskId: number, percent: number) {
        const status = percent === 100 ? 'completed' : 'in_progress';
        return this.update(taskId, { completion_percent: percent, status });
    }

    /**
     * Tìm task theo nhiều điều kiện nâng cao
     */
    async searchTasks(filters: {
        projectId?: number;
        assigneeId?: number;
        status?: string;
        priority?: string;
        dueBefore?: string;
    }) {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.projectId) {
            conditions.push('project_id = ?');
            params.push(filters.projectId);
        }
        if (filters.assigneeId) {
            conditions.push('assignee_id = ?');
            params.push(filters.assigneeId);
        }
        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }
        if (filters.priority) {
            conditions.push('priority = ?');
            params.push(filters.priority);
        }
        if (filters.dueBefore) {
            conditions.push('due_date <= ?');
            params.push(filters.dueBefore);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.findByCondition(conditionString, params);
    }

    /**
     *  Lấy task theo reviewer (người review)
     */
    async findByReviewerId(reviewerId: number) {
        return this.findByCondition('reviewer_id = ?', [reviewerId]);
    }

    /**
     *  Lấy task theo trạng thái và ưu tiên
     */
    async findByStatusAndPriority(status: string, priority: string) {
        return this.findByCondition('status = ? AND priority = ?', [status, priority]);
    }

    /**
     *  Lấy task theo loại công việc (task/bug/feature...)
     */
    async findByTaskType(taskType: string) {
        return this.findByCondition('task_type = ?', [taskType]);
    }

    /**
     *  Lấy task quá hạn (chưa hoàn thành và quá due_date)
     */
    async findOverdueTasks() {
        const query = `
            SELECT * FROM tasks 
            WHERE status != 'completed' 
            AND due_date < datetime('now')
            ORDER BY due_date ASC
        `;
        return this.getAll(query);
    }

    /**
     *  Lấy task sắp đến hạn (trong vòng N ngày tới)
     */
    async findUpcomingTasks(days: number = 7) {
        const query = `
            SELECT * FROM tasks 
            WHERE status != 'completed' 
            AND due_date BETWEEN datetime('now') AND datetime('now', '+' || ? || ' days')
            ORDER BY due_date ASC
        `;
        return this.query(query, [days]);
    }

    /**
     *  Lấy task theo phân cấp (parent task)
     */
    async findByParentTask(parentTaskId: number) {
        return this.findByCondition('parent_task_id = ?', [parentTaskId]);
    }

    /**
     *  Lấy toàn bộ sub-task của một task (đệ quy)
     */
    async getAllSubTasks(taskId: number): Promise<Task[]> {
        const query = `
            WITH RECURSIVE task_tree AS (
                SELECT * FROM tasks WHERE id = ?
                UNION ALL
                SELECT t.* FROM tasks t
                INNER JOIN task_tree tt ON t.parent_task_id = tt.id
            )
            SELECT * FROM task_tree WHERE id != ?
        `;
        return this.query(query, [taskId, taskId]);
    }

    /**
     *  Thống kê task theo nhân viên (chi tiết hơn view)
     */
    async getDetailedEmployeeTaskStats(employeeId: number) {
        const query = `
            SELECT 
                COUNT(*) as total_tasks,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'reviewing' THEN 1 ELSE 0 END) as reviewing,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
                SUM(CASE WHEN due_date < datetime('now') AND status != 'completed' THEN 1 ELSE 0 END) as overdue,
                ROUND(AVG(completion_percent), 2) as avg_completion,
                SUM(estimated_hours) as total_estimated_hours,
                SUM(actual_hours) as total_actual_hours,
                ROUND(SUM(actual_hours) / NULLIF(SUM(estimated_hours), 0) * 100, 2) as efficiency
            FROM tasks 
            WHERE assignee_id = ?
        `;
        const result = await this.query(query, [employeeId]);
        return result[0];
    }

    /**
     *  Cập nhật giờ làm thực tế
     */
    async updateActualHours(taskId: number, hours: number) {
        const task = await this.findById(taskId);

        if (!task) {
            throw new Error('Task not found');
        }

        const newActualHours = (task.actual_hours || 0) + hours;
        return this.update(taskId, { actual_hours: newActualHours });
    }

    /**
     *  Thay đổi priority của task
     */
    async changePriority(taskId: number, priority: 'low' | 'medium' | 'high' | 'urgent') {
        return this.update(taskId, { priority });
    }

    /**
     *  Reopen task (mở lại task đã hoàn thành)
     */
    async reopenTask(taskId: number, reason?: string) {
        const task = await this.findById(taskId);

        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status === 'completed') {
            return this.update(taskId, {
                status: 'reopened',
                completion_percent: task.completion_percent || 0,
                completed_date: null,
                notes: reason ? `Reopened: ${reason}` : task.notes
            });
        }

        throw new Error('Only completed tasks can be reopened');
    }

    /**
     *  Cancel task (hủy task)
     */
    async cancelTask(taskId: number, reason: string) {
        return this.update(taskId, {
            status: 'cancelled',
            notes: reason
        });
    }

    /**
     *  Lấy task theo tags
     */
    async findByTag(tag: string) {
        const query = `SELECT * FROM tasks WHERE tags LIKE ?`;
        return this.query(query, [`%${tag}%`]);
    }

    /**
     *  Lấy task theo khoảng thời gian tạo
     */
    async findByCreatedDateRange(startDate: string, endDate: string) {
        return this.findByCondition(
            'created_at BETWEEN ? AND ?',
            [startDate, endDate]
        );
    }

    /**
     *  Thống kê task theo tháng (cho báo cáo)
     */
    async getMonthlyTaskStats(year: number, month: number) {
        const query = `
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as total_created,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                AVG(completion_percent) as avg_progress
            FROM tasks
            WHERE strftime('%Y', created_at) = ? 
            AND strftime('%m', created_at) = ?
            GROUP BY DATE(created_at)
            ORDER BY date
        `;
        return this.query(query, [year.toString(), month.toString().padStart(2, '0')]);
    }

    /**
     *  Lấy task cần review (đang ở trạng thái reviewing)
     */
    async findTasksNeedingReview() {
        const query = `
            SELECT t.*, e.full_name as assignee_name 
            FROM tasks t
            LEFT JOIN employees e ON t.assignee_id = e.id
            WHERE t.status = 'reviewing'
            ORDER BY t.due_date ASC
        `;
        return this.getAll(query);
    }

    /**
     *  Batch update nhiều task cùng lúc
     */
    async batchUpdateStatus(taskIds: number[], status: string) {
        const placeholders = taskIds.map(() => '?').join(',');
        const query = `UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id IN (${placeholders})`;
        return this.query(query, [status, ...taskIds]);
    }

    /**
     *  Lấy task kèm thông tin project và assignee (join)
     */
    async getTasksWithDetails(taskId?: number) {
        let query = `
            SELECT 
                t.*,
                p.name as project_name,
                p.project_code,
                e.full_name as assignee_name,
                e.email as assignee_email,
                r.full_name as reviewer_name,
                creator.full_name as created_by_name
            FROM tasks t
            LEFT JOIN projects p ON t.project_id = p.id
            LEFT JOIN employees e ON t.assignee_id = e.id
            LEFT JOIN employees r ON t.reviewer_id = r.id
            LEFT JOIN employees creator ON t.created_by = creator.id
        `;

        if (taskId) {
            query += ` WHERE t.id = ?`;
            const result = await this.query(query, [taskId]);
            return result[0];
        }

        return this.getAll(query);
    }

    /**
     *  Lấy tiến độ task theo thời gian (cho biểu đồ)
     */
    async getTaskProgressHistory(taskId: number) {
        const query = `
            SELECT 
                log_date,
                progress_percent,
                hours_spent,
                comment
            FROM task_progress
            WHERE task_id = ?
            ORDER BY log_date ASC
        `;
        return this.query(query, [taskId]);
    }

    /**
     *  Kiểm tra task dependency (task cha/con)
     */
    async canCompleteTask(taskId: number): Promise<boolean> {
        // Lấy tất cả sub-tasks
        const subTasks = await this.findByParentTask(taskId);
        const incompleteSubTasks = subTasks.filter(t => t.status !== 'completed');

        if (incompleteSubTasks.length > 0) {
            return false;
        }

        // Lấy task chính
        const task = await this.findById(taskId);
        if (!task) {
            throw new Error('Task not found'); // Hoặc AppError nếu bạn dùng
        }

        // Nếu task có parent, kiểm tra parent đã hoàn thành chưa
        if (task.parent_task_id) {
            const parentTask = await this.findById(task.parent_task_id);
            if (!parentTask) {
                throw new Error('Parent task not found');
            }
            if (parentTask.status !== 'completed') {
                return false;
            }
        }

        return true;
    }
}