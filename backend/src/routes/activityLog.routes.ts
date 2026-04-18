// backend/src/routes/activityLog.routes.ts
import { Router } from 'express';
import { ActivityLogController } from '../controllers/activityLog.controller';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);
const activityLogController = new ActivityLogController(activityLogService);

// ==================== AUTH ====================
router.use(middlewares.auth.authenticate);
router.use(middlewares.auth.requirePermission(['admin', 'super_admin']));

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    activityLogController.getPaginatedLogs(req, res, next)
);

// ==================== CRUD ====================
router.get('/', (req, res, next) =>
    activityLogController.getAll(req, res, next)
);

router.get('/:id', (req, res, next) =>
    activityLogController.getById(req, res, next)
);

// Admin/manual CRUD operations
router.post('/', (req, res, next) =>
    activityLogController.create(req, res, next)
);

router.put('/:id', (req, res, next) =>
    activityLogController.update(req, res, next)
);

router.delete('/:id', (req, res, next) =>
    activityLogController.delete(req, res, next)
);

// ==================== QUERY ROUTES ====================
router.get('/user/:userId', (req, res, next) =>
    activityLogController.getLogsByUser(req, res, next)
);

router.get('/user/:userId/detail', (req, res, next) =>
    activityLogController.getUserActivityDetail(req, res, next)
);

router.get('/entity/:entityType/:entityId', (req, res, next) =>
    activityLogController.getLogsByEntity(req, res, next)
);

router.get('/action/:action', (req, res, next) =>
    activityLogController.getLogsByAction(req, res, next)
);

router.get('/recent', (req, res, next) =>
    activityLogController.getRecentLogs(req, res, next)
);

router.get('/date-range', (req, res, next) =>
    activityLogController.getLogsByDateRange(req, res, next)
);

router.get('/with-details', (req, res, next) =>
    activityLogController.getLogsWithUserDetails(req, res, next)
);

// ==================== STATISTICS ====================
router.get('/stats', (req, res, next) =>
    activityLogController.getActivityStats(req, res, next)
);

router.get('/stats/user/:userId', (req, res, next) =>
    activityLogController.getUserStats(req, res, next)
);

router.get('/stats/entity/:entityType/:entityId', (req, res, next) =>
    activityLogController.getEntityStats(req, res, next)
);

// ==================== AUDIT ====================
router.get('/audit/:entityType/:entityId', (req, res, next) =>
    activityLogController.auditEntity(req, res, next)
);

router.get('/audit/:entityType/:entityId/field/:fieldName', (req, res, next) =>
    activityLogController.getFieldHistory(req, res, next)
);

router.get('/timeline/:entityType/:entityId', (req, res, next) =>
    activityLogController.getEntityTimeline(req, res, next)
);

// ==================== CLEANUP ====================
router.delete('/cleanup', (req, res, next) =>
    activityLogController.cleanupOldLogs(req, res, next)
);

router.delete('/entity/:entityType/:entityId', (req, res, next) =>
    activityLogController.deleteLogsByEntity(req, res, next)
);

router.delete('/user/:userId', (req, res, next) =>
    activityLogController.deleteLogsByUser(req, res, next)
);

// ==================== EXPORT ====================
router.get('/export/json', (req, res, next) =>
    activityLogController.exportLogs(req, res, next)
);

router.get('/export/csv', (req, res, next) =>
    activityLogController.exportLogsToCsv(req, res, next)
);

export default router;