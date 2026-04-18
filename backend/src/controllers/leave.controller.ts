// backend/src/controllers/leave.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { LeaveService } from '../services/leave.service';
import { Leave } from '../types';

export class LeaveController extends BaseController<Leave> {
    private leaveService: LeaveService;

    constructor(leaveService: LeaveService) {
        super(leaveService);
        this.leaveService = leaveService;
    }

    // ==================== LEAVE REQUEST MANAGEMENT ====================

    async createLeaveRequest(req: Request, res: Response, next: NextFunction) {
        try {
            const leave = await this.leaveService.createLeaveRequest({
                ...req.body,
                employeeId: req.user?.employeeId,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: leave,
                message: 'Leave request created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    async updateLeaveRequest(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const leave = await this.leaveService.updateLeaveRequest(
                id,
                req.body,
                req.user?.id
            );

            if (!leave) {
                return res.status(404).json({
                    success: false,
                    message: 'Leave request not found'
                });
            }

            res.json({
                success: true,
                data: leave,
                message: 'Leave request updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    async cancelLeaveRequest(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            const leave = await this.leaveService.cancelLeaveRequest(
                id,
                reason,
                req.user?.id
            );

            if (!leave) {
                return res.status(404).json({
                    success: false,
                    message: 'Leave request not found'
                });
            }

            res.json({
                success: true,
                data: leave,
                message: 'Leave request cancelled successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getLeaveById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const leave = await this.leaveService.findById(id);

            if (!leave) {
                return res.status(404).json({
                    success: false,
                    message: 'Leave request not found'
                });
            }

            res.json({
                success: true,
                data: leave
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getAllLeaves(req: Request, res: Response, next: NextFunction) {
        try {
            const leaves = await this.leaveService.findAll();
            res.json({
                success: true,
                data: leaves,
                count: leaves.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== APPROVAL WORKFLOW ====================

    async approveLeaveRequest(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { comments } = req.body;

            const leave = await this.leaveService.approveLeaveRequest(
                id,
                Number(req.user?.id),
                comments
            );

            if (!leave) {
                return res.status(404).json({
                    success: false,
                    message: 'Leave request not found'
                });
            }

            res.json({
                success: true,
                data: leave,
                message: 'Leave request approved successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    async rejectLeaveRequest(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { reason } = req.body;

            if (!reason) {
                return res.status(400).json({
                    success: false,
                    message: 'Reason is required for rejection'
                });
            }

            const leave = await this.leaveService.rejectLeaveRequest(
                id,
                Number(req.user?.id),
                reason
            );

            if (!leave) {
                return res.status(404).json({
                    success: false,
                    message: 'Leave request not found'
                });
            }

            res.json({
                success: true,
                data: leave,
                message: 'Leave request rejected successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    async bulkApprove(req: Request, res: Response, next: NextFunction) {
        try {
            const { ids } = req.body;

            if (!ids || !Array.isArray(ids)) {
                return res.status(400).json({
                    success: false,
                    message: 'ids array is required'
                });
            }

            const result = await this.leaveService.bulkApprove(ids, Number(req.user?.id));

            res.json({
                success: true,
                data: result,
                message: `Approved ${result.success} requests, ${result.failed} failed`
            });
        } catch (err: any) {
            next(err);
        }
    }

    async bulkReject(req: Request, res: Response, next: NextFunction) {
        try {
            const { ids, reason } = req.body;

            if (!ids || !Array.isArray(ids)) {
                return res.status(400).json({
                    success: false,
                    message: 'ids array is required'
                });
            }

            if (!reason) {
                return res.status(400).json({
                    success: false,
                    message: 'Reason is required for rejection'
                });
            }

            const result = await this.leaveService.bulkReject(ids, Number(req.user?.id), reason);

            res.json({
                success: true,
                data: result,
                message: `Rejected ${result.success} requests, ${result.failed} failed`
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY METHODS ====================

    async getLeavesByEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const year = req.query.year ? Number(req.query.year) : undefined;

            const leaves = await this.leaveService.getLeavesByEmployee(employeeId, year);

            res.json({
                success: true,
                data: leaves,
                count: leaves.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getMyLeaves(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const year = req.query.year ? Number(req.query.year) : undefined;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const leaves = await this.leaveService.getLeavesByEmployee(employeeId, year);

            res.json({
                success: true,
                data: leaves,
                count: leaves.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getLeavesByStatus(req: Request<{ status: string }>, res: Response, next: NextFunction) {
        try {
            const { status } = req.params;
            const leaves = await this.leaveService.getLeavesByStatus(status);

            res.json({
                success: true,
                data: leaves,
                count: leaves.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getPendingLeaves(req: Request, res: Response, next: NextFunction) {
        try {
            const leaves = await this.leaveService.getPendingLeaves();

            res.json({
                success: true,
                data: leaves,
                count: leaves.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getLeavesByDateRange(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const leaves = await this.leaveService.getLeavesByDateRange(
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: leaves,
                count: leaves.length,
                period: { startDate, endDate }
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getLeavesWithDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                status: req.query.status as string,
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const leaves = await this.leaveService.getLeavesWithDetails(filters);

            res.json({
                success: true,
                data: leaves,
                count: leaves.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getEmployeesOnLeaveToday(req: Request, res: Response, next: NextFunction) {
        try {
            const employees = await this.leaveService.getEmployeesOnLeaveToday();

            res.json({
                success: true,
                data: employees,
                count: employees.length,
                date: new Date().toISOString().split('T')[0]
            });
        } catch (err: any) {
            next(err);
        }
    }

    async searchLeaves(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                leaveType: req.query.leaveType as string,
                status: req.query.status as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string,
                keyword: req.query.keyword as string
            };

            const leaves = await this.leaveService.searchLeaves(filters);

            res.json({
                success: true,
                data: leaves,
                count: leaves.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== LEAVE BALANCE ====================

    async getLeaveBalance(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const balance = await this.leaveService.getLeaveBalance(employeeId, year);

            res.json({
                success: true,
                data: balance
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getMyLeaveBalance(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const balance = await this.leaveService.getLeaveBalance(employeeId, year);

            res.json({
                success: true,
                data: balance
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getEmployeesLowOnLeave(req: Request, res: Response, next: NextFunction) {
        try {
            const threshold = req.query.threshold ? Number(req.query.threshold) : 5;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const employees = await this.leaveService.getEmployeesLowOnLeave(threshold, year);

            res.json({
                success: true,
                data: employees,
                count: employees.length,
                threshold,
                year
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS ====================

    async getLeaveStats(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : undefined;
            const stats = await this.leaveService.getLeaveStats(year);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getLeaveStatsByDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const year = req.query.year ? Number(req.query.year) : undefined;

            const stats = await this.leaveService.getLeaveStatsByDepartment(departmentId, year);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    async getDepartmentLeaveCalendar(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const calendar = await this.leaveService.getDepartmentLeaveCalendar(departmentId, month, year);

            res.json({
                success: true,
                data: calendar,
                month,
                year
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : undefined;
            const csv = await this.leaveService.exportToCsv(year);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=leaves_${year || 'all'}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    async exportMyLeavesToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const year = req.query.year ? Number(req.query.year) : undefined;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const leaves = await this.leaveService.getLeavesByEmployee(employeeId, year);

            // Convert to CSV
            const headers = ['ID', 'Type', 'Start Date', 'End Date', 'Total Days', 'Reason', 'Status', 'Approved By', 'Created At'];
            const rows = leaves.map(leave => [
                leave.id,
                leave.leave_type,
                leave.start_date,
                leave.end_date,
                leave.total_days,
                leave.reason || '',
                leave.status,
                leave.approved_by || '',
                leave.created_at
            ]);

            const csv = [headers, ...rows]
                .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
                .join('\n');

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=my_leaves_${year || 'all'}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    async getPaginatedLeaves(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                status: req.query.status as string,
                leaveType: req.query.leaveType as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const result = await this.leaveService.getPaginatedLeaves(page, limit, filters);

            res.json({
                success: true,
                data: result
            });
        } catch (err: any) {
            next(err);
        }
    }
}

export default LeaveController;