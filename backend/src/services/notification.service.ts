// backend/src/services/notification.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { NotificationRepository } from '../repositories/notification.repository';
import { Notification, NotificationType } from '../types';

export interface SendNotificationData {
    userId: number;
    title: string;
    content: string;
    type?: NotificationType;
    link?: string;
    senderId?: number;
}

export interface BulkNotificationData {
    userIds: number[];
    title: string;
    content: string;
    type?: NotificationType;
    link?: string;
    senderId?: number;
}

export interface NotificationStats {
    total: number;
    unread: number;
    read: number;
    by_type: Array<{ type: string; count: number }>;
    last_week: Array<{ date: string; count: number }>;
}

export class NotificationService extends BaseService<Notification> {
    constructor(private notificationRepository: NotificationRepository) {
        super(notificationRepository);
    }

    // ==================== SEND NOTIFICATIONS ====================

    /**
     * Gửi thông báo cho 1 user
     */
    async sendToUser(data: SendNotificationData): Promise<Notification> {
        if (!data.userId || !data.title || !data.content) {
            throw new Error('Missing required fields: userId, title, content');
        }

        const notificationId = await this.notificationRepository.createNotification(
            data.userId,
            data.title,
            data.content,
            data.type || 'info',
            data.link
        );

        const notification = await this.notificationRepository.findById(notificationId);

        // TODO: Emit real-time notification via WebSocket/Socket.io
        // this.emitRealtimeNotification(notification);

        return notification!;
    }

    /**
     * Gửi thông báo cho nhiều users
     */
    async sendToMany(data: BulkNotificationData): Promise<{ sent: number; failed: number }> {
        let sent = 0;
        let failed = 0;

        for (const userId of data.userIds) {
            try {
                await this.sendToUser({
                    userId,
                    title: data.title,
                    content: data.content,
                    type: data.type,
                    link: data.link,
                    senderId: data.senderId
                });
                sent++;
            } catch (error) {
                failed++;
                console.error(`Failed to send notification to user ${userId}:`, error);
            }
        }

        return { sent, failed };
    }

    /**
     * Gửi thông báo cho tất cả users
     */
    async sendToAll(
        title: string,
        content: string,
        type?: string,
        link?: string,
        excludeUserIds?: number[]
    ): Promise<{ sent: number }> {
        // Lấy tất cả user IDs từ database
        const query = `SELECT id FROM users WHERE is_active = 1`;
        const users = await this.notificationRepository.query(query);

        const userIds = users
            .map((u: any) => u.id)
            .filter((id: number) => !excludeUserIds?.includes(id));

        const result = await this.sendToMany({
            userIds,
            title,
            content,
            type: type as any,
            link
        });

        return { sent: result.sent };
    }

    /**
     * Gửi thông báo cho phòng ban
     */
    async sendToDepartment(
        departmentId: number,
        title: string,
        content: string,
        type?: string,
        link?: string
    ): Promise<{ sent: number }> {
        // Lấy tất cả users trong phòng ban
        const query = `
            SELECT u.id 
            FROM users u
            INNER JOIN employees e ON u.employee_id = e.id
            WHERE e.department_id = ? AND u.is_active = 1
        `;
        const users = await this.notificationRepository.query(query, [departmentId]);
        const userIds = users.map((u: any) => u.id);

        if (userIds.length === 0) {
            return { sent: 0 };
        }

        return this.sendToMany({
            userIds,
            title,
            content,
            type: type as any,
            link
        });
    }

    /**
     * Gửi thông báo cho role cụ thể
     */
    async sendToRole(
        role: string,
        title: string,
        content: string,
        type?: string,
        link?: string
    ): Promise<{ sent: number }> {
        const query = `
            SELECT id FROM users 
            WHERE role = ? AND is_active = 1
        `;
        const users = await this.notificationRepository.query(query, [role]);
        const userIds = users.map((u: any) => u.id);

        if (userIds.length === 0) {
            return { sent: 0 };
        }

        return this.sendToMany({
            userIds,
            title,
            content,
            type: type as any,
            link
        });
    }

    /**
     * Gửi thông báo cho manager của employee
     */
    async sendToManager(
        employeeId: number,
        title: string,
        content: string,
        type?: string,
        link?: string
    ): Promise<Notification | null> {
        const query = `
            SELECT u.id 
            FROM users u
            INNER JOIN employees e ON u.employee_id = e.id
            WHERE e.id = (
                SELECT manager_id FROM employees WHERE id = ?
            )
        `;
        const managers = await this.notificationRepository.query(query, [employeeId]);

        if (managers.length === 0) {
            return null;
        }

        return this.sendToUser({
            userId: managers[0].id,
            title,
            content,
            type: type as any,
            link
        });
    }

    // ==================== TEMPLATE NOTIFICATIONS ====================

    /**
     * Thông báo task được giao
     */
    async notifyTaskAssigned(
        userId: number,
        taskId: number,
        taskTitle: string,
        assignedBy: string
    ): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: 'New Task Assigned',
            content: `${assignedBy} assigned you a new task: "${taskTitle}"`,
            type: 'task',
            link: `/tasks/${taskId}`
        });
    }

    /**
     * Thông báo task sắp đến hạn
     */
    async notifyTaskDeadline(
        userId: number,
        taskId: number,
        taskTitle: string,
        dueDate: string
    ): Promise<Notification> {
        const daysLeft = this.getDaysLeft(dueDate);
        let urgency = '';

        if (daysLeft <= 1) {
            urgency = '⚠️ URGENT: ';
        } else if (daysLeft <= 3) {
            urgency = '🔔 ';
        }

        return this.sendToUser({
            userId,
            title: 'Task Deadline Approaching',
            content: `${urgency}Task "${taskTitle}" is due in ${daysLeft} day(s) (${dueDate})`,
            type: 'task',
            link: `/tasks/${taskId}`
        });
    }

    /**
     * Thông báo task hoàn thành
     */
    async notifyTaskCompleted(
        userId: number,
        taskId: number,
        taskTitle: string,
        completedBy: string
    ): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: 'Task Completed',
            content: `${completedBy} completed task: "${taskTitle}"`,
            type: 'success',
            link: `/tasks/${taskId}`
        });
    }

    /**
     * Thông báo task quá hạn
     */
    async notifyTaskOverdue(
        userId: number,
        taskId: number,
        taskTitle: string,
        dueDate: string
    ): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: 'Task Overdue',
            content: `❌ Task "${taskTitle}" was due on ${dueDate} and is now overdue!`,
            type: 'error',
            link: `/tasks/${taskId}`
        });
    }

    /**
     * Thông báo nghỉ phép được duyệt
     */
    async notifyLeaveApproved(
        userId: number,
        leaveId: number,
        startDate: string,
        endDate: string
    ): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: 'Leave Request Approved',
            content: `Your leave request from ${startDate} to ${endDate} has been APPROVED`,
            type: 'success',
            link: `/leaves/${leaveId}`
        });
    }

    /**
     * Thông báo nghỉ phép bị từ chối
     */
    async notifyLeaveRejected(
        userId: number,
        leaveId: number,
        startDate: string,
        endDate: string,
        reason?: string
    ): Promise<Notification> {
        const content = reason
            ? `Your leave request from ${startDate} to ${endDate} was REJECTED. Reason: ${reason}`
            : `Your leave request from ${startDate} to ${endDate} was REJECTED`;

        return this.sendToUser({
            userId,
            title: 'Leave Request Rejected',
            content,
            type: 'warning',
            link: `/leaves/${leaveId}`
        });
    }

    /**
     * Thông báo có đơn nghỉ phép mới cho manager
     */
    async notifyNewLeaveRequest(
        managerId: number,
        employeeName: string,
        leaveId: number,
        startDate: string,
        endDate: string
    ): Promise<Notification> {
        return this.sendToUser({
            userId: managerId,
            title: 'New Leave Request',
            content: `${employeeName} requested leave from ${startDate} to ${endDate}`,
            type: 'leave',
            link: `/leaves/${leaveId}`
        });
    }

    /**
     * Thông báo project mới
     */
    async notifyNewProject(
        userId: number,
        projectId: number,
        projectName: string
    ): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: 'New Project',
            content: `You have been added to project: "${projectName}"`,
            type: 'info',
            link: `/projects/${projectId}`
        });
    }

    /**
     * Thông báo lương
     */
    async notifySalary(
        userId: number,
        month: number,
        year: number,
        amount: number
    ): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: 'Salary Slip Available',
            content: `Your salary for ${month}/${year} (${amount.toLocaleString()} VND) is now available`,
            type: 'info',
            link: `/salary/${year}/${month}`
        });
    }

    /**
     * Thông báo sinh nhật
     */
    async notifyBirthday(
        userId: number,
        employeeName: string,
        departmentName: string
    ): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: '🎂 Employee Birthday',
            content: `Today is ${employeeName}'s birthday from ${departmentName} department! Send your wishes!`,
            type: 'info'
        });
    }

    /**
     * Thông báo chúc mừng năm mới
     */
    async notifyNewYear(userId: number, year: number): Promise<Notification> {
        return this.sendToUser({
            userId,
            title: `🎉 Happy New Year ${year}!`,
            content: `Wishing you a prosperous and successful new year ${year}!`,
            type: 'success'
        });
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy thông báo của user
     */
    async getUserNotifications(
        userId: number,
        unreadOnly: boolean = false,
        limit: number = 50,
        offset: number = 0
    ): Promise<Notification[]> {
        let query = `
            SELECT * FROM notifications 
            WHERE user_id = ?
        `;
        const params: any[] = [userId];

        if (unreadOnly) {
            query += ` AND is_read = 0`;
        }

        query += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
        params.push(limit, offset);

        return this.notificationRepository.query(query, params);
    }

    /**
     * Lấy thông báo chưa đọc của user
     */
    async getUnreadNotifications(userId: number): Promise<Notification[]> {
        return this.notificationRepository.findByUser(userId, true);
    }

    /**
     * Đếm số thông báo chưa đọc
     */
    async getUnreadCount(userId: number): Promise<number> {
        return this.notificationRepository.getUnreadCount(userId);
    }

    /**
     * Lấy thông báo theo type
     */
    async getNotificationsByType(userId: number, type: string): Promise<Notification[]> {
        return this.findByCondition('user_id = ? AND type = ?', [userId, type], 'created_at DESC');
    }

    /**
     * Tìm kiếm thông báo
     */
    async searchNotifications(
        userId: number,
        keyword: string,
        limit: number = 50
    ): Promise<Notification[]> {
        const query = `
            SELECT * FROM notifications 
            WHERE user_id = ? 
            AND (title LIKE ? OR content LIKE ?)
            ORDER BY created_at DESC
            LIMIT ?
        `;
        const searchTerm = `%${keyword}%`;
        return this.notificationRepository.query(query, [userId, searchTerm, searchTerm, limit]);
    }

    // ==================== UPDATE METHODS ====================

    /**
     * Đánh dấu đã đọc 1 thông báo
     */
    async markAsRead(notificationId: number, userId: number): Promise<boolean> {
        const notification = await this.findById(notificationId);

        if (!notification) {
            throw new Error('Notification not found');
        }

        if (notification.user_id !== userId) {
            throw new Error('You do not have permission to mark this notification');
        }

        if (notification.is_read) {
            return true; // Already read
        }

        return this.notificationRepository.markAsRead(notificationId);
    }

    /**
     * Đánh dấu tất cả đã đọc
     */
    async markAllAsRead(userId: number): Promise<number> {
        const result = await this.notificationRepository.markAllAsRead(userId);
        return result.changes || 0;
    }

    /**
     * Đánh dấu nhiều thông báo đã đọc
     */
    async markMultipleAsRead(notificationIds: number[], userId: number): Promise<number> {
        let count = 0;

        for (const id of notificationIds) {
            try {
                await this.markAsRead(id, userId);
                count++;
            } catch (error) {
                console.error(`Failed to mark notification ${id} as read:`, error);
            }
        }

        return count;
    }

    // ==================== DELETE METHODS ====================

    /**
     * Xóa thông báo
     */
    async deleteNotification(notificationId: number, userId: number): Promise<boolean> {
        const notification = await this.findById(notificationId);

        if (!notification) {
            throw new Error('Notification not found');
        }

        if (notification.user_id !== userId) {
            throw new Error('You do not have permission to delete this notification');
        }

        return this.delete(notificationId);
    }

    /**
     * Xóa tất cả thông báo của user
     */
    async deleteAllUserNotifications(userId: number): Promise<number> {
        const query = `DELETE FROM notifications WHERE user_id = ?`;
        const result = await this.notificationRepository.run(query, [userId]);
        return result.changes || 0;
    }

    /**
     * Xóa thông báo cũ
     */
    async deleteOldNotifications(daysOld: number = 30): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysOld);

        const query = `
            DELETE FROM notifications 
            WHERE created_at < ? AND is_read = 1
        `;
        const result = await this.notificationRepository.run(query, [cutoffDate.toISOString()]);
        return result.changes || 0;
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê thông báo của user
     */
    async getUserNotificationStats(userId: number): Promise<NotificationStats> {
        // Total and unread counts
        const total = await this.count('user_id = ?', [userId]);
        const unread = await this.getUnreadCount(userId);

        // Group by type
        const byTypeQuery = `
            SELECT type, COUNT(*) as count
            FROM notifications
            WHERE user_id = ?
            GROUP BY type
        `;
        const byType = await this.notificationRepository.query(byTypeQuery, [userId]);

        // Last 7 days activity
        const lastWeekQuery = `
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as count
            FROM notifications
            WHERE user_id = ?
            AND created_at >= date('now', '-7 days')
            GROUP BY DATE(created_at)
            ORDER BY date DESC
        `;
        const lastWeek = await this.notificationRepository.query(lastWeekQuery, [userId]);

        return {
            total,
            unread,
            read: total - unread,
            by_type: byType,
            last_week: lastWeek
        };
    }

    /**
     * Lấy thống kê tổng quan (admin)
     */
    async getGlobalNotificationStats(days: number = 30): Promise<any> {
        const query = `
            SELECT 
                COUNT(*) as total_sent,
                COUNT(DISTINCT user_id) as unique_users,
                AVG(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) * 100 as read_rate,
                SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) as total_read,
                SUM(CASE WHEN is_read = 0 THEN 1 ELSE 0 END) as total_unread
            FROM notifications
            WHERE created_at >= date('now', '-' || ? || ' days')
        `;
        const stats = await this.notificationRepository.query(query, [days]);

        // Top types
        const topTypesQuery = `
            SELECT type, COUNT(*) as count
            FROM notifications
            WHERE created_at >= date('now', '-' || ? || ' days')
            GROUP BY type
            ORDER BY count DESC
            LIMIT 5
        `;
        const topTypes = await this.notificationRepository.query(topTypesQuery, [days]);

        return {
            ...stats[0],
            top_types: topTypes
        };
    }

    // ==================== SCHEDULED NOTIFICATIONS ====================

    /**
     * Gửi thông báo nhắc nhở hàng ngày (cron job)
     */
    async sendDailyReminders(): Promise<void> {
        // Task deadlines today
        const overdueTasksQuery = `
            SELECT t.id, t.title, t.due_date, t.assignee_id, u.id as user_id
            FROM tasks t
            JOIN users u ON t.assignee_id = u.employee_id
            WHERE t.status != 'completed'
            AND t.due_date = date('now')
        `;
        const tasksDueToday = await this.notificationRepository.query(overdueTasksQuery);

        for (const task of tasksDueToday) {
            await this.notifyTaskDeadline(
                task.user_id,
                task.id,
                task.title,
                task.due_date
            );
        }

        // Birthday reminders
        const birthdayQuery = `
            SELECT e.id, e.full_name, e.department_id, u.id as user_id
            FROM employees e
            JOIN users u ON e.id = u.employee_id
            WHERE strftime('%m-%d', e.birth_date) = strftime('%m-%d', 'now')
        `;
        const birthdays = await this.notificationRepository.query(birthdayQuery);

        for (const birthday of birthdays) {
            // Notify HR and department
            await this.sendToRole(
                'hr_manager',
                '🎂 Employee Birthday',
                `Today is ${birthday.full_name}'s birthday!`,
                'info'
            );
        }
    }

    /**
     * Gửi thông báo tổng kết tuần
     */
    async sendWeeklySummary(userId: number): Promise<Notification> {
        // Get tasks completed this week
        const tasksQuery = `
            SELECT COUNT(*) as completed_count
            FROM tasks
            WHERE assignee_id = (SELECT employee_id FROM users WHERE id = ?)
            AND status = 'completed'
            AND completed_date >= date('now', '-7 days')
        `;
        const tasksResult = await this.notificationRepository.query(tasksQuery, [userId]);
        const completedCount = tasksResult[0]?.completed_count || 0;

        return this.sendToUser({
            userId,
            title: '📊 Weekly Summary',
            content: `You completed ${completedCount} tasks this week. Great job!`,
            type: 'info'
        });
    }

    // ==================== HELPER METHODS ====================

    /**
     * Tính số ngày còn lại
     */
    private getDaysLeft(dueDate: string): number {
        const due = new Date(dueDate);
        const today = new Date();
        const diffTime = due.getTime() - today.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    /**
     * Real-time notification via WebSocket
     */
    private emitRealtimeNotification(notification: Notification): void {
        // TODO: Implement WebSocket/Socket.io
        // Example:
        // const io = getSocketIO();
        // io.to(`user_${notification.user_id}`).emit('new_notification', notification);
    }
}

export default NotificationService;