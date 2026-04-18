import { Router } from 'express';
import { EmployeeController } from '../controllers/employee.controller';
import { EmployeeService } from '../services/employee.service';
import { EmployeeRepository } from '../repositories/employee.repository';
import { DepartmentRepository } from '../repositories/department.repository';
import { UserRepository } from '../repositories/user.repository';
import { LeaveRepository } from '../repositories/leave.repository';
import { TaskRepository } from '../repositories/task.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

import multer from 'multer';
import path from 'path';

const router = Router();

// ==================== UPLOAD CONFIG ====================
const uploadPath = path.resolve(process.env.UPLOAD_PATH || './uploads');
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadPath),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// ==================== DEPENDENCIES ====================
const employeeRepository = new EmployeeRepository();
const departmentRepository = new DepartmentRepository();
const userRepository = new UserRepository();
const leaveRepository = new LeaveRepository();
const taskRepository = new TaskRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const employeeService = new EmployeeService(
    employeeRepository,
    departmentRepository,
    userRepository,
    leaveRepository,
    taskRepository,
    notificationService,
    activityLogService
);

const employeeController = new EmployeeController(employeeService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    employeeController.getPaginatedEmployees(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search', (req, res, next) =>
    employeeController.searchEmployees(req, res, next)
);

router.get('/search/identifier', (req, res, next) =>
    employeeController.findByIdentifier(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/csv',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.exportToCsv(req, res, next)
);

// ==================== STATS ====================
router.get('/stats', (req, res, next) =>
    employeeController.getEmployeeStats(req, res, next)
);

router.get('/stats/by-department', (req, res, next) =>
    employeeController.getEmployeeSummaryByDepartment(req, res, next)
);

router.get('/stats/by-age', (req, res, next) =>
    employeeController.getAgeStats(req, res, next)
);

router.get('/stats/turnover',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.getTurnoverRate(req, res, next)
);

// ==================== SPECIAL LISTS ====================
router.get('/contract-expiring',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.getContractExpiringSoon(req, res, next)
);

router.get('/probation',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.getProbationEmployees(req, res, next)
);

router.get('/birthday-this-month', (req, res, next) =>
    employeeController.getBirthdayThisMonth(req, res, next)
);

// =======================================================
// 🔥 MY PROFILE
// =======================================================

router.get('/me', (req, res, next) =>
    employeeController.getMyProfile(req, res, next)
);

router.put('/me', (req, res, next) =>
    employeeController.updateMyProfile(req, res, next)
);

// =======================================================
// 🔥 ORG STRUCTURE (DEPARTMENT / MANAGER)
// =======================================================

router.get('/department/:departmentId', (req, res, next) =>
    employeeController.getEmployeesByDepartment(req, res, next)
);

router.get('/manager/:managerId', (req, res, next) =>
    employeeController.getEmployeesByManager(req, res, next)
);

// =======================================================
// 🔥 CRUD + DETAIL ROUTES (PHẢI ĐẶT TRƯỚC /:id)
// =======================================================

router.get('/:id/details', (req, res, next) =>
    employeeController.getEmployeeDetails(req, res, next)
);

// =======================================================
// 🔥 BUSINESS OPERATIONS (THEO ID)
// =======================================================

router.post('/:id/transfer-department',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.transferDepartment(req, res, next)
);

router.post('/:id/promote',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.promoteEmployee(req, res, next)
);

router.post('/:id/resign',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.resignEmployee(req, res, next)
);

// ==================== SKILLS ====================
router.post('/:id/skills', (req, res, next) =>
    employeeController.addSkill(req, res, next)
);

router.delete('/:id/skills/:skill', (req, res, next) =>
    employeeController.removeSkill(req, res, next)
);

// ==================== UPLOAD AVATAR ====================
router.put('/:id',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    upload.single('avatar'),
    (req, res, next) =>
        employeeController.updateEmployee(req, res, next)
);

// =======================================================
// 🔥 CRUD CORE (CUỐI CÙNG)
// =======================================================

router.post('/',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        employeeController.createEmployee(req, res, next)
);

router.delete('/:id',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        employeeController.deleteEmployee(req, res, next)
);

router.get('/:id', (req, res, next) =>
    employeeController.getEmployeeById(req, res, next)
);

router.get('/', (req, res, next) =>
    employeeController.getAllEmployees(req, res, next)
);

export default router;