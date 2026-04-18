import { Router } from 'express';
import { ProjectController } from '../controllers/project.controller';
import { ProjectService } from '../services/project.service';
import { ProjectRepository } from '../repositories/project.repository';
import { DepartmentRepository } from '../repositories/department.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { TaskRepository } from '../repositories/task.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== INIT DEPENDENCIES ====================
const projectRepository = new ProjectRepository();
const departmentRepository = new DepartmentRepository();
const employeeRepository = new EmployeeRepository();
const taskRepository = new TaskRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const projectService = new ProjectService(
    projectRepository,
    departmentRepository,
    employeeRepository,
    taskRepository,
    notificationService,
    activityLogService
);
const projectController = new ProjectController(projectService);

// ==================== MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// ===================================================
// 🔹 1. STATIC ROUTES (KHÔNG CÓ PARAM)
// ===================================================

// Pagination
router.get('/paginated', (req, res, next) =>
    projectController.getPaginatedProjects(req, res, next)
);

// Search
router.get('/search', (req, res, next) =>
    projectController.searchProjects(req, res, next)
);

// Statistics
router.get('/stats', (req, res, next) =>
    projectController.getProjectStats(req, res, next)
);
router.get('/budget-stats', (req, res, next) =>
    projectController.getBudgetStatsByDepartment(req, res, next)
);
router.get('/top-performing', (req, res, next) =>
    projectController.getTopPerformingProjects(req, res, next)
);

// Dashboard
router.get('/my-dashboard', (req, res, next) =>
    projectController.getMyManagerDashboard(req, res, next)
);

// Special filters
router.get('/active', (req, res, next) =>
    projectController.getActiveProjects(req, res, next)
);
router.get('/ending-soon', (req, res, next) =>
    projectController.getProjectsEndingSoon(req, res, next)
);
router.get('/overdue', (req, res, next) =>
    projectController.getOverdueProjects(req, res, next)
);

// Budget special
router.get(
    '/budget-overrun',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        projectController.getProjectsExceedingBudget(req, res, next)
);

// Export
router.get(
    '/export/csv',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        projectController.exportToCsv(req, res, next)
);

// ===================================================
// 🔹 2. PREFIX PARAM ROUTES
// ===================================================

router.get('/department/:departmentId', (req, res, next) =>
    projectController.getProjectsByDepartment(req, res, next)
);

router.get('/manager/:managerId', (req, res, next) =>
    projectController.getProjectsByManager(req, res, next)
);

router.get(
    '/manager-dashboard/:managerId',
    middlewares.auth.requirePermission(['admin', 'project_manager']),
    (req, res, next) =>
        projectController.getManagerDashboard(req, res, next)
);

router.get('/status/:status', (req, res, next) =>
    projectController.getProjectsByStatus(req, res, next)
);

router.get('/priority/:priority', (req, res, next) =>
    projectController.getProjectsByPriority(req, res, next)
);

router.get('/tag/:tag', (req, res, next) =>
    projectController.getProjectsByTag(req, res, next)
);

// ===================================================
// 🔹 3. ID + SUB ROUTES
// ===================================================

// Details
router.get('/:id/details', (req, res, next) =>
    projectController.getProjectDetails(req, res, next)
);

router.get('/:id/progress-history', (req, res, next) =>
    projectController.getProgressHistory(req, res, next)
);

// Status actions
router.post('/:id/start', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.startProject(req, res, next)
);
router.post('/:id/hold', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.holdProject(req, res, next)
);
router.post('/:id/resume', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.resumeProject(req, res, next)
);
router.post('/:id/complete', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.completeProject(req, res, next)
);
router.post('/:id/cancel', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.cancelProject(req, res, next)
);
router.post('/:id/archive', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.archiveProject(req, res, next)
);

// Progress
router.put('/:id/progress', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.updateProgress(req, res, next)
);
router.post('/:id/auto-progress', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.autoUpdateProgress(req, res, next)
);

// Budget
router.put('/:id/budget', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.updateBudget(req, res, next)
);
router.put('/:id/actual-cost', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.updateActualCost(req, res, next)
);
router.post('/:id/auto-cost', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.autoUpdateActualCost(req, res, next)
);

// Clone
router.post('/:id/clone', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.cloneProject(req, res, next)
);

// ===================================================
// 🔹 4. CRUD (ID ROUTE CUỐI)
// ===================================================

router.post('/', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.createProject(req, res, next)
);

router.put('/:id', middlewares.auth.requirePermission(['admin', 'project_manager']), (req, res, next) =>
    projectController.updateProject(req, res, next)
);

router.delete('/:id', middlewares.auth.requirePermission(['admin']), (req, res, next) =>
    projectController.deleteProject(req, res, next)
);

router.get('/:id', (req, res, next) =>
    projectController.getProjectById(req, res, next)
);

router.get('/', (req, res, next) =>
    projectController.getAllProjects(req, res, next)
);

export default router;