// backend/src/controllers/taskProgress.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { TaskProgressService } from '../services/taskProgress.service';
import { TaskProgress } from '../types';

export class TaskProgressController extends BaseController<TaskProgress> {
    private taskProgressService: TaskProgressService;

    constructor(taskProgressService: TaskProgressService) {
        super(taskProgressService);
        this.taskProgressService = taskProgressService;
    }

    // ==================== PROGRESS LOGGING ====================

    /**
     * Log tiến độ task
     * POST /api/task-progress
     */
    async logProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const progress = await this.taskProgressService.logProgress({
                taskId: req.body.taskId,
                employeeId: req.user?.employeeId || req.body.employeeId,
                progressPercent: req.body.progressPercent,
                hoursSpent: req.body.hoursSpent,
                comment: req.body.comment,
                attachment: req.body.attachment,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: progress,
                message: 'Progress logged successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật progress log
     * PUT /api/task-progress/:id
     */
    async updateProgressLog(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const progress = await this.taskProgressService.updateProgressLog(
                id,
                {
                    progressPercent: req.body.progressPercent,
                    hoursSpent: req.body.hoursSpent,
                    comment: req.body.comment,
                    attachment: req.body.attachment
                },
                req.user?.id
            );

            if (!progress) {
                return res.status(404).json({
                    success: false,
                    message: 'Progress log not found'
                });
            }

            res.json({
                success: true,
                data: progress,
                message: 'Progress log updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa progress log
     * DELETE /api/task-progress/:id
     */
    async deleteProgressLog(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const deleted = await this.taskProgressService.deleteProgressLog(id, req.user?.id);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Progress log not found or cannot be deleted'
                });
            }

            res.json({
                success: true,
                message: 'Progress log deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết progress log
     * GET /api/task-progress/:id
     */
    async getProgressLogById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const progress = await this.taskProgressService.findById(id);

            if (!progress) {
                return res.status(404).json({
                    success: false,
                    message: 'Progress log not found'
                });
            }

            res.json({
                success: true,
                data: progress
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả progress logs
     * GET /api/task-progress
     */
    async getAllProgressLogs(req: Request, res: Response, next: NextFunction) {
        try {
            const logs = await this.taskProgressService.findAll();
            res.json({
                success: true,
                data: logs,
                count: logs.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== BULK OPERATIONS ====================

    /**
     * Log progress cho nhiều task cùng lúc
     * POST /api/task-progress/bulk
     */
    async bulkLogProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const logs = req.body.logs || [];
            const result = await this.taskProgressService.bulkLogProgress(logs);

            res.status(201).json({
                success: true,
                data: result,
                message: `Created ${result.success.length} progress logs, ${result.failed.length} failed`
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Log progress cho cả team trên một task
     * POST /api/task-progress/team/:taskId
     */
    async bulkTeamProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const { progresses } = req.body;

            if (!progresses || !Array.isArray(progresses)) {
                return res.status(400).json({
                    success: false,
                    message: 'progresses array is required'
                });
            }

            const result = await this.taskProgressService.bulkTeamProgress(
                taskId,
                progresses,
                req.user?.id
            );

            res.status(201).json({
                success: true,
                data: result,
                message: `Created ${result.success.length} progress logs, ${result.failed.length} failed`
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy lịch sử progress của task
     * GET /api/task-progress/task/:taskId
     */
    async getTaskProgressHistory(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const history = await this.taskProgressService.getTaskProgressHistory(taskId);

            res.json({
                success: true,
                data: history,
                count: history.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy progress theo employee
     * GET /api/task-progress/employee/:employeeId
     */
    async getEmployeeProgressHistory(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const history = await this.taskProgressService.getEmployeeProgressHistory(employeeId);

            res.json({
                success: true,
                data: history,
                count: history.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy progress của tôi
     * GET /api/task-progress/my-progress
     */
    async getMyProgressHistory(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const history = await this.taskProgressService.getEmployeeProgressHistory(employeeId);

            res.json({
                success: true,
                data: history,
                count: history.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy progress mới nhất của task
     * GET /api/task-progress/task/:taskId/latest
     */
    async getLatestTaskProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const progress = await this.taskProgressService.getLatestTaskProgress(taskId);

            res.json({
                success: true,
                data: progress
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tổng số giờ đã làm của task
     * GET /api/task-progress/task/:taskId/total-hours
     */
    async getTotalTaskHours(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const totalHours = await this.taskProgressService.getTotalTaskHours(taskId);

            res.json({
                success: true,
                data: { taskId, total_hours: totalHours }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tổng số giờ của employee trên task
     * GET /api/task-progress/task/:taskId/employee/:employeeId/hours
     */
    async getEmployeeHoursOnTask(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const employeeId = Number(req.params.employeeId);
            const hours = await this.taskProgressService.getEmployeeHoursOnTask(taskId, employeeId);

            res.json({
                success: true,
                data: { taskId, employeeId, hours }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy danh sách người đóng góp cho task
     * GET /api/task-progress/task/:taskId/contributors
     */
    async getTaskContributors(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const contributors = await this.taskProgressService.getTaskContributors(taskId);

            res.json({
                success: true,
                data: contributors,
                count: contributors.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy progress timeline (cho biểu đồ)
     * GET /api/task-progress/task/:taskId/timeline
     */
    async getProgressTimeline(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const timeline = await this.taskProgressService.getProgressTimeline(taskId);

            res.json({
                success: true,
                data: timeline
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo chi tiết của task
     * GET /api/task-progress/task/:taskId/report
     */
    async getTaskProgressReport(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const report = await this.taskProgressService.getTaskProgressReport(taskId);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo progress của employee
     * GET /api/task-progress/employee/:employeeId/report
     */
    async getEmployeeProgressReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const { startDate, endDate } = req.query;

            const report = await this.taskProgressService.getEmployeeProgressReport(
                employeeId,
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo progress của tôi
     * GET /api/task-progress/my-report
     */
    async getMyProgressReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const { startDate, endDate } = req.query;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const report = await this.taskProgressService.getEmployeeProgressReport(
                employeeId,
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS ====================

    /**
     * Lấy thống kê progress tổng quan
     * GET /api/task-progress/stats
     */
    async getProgressStats(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;
            const stats = await this.taskProgressService.getProgressStats(
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy top contributors
     * GET /api/task-progress/top-contributors
     */
    async getTopContributors(req: Request, res: Response, next: NextFunction) {
        try {
            const limit = req.query.limit ? Number(req.query.limit) : 10;
            const { startDate, endDate } = req.query;

            const contributors = await this.taskProgressService.getTopContributors(
                limit,
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: contributors,
                limit
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dashboard stats
     * GET /api/task-progress/dashboard
     */
    async getDashboardStats(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const stats = await this.taskProgressService.getDashboardStats(
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: stats,
                period: { startDate, endDate }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy average progress by task
     * GET /api/task-progress/average-by-task
     */
    async getAverageProgressByTask(req: Request, res: Response, next: NextFunction) {
        try {
            const taskIds = req.query.taskIds
                ? (req.query.taskIds as string).split(',').map(Number)
                : [];

            if (taskIds.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'taskIds is required'
                });
            }

            const stats = await this.taskProgressService.getAverageProgressByTask(taskIds);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== WEEKLY/MONTHLY REPORTS ====================

    /**
     * Lấy báo cáo tuần của employee
     * GET /api/task-progress/employee/:employeeId/weekly
     */
    async getWeeklyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const weekStart = req.query.weekStart
                ? new Date(req.query.weekStart as string)
                : new Date();

            const report = await this.taskProgressService.getWeeklyReport(employeeId, weekStart);

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo tuần của tôi
     * GET /api/task-progress/my-weekly
     */
    async getMyWeeklyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const weekStart = req.query.weekStart
                ? new Date(req.query.weekStart as string)
                : new Date();

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const report = await this.taskProgressService.getWeeklyReport(employeeId, weekStart);

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo tháng của employee
     * GET /api/task-progress/employee/:employeeId/monthly
     */
    async getMonthlyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const report = await this.taskProgressService.getMonthlyReport(employeeId, month, year);

            res.json({
                success: true,
                data: report,
                month,
                year
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo tháng của tôi
     * GET /api/task-progress/my-monthly
     */
    async getMyMonthlyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const report = await this.taskProgressService.getMonthlyReport(employeeId, month, year);

            res.json({
                success: true,
                data: report,
                month,
                year
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== CHECK METHODS ====================

    /**
     * Kiểm tra đã log progress trong ngày chưa
     * GET /api/task-progress/task/:taskId/employee/:employeeId/check-today
     */
    async hasLoggedToday(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const employeeId = Number(req.params.employeeId);

            const hasLogged = await this.taskProgressService.hasLoggedToday(taskId, employeeId);

            res.json({
                success: true,
                data: { taskId, employeeId, has_logged_today: hasLogged }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Kiểm tra tôi đã log progress trong ngày chưa
     * GET /api/task-progress/task/:taskId/my-check-today
     */
    async hasMyLoggedToday(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const hasLogged = await this.taskProgressService.hasLoggedToday(taskId, employeeId);

            res.json({
                success: true,
                data: { taskId, employeeId, has_logged_today: hasLogged }
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== CLEANUP ====================

    /**
     * Archive old logs (admin only)
     * POST /api/task-progress/archive
     */
    async archiveOldLogs(req: Request, res: Response, next: NextFunction) {
        try {
            const daysToKeep = req.body.daysToKeep ? Number(req.body.daysToKeep) : 90;
            const archivedCount = await this.taskProgressService.archiveOldLogs(daysToKeep);

            res.json({
                success: true,
                message: `Archived ${archivedCount} old progress logs`,
                count: archivedCount,
                daysToKeep
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    /**
     * Export progress logs ra CSV
     * GET /api/task-progress/export/csv
     */
    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = req.query.taskId ? Number(req.query.taskId) : undefined;
            const { startDate, endDate } = req.query;

            const csv = await this.taskProgressService.exportToCsv(
                taskId,
                startDate as string,
                endDate as string
            );

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=task_progress${taskId ? `_task_${taskId}` : ''}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Export progress của tôi ra CSV
     * GET /api/task-progress/my-export/csv
     */
    async exportMyProgressToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const { startDate, endDate } = req.query;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const report = await this.taskProgressService.getEmployeeProgressReport(
                employeeId,
                startDate as string,
                endDate as string
            );

            // Convert to CSV
            const headers = ['Date', 'Task ID', 'Task Title', 'Progress %', 'Hours Spent', 'Comment'];
            const rows = report.updates?.map((update: any) => [
                update.date,
                update.task_id,
                update.task_title,
                update.progress,
                update.hours,
                update.comment || ''
            ]) || [];

            const csv = [headers, ...rows]
                .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
                .join('\n');

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=my_progress.csv');
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách progress logs có phân trang
     * GET /api/task-progress/paginated
     */
    async getPaginatedProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                taskId: req.query.taskId ? Number(req.query.taskId) : undefined,
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const result = await this.taskProgressService.getPaginatedProgress(page, limit, filters);

            res.json({
                success: true,
                data: result
            });
        } catch (err: any) {
            next(err);
        }
    }
}

export default TaskProgressController;