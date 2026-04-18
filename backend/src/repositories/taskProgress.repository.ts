// backend/src/repositories/taskProgress.repository.ts
import { BaseRepository } from './base.repository';
import { TaskProgress } from '../types';

export class TaskProgressRepository extends BaseRepository<TaskProgress> {
    constructor() {
        super('task_progress');
    }

    /**
     * Lấy tất cả progress log theo task
     */
    async findByTaskId(taskId: number) {
        return this.findByCondition('task_id = ?', [taskId], 'log_date DESC');
    }

    /**
     * Lấy progress log theo employee
     */
    async findByEmployeeId(employeeId: number) {
        return this.findByCondition('employee_id = ?', [employeeId], 'log_date DESC');
    }

    /**
     * Lấy progress log trong khoảng thời gian
     */
    async findByDateRange(startDate: string, endDate: string) {
        return this.findByCondition(
            'log_date BETWEEN ? AND ?',
            [startDate, endDate],
            'log_date ASC'
        );
    }

    /**
     * Lấy progress log theo task và employee
     */
    async findByTaskAndEmployee(taskId: number, employeeId: number) {
        return this.findByCondition(
            'task_id = ? AND employee_id = ?',
            [taskId, employeeId],
            'log_date DESC'
        );
    }

    /**
     * Lấy progress log mới nhất của task
     */
    async getLatestProgress(taskId: number) {
        return this.findOneByCondition(
            'task_id = ?',
            [taskId],
            'log_date DESC'
        );
    }

    /**
     * Lấy tổng số giờ đã làm của task
     */
    async getTotalHoursSpent(taskId: number) {
        const query = `
            SELECT COALESCE(SUM(hours_spent), 0) as total_hours
            FROM ${this.tableName}
            WHERE task_id = ?
        `;
        const result = await this.query(query, [taskId]);
        return result[0]?.total_hours || 0;
    }

    /**
     * Lấy tổng số giờ đã làm của employee trong task
     */
    async getEmployeeHoursOnTask(taskId: number, employeeId: number) {
        const query = `
            SELECT COALESCE(SUM(hours_spent), 0) as total_hours
            FROM ${this.tableName}
            WHERE task_id = ? AND employee_id = ?
        `;
        const result = await this.query(query, [taskId, employeeId]);
        return result[0]?.total_hours || 0;
    }

    /**
     * Lấy tiến độ task theo thời gian (cho biểu đồ)
     */
    async getProgressTimeline(taskId: number) {
        const query = `
            SELECT 
                log_date,
                progress_percent,
                hours_spent,
                comment,
                employee_id,
                (
                    SELECT full_name 
                    FROM employees 
                    WHERE id = task_progress.employee_id
                ) as employee_name
            FROM ${this.tableName}
            WHERE task_id = ?
            ORDER BY log_date ASC
        `;
        return this.query(query, [taskId]);
    }

    /**
     * Thống kê progress theo employee
     */
    async getStatsByEmployee(employeeId: number, startDate?: string, endDate?: string) {
        let query = `
            SELECT 
                COUNT(DISTINCT task_id) as total_tasks,
                SUM(hours_spent) as total_hours,
                AVG(progress_percent) as avg_progress,
                COUNT(*) as total_updates
            FROM ${this.tableName}
            WHERE employee_id = ?
        `;
        const params: any[] = [employeeId];

        if (startDate && endDate) {
            query += ` AND log_date BETWEEN ? AND ?`;
            params.push(startDate, endDate);
        }

        const result = await this.query(query, params);
        return result[0];
    }

    /**
     * Thống kê progress theo task
     */
    async getStatsByTask(taskId: number) {
        const query = `
            SELECT 
                COUNT(DISTINCT employee_id) as total_contributors,
                SUM(hours_spent) as total_hours,
                MAX(progress_percent) as latest_progress,
                COUNT(*) as total_updates,
                MIN(log_date) as first_update,
                MAX(log_date) as last_update
            FROM ${this.tableName}
            WHERE task_id = ?
        `;
        const result = await this.query(query, [taskId]);
        return result[0];
    }

    /**
     * Lấy danh sách employee đã làm việc trên task
     */
    async getTaskContributors(taskId: number) {
        const query = `
            SELECT DISTINCT
                e.id,
                e.full_name,
                e.email,
                e.avatar_url,
                SUM(tp.hours_spent) as total_hours,
                MAX(tp.log_date) as last_activity
            FROM ${this.tableName} tp
            INNER JOIN employees e ON tp.employee_id = e.id
            WHERE tp.task_id = ?
            GROUP BY e.id, e.full_name, e.email, e.avatar_url
            ORDER BY total_hours DESC
        `;
        return this.query(query, [taskId]);
    }

    /**
     * Tạo progress log mới
     */
    async addProgress(data: {
        taskId: number;
        employeeId: number;
        progressPercent: number;
        hoursSpent: number;
        comment?: string;
        attachment?: string;
        createdBy?: number;
    }) {
        // Kiểm tra progressPercent hợp lệ
        if (data.progressPercent < 0 || data.progressPercent > 100) {
            throw new Error('Progress percent must be between 0 and 100');
        }

        // Kiểm tra hoursSpent hợp lệ
        if (data.hoursSpent < 0) {
            throw new Error('Hours spent cannot be negative');
        }

        return this.create({
            task_id: data.taskId,
            employee_id: data.employeeId,
            progress_percent: data.progressPercent,
            hours_spent: data.hoursSpent,
            comment: data.comment,
            attachment: data.attachment,
            created_by: data.createdBy,
            log_date: new Date().toISOString()
        });
    }

    /**
     * Cập nhật progress log
     */
    async updateProgress(id: number, data: {
        progressPercent?: number;
        hoursSpent?: number;
        comment?: string;
        attachment?: string;
    }) {
        const updateData: any = {};

        if (data.progressPercent !== undefined) {
            if (data.progressPercent < 0 || data.progressPercent > 100) {
                throw new Error('Progress percent must be between 0 and 100');
            }
            updateData.progress_percent = data.progressPercent;
        }

        if (data.hoursSpent !== undefined) {
            if (data.hoursSpent < 0) {
                throw new Error('Hours spent cannot be negative');
            }
            updateData.hours_spent = data.hoursSpent;
        }

        if (data.comment !== undefined) updateData.comment = data.comment;
        if (data.attachment !== undefined) updateData.attachment = data.attachment;

        return this.update(id, updateData);
    }

    /**
     * Lấy báo cáo progress theo tuần
     */
    async getWeeklyReport(employeeId: number, weekStart: Date) {
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 7);

        const query = `
            SELECT 
                DATE(log_date) as date,
                task_id,
                progress_percent,
                hours_spent,
                comment,
                (
                    SELECT title FROM tasks WHERE id = task_progress.task_id
                ) as task_title
            FROM ${this.tableName}
            WHERE employee_id = ?
            AND log_date BETWEEN ? AND ?
            ORDER BY log_date DESC
        `;

        return this.query(query, [employeeId, weekStart.toISOString(), weekEnd.toISOString()]);
    }

    /**
     * Lấy báo cáo progress theo tháng
     */
    async getMonthlyReport(employeeId: number, month: number, year: number) {
        const query = `
            SELECT 
                strftime('%Y-%m-%d', log_date) as date,
                COUNT(DISTINCT task_id) as tasks_worked,
                SUM(hours_spent) as total_hours,
                AVG(progress_percent) as avg_progress,
                COUNT(*) as total_updates
            FROM ${this.tableName}
            WHERE employee_id = ?
            AND strftime('%m', log_date) = ?
            AND strftime('%Y', log_date) = ?
            GROUP BY strftime('%Y-%m-%d', log_date)
            ORDER BY date DESC
        `;

        return this.query(query, [employeeId, month.toString().padStart(2, '0'), year.toString()]);
    }

    /**
     * Lấy progress log theo attachment
     */
    async findByAttachment(hasAttachment: boolean = true) {
        if (hasAttachment) {
            return this.findByCondition('attachment IS NOT NULL AND attachment != ""');
        }
        return this.findByCondition('attachment IS NULL OR attachment = ""');
    }

    /**
     * Xóa progress log của task (khi xóa task)
     */
    async deleteByTaskId(taskId: number) {
        const query = `DELETE FROM ${this.tableName} WHERE task_id = ?`;
        return this.query(query, [taskId]);
    }

    /**
     * Xóa progress log của employee (khi xóa employee)
     */
    async deleteByEmployeeId(employeeId: number) {
        const query = `DELETE FROM ${this.tableName} WHERE employee_id = ?`;
        return this.query(query, [employeeId]);
    }

    /**
     * Lấy top employees có nhiều hours spent nhất
     */
    async getTopContributors(limit: number = 10, startDate?: string, endDate?: string) {
        let query = `
            SELECT 
                e.id,
                e.full_name,
                e.email,
                e.avatar_url,
                d.name as department_name,
                SUM(tp.hours_spent) as total_hours,
                COUNT(DISTINCT tp.task_id) as total_tasks,
                COUNT(*) as total_updates
            FROM ${this.tableName} tp
            INNER JOIN employees e ON tp.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
        `;

        const params: any[] = [];

        if (startDate && endDate) {
            query += ` WHERE tp.log_date BETWEEN ? AND ?`;
            params.push(startDate, endDate);
        }

        query += `
            GROUP BY e.id, e.full_name, e.email, e.avatar_url, d.name
            ORDER BY total_hours DESC
            LIMIT ?
        `;
        params.push(limit);

        return this.query(query, params);
    }

    /**
     * Lấy thống kê tiến độ trung bình theo task
     */
    async getAverageProgressByTask(taskIds: number[]) {
        if (taskIds.length === 0) return [];

        const placeholders = taskIds.map(() => '?').join(',');
        const query = `
            SELECT 
                task_id,
                AVG(progress_percent) as avg_progress,
                SUM(hours_spent) as total_hours,
                MAX(log_date) as last_update
            FROM ${this.tableName}
            WHERE task_id IN (${placeholders})
            GROUP BY task_id
        `;

        return this.query(query, taskIds);
    }

    /**
     * Kiểm tra xem employee đã log progress trong ngày chưa
     */
    async hasLoggedToday(taskId: number, employeeId: number) {
        const today = new Date().toISOString().split('T')[0];
        const query = `
            SELECT COUNT(*) as count
            FROM ${this.tableName}
            WHERE task_id = ? 
            AND employee_id = ?
            AND DATE(log_date) = ?
        `;
        const result = await this.query(query, [taskId, employeeId, today]);
        return result[0].count > 0;
    }

    /**
     * Lấy tổng hợp progress cho dashboard
     */
    async getDashboardStats(startDate: string, endDate: string) {
        const query = `
            SELECT 
                COUNT(DISTINCT employee_id) as active_employees,
                COUNT(DISTINCT task_id) as active_tasks,
                SUM(hours_spent) as total_hours,
                AVG(progress_percent) as avg_progress,
                COUNT(*) as total_updates,
                MAX(log_date) as latest_activity
            FROM ${this.tableName}
            WHERE log_date BETWEEN ? AND ?
        `;
        const result = await this.query(query, [startDate, endDate]);
        return result[0];
    }
}

export default new TaskProgressRepository();