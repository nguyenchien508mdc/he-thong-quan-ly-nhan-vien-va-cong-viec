// backend/src/services/activityLog.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { ActivityLogRepository } from '../repositories/activityLog.repository';
import { ActivityLog } from '../types';

export interface LogData {
    user_id?: number;
    action: string;
    entity_type?: string;
    entity_id?: number;
    old_values?: any;
    new_values?: any;
    ip_address?: string;
    user_agent?: string;
}

interface FieldChange {
    timestamp: string;
    user: string;
    old_value: any;
    new_value: any;
    action: string;
}

export interface ActivityStats {
    total_actions: number;
    unique_users: number;
    top_actions: Array<{ action: string; count: number }>;
    top_users: Array<{ user_id: number; username: string; count: number }>;
    activity_by_hour: Array<{ hour: number; count: number }>;
    activity_by_day: Array<{ date: string; count: number }>;
}

export class ActivityLogService extends BaseService<ActivityLog> {
    constructor(private activityLogRepository: ActivityLogRepository) {
        super(activityLogRepository);
    }

    // ==================== LOGGING METHODS ====================

    /**
     * Ghi log hoạt động
     */
    async log(data: LogData): Promise<ActivityLog> {
        const logId = await this.activityLogRepository.logActivity({
            user_id: data.user_id,
            action: data.action,
            entity_type: data.entity_type,
            entity_id: data.entity_id,
            old_values: data.old_values,
            new_values: data.new_values,
            ip_address: data.ip_address,
            user_agent: data.user_agent
        });

        const newLog = await this.activityLogRepository.findById(logId);
        return newLog!;
    }

    /**
     * Ghi log với old_values và new_values tự động so sánh
     */
    async logChanges<T extends object>(
        userId: number | undefined,
        action: string,
        entityType: string,
        entityId: number,
        oldData: T,
        newData: T,
        ipAddress?: string,
        userAgent?: string
    ): Promise<ActivityLog> {
        // Chỉ lưu những field thay đổi
        const changes: any = {};
        const oldValues: any = {};
        const newValues: any = {};

        for (const key in newData) {
            if (oldData[key as keyof T] !== newData[key]) {
                changes[key] = {
                    old: oldData[key as keyof T],
                    new: newData[key]
                };
                oldValues[key] = oldData[key as keyof T];
                newValues[key] = newData[key];
            }
        }

        if (Object.keys(changes).length === 0) {
            // Không có thay đổi, không cần log
            throw new Error('No changes detected');
        }

        return this.log({
            user_id: userId,
            action,
            entity_type: entityType,
            entity_id: entityId,
            old_values: oldValues,
            new_values: newValues,
            ip_address: ipAddress,
            user_agent: userAgent
        });
    }

    /**
     * Ghi log bulk (nhiều action cùng lúc)
     */
    async logBulk(logs: LogData[]): Promise<number> {
        let successCount = 0;

        for (const log of logs) {
            try {
                await this.log(log);
                successCount++;
            } catch (error) {
                console.error('Failed to log activity:', error);
            }
        }

        return successCount;
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy log theo user
     */
    async getLogsByUser(userId: number, limit: number = 50): Promise<ActivityLog[]> {
        return this.activityLogRepository.findByUser(userId, limit);
    }

    /**
     * Lấy log theo entity (ví dụ: tất cả log của task id=123)
     */
    async getLogsByEntity(entityType: string, entityId: number): Promise<ActivityLog[]> {
        return this.activityLogRepository.findByEntity(entityType, entityId);
    }

    /**
     * Lấy log theo action
     */
    async getLogsByAction(action: string, limit: number = 100): Promise<ActivityLog[]> {
        return this.findByCondition('action = ?', [action], 'created_at DESC', limit);
    }

    /**
     * Lấy log theo khoảng thời gian
     */
    async getLogsByDateRange(startDate: string, endDate: string): Promise<ActivityLog[]> {
        return this.findByCondition(
            'created_at BETWEEN ? AND ?',
            [startDate, endDate],
            'created_at DESC'
        );
    }

    /**
     * Lấy log gần đây
     */
    async getRecentLogs(limit: number = 100): Promise<ActivityLog[]> {
        return this.activityLogRepository.getRecentActivity(limit);
    }

    /**
     * Lấy log chi tiết kèm thông tin user
     */
    async getLogsWithUserDetails(limit: number = 100): Promise<any[]> {
        const query = `
            SELECT 
                al.*,
                u.username,
                u.full_name,
                u.email,
                e.full_name as employee_name,
                e.department_id
            FROM activity_logs al
            LEFT JOIN users u ON al.user_id = u.id
            LEFT JOIN employees e ON u.employee_id = e.id
            ORDER BY al.created_at DESC
            LIMIT ?
        `;
        return this.activityLogRepository.query(query, [limit]);
    }

    /**
     * Lấy log theo user với thông tin chi tiết
     */
    async getUserActivityDetail(userId: number, days: number = 30): Promise<any> {
        const logs = await this.activityLogRepository.getUserActivitySummary(userId, days);

        // Phân tích chi tiết
        const analysis = {
            total_actions: logs.length,
            by_action: this.groupByAction(logs),
            by_entity: this.groupByEntity(logs),
            daily_activity: this.groupByDate(logs),
            most_active_hours: this.getActiveHours(logs)
        };

        return analysis;
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê tổng quan
     */
    async getActivityStats(startDate?: string, endDate?: string): Promise<ActivityStats> {
        let condition = '1';
        const params: any[] = [];

        if (startDate && endDate) {
            condition = 'created_at BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }

        // Tổng số actions
        const totalActions = await this.count(condition, params);

        // Số lượng user unique
        const uniqueUsersQuery = `
            SELECT COUNT(DISTINCT user_id) as unique_users
            FROM activity_logs
            WHERE ${condition}
        `;
        const uniqueUsersResult = await this.activityLogRepository.query(uniqueUsersQuery, params);
        const uniqueUsers = uniqueUsersResult[0]?.unique_users || 0;

        // Top actions
        const topActionsQuery = `
            SELECT action, COUNT(*) as count
            FROM activity_logs
            WHERE ${condition}
            GROUP BY action
            ORDER BY count DESC
            LIMIT 10
        `;
        const topActions = await this.activityLogRepository.query(topActionsQuery, params);

        // Top users
        const topUsersQuery = `
            SELECT 
                al.user_id,
                u.username,
                u.full_name,
                COUNT(*) as count
            FROM activity_logs al
            LEFT JOIN users u ON al.user_id = u.id
            WHERE ${condition}
            GROUP BY al.user_id
            ORDER BY count DESC
            LIMIT 10
        `;
        const topUsers = await this.activityLogRepository.query(topUsersQuery, params);

        // Activity by hour
        const byHourQuery = `
            SELECT 
                strftime('%H', created_at) as hour,
                COUNT(*) as count
            FROM activity_logs
            WHERE ${condition}
            GROUP BY strftime('%H', created_at)
            ORDER BY hour
        `;
        const byHour = await this.activityLogRepository.query(byHourQuery, params);

        // Activity by day
        const byDayQuery = `
            SELECT 
                DATE(created_at) as date,
                COUNT(*) as count
            FROM activity_logs
            WHERE ${condition}
            GROUP BY DATE(created_at)
            ORDER BY date DESC
            LIMIT 30
        `;
        const byDay = await this.activityLogRepository.query(byDayQuery, params);

        return {
            total_actions: totalActions,
            unique_users: uniqueUsers,
            top_actions: topActions,
            top_users: topUsers,
            activity_by_hour: byHour,
            activity_by_day: byDay
        };
    }

    /**
     * Lấy thống kê theo user
     */
    async getUserStats(userId: number, days: number = 30): Promise<any> {
        const query = `
            SELECT 
                action,
                entity_type,
                COUNT(*) as count,
                DATE(created_at) as date
            FROM activity_logs
            WHERE user_id = ?
            AND created_at >= date('now', '-' || ? || ' days')
            GROUP BY action, entity_type, DATE(created_at)
            ORDER BY date DESC, count DESC
        `;
        const logs = await this.activityLogRepository.query(query, [userId, days]);

        const summary = {
            total: logs.length,
            unique_actions: new Set(logs.map(l => l.action)).size,
            unique_entities: new Set(logs.map(l => l.entity_type)).size,
            most_frequent_action: this.getMostFrequent(logs, 'action'),
            most_frequent_entity: this.getMostFrequent(logs, 'entity_type'),
            daily_breakdown: this.groupByDate(logs),
            action_breakdown: this.groupByAction(logs)
        };

        return summary;
    }

    /**
     * Lấy thống kê theo entity
     */
    async getEntityStats(entityType: string, entityId: number): Promise<any> {
        const query = `
            SELECT 
                action,
                COUNT(*) as count,
                user_id,
                MAX(created_at) as last_activity
            FROM activity_logs
            WHERE entity_type = ? AND entity_id = ?
            GROUP BY action, user_id
            ORDER BY count DESC
        `;
        const logs = await this.activityLogRepository.query(query, [entityType, entityId]);

        const timeline = await this.getEntityTimeline(entityType, entityId);

        return {
            total_actions: logs.length,
            unique_users: new Set(logs.map(l => l.user_id)).size,
            actions: logs,
            timeline
        };
    }

    /**
     * Lấy timeline của entity
     */
    async getEntityTimeline(entityType: string, entityId: number): Promise<any[]> {
        const query = `
            SELECT 
                al.*,
                u.username,
                u.full_name
            FROM activity_logs al
            LEFT JOIN users u ON al.user_id = u.id
            WHERE al.entity_type = ? AND al.entity_id = ?
            ORDER BY al.created_at ASC
        `;
        return this.activityLogRepository.query(query, [entityType, entityId]);
    }

    // ==================== AUDIT METHODS ====================

    /**
     * Audit một entity (lấy toàn bộ lịch sử thay đổi)
     */
    async auditEntity(entityType: string, entityId: number): Promise<{
        entity_type: string;
        entity_id: number;
        total_changes: number;
        history: Array<{
            timestamp: string;
            user: string;
            action: string;
            changes: Record<string, any>;
            old_values?: any;
            new_values?: any;
        }>;
        current_state: Record<string, any>;
    }> {
        const logs: ActivityLog[] = await this.getEntityTimeline(entityType, entityId);

        const history: Array<{
            timestamp: string;
            user: string;
            action: string;
            changes: Record<string, any>;
            old_values?: any;
            new_values?: any;
        }> = [];

        let currentState: Record<string, any> = {};

        for (const log of logs) {
            if (log.new_values) {
                const newValues = typeof log.new_values === 'string'
                    ? JSON.parse(log.new_values)
                    : log.new_values;

                const oldValues = log.old_values
                    ? (typeof log.old_values === 'string' ? JSON.parse(log.old_values) : log.old_values)
                    : {};

                history.push({
                    timestamp: log.created_at!,
                    user: (log as any).full_name || (log as any).username || `User ${log.user_id}`,
                    action: log.action,
                    changes: this.compareChanges(currentState, newValues),
                    old_values: oldValues,
                    new_values: newValues
                });

                currentState = { ...currentState, ...newValues };
            }
        }

        return {
            entity_type: entityType,
            entity_id: entityId,
            total_changes: history.length,
            history,
            current_state: currentState
        };
    }

    /**
     * So sánh sự thay đổi giữa 2 state
     */
    private compareChanges(oldState: any, newState: any): any {
        const changes: any = {};

        for (const key in newState) {
            if (oldState[key] !== newState[key]) {
                changes[key] = {
                    from: oldState[key],
                    to: newState[key]
                };
            }
        }

        return changes;
    }

    /**
     * Lấy lịch sử thay đổi của một field cụ thể
     */
    async getFieldHistory(entityType: string, entityId: number, fieldName: string): Promise<FieldChange[]> {
        const logs: ActivityLog[] = await this.getEntityTimeline(entityType, entityId);
        const history: FieldChange[] = [];

        for (const log of logs) {
            if (!log.new_values) continue;

            const newValues = typeof log.new_values === 'string' ? JSON.parse(log.new_values) : log.new_values;
            const oldValues = log.old_values ? (typeof log.old_values === 'string' ? JSON.parse(log.old_values) : log.old_values) : {};

            if (newValues[fieldName] !== undefined) {
                history.push({
                    timestamp: log.created_at!,
                    user: (log as any).full_name || (log as any).username || `User ${log.user_id}`,
                    old_value: oldValues[fieldName],
                    new_value: newValues[fieldName],
                    action: log.action
                });
            }
        }

        return history;
    }

    // ==================== CLEANUP METHODS ====================

    /**
     * Xóa log cũ hơn N ngày
     */
    async cleanupOldLogs(daysToKeep: number = 90): Promise<number> {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

        const query = `
            DELETE FROM activity_logs 
            WHERE created_at < ?
            RETURNING id
        `;

        const deleted = await this.activityLogRepository.query(query, [cutoffDate.toISOString()]);
        return deleted.length;
    }

    /**
     * Xóa log theo entity
     */
    async deleteLogsByEntity(entityType: string, entityId: number): Promise<boolean> {
        const logs = await this.getLogsByEntity(entityType, entityId);

        for (const log of logs) {
            await this.delete(log.id);
        }

        return true;
    }

    /**
     * Xóa log theo user
     */
    async deleteLogsByUser(userId: number): Promise<boolean> {
        const logs = await this.getLogsByUser(userId, 999999);

        for (const log of logs) {
            await this.delete(log.id);
        }

        return true;
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export logs ra JSON
     */
    async exportLogs(startDate?: string, endDate?: string): Promise<string> {
        let logs;

        if (startDate && endDate) {
            logs = await this.getLogsByDateRange(startDate, endDate);
        } else {
            logs = await this.getRecentLogs(10000);
        }

        return JSON.stringify(logs, null, 2);
    }

    /**
     * Export logs ra CSV
     */
    async exportLogsToCsv(startDate?: string, endDate?: string): Promise<string> {
        let logs;

        if (startDate && endDate) {
            logs = await this.getLogsByDateRange(startDate, endDate);
        } else {
            logs = await this.getRecentLogs(10000);
        }

        if (logs.length === 0) return '';

        // CSV header
        const headers = ['id', 'user_id', 'action', 'entity_type', 'entity_id', 'old_values', 'new_values', 'ip_address', 'user_agent', 'created_at'];
        const rows = logs.map(log =>
            headers.map(header => {
                let value = log[header as keyof ActivityLog];
                if (typeof value === 'object') value = JSON.stringify(value);
                if (typeof value === 'string' && value.includes(',')) value = `"${value}"`;
                return value;
            }).join(',')
        );

        return [headers.join(','), ...rows].join('\n');
    }

    // ==================== HELPER METHODS ====================

    /**
     * Group logs by action
     */
    private groupByAction(logs: any[]): Array<{ action: string; count: number }> {
        const actionMap = new Map<string, number>();

        for (const log of logs) {
            const action = log.action;
            actionMap.set(action, (actionMap.get(action) || 0) + 1);
        }

        return Array.from(actionMap.entries())
            .map(([action, count]) => ({ action, count }))
            .sort((a, b) => b.count - a.count);
    }

    /**
     * Group logs by entity
     */
    private groupByEntity(logs: any[]): Array<{ entity_type: string; count: number }> {
        const entityMap = new Map<string, number>();

        for (const log of logs) {
            const entity = log.entity_type || 'unknown';
            entityMap.set(entity, (entityMap.get(entity) || 0) + 1);
        }

        return Array.from(entityMap.entries())
            .map(([entity_type, count]) => ({ entity_type, count }))
            .sort((a, b) => b.count - a.count);
    }

    /**
     * Group logs by date
     */
    private groupByDate(logs: any[]): Array<{ date: string; count: number }> {
        const dateMap = new Map<string, number>();

        for (const log of logs) {
            const date = log.date || log.created_at?.split('T')[0];
            if (date) {
                dateMap.set(date, (dateMap.get(date) || 0) + 1);
            }
        }

        return Array.from(dateMap.entries())
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => b.date.localeCompare(a.date));
    }

    /**
     * Get most frequent item
     */
    private getMostFrequent(logs: any[], field: string): string {
        const map = new Map<string, number>();

        for (const log of logs) {
            const value = log[field];
            if (value) {
                map.set(value, (map.get(value) || 0) + 1);
            }
        }

        let maxCount = 0;
        let mostFrequent = '';

        for (const [value, count] of map.entries()) {
            if (count > maxCount) {
                maxCount = count;
                mostFrequent = value;
            }
        }

        return mostFrequent;
    }

    /**
     * Get active hours distribution
     */
    private getActiveHours(logs: any[]): Array<{ hour: number; count: number }> {
        const hourMap = new Map<number, number>();

        for (const log of logs) {
            const hour = new Date(log.created_at).getHours();
            hourMap.set(hour, (hourMap.get(hour) || 0) + 1);
        }

        return Array.from(hourMap.entries())
            .map(([hour, count]) => ({ hour, count }))
            .sort((a, b) => a.hour - b.hour);
    }
}

export default ActivityLogService;