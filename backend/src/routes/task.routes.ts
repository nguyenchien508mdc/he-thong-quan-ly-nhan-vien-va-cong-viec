import { Router } from 'express';
import { TaskController } from '../controllers/task.controller';
import { TaskService } from '../services/task.service';
import { TaskRepository } from '../repositories/task.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { AssignmentService } from '../services/assignment.service';
import { AssignmentRepository } from '../repositories/assignment.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const taskRepository = new TaskRepository();
const projectRepository = new ProjectRepository();
const employeeRepository = new EmployeeRepository();
const assignmentRepository = new AssignmentRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const assignmentService = new AssignmentService(
    assignmentRepository,
    taskRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const taskService = new TaskService(
    taskRepository,
    projectRepository,
    employeeRepository,
    assignmentService,
    notificationService,
    activityLogService
);

const taskController = new TaskController(taskService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    taskController.getPaginatedTasks(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search', (req, res, next) =>
    taskController.searchTasks(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/csv', (req, res, next) =>
    taskController.exportToCsv(req, res, next)
);

router.get('/my-export/csv', (req, res, next) =>
    taskController.exportMyTasksToCsv(req, res, next)
);

// ==================== STATS ====================
router.get('/stats', (req, res, next) =>
    taskController.getTaskStats(req, res, next)
);

router.get('/employee/:employeeId/stats', (req, res, next) =>
    taskController.getEmployeeTaskStats(req, res, next)
);

router.get('/project/:projectId/stats', (req, res, next) =>
    taskController.getProjectTaskStats(req, res, next)
);

router.get('/my-stats', (req, res, next) =>
    taskController.getMyTaskStats(req, res, next)
);

router.get('/summary', (req, res, next) =>
    taskController.getTaskSummaryByEmployee(req, res, next)
);

router.get('/monthly-stats', (req, res, next) =>
    taskController.getMonthlyTaskStats(req, res, next)
);

// ==================== MY TASKS ====================
router.get('/my-tasks', (req, res, next) =>
    taskController.getMyTasks(req, res, next)
);

// ==================== FILTER QUERIES ====================
router.get('/pending', (req, res, next) =>
    taskController.getPendingTasks(req, res, next)
);

router.get('/overdue', (req, res, next) =>
    taskController.getOverdueTasks(req, res, next)
);

router.get('/upcoming', (req, res, next) =>
    taskController.getUpcomingTasks(req, res, next)
);

router.get('/needs-review', (req, res, next) =>
    taskController.getTasksNeedingReview(req, res, next)
);

router.get('/priority/:priority', (req, res, next) =>
    taskController.getTasksByPriority(req, res, next)
);

router.get('/type/:taskType', (req, res, next) =>
    taskController.getTasksByType(req, res, next)
);

router.get('/tag/:tag', (req, res, next) =>
    taskController.getTasksByTag(req, res, next)
);

// ==================== ASSIGNMENT / RELATION QUERIES ====================
router.get('/project/:projectId', (req, res, next) =>
    taskController.getTasksByProject(req, res, next)
);

router.get('/assignee/:assigneeId', (req, res, next) =>
    taskController.getTasksByAssignee(req, res, next)
);

router.get('/reviewer/:reviewerId', (req, res, next) =>
    taskController.getTasksByReviewer(req, res, next)
);

// =======================================================
// 🔥 DETAIL ROUTES (PHẢI TRƯỚC /:id)
// =======================================================

router.get('/with-details', (req, res, next) =>
    taskController.getTaskDetails(req, res, next)
);

router.get('/:id/details', (req, res, next) =>
    taskController.getTaskDetails(req, res, next)
);

router.get('/:id/tree', (req, res, next) =>
    taskController.getTaskTree(req, res, next)
);

// =======================================================
// 🔥 TASK CRUD
// =======================================================

router.post('/', (req, res, next) =>
    taskController.createTask(req, res, next)
);

router.put('/:id', (req, res, next) =>
    taskController.updateTask(req, res, next)
);

router.delete('/:id', (req, res, next) =>
    taskController.deleteTask(req, res, next)
);

// =======================================================
// 🔥 STATUS MANAGEMENT
// =======================================================

router.post('/:id/assign',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        taskController.assignTask(req, res, next)
);

router.post('/:id/start', (req, res, next) =>
    taskController.startTask(req, res, next)
);

router.post('/:id/submit-review', (req, res, next) =>
    taskController.submitForReview(req, res, next)
);

router.post('/:id/approve', (req, res, next) =>
    taskController.approveTask(req, res, next)
);

router.post('/:id/reject', (req, res, next) =>
    taskController.rejectTask(req, res, next)
);

router.post('/:id/complete', (req, res, next) =>
    taskController.markCompleted(req, res, next)
);

router.post('/:id/reopen',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        taskController.reopenTask(req, res, next)
);

router.post('/:id/cancel',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        taskController.cancelTask(req, res, next)
);

// =======================================================
// 🔥 PROGRESS MANAGEMENT
// =======================================================

router.put('/:id/progress', (req, res, next) =>
    taskController.updateProgress(req, res, next)
);

router.put('/:id/actual-hours', (req, res, next) =>
    taskController.updateActualHours(req, res, next)
);

// =======================================================
// 🔥 GENERIC ROUTES (LUÔN CUỐI CÙNG)
// =======================================================

router.get('/:id', (req, res, next) =>
    taskController.getTaskById(req, res, next)
);

router.get('/', (req, res, next) =>
    taskController.getAllTasks(req, res, next)
);

export default router;