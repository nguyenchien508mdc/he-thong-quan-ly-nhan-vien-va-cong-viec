import { Router } from 'express';
import { AssignmentController } from '../controllers/assignment.controller';
import { AssignmentService } from '../services/assignment.service';
import { AssignmentRepository } from '../repositories/assignment.repository';
import { TaskRepository } from '../repositories/task.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const assignmentRepository = new AssignmentRepository();
const taskRepository = new TaskRepository();
const employeeRepository = new EmployeeRepository();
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

const assignmentController = new AssignmentController(assignmentService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    assignmentController.getPaginatedAssignments(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search', (req, res, next) =>
    assignmentController.searchAssignments(req, res, next)
);

// ==================== STATS ====================
router.get('/stats',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.getAssignmentStats(req, res, next)
);

// ==================== WITH DETAILS ====================
router.get('/with-details', (req, res, next) =>
    assignmentController.getAssignmentsWithDetails(req, res, next)
);

// ==================== ADMIN MAINTENANCE ====================
router.post('/reassign',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        assignmentController.reassignAll(req, res, next)
);

router.post('/cleanup',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        assignmentController.cleanupStaleAssignments(req, res, next)
);

// =======================================================
// 🔥 TASK-BASED QUERIES
// =======================================================

router.post('/task/:taskId/leader',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.setTaskLeader(req, res, next)
);

router.get('/task/:taskId', (req, res, next) =>
    assignmentController.getAssignmentsByTask(req, res, next)
);

router.get('/task/:taskId/leader', (req, res, next) =>
    assignmentController.getTaskLeader(req, res, next)
);

router.get('/task/:taskId/team', (req, res, next) =>
    assignmentController.getTaskTeam(req, res, next)
);

router.get('/task/:taskId/performance', (req, res, next) =>
    assignmentController.getTeamPerformance(req, res, next)
);

// =======================================================
// 🔥 EMPLOYEE-BASED QUERIES
// =======================================================

router.get('/employee/:employeeId', (req, res, next) =>
    assignmentController.getAssignmentsByEmployee(req, res, next)
);

router.get('/employee/:employeeId/active', (req, res, next) =>
    assignmentController.getActiveAssignmentsByEmployee(req, res, next)
);

router.get('/employee/:employeeId/workload', (req, res, next) =>
    assignmentController.getEmployeeWorkload(req, res, next)
);

// =======================================================
// 🔥 ROLE-BASED QUERIES
// =======================================================

router.get('/role/:role', (req, res, next) =>
    assignmentController.getAssignmentsByRole(req, res, next)
);

// =======================================================
// 🔥 STATUS MANAGEMENT
// =======================================================

router.post('/:id/complete', (req, res, next) =>
    assignmentController.completeAssignment(req, res, next)
);

router.post('/:id/cancel',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.cancelAssignment(req, res, next)
);

router.post('/:id/reactivate',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.reactivateAssignment(req, res, next)
);

// =======================================================
// 🔥 BUSINESS OPERATIONS (BY ID)
// =======================================================

router.put('/:id/role',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.changeRole(req, res, next)
);

// =======================================================
// 🔥 BULK OPERATIONS
// =======================================================

router.post('/bulk',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.createBulkAssignments(req, res, next)
);

// =======================================================
// 🔥 CRUD (DETAIL ROUTES PHẢI TRƯỚC /:id)
// =======================================================

router.get('/:id', (req, res, next) =>
    assignmentController.getAssignmentById(req, res, next)
);

router.post('/',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.createAssignment(req, res, next)
);

router.put('/:id',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.updateAssignment(req, res, next)
);

router.delete('/:id',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        assignmentController.deleteAssignment(req, res, next)
);

// =======================================================
// 🔥 GENERIC LIST (CUỐI CÙNG)
// =======================================================

router.get('/', (req, res, next) =>
    assignmentController.getAllAssignments(req, res, next)
);

export default router;