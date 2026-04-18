// backend/src/routes/performanceReview.routes.ts
import { Router } from 'express';
import { PerformanceReviewController } from '../controllers/performanceReview.controller';
import { PerformanceReviewService } from '../services/performanceReview.service';
import { PerformanceReviewRepository } from '../repositories/performanceReview.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const performanceReviewRepository = new PerformanceReviewRepository();
const employeeRepository = new EmployeeRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const performanceReviewService = new PerformanceReviewService(
    performanceReviewRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const performanceReviewController = new PerformanceReviewController(performanceReviewService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (PHẢI ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    performanceReviewController.getPaginatedReviews(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.searchReviews(req, res, next)
);

// ==================== STATISTICS ====================
router.get('/stats', (req, res, next) =>
    performanceReviewController.getReviewStats(req, res, next)
);

router.get('/stats/department/:departmentId',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.getDepartmentReviewStats(req, res, next)
);

router.get('/top-performers', (req, res, next) =>
    performanceReviewController.getTopPerformers(req, res, next)
);

router.get('/underperformers',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.getUnderperformers(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/csv',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.exportToCsv(req, res, next)
);

router.get('/my-export/csv', (req, res, next) =>
    performanceReviewController.exportMyReviewsToCsv(req, res, next)
);

// ==================== CURRENT USER ====================
router.get('/my-reviews', (req, res, next) =>
    performanceReviewController.getMyReviews(req, res, next)
);

router.get('/my-latest', (req, res, next) =>
    performanceReviewController.getMyLatestReview(req, res, next)
);

router.get('/my-trend', (req, res, next) =>
    performanceReviewController.getMyScoreTrend(req, res, next)
);

// ==================== EMPLOYEE / REVIEWER QUERIES ====================
router.get('/employee/:employeeId', (req, res, next) =>
    performanceReviewController.getReviewsByEmployee(req, res, next)
);

router.get('/employee/:employeeId/latest', (req, res, next) =>
    performanceReviewController.getLatestReview(req, res, next)
);

router.get('/reviewer/:reviewerId', (req, res, next) =>
    performanceReviewController.getReviewsByReviewer(req, res, next)
);

router.get('/status/:status', (req, res, next) =>
    performanceReviewController.getReviewsByStatus(req, res, next)
);

router.get('/trend/employee/:employeeId', (req, res, next) =>
    performanceReviewController.getScoreTrend(req, res, next)
);

// ==================== DETAIL (PHẢI ĐẶT TRƯỚC /:id) ====================
router.get('/with-details',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.getAllReviewsWithDetails(req, res, next)
);

router.get('/:id/details', (req, res, next) =>
    performanceReviewController.getReviewWithDetails(req, res, next)
);

// =======================================================
// 🔥 CRUD (GENERIC)
// =======================================================

router.post('/',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.createReview(req, res, next)
);

router.put('/:id',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.updateReview(req, res, next)
);

router.delete('/:id',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        performanceReviewController.deleteReview(req, res, next)
);

// ==================== WORKFLOW ====================
router.post('/:id/submit', (req, res, next) =>
    performanceReviewController.submitReview(req, res, next)
);

router.post('/:id/approve',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        performanceReviewController.approveReview(req, res, next)
);

router.post('/:id/complete', (req, res, next) =>
    performanceReviewController.completeReview(req, res, next)
);

// ==================== GENERIC ROUTES (LUÔN CUỐI CÙNG) ====================
router.get('/:id', (req, res, next) =>
    performanceReviewController.getReviewById(req, res, next)
);

router.get('/', (req, res, next) =>
    performanceReviewController.getAllReviews(req, res, next)
);

export default router;