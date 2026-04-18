// backend/src/controllers/notification.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { NotificationService } from '../services/notification.service';
import { Notification } from '../types';

export class NotificationController extends BaseController<Notification> {
    private notificationService: NotificationService;

    constructor(notificationService: NotificationService) {
        super(notificationService);
        this.notificationService = notificationService;
    }

    // ==================== SEND NOTIFICATIONS ====================

    /**
     * Gửi thông báo cho user
     * POST /api/notifications/send
     */
    async sendToUser(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, title, content, type, link } = req.body;

            if (!userId || !title || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'userId, title and content are required'
                });
            }

            const notification = await this.notificationService.sendToUser({
                userId,
                title,
                content,
                type,
                link,
                senderId: req.user?.id
            });

            res.status(201).json({
                success: true,
                data: notification,
                message: 'Notification sent successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo cho nhiều users
     * POST /api/notifications/send-to-many
     */
    async sendToMany(req: Request, res: Response, next: NextFunction) {
        try {
            const { userIds, title, content, type, link } = req.body;

            if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'userIds array is required'
                });
            }

            if (!title || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'title and content are required'
                });
            }

            const result = await this.notificationService.sendToMany({
                userIds,
                title,
                content,
                type,
                link,
                senderId: req.user?.id
            });

            res.status(201).json({
                success: true,
                data: result,
                message: `Sent to ${result.sent} users, ${result.failed} failed`
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo cho tất cả users
     * POST /api/notifications/send-to-all
     */
    async sendToAll(req: Request, res: Response, next: NextFunction) {
        try {
            const { title, content, type, link, excludeUserIds } = req.body;

            if (!title || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'title and content are required'
                });
            }

            const result = await this.notificationService.sendToAll(
                title,
                content,
                type,
                link,
                excludeUserIds
            );

            res.status(201).json({
                success: true,
                data: result,
                message: `Sent to ${result.sent} users`
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo cho phòng ban
     * POST /api/notifications/send-to-department
     */
    async sendToDepartment(req: Request, res: Response, next: NextFunction) {
        try {
            const { departmentId, title, content, type, link } = req.body;

            if (!departmentId || !title || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'departmentId, title and content are required'
                });
            }

            const result = await this.notificationService.sendToDepartment(
                departmentId,
                title,
                content,
                type,
                link
            );

            res.status(201).json({
                success: true,
                data: result,
                message: `Sent to ${result.sent} users in department`
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo cho role
     * POST /api/notifications/send-to-role
     */
    async sendToRole(req: Request, res: Response, next: NextFunction) {
        try {
            const { role, title, content, type, link } = req.body;

            if (!role || !title || !content) {
                return res.status(400).json({
                    success: false,
                    message: 'role, title and content are required'
                });
            }

            const result = await this.notificationService.sendToRole(
                role,
                title,
                content,
                type,
                link
            );

            res.status(201).json({
                success: true,
                data: result,
                message: `Sent to ${result.sent} users with role ${role}`
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== TEMPLATE NOTIFICATIONS ====================

    /**
     * Gửi thông báo task được giao
     * POST /api/notifications/task-assigned
     */
    async notifyTaskAssigned(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, taskId, taskTitle, assignedBy } = req.body;

            if (!userId || !taskId || !taskTitle) {
                return res.status(400).json({
                    success: false,
                    message: 'userId, taskId and taskTitle are required'
                });
            }

            const notification = await this.notificationService.notifyTaskAssigned(
                userId,
                taskId,
                taskTitle,
                assignedBy || 'Someone'
            );

            res.status(201).json({
                success: true,
                data: notification,
                message: 'Task assignment notification sent'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo task sắp đến hạn
     * POST /api/notifications/task-deadline
     */
    async notifyTaskDeadline(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, taskId, taskTitle, dueDate } = req.body;

            if (!userId || !taskId || !taskTitle || !dueDate) {
                return res.status(400).json({
                    success: false,
                    message: 'userId, taskId, taskTitle and dueDate are required'
                });
            }

            const notification = await this.notificationService.notifyTaskDeadline(
                userId,
                taskId,
                taskTitle,
                dueDate
            );

            res.status(201).json({
                success: true,
                data: notification,
                message: 'Task deadline notification sent'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo task hoàn thành
     * POST /api/notifications/task-completed
     */
    async notifyTaskCompleted(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, taskId, taskTitle, completedBy } = req.body;

            if (!userId || !taskId || !taskTitle) {
                return res.status(400).json({
                    success: false,
                    message: 'userId, taskId and taskTitle are required'
                });
            }

            const notification = await this.notificationService.notifyTaskCompleted(
                userId,
                taskId,
                taskTitle,
                completedBy || 'Someone'
            );

            res.status(201).json({
                success: true,
                data: notification,
                message: 'Task completion notification sent'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo nghỉ phép được duyệt
     * POST /api/notifications/leave-approved
     */
    async notifyLeaveApproved(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, leaveId, startDate, endDate } = req.body;

            if (!userId || !leaveId || !startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'userId, leaveId, startDate and endDate are required'
                });
            }

            const notification = await this.notificationService.notifyLeaveApproved(
                userId,
                leaveId,
                startDate,
                endDate
            );

            res.status(201).json({
                success: true,
                data: notification,
                message: 'Leave approval notification sent'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi thông báo nghỉ phép bị từ chối
     * POST /api/notifications/leave-rejected
     */
    async notifyLeaveRejected(req: Request, res: Response, next: NextFunction) {
        try {
            const { userId, leaveId, startDate, endDate, reason } = req.body;

            if (!userId || !leaveId || !startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'userId, leaveId, startDate and endDate are required'
                });
            }

            const notification = await this.notificationService.notifyLeaveRejected(
                userId,
                leaveId,
                startDate,
                endDate,
                reason
            );

            res.status(201).json({
                success: true,
                data: notification,
                message: 'Leave rejection notification sent'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy thông báo của user hiện tại
     * GET /api/notifications/my-notifications
     */
    async getMyNotifications(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;
            const unreadOnly = req.query.unreadOnly === 'true';
            const limit = req.query.limit ? Number(req.query.limit) : 50;
            const offset = req.query.offset ? Number(req.query.offset) : 0;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const notifications = await this.notificationService.getUserNotifications(
                userId,
                unreadOnly,
                limit,
                offset
            );

            const unreadCount = await this.notificationService.getUnreadCount(userId);

            res.json({
                success: true,
                data: notifications,
                count: notifications.length,
                unread_count: unreadCount,
                pagination: { limit, offset }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thông báo theo user
     * GET /api/notifications/user/:userId
     */
    async getNotificationsByUser(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.params.userId);
            const unreadOnly = req.query.unreadOnly === 'true';
            const limit = req.query.limit ? Number(req.query.limit) : 50;

            const notifications = await this.notificationService.getUserNotifications(
                userId,
                unreadOnly,
                limit
            );

            res.json({
                success: true,
                data: notifications,
                count: notifications.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thông báo chưa đọc của user hiện tại
     * GET /api/notifications/my-unread
     */
    async getMyUnreadNotifications(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const notifications = await this.notificationService.getUnreadNotifications(userId);
            const count = await this.notificationService.getUnreadCount(userId);

            res.json({
                success: true,
                data: notifications,
                count: notifications.length,
                unread_count: count
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy số lượng thông báo chưa đọc
     * GET /api/notifications/unread-count
     */
    async getUnreadCount(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const count = await this.notificationService.getUnreadCount(userId);

            res.json({
                success: true,
                data: { unread_count: count }
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thông báo theo type
     * GET /api/notifications/type/:type
     */
    async getNotificationsByType(req: Request<{ type: string }>, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;
            const { type } = req.params;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const notifications = await this.notificationService.getNotificationsByType(userId, type);

            res.json({
                success: true,
                data: notifications,
                count: notifications.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tìm kiếm thông báo
     * GET /api/notifications/search
     */
    async searchNotifications(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;
            const keyword = req.query.keyword as string;
            const limit = req.query.limit ? Number(req.query.limit) : 50;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            if (!keyword) {
                return res.status(400).json({
                    success: false,
                    message: 'keyword is required'
                });
            }

            const notifications = await this.notificationService.searchNotifications(
                userId,
                keyword,
                limit
            );

            res.json({
                success: true,
                data: notifications,
                count: notifications.length,
                keyword
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== UPDATE METHODS ====================

    /**
     * Đánh dấu đã đọc
     * PUT /api/notifications/:id/read
     */
    async markAsRead(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const result = await this.notificationService.markAsRead(id, userId);

            if (!result) {
                return res.status(404).json({
                    success: false,
                    message: 'Notification not found'
                });
            }

            res.json({
                success: true,
                message: 'Notification marked as read'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Đánh dấu tất cả đã đọc
     * PUT /api/notifications/read-all
     */
    async markAllAsRead(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const count = await this.notificationService.markAllAsRead(userId);

            res.json({
                success: true,
                message: `Marked ${count} notifications as read`,
                count
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Đánh dấu nhiều thông báo đã đọc
     * PUT /api/notifications/mark-multiple-read
     */
    async markMultipleAsRead(req: Request, res: Response, next: NextFunction) {
        try {
            const { ids } = req.body;
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            if (!ids || !Array.isArray(ids) || ids.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'ids array is required'
                });
            }

            const count = await this.notificationService.markMultipleAsRead(ids, userId);

            res.json({
                success: true,
                message: `Marked ${count} notifications as read`,
                count
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== DELETE METHODS ====================

    /**
     * Xóa thông báo
     * DELETE /api/notifications/:id
     */
    async deleteNotification(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const deleted = await this.notificationService.deleteNotification(id, userId);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Notification not found'
                });
            }

            res.json({
                success: true,
                message: 'Notification deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa tất cả thông báo của user hiện tại
     * DELETE /api/notifications/delete-all
     */
    async deleteAllMyNotifications(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const count = await this.notificationService.deleteAllUserNotifications(userId);

            res.json({
                success: true,
                message: `Deleted ${count} notifications`,
                count
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa thông báo cũ (admin only)
     * DELETE /api/notifications/cleanup
     */
    async deleteOldNotifications(req: Request, res: Response, next: NextFunction) {
        try {
            const daysOld = req.body.daysOld ? Number(req.body.daysOld) : 30;

            const count = await this.notificationService.deleteOldNotifications(daysOld);

            res.json({
                success: true,
                message: `Deleted ${count} old notifications`,
                count,
                daysOld
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS ====================

    /**
     * Lấy thống kê thông báo của user hiện tại
     * GET /api/notifications/my-stats
     */
    async getMyNotificationStats(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const stats = await this.notificationService.getUserNotificationStats(userId);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê thông báo của user
     * GET /api/notifications/stats/user/:userId
     */
    async getUserNotificationStats(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.params.userId);
            const stats = await this.notificationService.getUserNotificationStats(userId);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê thông báo toàn hệ thống (admin only)
     * GET /api/notifications/global-stats
     */
    async getGlobalNotificationStats(req: Request, res: Response, next: NextFunction) {
        try {
            const days = req.query.days ? Number(req.query.days) : 30;
            const stats = await this.notificationService.getGlobalNotificationStats(days);

            res.json({
                success: true,
                data: stats,
                days
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SCHEDULED NOTIFICATIONS ====================

    /**
     * Gửi nhắc nhở hàng ngày (admin only)
     * POST /api/notifications/send-daily-reminders
     */
    async sendDailyReminders(req: Request, res: Response, next: NextFunction) {
        try {
            await this.notificationService.sendDailyReminders();

            res.json({
                success: true,
                message: 'Daily reminders sent successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi tổng kết tuần cho user
     * POST /api/notifications/send-weekly-summary/:userId
     */
    async sendWeeklySummary(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.params.userId);
            const notification = await this.notificationService.sendWeeklySummary(userId);

            res.json({
                success: true,
                data: notification,
                message: 'Weekly summary sent successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Gửi tổng kết tuần cho tôi
     * POST /api/notifications/my-weekly-summary
     */
    async sendMyWeeklySummary(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const notification = await this.notificationService.sendWeeklySummary(userId);

            res.json({
                success: true,
                data: notification,
                message: 'Weekly summary sent successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách thông báo có phân trang
     * GET /api/notifications/paginated
     */
    async getPaginatedNotifications(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const userId = req.user?.id;

            if (!userId) {
                return res.status(401).json({
                    success: false,
                    message: 'User not authenticated'
                });
            }

            const result = await this.notificationService.paginate({
                page,
                limit,
                condition: 'user_id = ?',
                params: [userId],
                orderBy: 'created_at DESC'
            });

            const unreadCount = await this.notificationService.getUnreadCount(userId);

            res.json({
                success: true,
                data: result,
                unread_count: unreadCount
            });
        } catch (err: any) {
            next(err);
        }
    }
}

export default NotificationController;