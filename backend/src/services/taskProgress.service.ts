// backend/src/services/taskProgress.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { TaskProgressRepository } from '../repositories/taskProgress.repository';
import { TaskRepository } from '../repositories/task.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { TaskProgress } from '../types';

export interface CreateProgressData {
    taskId: number;
    employeeId: number;
    progressPercent: number;
    hoursSpent: number;
    comment?: string;
    attachment?: string;
    createdBy?: number;
}

export interface UpdateProgressData extends Partial<CreateProgressData> {
    logDate?: string;
}

export interface ProgressStats {
    total_updates: number;
    total_hours: number;
    average_progress: number;
    average_hours_per_update: number;
    by_employee: Array<{
        employee_id: number;
        employee_name: string;
        updates: number;
        total_hours: number;
        avg_progress: number;
    }>;
    by_task: Array<{
        task_id: number;
        task_title: string;
        updates: number;
        total_hours: number;
        latest_progress: number;
    }>;
    by_date: Array<{
        date: string;
        updates: number;
        hours: number;
    }>;
}

export interface ProgressReport {
    task_id: number;
    task_title: string;
    task_code: string;
    assignee_name?: string;
    start_date?: string;
    due_date?: string;
    current_progress: number;
    total_hours_spent: number;
    estimated_hours?: number;
    hours_remaining?: number;
    efficiency?: number;
    updates: Array<{
        date: string;
        progress: number;
        hours: number;
        comment: string;
        employee_name: string;
    }>;
    trend: Array<{
        date: string;
        progress: number;
        hours: number;
    }>;
}

export class TaskProgressService extends BaseService<TaskProgress> {
    constructor(
        private taskProgressRepository: TaskProgressRepository,
        private taskRepository?: TaskRepository,
        private employeeRepository?: EmployeeRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(taskProgressRepository);
    }

    // ==================== PROGRESS LOGGING ====================

    /**
     * Log tiến độ task
     */
    async logProgress(data: CreateProgressData): Promise<TaskProgress> {
        // Validate task exists
        if (this.taskRepository) {
            const task = await this.taskRepository.findById(data.taskId);
            if (!task) {
                throw new Error(`Task with id ${data.taskId} not found`);
            }

            // Check if task is completed
            if (task.status === 'completed') {
                throw new Error('Cannot log progress for a completed task');
            }
        }

        // Validate employee exists
        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(data.employeeId);
            if (!employee) {
                throw new Error(`Employee with id ${data.employeeId} not found`);
            }
        }

        // Validate progress percent
        if (data.progressPercent < 0 || data.progressPercent > 100) {
            throw new Error('Progress percent must be between 0 and 100');
        }

        // Validate hours spent
        if (data.hoursSpent < 0) {
            throw new Error('Hours spent cannot be negative');
        }

        // Check if already logged today
        const hasLoggedToday = await this.taskProgressRepository.hasLoggedToday(
            data.taskId,
            data.employeeId
        );

        if (hasLoggedToday) {
            throw new Error('You have already logged progress for this task today');
        }

        // Get previous progress to calculate increment
        const latestProgress = await this.taskProgressRepository.getLatestProgress(data.taskId);
        const previousProgress = latestProgress?.progress_percent || 0;

        if (data.progressPercent < previousProgress) {
            throw new Error(`Progress cannot decrease from ${previousProgress}% to ${data.progressPercent}%`);
        }

        // Create progress log
        const progressId = await this.taskProgressRepository.addProgress({
            taskId: data.taskId,
            employeeId: data.employeeId,
            progressPercent: data.progressPercent,
            hoursSpent: data.hoursSpent,
            comment: data.comment,
            attachment: data.attachment,
            createdBy: data.createdBy
        });

        const newProgress = await this.taskProgressRepository.findById(progressId);

        // Update task progress and actual hours
        if (this.taskRepository) {
            await this.taskRepository.updateProgress(data.taskId, data.progressPercent);

            if (data.hoursSpent > 0) {
                await this.taskRepository.updateActualHours(data.taskId, data.hoursSpent);
            }
        }

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'LOG_TASK_PROGRESS',
                entity_type: 'task_progress',
                entity_id: progressId,
                new_values: JSON.stringify(data)
            });
        }

        // Send notification for significant progress
        if (this.notificationService && this.taskRepository) {
            const task = await this.taskRepository.findById(data.taskId);
            if (task && task.assignee_id && task.assignee_id !== data.employeeId) {
                const progressIncrease = data.progressPercent - previousProgress;
                if (progressIncrease >= 20) {
                    await this.notificationService.sendToUser({
                        userId: task.assignee_id,
                        title: 'Task Progress Update',
                        content: `${await this.getEmployeeName(data.employeeId)} has made significant progress on task "${task.title}" (${previousProgress}% → ${data.progressPercent}%)`,
                        type: 'info',
                        link: `/tasks/${data.taskId}`
                    });
                }
            }
        }

        return newProgress!;
    }

    /**
     * Cập nhật progress log
     */
    async updateProgressLog(id: number, data: UpdateProgressData, updatedBy?: number): Promise<TaskProgress | null> {
        const oldProgress = await this.taskProgressRepository.findById(id);
        if (!oldProgress) {
            throw new Error('Progress log not found');
        }

        // Cannot update old logs (older than 7 days)
        const logDate = new Date(oldProgress.log_date);
        const daysOld = (new Date().getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24);
        if (daysOld > 7) {
            throw new Error('Cannot update progress logs older than 7 days');
        }

        // Validate new progress percent
        if (data.progressPercent !== undefined && (data.progressPercent < 0 || data.progressPercent > 100)) {
            throw new Error('Progress percent must be between 0 and 100');
        }

        // Get next log to check consistency
        const allLogs = await this.taskProgressRepository.findByTaskId(oldProgress.task_id);
        const currentIndex = allLogs.findIndex(l => l.id === id);
        const nextLog = currentIndex > 0 ? allLogs[currentIndex - 1] : null;

        if (
            nextLog &&
            data.progressPercent !== undefined &&
            data.progressPercent > (nextLog.progress_percent ?? 100) // default = 100
        ) {
            throw new Error(`Progress cannot exceed next log's progress (${nextLog.progress_percent ?? 100}%)`);
        }

        // Update progress log
        const updated = await this.taskProgressRepository.updateProgress(id, {
            progressPercent: data.progressPercent,
            hoursSpent: data.hoursSpent,
            comment: data.comment,
            attachment: data.attachment
        });

        if (!updated) {
            throw new Error('Failed to update progress log');
        }

        // Recalculate task progress based on latest log
        if (this.taskRepository && data.progressPercent !== undefined) {
            const latestLog = await this.taskProgressRepository.getLatestProgress(oldProgress.task_id);
            if (latestLog && latestLog.id === id) {
                await this.taskRepository.updateProgress(oldProgress.task_id, data.progressPercent);
            }
        }

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_TASK_PROGRESS_LOG',
                'task_progress',
                id,
                oldProgress,
                { ...oldProgress, ...data }
            );
        }

        return this.taskProgressRepository.findById(id);
    }

    /**
     * Xóa progress log
     */
    async deleteProgressLog(id: number, deletedBy?: number): Promise<boolean> {
        const progress = await this.taskProgressRepository.findById(id);
        if (!progress) {
            throw new Error('Progress log not found');
        }

        // Cannot delete old logs (older than 7 days)
        const logDate = new Date(progress.log_date);
        const daysOld = (new Date().getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24);
        if (daysOld > 7) {
            throw new Error('Cannot delete progress logs older than 7 days');
        }

        const deleted = await this.taskProgressRepository.delete(id);

        // Recalculate task progress based on previous log
        if (this.taskRepository && deleted) {
            const latestLog = await this.taskProgressRepository.getLatestProgress(progress.task_id);
            const newProgress = latestLog?.progress_percent || 0;
            await this.taskRepository.updateProgress(progress.task_id, newProgress);
        }

        // Log activity
        if (this.activityLogService && deletedBy && deleted) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_TASK_PROGRESS_LOG',
                entity_type: 'task_progress',
                entity_id: id,
                old_values: JSON.stringify(progress)
            });
        }

        return deleted;
    }

    // ==================== BULK OPERATIONS ====================

    /**
     * Log progress cho nhiều task cùng lúc
     */
    async bulkLogProgress(logs: CreateProgressData[]): Promise<{
        success: TaskProgress[];
        failed: { data: CreateProgressData; error: string }[];
    }> {
        const success: TaskProgress[] = [];
        const failed: { data: CreateProgressData; error: string }[] = [];

        for (const log of logs) {
            try {
                const result = await this.logProgress(log);
                success.push(result);
            } catch (error: any) {
                failed.push({
                    data: log,
                    error: error.message
                });
            }
        }

        return { success, failed };
    }

    /**
     * Log progress hàng loạt cho một task (nhiều người)
     */
    async bulkTeamProgress(taskId: number, progresses: Array<{
        employeeId: number;
        progressPercent: number;
        hoursSpent: number;
        comment?: string;
    }>, createdBy?: number): Promise<{
        success: TaskProgress[];
        failed: { employeeId: number; error: string }[];
    }> {
        const success: TaskProgress[] = [];
        const failed: { employeeId: number; error: string }[] = [];

        for (const prog of progresses) {
            try {
                const result = await this.logProgress({
                    taskId,
                    employeeId: prog.employeeId,
                    progressPercent: prog.progressPercent,
                    hoursSpent: prog.hoursSpent,
                    comment: prog.comment,
                    createdBy
                });
                success.push(result);
            } catch (error: any) {
                failed.push({
                    employeeId: prog.employeeId,
                    error: error.message
                });
            }
        }

        // Calculate average progress from all team members
        if (success.length > 0 && this.taskRepository) {
            const avgProgress = success.reduce(
                (sum, p) => sum + (p.progress_percent ?? 0),
                0
            ) / success.length;

            await this.taskRepository.updateProgress(taskId, Math.round(avgProgress));
        }

        return { success, failed };
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy lịch sử progress của task
     */
    async getTaskProgressHistory(taskId: number): Promise<TaskProgress[]> {
        return this.taskProgressRepository.findByTaskId(taskId);
    }

    /**
     * Lấy progress theo employee
     */
    async getEmployeeProgressHistory(employeeId: number): Promise<TaskProgress[]> {
        return this.taskProgressRepository.findByEmployeeId(employeeId);
    }

    /**
     * Lấy progress mới nhất của task
     */
    async getLatestTaskProgress(taskId: number): Promise<TaskProgress | null> {
        return this.taskProgressRepository.getLatestProgress(taskId);
    }

    /**
     * Lấy tổng số giờ đã làm của task
     */
    async getTotalTaskHours(taskId: number): Promise<number> {
        return this.taskProgressRepository.getTotalHoursSpent(taskId);
    }

    /**
     * Lấy tổng số giờ của employee trên task
     */
    async getEmployeeHoursOnTask(taskId: number, employeeId: number): Promise<number> {
        return this.taskProgressRepository.getEmployeeHoursOnTask(taskId, employeeId);
    }

    /**
     * Lấy danh sách người đóng góp cho task
     */
    async getTaskContributors(taskId: number): Promise<any[]> {
        return this.taskProgressRepository.getTaskContributors(taskId);
    }

    /**
     * Lấy progress timeline (cho biểu đồ)
     */
    async getProgressTimeline(taskId: number): Promise<any[]> {
        return this.taskProgressRepository.getProgressTimeline(taskId);
    }

    /**
     * Lấy báo cáo chi tiết của task
     */
    async getTaskProgressReport(taskId: number): Promise<ProgressReport | null> {
        if (!this.taskRepository) {
            throw new Error('TaskRepository not initialized');
        }

        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            return null;
        }

        const updates = await this.taskProgressRepository.getProgressTimeline(taskId);
        const totalHours = await this.getTotalTaskHours(taskId);

        let assigneeName = '';
        if (task.assignee_id && this.employeeRepository) {
            const assignee = await this.employeeRepository.findById(task.assignee_id);
            if (assignee) assigneeName = assignee.full_name;
        }

        const trend = updates.map(u => ({
            date: u.log_date.split('T')[0],
            progress: u.progress_percent,
            hours: u.hours_spent
        }));

        const hoursRemaining = task.estimated_hours
            ? Math.max(0, task.estimated_hours - totalHours)
            : undefined;

        const efficiency = task.estimated_hours && totalHours > 0
            ? (task.estimated_hours / totalHours) * 100
            : undefined;

        return {
            task_id: task.id,
            task_title: task.title,
            task_code: task.task_code,
            assignee_name: assigneeName,
            start_date: task.start_date,
            due_date: task.due_date,
            current_progress: task.completion_percent || 0,
            total_hours_spent: totalHours,
            estimated_hours: task.estimated_hours,
            hours_remaining: hoursRemaining,
            efficiency: efficiency,
            updates: updates.map(u => ({
                date: u.log_date,
                progress: u.progress_percent,
                hours: u.hours_spent,
                comment: u.comment || '',
                employee_name: u.employee_name || ''
            })),
            trend
        };
    }

    /**
     * Lấy báo cáo progress của employee
     */
    async getEmployeeProgressReport(
        employeeId: number,
        startDate?: string,
        endDate?: string
    ): Promise<any> {
        let progresses = await this.taskProgressRepository.findByEmployeeId(employeeId);

        if (startDate && endDate) {
            progresses = progresses.filter(p =>
                p.log_date >= startDate && p.log_date <= endDate
            );
        }

        const taskMap = new Map<number, {
            task_id: number;
            task_title: string;
            total_hours: number;
            progress_updates: number;
            latest_progress: number;
        }>();

        for (const progress of progresses) {
            if (!taskMap.has(progress.task_id)) {
                let taskTitle = `Task ${progress.task_id}`;
                if (this.taskRepository) {
                    const task = await this.taskRepository.findById(progress.task_id);
                    if (task) taskTitle = task.title;
                }
                taskMap.set(progress.task_id, {
                    task_id: progress.task_id,
                    task_title: taskTitle,
                    total_hours: 0,
                    progress_updates: 0,
                    latest_progress: 0
                });
            }

            const taskStats = taskMap.get(progress.task_id)!;
            taskStats.total_hours += (progress.hours_spent ?? 0);
            taskStats.progress_updates++;
            taskStats.latest_progress = Math.max(taskStats.latest_progress, (progress.progress_percent ?? 0));
        }

        const totalHours = progresses.reduce((sum, p) => sum + (p.hours_spent ?? 0), 0);
        const totalUpdates = progresses.length;
        const avgProgress = progresses.length > 0
            ? progresses.reduce((sum, p) => sum + (p.progress_percent ?? 0), 0) / progresses.length
            : 0;

        let employeeName = '';
        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(employeeId);
            if (employee) employeeName = employee.full_name;
        }

        return {
            employee_id: employeeId,
            employee_name: employeeName,
            period: { startDate, endDate },
            summary: {
                total_updates: totalUpdates,
                total_hours: totalHours,
                average_progress: avgProgress,
                average_hours_per_update: totalUpdates > 0 ? totalHours / totalUpdates : 0,
                tasks_worked: taskMap.size
            },
            by_task: Array.from(taskMap.values()),
            daily_breakdown: this.groupProgressByDate(progresses)
        };
    }

    /**
     * Lấy thống kê progress tổng quan
     */
    async getProgressStats(startDate?: string, endDate?: string): Promise<ProgressStats> {
        let allProgress = await this.taskProgressRepository.findAll();

        if (startDate && endDate) {
            allProgress = allProgress.filter(p =>
                p.log_date >= startDate && p.log_date <= endDate
            );
        }

        const stats: ProgressStats = {
            total_updates: allProgress.length,
            total_hours: 0,
            average_progress: 0,
            average_hours_per_update: 0,
            by_employee: [],
            by_task: [],
            by_date: []
        };

        // Calculate totals
        let totalProgress = 0;
        for (const progress of allProgress) {
            stats.total_hours += (progress.hours_spent ?? 0);
            totalProgress += (progress.progress_percent ?? 0);
        }

        stats.average_progress = allProgress.length > 0 ? totalProgress / allProgress.length : 0;
        stats.average_hours_per_update = allProgress.length > 0 ? stats.total_hours / allProgress.length : 0;

        // Group by employee
        const employeeMap = new Map<number, {
            employee_id: number;
            employee_name: string;
            updates: number;
            total_hours: number;
            total_progress: number;
        }>();

        for (const progress of allProgress) {
            if (!employeeMap.has(progress.employee_id)) {
                let employeeName = `Employee ${progress.employee_id}`;
                if (this.employeeRepository) {
                    const employee = await this.employeeRepository.findById(progress.employee_id);
                    if (employee) employeeName = employee.full_name;
                }
                employeeMap.set(progress.employee_id, {
                    employee_id: progress.employee_id,
                    employee_name: employeeName,
                    updates: 0,
                    total_hours: 0,
                    total_progress: 0
                });
            }

            const emp = employeeMap.get(progress.employee_id)!;
            emp.updates++;
            emp.total_hours += (progress.hours_spent ?? 0);
            emp.total_progress += (progress.progress_percent ?? 0);
        }

        stats.by_employee = Array.from(employeeMap.values()).map(emp => ({
            employee_id: emp.employee_id,
            employee_name: emp.employee_name,
            updates: emp.updates,
            total_hours: emp.total_hours,
            avg_progress: emp.updates > 0 ? emp.total_progress / emp.updates : 0
        })).sort((a, b) => b.total_hours - a.total_hours);

        // Group by task
        const taskMap = new Map<number, {
            task_id: number;
            task_title: string;
            updates: number;
            total_hours: number;
            latest_progress: number;
        }>();

        for (const progress of allProgress) {
            if (!taskMap.has(progress.task_id)) {
                let taskTitle = `Task ${progress.task_id}`;
                if (this.taskRepository) {
                    const task = await this.taskRepository.findById(progress.task_id);
                    if (task) taskTitle = task.title;
                }
                taskMap.set(progress.task_id, {
                    task_id: progress.task_id,
                    task_title: taskTitle,
                    updates: 0,
                    total_hours: 0,
                    latest_progress: 0
                });
            }

            const task = taskMap.get(progress.task_id)!;
            task.updates++;
            task.total_hours += (progress.hours_spent ?? 0);
            task.latest_progress = Math.max(task.latest_progress, (progress.progress_percent ?? 0));
        }

        stats.by_task = Array.from(taskMap.values())
            .sort((a, b) => b.total_hours - a.total_hours)
            .slice(0, 20);

        // Group by date
        stats.by_date = this.groupProgressByDate(allProgress);

        return stats;
    }

    /**
     * Lấy top contributors (người đóng góp nhiều nhất)
     */
    async getTopContributors(limit: number = 10, startDate?: string, endDate?: string): Promise<any[]> {
        return this.taskProgressRepository.getTopContributors(limit, startDate, endDate);
    }

    /**
     * Lấy dashboard stats
     */
    async getDashboardStats(startDate: string, endDate: string): Promise<any> {
        return this.taskProgressRepository.getDashboardStats(startDate, endDate);
    }

    // ==================== HELPER METHODS ====================

    /**
     * Group progress by date
     */
    private groupProgressByDate(progresses: TaskProgress[]): Array<{
        date: string;
        updates: number;
        hours: number;
    }> {
        const dateMap = new Map<string, { updates: number; hours: number }>();

        for (const progress of progresses) {
            const date = progress.log_date.split('T')[0];
            if (!dateMap.has(date)) {
                dateMap.set(date, { updates: 0, hours: 0 });
            }
            const day = dateMap.get(date)!;
            day.updates++;
            day.hours += (progress.hours_spent ?? 0);
        }

        return Array.from(dateMap.entries())
            .map(([date, data]) => ({
                date,
                updates: data.updates,
                hours: data.hours
            }))
            .sort((a, b) => a.date.localeCompare(b.date));
    }

    /**
     * Get employee name
     */
    private async getEmployeeName(employeeId: number): Promise<string> {
        if (!this.employeeRepository) return `Employee ${employeeId}`;

        const employee = await this.employeeRepository.findById(employeeId);
        return employee?.full_name || `Employee ${employeeId}`;
    }

    /**
     * Export progress logs to CSV
     */
    async exportToCsv(taskId?: number, startDate?: string, endDate?: string): Promise<string> {
        let progresses: TaskProgress[];

        if (taskId) {
            progresses = await this.taskProgressRepository.findByTaskId(taskId);
        } else if (startDate && endDate) {
            progresses = await this.taskProgressRepository.findByDateRange(startDate, endDate);
        } else {
            progresses = await this.taskProgressRepository.findAll();
        }

        if (progresses.length === 0) return '';

        const headers = [
            'ID', 'Task ID', 'Task Title', 'Employee ID', 'Employee Name',
            'Progress %', 'Hours Spent', 'Comment', 'Log Date'
        ];

        const rows: any[] = [];
        for (const progress of progresses) {
            let taskTitle = `Task ${progress.task_id}`;
            if (this.taskRepository) {
                const task = await this.taskRepository.findById(progress.task_id);
                if (task) taskTitle = task.title;
            }

            let employeeName = `Employee ${progress.employee_id}`;
            if (this.employeeRepository) {
                const employee = await this.employeeRepository.findById(progress.employee_id);
                if (employee) employeeName = employee.full_name;
            }

            rows.push([
                progress.id,
                progress.task_id,
                taskTitle,
                progress.employee_id,
                employeeName,
                progress.progress_percent,
                progress.hours_spent,
                progress.comment || '',
                progress.log_date
            ]);
        }

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Get paginated progress logs
     */
    async getPaginatedProgress(
        page: number = 1,
        limit: number = 20,
        filters?: {
            taskId?: number;
            employeeId?: number;
            fromDate?: string;
            toDate?: string;
        }
    ): Promise<PaginateResult<TaskProgress>> {
        let condition = '1';
        const params: any[] = [];

        if (filters?.taskId) {
            condition += ' AND task_id = ?';
            params.push(filters.taskId);
        }

        if (filters?.employeeId) {
            condition += ' AND employee_id = ?';
            params.push(filters.employeeId);
        }

        if (filters?.fromDate) {
            condition += ' AND log_date >= ?';
            params.push(filters.fromDate);
        }

        if (filters?.toDate) {
            condition += ' AND log_date <= ?';
            params.push(filters.toDate);
        }

        return this.paginate({
            page,
            limit,
            condition,
            params,
            orderBy: 'log_date DESC'
        });
    }

    /**
     * Get weekly progress report for employee
     */
    async getWeeklyReport(employeeId: number, weekStart: Date): Promise<any> {
        return this.taskProgressRepository.getWeeklyReport(employeeId, weekStart);
    }

    /**
     * Get monthly progress report for employee
     */
    async getMonthlyReport(employeeId: number, month: number, year: number): Promise<any> {
        return this.taskProgressRepository.getMonthlyReport(employeeId, month, year);
    }

    /**
     * Get average progress by task
     */
    async getAverageProgressByTask(taskIds: number[]): Promise<any[]> {
        return this.taskProgressRepository.getAverageProgressByTask(taskIds);
    }

    /**
     * Check if employee has logged today
     */
    async hasLoggedToday(taskId: number, employeeId: number): Promise<boolean> {
        return this.taskProgressRepository.hasLoggedToday(taskId, employeeId);
    }

    /**
     * Clean up old progress logs (archive)
     */
    async archiveOldLogs(daysToKeep: number = 90): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

        const oldLogs = await this.taskProgressRepository.findByDateRange(
            '2000-01-01',
            cutoffDate.toISOString().split('T')[0]
        );

        let archivedCount = 0;
        for (const log of oldLogs) {
            // Instead of deleting, we could move to an archive table
            // For now, we'll just delete them
            const deleted = await this.taskProgressRepository.delete(log.id);
            if (deleted) archivedCount++;
        }

        return archivedCount;
    }
}

export default TaskProgressService;