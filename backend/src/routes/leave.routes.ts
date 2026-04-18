import { Router } from 'express';
import { LeaveController } from '../controllers/leave.controller';
import { LeaveService } from '../services/leave.service';
import { LeaveRepository } from '../repositories/leave.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const leaveRepository = new LeaveRepository();
const employeeRepository = new EmployeeRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const leaveService = new LeaveService(
    leaveRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const leaveController = new LeaveController(leaveService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    leaveController.getPaginatedLeaves(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.searchLeaves(req, res, next)
);

// ==================== STATISTICS ====================
router.get('/stats',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.getLeaveStats(req, res, next)
);

router.get('/stats/department/:departmentId',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.getLeaveStatsByDepartment(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/csv',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.exportToCsv(req, res, next)
);

router.get('/my-export/csv', (req, res, next) =>
    leaveController.exportMyLeavesToCsv(req, res, next)
);

// ==================== CALENDAR ====================
router.get('/calendar/department/:departmentId', (req, res, next) =>
    leaveController.getDepartmentLeaveCalendar(req, res, next)
);

// =======================================================
// 🔥 MY LEAVES
// =======================================================

router.get('/my-leaves', (req, res, next) =>
    leaveController.getMyLeaves(req, res, next)
);

// ==================== BALANCE ====================

router.get('/my-balance', (req, res, next) =>
    leaveController.getMyLeaveBalance(req, res, next)
);

router.get('/balance/:employeeId', (req, res, next) =>
    leaveController.getLeaveBalance(req, res, next)
);

router.get('/low-balance',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.getEmployeesLowOnLeave(req, res, next)
);

// =======================================================
// 🔥 WORKFLOW (APPROVAL)
// =======================================================

router.post('/:id/approve',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.approveLeaveRequest(req, res, next)
);

router.post('/:id/reject',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.rejectLeaveRequest(req, res, next)
);

router.post('/bulk/approve',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.bulkApprove(req, res, next)
);

router.post('/bulk/reject',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.bulkReject(req, res, next)
);

// =======================================================
// 🔥 QUERY METHODS
// =======================================================

router.get('/employee/:employeeId', (req, res, next) =>
    leaveController.getLeavesByEmployee(req, res, next)
);

router.get('/status/:status', (req, res, next) =>
    leaveController.getLeavesByStatus(req, res, next)
);

router.get('/pending',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.getPendingLeaves(req, res, next)
);

router.get('/date-range', (req, res, next) =>
    leaveController.getLeavesByDateRange(req, res, next)
);

router.get('/with-details',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        leaveController.getLeavesWithDetails(req, res, next)
);

router.get('/on-leave-today', (req, res, next) =>
    leaveController.getEmployeesOnLeaveToday(req, res, next)
);

// =======================================================
// 🔥 CRUD (DETAIL ROUTES PHẢI TRƯỚC /:id)
// =======================================================

router.get('/:id', (req, res, next) =>
    leaveController.getLeaveById(req, res, next)
);

router.post('/', (req, res, next) =>
    leaveController.createLeaveRequest(req, res, next)
);

router.put('/:id', (req, res, next) =>
    leaveController.updateLeaveRequest(req, res, next)
);

router.delete('/:id', (req, res, next) =>
    leaveController.cancelLeaveRequest(req, res, next)
);

// =======================================================
// 🔥 GENERIC LIST (CUỐI CÙNG)
// =======================================================

router.get('/', (req, res, next) =>
    leaveController.getAllLeaves(req, res, next)
);

export default router;