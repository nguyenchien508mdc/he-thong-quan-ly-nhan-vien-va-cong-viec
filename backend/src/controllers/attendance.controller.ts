// backend/src/controllers/attendance.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { AttendanceService } from '../services/attendance.service';
import { Attendance } from '../types';

export class AttendanceController extends BaseController<Attendance> {
    private attendanceService: AttendanceService;

    constructor(attendanceService: AttendanceService) {
        super(attendanceService);
        this.attendanceService = attendanceService;
    }

    // ==================== CHECK-IN / CHECK-OUT ====================

    /**
     * Check-in
     * POST /api/attendance/check-in
     */
    async checkIn(req: Request, res: Response, next: NextFunction) {
        try {
            const attendance = await this.attendanceService.checkIn({
                employeeId: req.user?.employeeId,
                ipAddress: req.ip,
                location: req.body.location,
                note: req.body.note
            });

            res.json({
                success: true,
                data: attendance,
                message: 'Check-in successful',
                checkInTime: new Date().toLocaleTimeString()
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Check-out
     * POST /api/attendance/check-out
     */
    async checkOut(req: Request, res: Response, next: NextFunction) {
        try {
            const attendance = await this.attendanceService.checkOut({
                employeeId: req.user?.employeeId,
                note: req.body.note
            });

            res.json({
                success: true,
                data: attendance,
                message: 'Check-out successful',
                checkOutTime: new Date().toLocaleTimeString(),
                totalHours: attendance.total_hours,
                overtime: attendance.overtime_hours
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Manual attendance record (admin only)
     * POST /api/attendance/manual
     */
    async manualRecord(req: Request, res: Response, next: NextFunction) {
        try {
            const attendance = await this.attendanceService.manualRecord({
                ...req.body,
                createdBy: req.user?.id
            });

            res.status(201).json({
                success: true,
                data: attendance,
                message: 'Attendance record created/updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy attendance theo employee
     * GET /api/attendance/employee/:employeeId
     */
    async getAttendanceByEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const month = req.query.month ? Number(req.query.month) : undefined;
            const year = req.query.year ? Number(req.query.year) : undefined;

            const attendances = await this.attendanceService.getAttendanceByEmployee(
                employeeId,
                month,
                year
            );

            res.json({
                success: true,
                data: attendances,
                count: attendances.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy attendance của chính mình
     * GET /api/attendance/my-attendance
     */
    async getMyAttendance(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const month = req.query.month ? Number(req.query.month) : undefined;
            const year = req.query.year ? Number(req.query.year) : undefined;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const attendances = await this.attendanceService.getAttendanceByEmployee(
                employeeId,
                month,
                year
            );

            res.json({
                success: true,
                data: attendances,
                count: attendances.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy attendance theo department
     * GET /api/attendance/department/:departmentId
     */
    async getAttendanceByDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const date = req.query.date as string || new Date().toISOString().split('T')[0];

            const attendances = await this.attendanceService.getAttendanceByDepartment(
                departmentId,
                date
            );

            res.json({
                success: true,
                data: attendances,
                count: attendances.length,
                date
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy attendance theo date range
     * GET /api/attendance/date-range
     */
    async getAttendanceByDateRange(req: Request, res: Response, next: NextFunction) {
        try {
            const { employeeId, startDate, endDate } = req.query;

            if (!employeeId || !startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'employeeId, startDate and endDate are required'
                });
            }

            const attendances = await this.attendanceService.getAttendanceByDateRange(
                Number(employeeId),
                startDate as string,
                endDate as string
            );

            res.json({
                success: true,
                data: attendances,
                count: attendances.length,
                period: { startDate, endDate }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy summary của ngày hôm nay
     * GET /api/attendance/today-summary
     */
    async getTodaySummary(req: Request, res: Response, next: NextFunction) {
        try {
            const summary = await this.attendanceService.getTodaySummary();

            res.json({
                success: true,
                data: summary,
                date: new Date().toISOString().split('T')[0]
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== REPORTS ====================

    /**
     * Lấy báo cáo tháng của employee
     * GET /api/attendance/employee/:employeeId/monthly-report
     */
    async getEmployeeMonthlyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const report = await this.attendanceService.getMonthlyReport(
                employeeId,
                month,
                year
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
     * Lấy báo cáo tháng của chính mình
     * GET /api/attendance/my-monthly-report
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

            const report = await this.attendanceService.getMonthlyReport(
                employeeId,
                month,
                year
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
     * Lấy báo cáo tháng của department
     * GET /api/attendance/department/:departmentId/monthly-report
     */
    async getDepartmentMonthlyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const report = await this.attendanceService.getDepartmentMonthlyReport(
                departmentId,
                month,
                year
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
     * Lấy thống kê của employee
     * GET /api/attendance/employee/:employeeId/stats
     */
    async getEmployeeStats(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const stats = await this.attendanceService.getEmployeeStats(
                employeeId,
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
     * Lấy thống kê công ty
     * GET /api/attendance/company-stats
     */
    async getCompanyStats(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const stats = await this.attendanceService.getCompanyStats(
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
     * Lấy top performers
     * GET /api/attendance/top-performers
     */
    async getTopPerformers(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate, limit } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const performers = await this.attendanceService.getTopPerformers(
                startDate as string,
                endDate as string,
                limit ? Number(limit) : 10
            );

            res.json({
                success: true,
                data: performers,
                period: { startDate, endDate }
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== LEAVE INTEGRATION ====================

    /**
     * Lấy danh sách nhân viên đang nghỉ phép hôm nay
     * GET /api/attendance/on-leave
     */
    async getEmployeesOnLeave(req: Request, res: Response, next: NextFunction) {
        try {
            const date = req.query.date as string || new Date().toISOString().split('T')[0];
            const employees = await this.attendanceService.getEmployeesOnLeave(date);

            res.json({
                success: true,
                data: employees,
                count: employees.length,
                date
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== AUTO PROCESS ====================

    /**
     * Tự động đánh dấu absent
     * POST /api/attendance/auto-mark-absent
     */
    async autoMarkAbsent(req: Request, res: Response, next: NextFunction) {
        try {
            const date = req.body.date as string;
            const count = await this.attendanceService.autoMarkAbsent(date);

            res.json({
                success: true,
                message: `Auto-marked ${count} employees as absent`,
                count,
                date: date || new Date().toISOString().split('T')[0]
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    /**
     * Export attendance to CSV
     * GET /api/attendance/export/csv
     */
    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const { employeeId, startDate, endDate } = req.query;

            if (!employeeId || !startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'employeeId, startDate and endDate are required'
                });
            }

            const csv = await this.attendanceService.exportToCsv(
                Number(employeeId),
                startDate as string,
                endDate as string
            );

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=attendance_${employeeId}_${startDate}_${endDate}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Export my attendance to CSV
     * GET /api/attendance/my-export/csv
     */
    async exportMyAttendanceToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const { startDate, endDate } = req.query;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const csv = await this.attendanceService.exportToCsv(
                employeeId,
                startDate as string,
                endDate as string
            );

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=my_attendance_${startDate}_${endDate}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAYROLL ====================

    /**
     * Generate payroll data
     * GET /api/attendance/payroll/:employeeId
     */
    async generateEmployeePayroll(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const payroll = await this.attendanceService.generatePayrollData(
                employeeId,
                month,
                year
            );

            res.json({
                success: true,
                data: payroll
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Generate my payroll data
     * GET /api/attendance/my-payroll
     */
    async generateMyPayrollData(req: Request, res: Response, next: NextFunction) {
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

            const payroll = await this.attendanceService.generatePayrollData(
                employeeId,
                month,
                year
            );

            res.json({
                success: true,
                data: payroll
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách attendance có phân trang
     * GET /api/attendance/paginated
     */
    async getPaginatedAttendance(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                status: req.query.status as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const result = await this.attendanceService.paginate({
                page,
                limit,
                condition: this.buildCondition(filters),
                params: this.buildParams(filters),
                orderBy: 'work_date DESC'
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

        if (filters.employeeId) {
            conditions.push('employee_id = ?');
        }
        if (filters.status) {
            conditions.push('status = ?');
        }
        if (filters.fromDate) {
            conditions.push('work_date >= ?');
        }
        if (filters.toDate) {
            conditions.push('work_date <= ?');
        }

        return conditions.join(' AND ');
    }

    private buildParams(filters: any): any[] {
        const params: any[] = [];

        if (filters.employeeId) {
            params.push(filters.employeeId);
        }
        if (filters.status) {
            params.push(filters.status);
        }
        if (filters.fromDate) {
            params.push(filters.fromDate);
        }
        if (filters.toDate) {
            params.push(filters.toDate);
        }

        return params;
    }
}

export default AttendanceController;