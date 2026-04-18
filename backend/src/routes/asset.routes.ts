// backend/src/routes/asset.routes.ts
import { Router } from 'express';
import { AssetController } from '../controllers/asset.controller';
import { AssetService } from '../services/asset.service';
import { AssetRepository } from '../repositories/asset.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { ActivityLogService } from '../services/activityLog.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const assetRepository = new AssetRepository();
const employeeRepository = new EmployeeRepository();
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const activityLogRepository = new ActivityLogRepository();
const activityLogService = new ActivityLogService(activityLogRepository);

const assetService = new AssetService(
    assetRepository,
    employeeRepository,
    notificationService,
    activityLogService
);

const assetController = new AssetController(assetService);

// ==================== AUTH ====================
router.use(middlewares.auth.authenticate);

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    assetController.getPaginatedAssets(req, res, next)
);

// ==================== CRUD ====================
router.post(
    '/',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) => assetController.createAsset(req, res, next)
);

router.get('/', (req, res, next) =>
    assetController.getAllAssets(req, res, next)
);

router.get('/:id', (req, res, next) =>
    assetController.getAssetById(req, res, next)
);

router.put(
    '/:id',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) => assetController.updateAsset(req, res, next)
);

router.delete(
    '/:id',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) => assetController.deleteAsset(req, res, next)
);

// ==================== ASSET LIFECYCLE ACTIONS ====================
router.post(
    '/:id/assign',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) => assetController.assignAsset(req, res, next)
);

router.post(
    '/:id/return',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) => assetController.returnAsset(req, res, next)
);

router.post(
    '/:id/maintenance',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) => assetController.maintenanceAsset(req, res, next)
);

router.post(
    '/:id/damage',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) => assetController.damageAsset(req, res, next)
);

router.post(
    '/:id/dispose',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) => assetController.disposeAsset(req, res, next)
);

// ==================== DEPRECIATION ====================
router.get('/:id/depreciation', (req, res, next) =>
    assetController.calculateDepreciation(req, res, next)
);

router.post(
    '/depreciation/calculate-all',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) => assetController.calculateAllDepreciations(req, res, next)
);

// ==================== QUERY BY IDENTIFIER ====================
router.get('/code/:code', (req, res, next) =>
    assetController.getAssetByCode(req, res, next)
);

// ==================== FILTER QUERIES ====================
router.get('/status/:status', (req, res, next) =>
    assetController.getAssetsByStatus(req, res, next)
);

router.get('/employee/:employeeId', (req, res, next) =>
    assetController.getAssetsByEmployee(req, res, next)
);

router.get('/available', (req, res, next) =>
    assetController.getAvailableAssets(req, res, next)
);

router.get('/depreciated', (req, res, next) =>
    assetController.getDepreciatedAssets(req, res, next)
);

// ==================== STATISTICS ====================
router.get('/stats', (req, res, next) =>
    assetController.getAssetStats(req, res, next)
);

router.get('/stats/by-type', (req, res, next) =>
    assetController.getAssetStatsByType(req, res, next)
);

router.get(
    '/dashboard',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) => assetController.getAssetDashboard(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search', (req, res, next) =>
    assetController.searchAssets(req, res, next)
);

// ==================== EXPORT ====================
router.get(
    '/export/csv',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) => assetController.exportAssets(req, res, next)
);

export default router;