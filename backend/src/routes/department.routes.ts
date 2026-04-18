import { Router } from 'express';
import { DepartmentController } from '../controllers/department.controller';
import { DepartmentService } from '../services/department.service';
import { DepartmentRepository } from '../repositories/department.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const departmentRepository = new DepartmentRepository();
const employeeRepository = new EmployeeRepository();
const projectRepository = new ProjectRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const departmentService = new DepartmentService(
    departmentRepository,
    employeeRepository,
    projectRepository,
    notificationService,
    activityLogService
);

const departmentController = new DepartmentController(departmentService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    departmentController.getPaginatedDepartments(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search', (req, res, next) =>
    departmentController.searchDepartments(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/csv',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.exportToCsv(req, res, next)
);

// ==================== TREE ====================
router.get('/tree', (req, res, next) =>
    departmentController.getDepartmentTree(req, res, next)
);

// ==================== STATS ====================
router.get('/stats', (req, res, next) =>
    departmentController.getDepartmentStats(req, res, next)
);

router.get('/budget-stats', (req, res, next) =>
    departmentController.getBudgetStats(req, res, next)
);

router.get('/largest', (req, res, next) =>
    departmentController.getLargestDepartments(req, res, next)
);

router.get('/performance',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.getDepartmentPerformance(req, res, next)
);

router.get('/salary-costs',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.getSalaryCostStats(req, res, next)
);

// ==================== SPECIAL OPERATIONS ====================
router.post('/merge',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        departmentController.mergeDepartments(req, res, next)
);

// =======================================================
// 🔥 ORG / STRUCTURE (CHILD DATA)
// =======================================================

router.get('/with-stats',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.getAllDepartmentsWithStats(req, res, next)
);

// =======================================================
// 🔥 FILTER / QUERY BY CRITERIA
// =======================================================

router.get('/manager/:managerId', (req, res, next) =>
    departmentController.getDepartmentsByManager(req, res, next)
);

router.get('/status/:status', (req, res, next) =>
    departmentController.getDepartmentsByStatus(req, res, next)
);

router.get('/code/:code', (req, res, next) =>
    departmentController.getDepartmentByCode(req, res, next)
);

// =======================================================
// 🔥 DETAIL ROUTES (PHẢI TRƯỚC /:id)
// =======================================================

router.get('/:id/details', (req, res, next) =>
    departmentController.getDepartmentDetails(req, res, next)
);

router.get('/:id/employees', (req, res, next) =>
    departmentController.getDepartmentEmployees(req, res, next)
);

router.get('/:id/projects', (req, res, next) =>
    departmentController.getDepartmentProjects(req, res, next)
);

// =======================================================
// 🔥 BUSINESS OPERATIONS (BY ID)
// =======================================================

router.put('/:id/budget',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.updateBudget(req, res, next)
);

router.put('/:id/manager',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.changeManager(req, res, next)
);

router.post('/:id/activate',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.activateDepartment(req, res, next)
);

router.post('/:id/deactivate',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.deactivateDepartment(req, res, next)
);

// =======================================================
// 🔥 CRUD CORE
// =======================================================

router.post('/',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.createDepartment(req, res, next)
);

router.put('/:id',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        departmentController.updateDepartment(req, res, next)
);

router.delete('/:id',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        departmentController.deleteDepartment(req, res, next)
);

router.get('/:id', (req, res, next) =>
    departmentController.getDepartmentById(req, res, next)
);

router.get('/', (req, res, next) =>
    departmentController.getAllDepartments(req, res, next)
);

export default router;