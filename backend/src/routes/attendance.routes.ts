import { Router } from 'express';
import { AttendanceController } from '../controllers/attendance.controller';
import { AttendanceService } from '../services/attendance.service';
import { AttendanceRepository } from '../repositories/attendance.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { LeaveRepository } from '../repositories/leave.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const attendanceRepository = new AttendanceRepository();
const employeeRepository = new EmployeeRepository();
const leaveRepository = new LeaveRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const attendanceService = new AttendanceService(
    attendanceRepository,
    employeeRepository,
    leaveRepository,
    notificationService,
    activityLogService
);

const attendanceController = new AttendanceController(attendanceService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getPaginatedAttendance(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/csv',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.exportToCsv(req, res, next)
);

// ==================== STATS / DASHBOARD ====================
router.get('/today-summary', (req, res, next) =>
    attendanceController.getTodaySummary(req, res, next)
);

router.get('/company-stats',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getCompanyStats(req, res, next)
);

router.get('/top-performers',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getTopPerformers(req, res, next)
);

router.get('/on-leave', (req, res, next) =>
    attendanceController.getEmployeesOnLeave(req, res, next)
);

// ==================== DATE RANGE ====================
router.get('/date-range', (req, res, next) =>
    attendanceController.getAttendanceByDateRange(req, res, next)
);

// ==================== AUTO PROCESS (ADMIN) ====================
router.post('/auto-mark-absent',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        attendanceController.autoMarkAbsent(req, res, next)
);

// =======================================================
// 🔥 MY ATTENDANCE
// =======================================================

router.get('/my-attendance', (req, res, next) =>
    attendanceController.getMyAttendance(req, res, next)
);

router.get('/my-monthly-report', (req, res, next) =>
    attendanceController.getMyMonthlyReport(req, res, next)
);

router.get('/my-export/csv', (req, res, next) =>
    attendanceController.exportMyAttendanceToCsv(req, res, next)
);

router.get('/my-payroll', (req, res, next) =>
    attendanceController.generateMyPayrollData(req, res, next)
);

// =======================================================
// 🔥 CHECK-IN / CHECK-OUT
// =======================================================

router.post('/check-in', (req, res, next) =>
    attendanceController.checkIn(req, res, next)
);

router.post('/check-out', (req, res, next) =>
    attendanceController.checkOut(req, res, next)
);

router.post('/manual',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.manualRecord(req, res, next)
);

// =======================================================
// 🔥 QUERY BY EMPLOYEE
// =======================================================

router.get('/employee/:employeeId',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getAttendanceByEmployee(req, res, next)
);

router.get('/employee/:employeeId/stats',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getEmployeeStats(req, res, next)
);

router.get('/employee/:employeeId/monthly-report',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getEmployeeMonthlyReport(req, res, next)
);

router.get('/employee/:employeeId/payroll',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.generateEmployeePayroll(req, res, next)
);

// =======================================================
// 🔥 QUERY BY DEPARTMENT
// =======================================================

router.get('/department/:departmentId',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getAttendanceByDepartment(req, res, next)
);

router.get('/department/:departmentId/monthly-report',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getDepartmentMonthlyReport(req, res, next)
);

// =======================================================
// 🔥 CRUD (DETAIL ROUTES PHẢI TRƯỚC /:id)
// =======================================================

router.get('/:id', (req, res, next) =>
    attendanceController.getById(req, res, next)
);

router.post('/',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.create(req, res, next)
);

router.put('/:id',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.update(req, res, next)
);

router.delete('/:id',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        attendanceController.delete(req, res, next)
);

// =======================================================
// 🔥 GENERIC LIST (CUỐI CÙNG)
// =======================================================

router.get('/',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        attendanceController.getAll(req, res, next)
);

export default router;