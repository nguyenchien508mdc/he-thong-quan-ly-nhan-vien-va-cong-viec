import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { NotificationService } from '../services/notification.service';
import { NotificationRepository } from '../repositories/notification.repository';
import middlewares from '../middlewares';

const router = Router();

// ==================== DEPENDENCIES ====================
const notificationRepository = new NotificationRepository();
const notificationService = new NotificationService(notificationRepository);
const notificationController = new NotificationController(notificationService);

// ==================== GLOBAL MIDDLEWARE ====================
router.use(middlewares.auth.authenticate);

// =======================================================
// 🔥 STATIC / SPECIAL ROUTES (LUÔN ĐẶT TRƯỚC)
// =======================================================

// ==================== PAGINATION ====================
router.get('/paginated', (req, res, next) =>
    notificationController.getPaginatedNotifications(req, res, next)
);

// ==================== SEARCH ====================
router.get('/search', (req, res, next) =>
    notificationController.searchNotifications(req, res, next)
);

// ==================== GLOBAL STATS ====================
router.get('/global-stats',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        notificationController.getGlobalNotificationStats(req, res, next)
);

// ==================== UNREAD ====================
router.get('/unread-count', (req, res, next) =>
    notificationController.getUnreadCount(req, res, next)
);

// =======================================================
// 🔥 MY NOTIFICATIONS
// =======================================================

router.get('/my-notifications', (req, res, next) =>
    notificationController.getMyNotifications(req, res, next)
);

router.get('/my-unread', (req, res, next) =>
    notificationController.getMyUnreadNotifications(req, res, next)
);

router.get('/my-stats', (req, res, next) =>
    notificationController.getMyNotificationStats(req, res, next)
);

router.post('/my-weekly-summary', (req, res, next) =>
    notificationController.sendMyWeeklySummary(req, res, next)
);

// =======================================================
// 🔥 SEND NOTIFICATIONS
// =======================================================

router.post('/send',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.sendToUser(req, res, next)
);

router.post('/send-to-many',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.sendToMany(req, res, next)
);

router.post('/send-to-department',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.sendToDepartment(req, res, next)
);

router.post('/send-to-role',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.sendToRole(req, res, next)
);

router.post('/send-to-all',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        notificationController.sendToAll(req, res, next)
);

// =======================================================
// 🔥 TEMPLATE NOTIFICATIONS
// =======================================================

router.post('/task-assigned', (req, res, next) =>
    notificationController.notifyTaskAssigned(req, res, next)
);

router.post('/task-deadline', (req, res, next) =>
    notificationController.notifyTaskDeadline(req, res, next)
);

router.post('/task-completed', (req, res, next) =>
    notificationController.notifyTaskCompleted(req, res, next)
);

router.post('/leave-approved', (req, res, next) =>
    notificationController.notifyLeaveApproved(req, res, next)
);

router.post('/leave-rejected', (req, res, next) =>
    notificationController.notifyLeaveRejected(req, res, next)
);

// =======================================================
// 🔥 UPDATE METHODS
// =======================================================

router.put('/read-all', (req, res, next) =>
    notificationController.markAllAsRead(req, res, next)
);

router.put('/mark-multiple-read', (req, res, next) =>
    notificationController.markMultipleAsRead(req, res, next)
);

// =======================================================
// 🔥 QUERY BY TYPE / USER (STATIC FIRST)
// =======================================================

router.get('/type/:type', (req, res, next) =>
    notificationController.getNotificationsByType(req, res, next)
);

router.get('/user/:userId',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.getNotificationsByUser(req, res, next)
);

// =======================================================
// 🔥 CRUD (DETAIL ROUTES)
// =======================================================

router.get('/:id', (req, res, next) =>
    notificationController.getById(req, res, next)
);

router.post('/',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.create(req, res, next)
);

router.put('/:id',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.update(req, res, next)
);

router.put('/:id/read', (req, res, next) =>
    notificationController.markAsRead(req, res, next)
);

router.delete('/:id', (req, res, next) =>
    notificationController.deleteNotification(req, res, next)
);

// =======================================================
// 🔥 BULK / CLEANUP
// =======================================================

router.delete('/delete-all', (req, res, next) =>
    notificationController.deleteAllMyNotifications(req, res, next)
);

router.delete('/cleanup',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        notificationController.deleteOldNotifications(req, res, next)
);

// =======================================================
// 🔥 SCHEDULED NOTIFICATIONS
// =======================================================

router.post('/send-daily-reminders',
    middlewares.auth.requirePermission(['admin']),
    (req, res, next) =>
        notificationController.sendDailyReminders(req, res, next)
);

router.post('/send-weekly-summary/:userId',
    middlewares.auth.requirePermission(['admin', 'hr_manager']),
    (req, res, next) =>
        notificationController.sendWeeklySummary(req, res, next)
);

export default router;