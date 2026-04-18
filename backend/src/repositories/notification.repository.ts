import { BaseRepository } from './base.repository';
import { Notification, NotificationType } from '../types';

export class NotificationRepository extends BaseRepository<Notification> {
    constructor() {
        super('notifications');
    }

    async findByUser(userId: number, unreadOnly: boolean = false) {
        let condition = 'user_id = ?';
        const params: any[] = [userId];

        if (unreadOnly) {
            condition += ' AND is_read = 0';
        }

        // Thêm ORDER BY trực tiếp trong query string
        const query = `SELECT * FROM ${this.tableName} WHERE ${condition} ORDER BY created_at DESC`;
        return this.query(query, params);
    }

    async markAsRead(notificationId: number) {
        return this.update(notificationId, {
            is_read: true,
            read_at: new Date().toISOString()
        });
    }

    async markAllAsRead(userId: number) {
        const query = `
            UPDATE notifications 
            SET is_read = 1, read_at = CURRENT_TIMESTAMP
            WHERE user_id = ? AND is_read = 0
        `;
        return this.run(query, [userId]);
    }

    async getUnreadCount(userId: number): Promise<number> {
        return this.count('user_id = ? AND is_read = 0', [userId]);
    }

    async createNotification(userId: number, title: string, content: string, type: NotificationType, link?: string) {
        return this.create({
            user_id: userId,
            title,
            content,
            type,
            link,
            is_read: false
        });
    }

    async sendBulkNotification(userIds: number[], title: string, content: string, type: NotificationType) {
        const notifications = userIds.map(userId => ({
            user_id: userId,
            title,
            content,
            type,
            is_read: false,
            created_at: new Date().toISOString()
        }));

        // Batch insert
        for (const notif of notifications) {
            await this.create(notif);
        }

        return { sent: notifications.length };
    }
}