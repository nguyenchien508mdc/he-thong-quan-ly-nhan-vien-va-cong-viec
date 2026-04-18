// backend/src/controllers/task.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { TaskService } from '../services/task.service';
import { Task } from '../types';

export class TaskController extends BaseController<Task> {
    private taskService: TaskService;

    constructor(taskService: TaskService) {
        super(taskService);
        this.taskService = taskService;
    }

    // ==================== TASK MANAGEMENT ====================

    /**
     * Tạo task mới
     * POST /api/tasks
     */
    async createTask(req: Request, res: Response, next: NextFunction) {
        try {
            const task = await this.taskService.createTask({
                ...req.body,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: task,
                message: 'Task created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật task
     * PUT /api/tasks/:id
     */
    async updateTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const task = await this.taskService.updateTask(
                id,
                req.body,
                req.user?.id
            );

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa task
     * DELETE /api/tasks/:id
     */
    async deleteTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const force = req.query.force === 'true';

            const deleted = await this.taskService.deleteTask(id, force, req.user?.id);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found or cannot be deleted'
                });
            }

            res.json({
                success: true,
                message: 'Task deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết task
     * GET /api/tasks/:id
     */
    async getTaskById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const task = await this.taskService.findById(id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả task
     * GET /api/tasks
     */
    async getAllTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const tasks = await this.taskService.findAll();
            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== DETAILED QUERIES ====================

    /**
     * Lấy chi tiết task kèm thông tin liên quan
     * GET /api/tasks/:id/details
     */
    async getTaskDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const details = await this.taskService.getTaskDetails(id);

            if (!details) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: details
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task tree (hierarchical)
     * GET /api/tasks/:id/tree
     */
    async getTaskTree(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const tree = await this.taskService.getTaskTree(id);

            if (!tree) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: tree
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task theo project
     * GET /api/tasks/project/:projectId
     */
    async getTasksByProject(req: Request, res: Response, next: NextFunction) {
        try {
            const projectId = Number(req.params.projectId);
            const tasks = await this.taskService.getTasksByProject(projectId);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task theo assignee
     * GET /api/tasks/assignee/:assigneeId
     */
    async getTasksByAssignee(req: Request, res: Response, next: NextFunction) {
        try {
            const assigneeId = Number(req.params.assigneeId);
            const tasks = await this.taskService.getTasksByAssignee(assigneeId);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task của tôi
     * GET /api/tasks/my-tasks
     */
    async getMyTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const tasks = await this.taskService.getTasksByAssignee(employeeId);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task theo reviewer
     * GET /api/tasks/reviewer/:reviewerId
     */
    async getTasksByReviewer(req: Request, res: Response, next: NextFunction) {
        try {
            const reviewerId = Number(req.params.reviewerId);
            const tasks = await this.taskService.getTasksByReviewer(reviewerId);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task pending (chưa hoàn thành)
     * GET /api/tasks/pending
     */
    async getPendingTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const tasks = await this.taskService.getPendingTasks();

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task quá hạn
     * GET /api/tasks/overdue
     */
    async getOverdueTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const tasks = await this.taskService.getOverdueTasks();

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task sắp đến hạn
     * GET /api/tasks/upcoming
     */
    async getUpcomingTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const days = req.query.days ? Number(req.query.days) : 7;
            const tasks = await this.taskService.getUpcomingTasks(days);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length,
                days
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task cần review
     * GET /api/tasks/needs-review
     */
    async getTasksNeedingReview(req: Request, res: Response, next: NextFunction) {
        try {
            const tasks = await this.taskService.getTasksNeedingReview();

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task theo priority
     * GET /api/tasks/priority/:priority
     */
    async getTasksByPriority(req: Request<{ priority: string }>, res: Response, next: NextFunction) {
        try {
            const { priority } = req.params;
            const tasks = await this.taskService.getTasksByPriority(priority);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task theo type
     * GET /api/tasks/type/:taskType
     */
    async getTasksByType(req: Request<{ taskType: string }>, res: Response, next: NextFunction) {
        try {
            const { taskType } = req.params;
            const tasks = await this.taskService.getTasksByType(taskType);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task theo tag
     * GET /api/tasks/tag/:tag
     */
    async getTasksByTag(req: Request<{ tag: string }>, res: Response, next: NextFunction) {
        try {
            const { tag } = req.params;
            const tasks = await this.taskService.getTasksByTag(tag);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATUS MANAGEMENT ====================

    /**
     * Gán task cho nhân viên
     * POST /api/tasks/:id/assign
     */
    async assignTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { assigneeId } = req.body;

            if (!assigneeId) {
                return res.status(400).json({
                    success: false,
                    message: 'assigneeId is required'
                });
            }

            const task = await this.taskService.assignTask(id, assigneeId, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task assigned successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Bắt đầu task
     * POST /api/tasks/:id/start
     */
    async startTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const task = await this.taskService.startTask(id, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task started'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi task đi review
     * POST /api/tasks/:id/submit-review
     */
    async submitForReview(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const task = await this.taskService.submitForReview(id, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task submitted for review'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Approve task (reviewer)
     * POST /api/tasks/:id/approve
     */
    async approveTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { comments } = req.body;
            const reviewerId = req.user?.employeeId;

            if (!reviewerId) {
                return res.status(401).json({
                    success: false,
                    message: 'Reviewer not found'
                });
            }

            const task = await this.taskService.approveTask(id, reviewerId, comments);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task approved'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Reject task (reviewer)
     * POST /api/tasks/:id/reject
     */
    async rejectTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;
            const reviewerId = req.user?.employeeId;

            if (!reviewerId) {
                return res.status(401).json({
                    success: false,
                    message: 'Reviewer not found'
                });
            }

            if (!reason) {
                return res.status(400).json({
                    success: false,
                    message: 'Reason is required for rejection'
                });
            }

            const task = await this.taskService.rejectTask(id, reviewerId, reason);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task rejected'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Đánh dấu task hoàn thành
     * POST /api/tasks/:id/complete
     */
    async markCompleted(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const task = await this.taskService.markCompleted(id, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task completed'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Reopen task
     * POST /api/tasks/:id/reopen
     */
    async reopenTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const task = await this.taskService.reopenTask(id, reason, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task reopened'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cancel task
     * POST /api/tasks/:id/cancel
     */
    async cancelTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const task = await this.taskService.cancelTask(id, reason, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Task cancelled'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PROGRESS MANAGEMENT ====================

    /**
     * Cập nhật tiến độ task
     * PUT /api/tasks/:id/progress
     */
    async updateProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { percent, comment } = req.body;

            if (percent === undefined) {
                return res.status(400).json({
                    success: false,
                    message: 'percent is required'
                });
            }

            const task = await this.taskService.updateProgress(id, percent, comment, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Progress updated'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật giờ làm thực tế
     * PUT /api/tasks/:id/actual-hours
     */
    async updateActualHours(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { hours } = req.body;

            if (hours === undefined) {
                return res.status(400).json({
                    success: false,
                    message: 'hours is required'
                });
            }

            const task = await this.taskService.updateActualHours(id, hours, req.user?.id);

            if (!task) {
                return res.status(404).json({
                    success: false,
                    message: 'Task not found'
                });
            }

            res.json({
                success: true,
                data: task,
                message: 'Actual hours updated'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS ====================

    /**
     * Lấy thống kê task của nhân viên
     * GET /api/tasks/employee/:employeeId/stats
     */
    async getEmployeeTaskStats(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const stats = await this.taskService.getEmployeeTaskStats(employeeId);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê task của tôi
     * GET /api/tasks/my-stats
     */
    async getMyTaskStats(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const stats = await this.taskService.getEmployeeTaskStats(employeeId);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê task tổng quan
     * GET /api/tasks/stats
     */
    async getTaskStats(req: Request, res: Response, next: NextFunction) {
        try {
            const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
            const stats = await this.taskService.getTaskStats(projectId);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê task theo project
     * GET /api/tasks/project/:projectId/stats
     */
    async getProjectTaskStats(req: Request, res: Response, next: NextFunction) {
        try {
            const projectId = Number(req.params.projectId);
            const stats = await this.taskService.getProjectTaskStats(projectId);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task summary view
     * GET /api/tasks/summary
     */
    async getTaskSummaryByEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const summary = await this.taskService.getTaskSummaryByEmployee();

            res.json({
                success: true,
                data: summary
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê task theo tháng
     * GET /api/tasks/monthly-stats
     */
    async getMonthlyTaskStats(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;

            const stats = await this.taskService.getMonthlyTaskStats(year, month);

            res.json({
                success: true,
                data: stats,
                year,
                month
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SEARCH ====================

    /**
     * Tìm kiếm task nâng cao
     * GET /api/tasks/search
     */
    async searchTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                projectId: req.query.projectId ? Number(req.query.projectId) : undefined,
                assigneeId: req.query.assigneeId ? Number(req.query.assigneeId) : undefined,
                reviewerId: req.query.reviewerId ? Number(req.query.reviewerId) : undefined,
                status: req.query.status as string,
                priority: req.query.priority as string,
                taskType: req.query.taskType as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string,
                dueBefore: req.query.dueBefore as string,
                dueAfter: req.query.dueAfter as string,
                tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
                minProgress: req.query.minProgress ? Number(req.query.minProgress) : undefined,
                maxProgress: req.query.maxProgress ? Number(req.query.maxProgress) : undefined
            };

            const tasks = await this.taskService.searchTasks(filters);

            res.json({
                success: true,
                data: tasks,
                count: tasks.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    /**
     * Export tasks ra CSV
     * GET /api/tasks/export/csv
     */
    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;
            const csv = await this.taskService.exportToCsv(projectId);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=tasks${projectId ? `_project_${projectId}` : ''}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Export tasks của tôi ra CSV
     * GET /api/tasks/my-export/csv
     */
    async exportMyTasksToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const tasks = await this.taskService.getTasksByAssignee(employeeId);

            // Convert to CSV
            const headers = ['ID', 'Code', 'Title', 'Project ID', 'Status', 'Priority', 'Type', 'Progress %', 'Estimated Hours', 'Actual Hours', 'Due Date', 'Created At'];
            const rows = tasks.map(task => [
                task.id,
                task.task_code,
                task.title,
                task.project_id || '',
                task.status,
                task.priority,
                task.task_type,
                task.completion_percent || 0,
                task.estimated_hours || 0,
                task.actual_hours || 0,
                task.due_date || '',
                task.created_at || ''
            ]);

            const csv = [headers, ...rows]
                .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
                .join('\n');

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=my_tasks.csv');
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách task có phân trang
     * GET /api/tasks/paginated
     */
    async getPaginatedTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                projectId: req.query.projectId ? Number(req.query.projectId) : undefined,
                assigneeId: req.query.assigneeId ? Number(req.query.assigneeId) : undefined,
                status: req.query.status as string,
                priority: req.query.priority as string,
                keyword: req.query.keyword as string
            };

            const result = await this.taskService.getPaginatedTasks(page, limit, filters);

            res.json({
                success: true,
                data: result
            });
        } catch (err: any) {
            next(err);
        }
    }
}

export default TaskController;