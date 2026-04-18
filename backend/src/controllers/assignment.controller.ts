// backend/src/controllers/assignment.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { AssignmentService } from '../services/assignment.service';
import { Assignment } from '../types';

export class AssignmentController extends BaseController<Assignment> {
    private assignmentService: AssignmentService;

    constructor(assignmentService: AssignmentService) {
        super(assignmentService);
        this.assignmentService = assignmentService;
    }

    // ==================== ASSIGNMENT MANAGEMENT ====================

    /**
     * Tạo phân công mới
     * POST /api/assignments
     */
    async createAssignment(req: Request, res: Response, next: NextFunction) {
        try {
            const assignment = await this.assignmentService.createAssignment({
                ...req.body,
                assignedBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: assignment,
                message: 'Assignment created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tạo nhiều phân công cùng lúc
     * POST /api/assignments/bulk
     */
    async createBulkAssignments(req: Request, res: Response, next: NextFunction) {
        try {
            const assignments = req.body.assignments || [];
            const result = await this.assignmentService.createBulkAssignments(assignments);

            res.status(201).json({
                success: true,
                data: result,
                message: `Created ${result.success.length} assignments, ${result.failed.length} failed`
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật phân công
     * PUT /api/assignments/:id
     */
    async updateAssignment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const assignment = await this.assignmentService.updateAssignment(
                id,
                req.body,
                req.user?.id
            );

            if (!assignment) {
                return res.status(404).json({
                    success: false,
                    message: 'Assignment not found'
                });
            }

            res.json({
                success: true,
                data: assignment,
                message: 'Assignment updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa phân công
     * DELETE /api/assignments/:id
     */
    async deleteAssignment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const deleted = await this.assignmentService.deleteAssignment(id, req.user?.id);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Assignment not found'
                });
            }

            res.json({
                success: true,
                message: 'Assignment deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết phân công
     * GET /api/assignments/:id
     */
    async getAssignmentById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const assignment = await this.assignmentService.findById(id);

            if (!assignment) {
                return res.status(404).json({
                    success: false,
                    message: 'Assignment not found'
                });
            }

            res.json({
                success: true,
                data: assignment
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả phân công
     * GET /api/assignments
     */
    async getAllAssignments(req: Request, res: Response, next: NextFunction) {
        try {
            const assignments = await this.assignmentService.findAll();
            res.json({
                success: true,
                data: assignments,
                count: assignments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATUS MANAGEMENT ====================

    /**
     * Hoàn thành phân công
     * POST /api/assignments/:id/complete
     */
    async completeAssignment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const assignment = await this.assignmentService.completeAssignment(id, req.user?.id);

            if (!assignment) {
                return res.status(404).json({
                    success: false,
                    message: 'Assignment not found'
                });
            }

            res.json({
                success: true,
                data: assignment,
                message: 'Assignment completed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Hủy phân công
     * POST /api/assignments/:id/cancel
     */
    async cancelAssignment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const assignment = await this.assignmentService.cancelAssignment(
                id,
                reason,
                req.user?.id
            );

            if (!assignment) {
                return res.status(404).json({
                    success: false,
                    message: 'Assignment not found'
                });
            }

            res.json({
                success: true,
                data: assignment,
                message: 'Assignment cancelled successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Kích hoạt lại phân công
     * POST /api/assignments/:id/reactivate
     */
    async reactivateAssignment(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const assignment = await this.assignmentService.reactivateAssignment(id, req.user?.id);

            if (!assignment) {
                return res.status(404).json({
                    success: false,
                    message: 'Assignment not found'
                });
            }

            res.json({
                success: true,
                data: assignment,
                message: 'Assignment reactivated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== ROLE MANAGEMENT ====================

    /**
     * Thay đổi vai trò trong phân công
     * PUT /api/assignments/:id/role
     */
    async changeRole(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { role } = req.body;

            if (!role) {
                return res.status(400).json({
                    success: false,
                    message: 'Role is required'
                });
            }

            const assignment = await this.assignmentService.changeRole(
                id,
                role,
                req.user?.id
            );

            if (!assignment) {
                return res.status(404).json({
                    success: false,
                    message: 'Assignment not found'
                });
            }

            res.json({
                success: true,
                data: assignment,
                message: 'Role changed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Set task leader
     * POST /api/assignments/task/:taskId/leader
     */
    async setTaskLeader(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const { employeeId } = req.body;

            if (!employeeId) {
                return res.status(400).json({
                    success: false,
                    message: 'employeeId is required'
                });
            }

            const assignment = await this.assignmentService.setTaskLeader(
                taskId,
                employeeId,
                req.user?.id
            );

            res.json({
                success: true,
                data: assignment,
                message: 'Task leader set successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy phân công theo task
     * GET /api/assignments/task/:taskId
     */
    async getAssignmentsByTask(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const assignments = await this.assignmentService.getAssignmentsByTask(taskId);

            res.json({
                success: true,
                data: assignments,
                count: assignments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy phân công theo employee
     * GET /api/assignments/employee/:employeeId
     */
    async getAssignmentsByEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const status = req.query.status as string;

            let assignments;
            if (status) {
                assignments = await this.assignmentService.getAssignmentsByEmployee(employeeId, status);
            } else {
                assignments = await this.assignmentService.getAssignmentsByEmployee(employeeId);
            }

            res.json({
                success: true,
                data: assignments,
                count: assignments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy phân công đang active của employee
     * GET /api/assignments/employee/:employeeId/active
     */
    async getActiveAssignmentsByEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const assignments = await this.assignmentService.getActiveAssignmentsByEmployee(employeeId);

            res.json({
                success: true,
                data: assignments,
                count: assignments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy task leader
     * GET /api/assignments/task/:taskId/leader
     */
    async getTaskLeader(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const leader = await this.assignmentService.getTaskLeader(taskId);

            res.json({
                success: true,
                data: leader
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy team của task
     * GET /api/assignments/task/:taskId/team
     */
    async getTaskTeam(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const excludeLeader = req.query.excludeLeader === 'true';

            const team = await this.assignmentService.getTaskTeam(taskId, excludeLeader);

            res.json({
                success: true,
                data: team,
                count: team.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy phân công theo role
     * GET /api/assignments/role/:role
     */
    async getAssignmentsByRole(req: Request<{ role: string }>, res: Response, next: NextFunction) {
        try {
            const { role } = req.params;
            const assignments = await this.assignmentService.getAssignmentsByRole(role);

            res.json({
                success: true,
                data: assignments,
                count: assignments.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy phân công kèm thông tin chi tiết
     * GET /api/assignments/with-details
     */
    async getAssignmentsWithDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const assignmentId = req.query.id ? Number(req.query.id) : undefined;
            const assignments = await this.assignmentService.getAssignmentsWithDetails(assignmentId);

            res.json({
                success: true,
                data: assignments
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy workload của employee
     * GET /api/assignments/employee/:employeeId/workload
     */
    async getEmployeeWorkload(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const workload = await this.assignmentService.getEmployeeWorkload(employeeId);

            res.json({
                success: true,
                data: workload
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tìm kiếm phân công nâng cao
     * GET /api/assignments/search
     */
    async searchAssignments(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                taskId: req.query.taskId ? Number(req.query.taskId) : undefined,
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                role: req.query.role as string,
                status: req.query.status as string,
                assignedBy: req.query.assignedBy ? Number(req.query.assignedBy) : undefined,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const assignments = await this.assignmentService.searchAssignments(filters);

            res.json({
                success: true,
                data: assignments,
                count: assignments.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê phân công
     * GET /api/assignments/stats
     */
    async getAssignmentStats(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;
            const stats = await this.assignmentService.getAssignmentStats(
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
     * Lấy hiệu suất team
     * GET /api/assignments/task/:taskId/performance
     */
    async getTeamPerformance(req: Request, res: Response, next: NextFunction) {
        try {
            const taskId = Number(req.params.taskId);
            const performance = await this.assignmentService.getTeamPerformance(taskId);

            res.json({
                success: true,
                data: performance
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== BATCH OPERATIONS ====================

    /**
     * Chuyển tất cả phân công từ employee này sang employee khác
     * POST /api/assignments/reassign
     */
    async reassignAll(req: Request, res: Response, next: NextFunction) {
        try {
            const { fromEmployeeId, toEmployeeId } = req.body;

            if (!fromEmployeeId || !toEmployeeId) {
                return res.status(400).json({
                    success: false,
                    message: 'fromEmployeeId and toEmployeeId are required'
                });
            }

            const count = await this.assignmentService.reassignAll(
                fromEmployeeId,
                toEmployeeId,
                req.user?.id
            );

            res.json({
                success: true,
                message: `Reassigned ${count} assignments`,
                count
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Dọn dẹp phân công cũ (quá hạn)
     * POST /api/assignments/cleanup
     */
    async cleanupStaleAssignments(req: Request, res: Response, next: NextFunction) {
        try {
            const count = await this.assignmentService.cleanupStaleAssignments();

            res.json({
                success: true,
                message: `Cleaned up ${count} stale assignments`,
                count
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách phân công có phân trang
     * GET /api/assignments/paginated
     */
    async getPaginatedAssignments(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                taskId: req.query.taskId ? Number(req.query.taskId) : undefined,
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                status: req.query.status as string,
                role: req.query.role as string
            };

            const result = await this.assignmentService.paginate({
                page,
                limit,
                condition: this.buildCondition(filters),
                params: this.buildParams(filters),
                orderBy: 'assigned_date DESC'
            });

            res.json({
                success: true,
                data: result
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== HELPER METHODS ====================

    private buildCondition(filters: any): string {
        const conditions: string[] = ['1=1'];

        if (filters.taskId) {
            conditions.push('task_id = ?');
        }
        if (filters.employeeId) {
            conditions.push('employee_id = ?');
        }
        if (filters.status) {
            conditions.push('status = ?');
        }
        if (filters.role) {
            conditions.push('role = ?');
        }

        return conditions.join(' AND ');
    }

    private buildParams(filters: any): any[] {
        const params: any[] = [];

        if (filters.taskId) {
            params.push(filters.taskId);
        }
        if (filters.employeeId) {
            params.push(filters.employeeId);
        }
        if (filters.status) {
            params.push(filters.status);
        }
        if (filters.role) {
            params.push(filters.role);
        }

        return params;
    }
}

export default AssignmentController;