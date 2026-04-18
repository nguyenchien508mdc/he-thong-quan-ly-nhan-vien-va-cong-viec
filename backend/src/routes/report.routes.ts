// backend/src/routes/report.routes.ts
import { Router } from 'express';
import { ReportController } from '../controllers/report.controller';
import { ReportService } from '../services/report.service';
import { EmployeeService } from '../services/employee.service';
import { DepartmentService } from '../services/department.service';
import { ProjectService } from '../services/project.service';
import { TaskService } from '../services/task.service';
import { LeaveService } from '../services/leave.service';
import { AttendanceService } from '../services/attendance.service';
import { PerformanceReviewService } from '../services/performanceReview.service';
import { TaskProgressService } from '../services/taskProgress.service';
import { ActivityLogService } from '../services/activityLog.service';
import { EmployeeRepository } from '../repositories/employee.repository';
import { DepartmentRepository } from '../repositories/department.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { TaskRepository } from '../repositories/task.repository';
import { LeaveRepository } from '../repositories/leave.repository';
import { AttendanceRepository } from '../repositories/attendance.repository';
import { PerformanceReviewRepository } from '../repositories/performanceReview.repository';
import { TaskProgressRepository } from '../repositories/taskProgress.repository';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import middlewares from '../middlewares';

const router = Router();

// Initialize all repositories
const employeeRepository = new EmployeeRepository();
const departmentRepository = new DepartmentRepository();
const projectRepository = new ProjectRepository();
const taskRepository = new TaskRepository();
const leaveRepository = new LeaveRepository();
const attendanceRepository = new AttendanceRepository();
const performanceReviewRepository = new PerformanceReviewRepository();
const taskProgressRepository = new TaskProgressRepository();
const activityLogRepository = new ActivityLogRepository();
const notificationRepository = new NotificationRepository();

// Initialize services
const notificationService = new NotificationService(notificationRepository);
const activityLogService = new ActivityLogService(activityLogRepository);

const employeeService = new EmployeeService(
    employeeRepository,
    departmentRepository,
    null as any,
    leaveRepository,
    taskRepository,
    notificationService,
    activityLogService
);

const departmentService = new DepartmentService(
    departmentRepository,
    employeeRepository,
    projectRepository,
    notificationService,
    activityLogService
);

const projectService = new ProjectService(
    projectRepository,
    departmentRepository,
    employeeRepository,
    taskRepository,
    notificationService,
    activityLogService
);

const taskService = new TaskService(
    taskRepository,
    projectRepository,
    employeeRepository,
    null as any,
    notificationService,
    activityLogService
);

const leaveService = new LeaveService(
    leaveRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const attendanceService = new AttendanceService(
    attendanceRepository,
    employeeRepository,
    leaveRepository,
    notificationService,
    activityLogService
);

const performanceReviewService = new PerformanceReviewService(
    performanceReviewRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const taskProgressService = new TaskProgressService(
    taskProgressRepository,
    taskRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const reportService = new ReportService(
    employeeService,
    departmentService,
    projectService,
    taskService,
    leaveService,
    attendanceService,
    performanceReviewService,
    taskProgressService,
    activityLogService
);

const reportController = new ReportController(reportService);

// All report routes require authentication and admin/manager role
router.use(middlewares.auth.authenticate);
router.use(middlewares.auth.requirePermission(['super_admin', 'admin', 'hr_manager', 'project_manager']));

// ==================== EXECUTIVE SUMMARY ====================
router.get('/executive-summary', (req, res, next) =>
    reportController.getExecutiveSummary(req, res, next)
);

// ==================== EMPLOYEE REPORTS ====================
router.get('/employee/:employeeId', (req, res, next) =>
    reportController.getEmployeeReport(req, res, next)
);
router.get('/my-report', (req, res, next) =>
    reportController.getMyReport(req, res, next)
);
router.get('/employees', (req, res, next) =>
    reportController.getAllEmployeesReport(req, res, next)
);
router.get('/employee/:employeeId/export/csv', (req, res, next) =>
    reportController.exportEmployeeReportToCsv(req, res, next)
);

// ==================== DEPARTMENT REPORTS ====================
router.get('/department/:departmentId', (req, res, next) =>
    reportController.getDepartmentReport(req, res, next)
);
router.get('/departments', (req, res, next) =>
    reportController.getAllDepartmentsReport(req, res, next)
);
router.get('/department/:departmentId/export/csv', (req, res, next) =>
    reportController.exportDepartmentReportToCsv(req, res, next)
);

// ==================== PROJECT REPORTS ====================
router.get('/project/:projectId', (req, res, next) =>
    reportController.getProjectReport(req, res, next)
);
router.get('/projects', (req, res, next) =>
    reportController.getAllProjectsReport(req, res, next)
);
router.get('/project/:projectId/export/csv', (req, res, next) =>
    reportController.exportProjectReportToCsv(req, res, next)
);

// ==================== ATTENDANCE REPORTS ====================
router.get('/attendance-summary', (req, res, next) =>
    reportController.getAttendanceSummaryReport(req, res, next)
);
router.get('/attendance/department/:departmentId', (req, res, next) =>
    reportController.getDepartmentAttendanceReport(req, res, next)
);

// ==================== LEAVE REPORTS ====================
router.get('/leave-summary', (req, res, next) =>
    reportController.getLeaveSummaryReport(req, res, next)
);

// ==================== PERFORMANCE REPORTS ====================
router.get('/performance-summary', (req, res, next) =>
    reportController.getPerformanceSummaryReport(req, res, next)
);
router.get('/performance/department/:departmentId', (req, res, next) =>
    reportController.getDepartmentPerformanceReport(req, res, next)
);

// ==================== PRODUCTIVITY REPORTS ====================
router.get('/productivity', (req, res, next) =>
    reportController.getProductivityReport(req, res, next)
);

// ==================== FINANCIAL REPORTS ====================
router.get('/financial', (req, res, next) =>
    reportController.getFinancialReport(req, res, next)
);

// ==================== COMPANY REPORT ====================
router.get('/company', (req, res, next) =>
    reportController.generateCompanyReport(req, res, next)
);
router.get('/company/export/csv', (req, res, next) =>
    reportController.exportCompanyReportToCsv(req, res, next)
);

export default router;