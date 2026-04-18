import { BaseRepository } from './base.repository';
import { ActivityLog } from '../types';

export class ActivityLogRepository extends BaseRepository<ActivityLog> {
    constructor() {
        super('activity_logs');
    }

    async findByUser(userId: number, limit: number = 50) {
        const query = `
        SELECT * FROM ${this.tableName}
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ?
    `;
        return this.query(query, [userId, limit]);
    }

    async findByEntity(entityType: string, entityId: number) {
        const query = `
        SELECT * FROM ${this.tableName}
        WHERE entity_type = ? AND entity_id = ?
        ORDER BY created_at DESC
    `;
        return this.query(query, [entityType, entityId]);
    }

    async getRecentActivity(limit: number = 100) {
        const query = `
        SELECT * FROM ${this.tableName}
        ORDER BY created_at DESC
        LIMIT ?
    `;
        return this.query(query, [limit]);
    }

    async logActivity(data: {
        user_id?: number;
        action: string;
        entity_type?: string;
        entity_id?: number;
        old_values?: any;
        new_values?: any;
        ip_address?: string;
        user_agent?: string;
    }) {
        return this.create({
            ...data,
            old_values: data.old_values ? JSON.stringify(data.old_values) : undefined,
            new_values: data.new_values ? JSON.stringify(data.new_values) : undefined,
            created_at: new Date().toISOString()
        });
    }

    async getUserActivitySummary(userId: number, days: number = 30) {
        const query = `
            SELECT 
                action,
                COUNT(*) as count,
                DATE(created_at) as date
            FROM activity_logs
            WHERE user_id = ?
            AND created_at >= date('now', '-' || ? || ' days')
            GROUP BY action, DATE(created_at)
            ORDER BY date DESC
        `;
        return this.query(query, [userId, days]);
    }
}