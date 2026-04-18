// backend/src/controllers/project.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { ProjectService } from '../services/project.service';
import { Project } from '../types';

export class ProjectController extends BaseController<Project> {
    private projectService: ProjectService;

    constructor(projectService: ProjectService) {
        super(projectService);
        this.projectService = projectService;
    }

    // ==================== PROJECT MANAGEMENT ====================

    /**
     * Tạo dự án mới
     * POST /api/projects
     */
    async createProject(req: Request, res: Response, next: NextFunction) {
        try {
            const project = await this.projectService.createProject({
                ...req.body,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: project,
                message: 'Project created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật dự án
     * PUT /api/projects/:id
     */
    async updateProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.updateProject(
                id,
                req.body,
                req.user?.id
            );

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa dự án
     * DELETE /api/projects/:id
     */
    async deleteProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const force = req.query.force === 'true';

            const deleted = await this.projectService.deleteProject(id, force, req.user?.id);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found or cannot be deleted'
                });
            }

            res.json({
                success: true,
                message: 'Project deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết dự án
     * GET /api/projects/:id
     */
    async getProjectById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.findById(id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả dự án
     * GET /api/projects
     */
    async getAllProjects(req: Request, res: Response, next: NextFunction) {
        try {
            const projects = await this.projectService.findAll();
            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== DETAILED QUERIES ====================

    /**
     * Lấy chi tiết dự án kèm thông tin liên quan
     * GET /api/projects/:id/details
     */
    async getProjectDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const details = await this.projectService.getProjectDetails(id);

            if (!details) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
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
     * Lấy dự án theo phòng ban
     * GET /api/projects/department/:departmentId
     */
    async getProjectsByDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const projects = await this.projectService.getProjectsByDepartment(departmentId);

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án theo manager
     * GET /api/projects/manager/:managerId
     */
    async getProjectsByManager(req: Request, res: Response, next: NextFunction) {
        try {
            const managerId = Number(req.params.managerId);
            const projects = await this.projectService.getProjectsByManager(managerId);

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án theo trạng thái
     * GET /api/projects/status/:status
     */
    async getProjectsByStatus(req: Request<{ status: string }>, res: Response, next: NextFunction) {
        try {
            const { status } = req.params;
            const projects = await this.projectService.getProjectsByStatus(status);

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án đang active
     * GET /api/projects/active
     */
    async getActiveProjects(req: Request, res: Response, next: NextFunction) {
        try {
            const projects = await this.projectService.getActiveProjects();

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án sắp kết thúc
     * GET /api/projects/ending-soon
     */
    async getProjectsEndingSoon(req: Request, res: Response, next: NextFunction) {
        try {
            const days = req.query.days ? Number(req.query.days) : 14;
            const projects = await this.projectService.getProjectsEndingSoon(days);

            res.json({
                success: true,
                data: projects,
                count: projects.length,
                days
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án quá hạn
     * GET /api/projects/overdue
     */
    async getOverdueProjects(req: Request, res: Response, next: NextFunction) {
        try {
            const projects = await this.projectService.getOverdueProjects();

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án theo priority
     * GET /api/projects/priority/:priority
     */
    async getProjectsByPriority(req: Request<{ priority: string }>, res: Response, next: NextFunction) {
        try {
            const { priority } = req.params;
            const projects = await this.projectService.getProjectsByPriority(priority);

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án theo tag
     * GET /api/projects/tag/:tag
     */
    async getProjectsByTag(req: Request<{ tag: string }>, res: Response, next: NextFunction) {
        try {
            const { tag } = req.params;
            const projects = await this.projectService.getProjectsByTag(tag);

            res.json({
                success: true,
                data: projects,
                count: projects.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dự án quá ngân sách
     * GET /api/projects/budget-overrun
     */
    async getProjectsExceedingBudget(req: Request, res: Response, next: NextFunction) {
        try {
            const threshold = req.query.threshold ? Number(req.query.threshold) : 100;
            const projects = await this.projectService.getProjectsExceedingBudget(threshold);

            res.json({
                success: true,
                data: projects,
                count: projects.length,
                threshold
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATUS MANAGEMENT ====================

    /**
     * Bắt đầu dự án
     * POST /api/projects/:id/start
     */
    async startProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.startProject(id, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project started successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tạm dừng dự án
     * POST /api/projects/:id/hold
     */
    async holdProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const project = await this.projectService.holdProject(id, reason, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project put on hold'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tiếp tục dự án
     * POST /api/projects/:id/resume
     */
    async resumeProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.resumeProject(id, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project resumed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Hoàn thành dự án
     * POST /api/projects/:id/complete
     */
    async completeProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.completeProject(id, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project completed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Hủy dự án
     * POST /api/projects/:id/cancel
     */
    async cancelProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const project = await this.projectService.cancelProject(id, reason, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project cancelled'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Archive dự án
     * POST /api/projects/:id/archive
     */
    async archiveProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.archiveProject(id, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project archived'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PROGRESS MANAGEMENT ====================

    /**
     * Cập nhật tiến độ dự án
     * PUT /api/projects/:id/progress
     */
    async updateProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { percent } = req.body;

            if (percent === undefined) {
                return res.status(400).json({
                    success: false,
                    message: 'percent is required'
                });
            }

            const project = await this.projectService.updateProgress(id, percent, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project progress updated'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tự động cập nhật tiến độ từ tasks
     * POST /api/projects/:id/auto-progress
     */
    async autoUpdateProgress(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.autoUpdateProgress(id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project progress auto-updated from tasks'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== BUDGET MANAGEMENT ====================

    /**
     * Cập nhật ngân sách
     * PUT /api/projects/:id/budget
     */
    async updateBudget(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { budget } = req.body;

            if (budget === undefined) {
                return res.status(400).json({
                    success: false,
                    message: 'budget is required'
                });
            }

            const project = await this.projectService.updateBudget(id, budget, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Project budget updated'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật chi phí thực tế
     * PUT /api/projects/:id/actual-cost
     */
    async updateActualCost(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { actualCost } = req.body;

            if (actualCost === undefined) {
                return res.status(400).json({
                    success: false,
                    message: 'actualCost is required'
                });
            }

            const project = await this.projectService.updateActualCost(id, actualCost, req.user?.id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Actual cost updated'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tự động cập nhật chi phí thực tế từ tasks
     * POST /api/projects/:id/auto-cost
     */
    async autoUpdateActualCost(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const project = await this.projectService.autoUpdateActualCost(id);

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.json({
                success: true,
                data: project,
                message: 'Actual cost auto-updated from tasks'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SEARCH ====================

    /**
     * Tìm kiếm dự án nâng cao
     * GET /api/projects/search
     */
    async searchProjects(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
                managerId: req.query.managerId ? Number(req.query.managerId) : undefined,
                status: req.query.status as string,
                priority: req.query.priority as string,
                startDateFrom: req.query.startDateFrom as string,
                startDateTo: req.query.startDateTo as string,
                endDateFrom: req.query.endDateFrom as string,
                endDateTo: req.query.endDateTo as string,
                minBudget: req.query.minBudget ? Number(req.query.minBudget) : undefined,
                maxBudget: req.query.maxBudget ? Number(req.query.maxBudget) : undefined,
                minProgress: req.query.minProgress ? Number(req.query.minProgress) : undefined,
                maxProgress: req.query.maxProgress ? Number(req.query.maxProgress) : undefined,
                tags: req.query.tags ? (req.query.tags as string).split(',') : undefined
            };

            const projects = await this.projectService.searchProjects(filters);

            res.json({
                success: true,
                data: projects,
                count: projects.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS ====================

    /**
     * Lấy thống kê dự án tổng quan
     * GET /api/projects/stats
     */
    async getProjectStats(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.projectService.getProjectStats();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê ngân sách theo phòng ban
     * GET /api/projects/budget-stats
     */
    async getBudgetStatsByDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.projectService.getBudgetStatsByDepartment();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dashboard cho project manager
     * GET /api/projects/manager-dashboard/:managerId
     */
    async getManagerDashboard(req: Request, res: Response, next: NextFunction) {
        try {
            const managerId = Number(req.params.managerId);
            const dashboard = await this.projectService.getManagerDashboard(managerId);

            res.json({
                success: true,
                data: dashboard
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dashboard của tôi (project manager)
     * GET /api/projects/my-dashboard
     */
    async getMyManagerDashboard(req: Request, res: Response, next: NextFunction) {
        try {
            const managerId = req.user?.employeeId;

            if (!managerId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const dashboard = await this.projectService.getManagerDashboard(managerId);

            res.json({
                success: true,
                data: dashboard
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy top dự án hiệu suất cao
     * GET /api/projects/top-performing
     */
    async getTopPerformingProjects(req: Request, res: Response, next: NextFunction) {
        try {
            const limit = req.query.limit ? Number(req.query.limit) : 10;
            const projects = await this.projectService.getTopPerformingProjects(limit);

            res.json({
                success: true,
                data: projects,
                limit
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tiến độ dự án theo thời gian (cho biểu đồ)
     * GET /api/projects/:id/progress-history
     */
    async getProgressHistory(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const history = await this.projectService.getProgressHistory(id);

            res.json({
                success: true,
                data: history
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== CLONE ====================

    /**
     * Clone dự án
     * POST /api/projects/:id/clone
     */
    async cloneProject(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { newCode, newName, cloneTasks } = req.body;

            if (!newCode || !newName) {
                return res.status(400).json({
                    success: false,
                    message: 'newCode and newName are required'
                });
            }

            const project = await this.projectService.cloneProject(
                id,
                newCode,
                newName,
                cloneTasks !== false,
                req.user?.id
            );

            if (!project) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            res.status(201).json({
                success: true,
                data: project,
                message: 'Project cloned successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    /**
     * Export danh sách dự án ra CSV
     * GET /api/projects/export/csv
     */
    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                status: req.query.status as string,
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined
            };

            const csv = await this.projectService.exportToCsv(filters);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=projects.csv');
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách dự án có phân trang
     * GET /api/projects/paginated
     */
    async getPaginatedProjects(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
                managerId: req.query.managerId ? Number(req.query.managerId) : undefined,
                status: req.query.status as string,
                priority: req.query.priority as string,
                keyword: req.query.keyword as string
            };

            const result = await this.projectService.getPaginatedProjects(page, limit, filters);

            res.json({
                success: true,
                data: result
            });
        } catch (err: any) {
            next(err);
        }
    }
}

export default ProjectController;