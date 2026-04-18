// backend/src/controllers/report.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { ReportService } from '../services/report.service';
// import { Report } from '../types';

export class ReportController extends BaseController<Report> {
    private reportService: ReportService;

    constructor(reportService: ReportService) {
        super(reportService as any);
        this.reportService = reportService;
    }

    // ==================== EXECUTIVE SUMMARY ====================

    /**
     * Lấy báo cáo tổng quan điều hành
     * GET /api/reports/executive-summary
     */
    async getExecutiveSummary(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const summary = await this.reportService.getExecutiveSummary({
                startDate: startDate as string,
                endDate: endDate as string
            });

            res.json({
                success: true,
                data: summary
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EMPLOYEE REPORTS ====================

    /**
     * Lấy báo cáo nhân viên
     * GET /api/reports/employee/:employeeId
     */
    async getEmployeeReport(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const report = await this.reportService.getEmployeeReport(employeeId, {
                startDate: startDate as string,
                endDate: endDate as string
            });

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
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
     * Lấy báo cáo của tôi
     * GET /api/reports/my-report
     */
    async getMyReport(req: Request, res: Response, next: NextFunction) {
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

            const report = await this.reportService.getEmployeeReport(employeeId, {
                startDate: startDate as string,
                endDate: endDate as string
            });

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo tất cả nhân viên
     * GET /api/reports/employees
     */
    async getAllEmployeesReport(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const reports = await this.reportService.getAllEmployeesReport({
                startDate: startDate as string,
                endDate: endDate as string
            });

            res.json({
                success: true,
                data: reports,
                count: reports.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== DEPARTMENT REPORTS ====================

    /**
     * Lấy báo cáo phòng ban
     * GET /api/reports/department/:departmentId
     */
    async getDepartmentReport(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const report = await this.reportService.getDepartmentReport(departmentId);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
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
     * Lấy báo cáo tất cả phòng ban
     * GET /api/reports/departments
     */
    async getAllDepartmentsReport(req: Request, res: Response, next: NextFunction) {
        try {
            const reports = await this.reportService.getAllDepartmentsReport();

            res.json({
                success: true,
                data: reports,
                count: reports.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PROJECT REPORTS ====================

    /**
     * Lấy báo cáo dự án
     * GET /api/reports/project/:projectId
     */
    async getProjectReport(req: Request, res: Response, next: NextFunction) {
        try {
            const projectId = Number(req.params.projectId);
            const report = await this.reportService.getProjectReport(projectId);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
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
     * Lấy báo cáo tất cả dự án
     * GET /api/reports/projects
     */
    async getAllProjectsReport(req: Request, res: Response, next: NextFunction) {
        try {
            const reports = await this.reportService.getAllProjectsReport();

            res.json({
                success: true,
                data: reports,
                count: reports.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== ATTENDANCE REPORTS ====================

    /**
     * Lấy báo cáo chấm công tổng hợp
     * GET /api/reports/attendance-summary
     */
    async getAttendanceSummaryReport(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const report = await this.reportService.getAttendanceSummaryReport({
                startDate: startDate as string,
                endDate: endDate as string
            });

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo chấm công theo phòng ban
     * GET /api/reports/attendance/department/:departmentId
     */
    async getDepartmentAttendanceReport(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const report = await this.reportService.getDepartmentAttendanceReport(departmentId, month, year);

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== LEAVE REPORTS ====================

    /**
     * Lấy báo cáo nghỉ phép tổng hợp
     * GET /api/reports/leave-summary
     */
    async getLeaveSummaryReport(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
            const report = await this.reportService.getLeaveSummaryReport(year);

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PERFORMANCE REPORTS ====================

    /**
     * Lấy báo cáo hiệu suất tổng hợp
     * GET /api/reports/performance-summary
     */
    async getPerformanceSummaryReport(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
            const report = await this.reportService.getPerformanceSummaryReport(year);

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy báo cáo hiệu suất theo phòng ban
     * GET /api/reports/performance/department/:departmentId
     */
    async getDepartmentPerformanceReport(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

            const report = await this.reportService.getDepartmentPerformanceReport(departmentId, year);

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PRODUCTIVITY REPORTS ====================

    /**
     * Lấy báo cáo năng suất làm việc
     * GET /api/reports/productivity
     */
    async getProductivityReport(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const report = await this.reportService.getProductivityReport({
                startDate: startDate as string,
                endDate: endDate as string
            });

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== FINANCIAL REPORTS ====================

    /**
     * Lấy báo cáo tài chính tổng hợp
     * GET /api/reports/financial
     */
    async getFinancialReport(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
            const report = await this.reportService.getFinancialReport(year);

            res.json({
                success: true,
                data: report
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== COMPANY REPORT ====================

    /**
     * Tạo báo cáo tổng hợp công ty
     * GET /api/reports/company
     */
    async generateCompanyReport(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const report = await this.reportService.generateCompanyReport({
                startDate: startDate as string,
                endDate: endDate as string
            });

            res.json({
                success: true,
                data: report,
                generated_at: new Date().toISOString()
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT REPORTS ====================

    /**
     * Export báo cáo nhân viên ra CSV
     * GET /api/reports/employee/:employeeId/export/csv
     */
    async exportEmployeeReportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const report = await this.reportService.getEmployeeReport(employeeId, {
                startDate: startDate as string,
                endDate: endDate as string
            });

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            // Convert to CSV
            const csv = this.convertEmployeeReportToCsv(report);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=employee_report_${employeeId}_${startDate}_${endDate}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Export báo cáo phòng ban ra CSV
     * GET /api/reports/department/:departmentId/export/csv
     */
    async exportDepartmentReportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const report = await this.reportService.getDepartmentReport(departmentId);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Department not found'
                });
            }

            const csv = this.convertDepartmentReportToCsv(report);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=department_report_${departmentId}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Export báo cáo dự án ra CSV
     * GET /api/reports/project/:projectId/export/csv
     */
    async exportProjectReportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const projectId = Number(req.params.projectId);
            const report = await this.reportService.getProjectReport(projectId);

            if (!report) {
                return res.status(404).json({
                    success: false,
                    message: 'Project not found'
                });
            }

            const csv = this.convertProjectReportToCsv(report);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=project_report_${projectId}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Export báo cáo công ty ra CSV
     * GET /api/reports/company/export/csv
     */
    async exportCompanyReportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const report = await this.reportService.generateCompanyReport({
                startDate: startDate as string,
                endDate: endDate as string
            });

            const csv = this.convertCompanyReportToCsv(report);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=company_report_${startDate}_${endDate}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== HELPER METHODS ====================

    private convertEmployeeReportToCsv(report: any): string {
        const headers = [
            'Employee ID', 'Employee Name', 'Employee Code', 'Department', 'Position',
            'Join Date', 'Status', 'Performance Score', 'Last Review Date',
            'Total Tasks', 'Completed Tasks', 'Task Completion Rate',
            'Attendance Rate', 'Total Overtime', 'Annual Leave Used', 'Annual Leave Remaining'
        ];

        const rows = [[
            report.employee_id,
            report.employee_name,
            report.employee_code,
            report.department,
            report.position,
            report.join_date,
            report.status,
            report.performance.avg_score,
            report.performance.last_review_date,
            report.tasks.total,
            report.tasks.completed,
            report.tasks.completion_rate,
            report.attendance.attendance_rate,
            report.attendance.total_overtime,
            report.leave.annual_used,
            report.leave.annual_remaining
        ]];

        return [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');
    }

    private convertDepartmentReportToCsv(report: any): string {
        const headers = [
            'Department ID', 'Department Name', 'Manager Name', 'Employee Count',
            'Active Employees', 'Project Count', 'Active Projects', 'Task Completion Rate',
            'Avg Attendance Rate', 'Avg Performance Score', 'Budget Allocated',
            'Actual Cost', 'Budget Usage %'
        ];

        const rows = [[
            report.department_id,
            report.department_name,
            report.manager_name,
            report.employee_count,
            report.active_employees,
            report.project_count,
            report.active_projects,
            report.task_stats.completion_rate,
            report.attendance.avg_attendance_rate,
            report.performance.avg_score,
            report.budget.allocated,
            report.budget.actual,
            report.budget.usage_percent
        ]];

        return [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');
    }

    private convertProjectReportToCsv(report: any): string {
        const headers = [
            'Project ID', 'Project Name', 'Project Code', 'Department', 'Manager',
            'Status', 'Priority', 'Start Date', 'End Date', 'Progress %',
            'Total Tasks', 'Completed Tasks', 'Completion Rate',
            'Budget Planned', 'Actual Cost', 'Budget Usage %',
            'Team Members', 'Total Hours'
        ];

        const rows = [[
            report.project_id,
            report.project_name,
            report.project_code,
            report.department,
            report.manager,
            report.status,
            report.priority,
            report.timeline.start_date,
            report.timeline.end_date,
            report.progress.current,
            report.tasks.total,
            report.tasks.completed,
            report.tasks.completion_rate,
            report.budget.planned,
            report.budget.actual,
            report.budget.usage_percent,
            report.team.total_members,
            report.team.total_hours
        ]];

        return [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');
    }

    private convertCompanyReportToCsv(report: any): string {
        const headers = [
            'Metric', 'Value'
        ];

        const rows = [
            ['Generated At', report.generated_at],
            ['Period Start', report.period.startDate],
            ['Period End', report.period.endDate],
            [''],
            ['=== OVERVIEW ===', ''],
            ['Total Employees', report.executive_summary.overview.total_employees],
            ['Active Employees', report.executive_summary.overview.active_employees],
            ['Total Departments', report.executive_summary.overview.total_departments],
            ['Total Projects', report.executive_summary.overview.total_projects],
            ['Active Projects', report.executive_summary.overview.active_projects],
            ['Total Tasks', report.executive_summary.overview.total_tasks],
            ['Completed Tasks', report.executive_summary.overview.completed_tasks],
            ['Task Completion Rate', `${report.executive_summary.overview.task_completion_rate}%`],
            [''],
            ['=== ATTENDANCE ===', ''],
            ['Avg Attendance Rate', `${report.executive_summary.attendance.avg_attendance_rate}%`],
            ['Total Working Days', report.executive_summary.attendance.total_working_days],
            ['Total Overtime Hours', report.executive_summary.attendance.total_overtime_hours],
            ['Total Late Days', report.executive_summary.attendance.total_late_days],
            ['Total Absent Days', report.executive_summary.attendance.total_absent_days],
            [''],
            ['=== LEAVE ===', ''],
            ['Total Leave Requests', report.executive_summary.leave.total_leave_requests],
            ['Approved Leaves', report.executive_summary.leave.approved_leaves],
            ['Total Leave Days', report.executive_summary.leave.total_leave_days],
            ['Avg Leave Days/Employee', report.executive_summary.leave.avg_leave_days_per_employee],
            [''],
            ['=== PERFORMANCE ===', ''],
            ['Avg Performance Score', report.executive_summary.performance.avg_performance_score],
            ['Top Performers', report.executive_summary.performance.top_performers_count],
            ['Underperformers', report.executive_summary.performance.underperformers_count],
            [''],
            ['=== FINANCIAL ===', ''],
            ['Total Salary Cost', report.executive_summary.financial.total_salary_cost],
            ['Total Project Budget', report.executive_summary.financial.total_project_budget],
            ['Total Actual Cost', report.executive_summary.financial.total_actual_cost],
            ['Budget Usage', `${report.executive_summary.financial.budget_usage_percent}%`]
        ];

        return [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');
    }
}

export default ReportController;