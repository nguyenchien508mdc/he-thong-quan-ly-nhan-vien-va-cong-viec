import { Router } from 'express';
import { TaskProgressController } from '../controllers/taskProgress.controller';
import { TaskProgressService } from '../services/taskProgress.service';
import { TaskProgressRepository } from '../repositories/taskProgress.repository';
import { TaskRepository } from '../repositories/task.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const taskProgressRepository = new TaskProgressRepository();
const taskRepository = new TaskRepository();
const employeeRepository = new EmployeeRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const taskProgressService = new TaskProgressService(
    taskProgressRepository,
    taskRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const taskProgressController = new TaskProgressController(taskProgressService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    taskProgressController.getPaginatedProgress(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/csv', (req, res, next) =>
    taskProgressController.exportToCsv(req, res, next)
);

router.get('/my-export/csv', (req, res, next) =>
    taskProgressController.exportMyProgressToCsv(req, res, next)
);

// ==================== CLEANUP ====================
router.post('/archive',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        taskProgressController.archiveOldLogs(req, res, next)
);

// ==================== DASHBOARD / STATISTICS ====================
router.get('/dashboard',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        taskProgressController.getDashboardStats(req, res, next)
);

router.get('/stats', (req, res, next) =>
    taskProgressController.getProgressStats(req, res, next)
);

router.get('/top-contributors', (req, res, next) =>
    taskProgressController.getTopContributors(req, res, next)
);

router.get('/average-by-task', (req, res, next) =>
    taskProgressController.getAverageProgressByTask(req, res, next)
);

// ==================== MY PROGRESS ====================
router.get('/my-progress', (req, res, next) =>
    taskProgressController.getMyProgressHistory(req, res, next)
);

router.get('/my-report', (req, res, next) =>
    taskProgressController.getMyProgressReport(req, res, next)
);

router.get('/my-weekly', (req, res, next) =>
    taskProgressController.getMyWeeklyReport(req, res, next)
);

router.get('/my-monthly', (req, res, next) =>
    taskProgressController.getMyMonthlyReport(req, res, next)
);

// ==================== EMPLOYEE PROGRESS ====================
router.get('/employee/:employeeId', (req, res, next) =>
    taskProgressController.getEmployeeProgressHistory(req, res, next)
);

router.get('/employee/:employeeId/report', (req, res, next) =>
    taskProgressController.getEmployeeProgressReport(req, res, next)
);

router.get('/employee/:employeeId/weekly', (req, res, next) =>
    taskProgressController.getWeeklyReport(req, res, next)
);

router.get('/employee/:employeeId/monthly', (req, res, next) =>
    taskProgressController.getMonthlyReport(req, res, next)
);

// ==================== BULK OPERATIONS ====================
router.post('/bulk',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        taskProgressController.bulkLogProgress(req, res, next)
);

router.post('/team/:taskId',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        taskProgressController.bulkTeamProgress(req, res, next)
);

// ==================== TASK-BASED QUERIES ====================
router.get('/task/:taskId', (req, res, next) =>
    taskProgressController.getTaskProgressHistory(req, res, next)
);

router.get('/task/:taskId/latest', (req, res, next) =>
    taskProgressController.getLatestTaskProgress(req, res, next)
);

router.get('/task/:taskId/total-hours', (req, res, next) =>
    taskProgressController.getTotalTaskHours(req, res, next)
);

router.get('/task/:taskId/contributors', (req, res, next) =>
    taskProgressController.getTaskContributors(req, res, next)
);

router.get('/task/:taskId/timeline', (req, res, next) =>
    taskProgressController.getProgressTimeline(req, res, next)
);

router.get('/task/:taskId/report', (req, res, next) =>
    taskProgressController.getTaskProgressReport(req, res, next)
);

router.get('/task/:taskId/employee/:employeeId/hours', (req, res, next) =>
    taskProgressController.getEmployeeHoursOnTask(req, res, next)
);

router.get('/task/:taskId/employee/:employeeId/check-today', (req, res, next) =>
    taskProgressController.hasLoggedToday(req, res, next)
);

router.get('/task/:taskId/my-check-today', (req, res, next) =>
    taskProgressController.hasMyLoggedToday(req, res, next)
);

// =======================================================
// 🔥 CRUD + DETAIL ROUTES (PHẢI ĐẶT SAU STATIC ROUTES)
// =======================================================

// ==================== CRUD ====================
router.post('/', (req, res, next) =>
    taskProgressController.logProgress(req, res, next)
);

router.put('/:id', (req, res, next) =>
    taskProgressController.updateProgressLog(req, res, next)
);

router.delete('/:id', (req, res, next) =>
    taskProgressController.deleteProgressLog(req, res, next)
);

router.get('/:id', (req, res, next) =>
    taskProgressController.getProgressLogById(req, res, next)
);

router.get('/', (req, res, next) =>
    taskProgressController.getAllProgressLogs(req, res, next)
);

export default router;