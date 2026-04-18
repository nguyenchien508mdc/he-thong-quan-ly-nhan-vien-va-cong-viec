// backend/src/controllers/activityLog.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { ActivityLogService } from '../services/activityLog.service';
import utils from '../utils';
import { ActivityLog } from '../types';

export class ActivityLogController extends BaseController<ActivityLog> {
    private activityLogService: ActivityLogService;

    constructor(activityLogService: ActivityLogService) {
        super(activityLogService);
        this.activityLogService = activityLogService;
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy log theo user
     */
    async getLogsByUser(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.params.userId);
            const limit = req.query.limit ? Number(req.query.limit) : 50;

            const logs = await this.activityLogService.getLogsByUser(userId, limit);
            res.json({
                success: true,
                data: logs,
                count: logs.length
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy log theo entity (task, project, employee, etc.)
     */
    async getLogsByEntity(req: Request<{
        entityType: string;
        entityId: string;
    }>, res: Response, next: NextFunction) {
        try {
            const { entityType, entityId } = req.params;

            if (!entityType) {
                throw new utils.AppError(400, 'entityType is required');
            }

            const id = Number(entityId);
            if (!entityId || isNaN(id)) {
                throw new utils.AppError(400, 'entityId must be a valid number');
            }

            const logs = await this.activityLogService.getLogsByEntity(
                entityType,
                id
            );

            res.json({
                success: true,
                data: logs,
                count: logs.length
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy log theo action
     */
    async getLogsByAction(req: Request<{ action: string }>, res: Response, next: NextFunction) {
        try {
            const { action } = req.params;
            const limit = req.query.limit ? Number(req.query.limit) : 100;

            const logs = await this.activityLogService.getLogsByAction(action, limit);
            res.json({
                success: true,
                data: logs,
                count: logs.length
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy log gần đây
     */
    async getRecentLogs(req: Request, res: Response, next: NextFunction) {
        try {
            const limit = req.query.limit ? Number(req.query.limit) : 100;

            const logs = await this.activityLogService.getRecentLogs(limit);
            res.json({
                success: true,
                data: logs,
                count: logs.length
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy log theo khoảng thời gian
     */
    async getLogsByDateRange(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            if (!startDate || !endDate) {
                return res.status(400).json({
                    success: false,
                    message: 'startDate and endDate are required'
                });
            }

            const logs = await this.activityLogService.getLogsByDateRange(
                startDate as string,
                endDate as string
            );
            res.json({
                success: true,
                data: logs,
                count: logs.length
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy log chi tiết kèm thông tin user
     */
    async getLogsWithUserDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const limit = req.query.limit ? Number(req.query.limit) : 100;

            const logs = await this.activityLogService.getLogsWithUserDetails(limit);
            res.json({
                success: true,
                data: logs,
                count: logs.length
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết hoạt động của user
     */
    async getUserActivityDetail(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.params.userId);
            const days = req.query.days ? Number(req.query.days) : 30;

            const detail = await this.activityLogService.getUserActivityDetail(userId, days);
            res.json({
                success: true,
                data: detail
            });
        } catch (err) {
            next(err);
        }
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê hoạt động tổng quan
     */
    async getActivityStats(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            const stats = await this.activityLogService.getActivityStats(
                startDate as string,
                endDate as string
            );
            res.json({
                success: true,
                data: stats
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy thống kê theo user
     */
    async getUserStats(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.params.userId);
            const days = req.query.days ? Number(req.query.days) : 30;

            const stats = await this.activityLogService.getUserStats(userId, days);
            res.json({
                success: true,
                data: stats
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy thống kê theo entity
     */
    async getEntityStats(req: Request<{
        entityType: string;
        entityId: string;
    }>, res: Response, next: NextFunction) {
        try {
            const { entityType, entityId } = req.params;

            const stats = await this.activityLogService.getEntityStats(
                entityType,
                Number(entityId)
            );
            res.json({
                success: true,
                data: stats
            });
        } catch (err) {
            next(err);
        }
    }

    // ==================== AUDIT METHODS ====================

    /**
     * Audit một entity (lấy toàn bộ lịch sử thay đổi)
     */
    async auditEntity(req: Request<{
        entityType: string;
        entityId: string;
    }>, res: Response, next: NextFunction) {
        try {
            const { entityType, entityId } = req.params;

            const audit = await this.activityLogService.auditEntity(
                entityType,
                Number(entityId)
            );
            res.json({
                success: true,
                data: audit
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy lịch sử thay đổi của một field cụ thể
     */
    async getFieldHistory(req: Request<{
        entityType: string;
        entityId: string;
        fieldName: string;
    }>, res: Response, next: NextFunction) {
        try {
            const { entityType, entityId, fieldName } = req.params;

            const history = await this.activityLogService.getFieldHistory(
                entityType,
                Number(entityId),
                fieldName
            );
            res.json({
                success: true,
                data: history
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Lấy timeline của entity
     */
    async getEntityTimeline(req: Request<{ entityType: string; entityId: string }>, res: Response, next: NextFunction) {
        try {
            const { entityType, entityId } = req.params;

            const timeline = await this.activityLogService.getEntityTimeline(
                entityType,
                Number(entityId)
            );
            res.json({
                success: true,
                data: timeline
            });
        } catch (err) {
            next(err);
        }
    }

    // ==================== CLEANUP METHODS ====================

    /**
     * Xóa log cũ (admin only)
     */
    async cleanupOldLogs(req: Request, res: Response, next: NextFunction) {
        try {
            const daysToKeep = req.body.daysToKeep ? Number(req.body.daysToKeep) : 90;

            const deletedCount = await this.activityLogService.cleanupOldLogs(daysToKeep);
            res.json({
                success: true,
                message: `Deleted ${deletedCount} old activity logs`,
                deletedCount
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Xóa log theo entity
     */
    async deleteLogsByEntity(req: Request<{ entityType: string; entityId: string }>, res: Response, next: NextFunction) {
        try {
            const { entityType, entityId } = req.params;

            const deleted = await this.activityLogService.deleteLogsByEntity(
                entityType,
                Number(entityId)
            );
            res.json({
                success: true,
                message: `Deleted logs for ${entityType} ${entityId}`,
                deleted
            });
        } catch (err) {
            next(err);
        }
    }

    /**
     * Xóa log theo user
     */
    async deleteLogsByUser(req: Request, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.params.userId);

            const deleted = await this.activityLogService.deleteLogsByUser(userId);
            res.json({
                success: true,
                message: `Deleted logs for user ${userId}`,
                deleted
            });
        } catch (err) {
            next(err);
        }
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export logs ra JSON
     */
    async exportLogs(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            let exportData: string;
            if (startDate && endDate) {
                exportData = await this.activityLogService.exportLogs(
                    startDate as string,
                    endDate as string
                );
            } else {
                exportData = await this.activityLogService.exportLogs();
            }

            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Disposition', 'attachment; filename=activity-logs.json');
            res.send(exportData);
        } catch (err) {
            next(err);
        }
    }

    /**
     * Export logs ra CSV
     */
    async exportLogsToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const { startDate, endDate } = req.query;

            let csvData: string;
            if (startDate && endDate) {
                csvData = await this.activityLogService.exportLogsToCsv(
                    startDate as string,
                    endDate as string
                );
            } else {
                csvData = await this.activityLogService.exportLogsToCsv();
            }

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=activity-logs.csv');
            res.send(csvData);
        } catch (err) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách log có phân trang
     */
    async getPaginatedLogs(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                userId: req.query.userId ? Number(req.query.userId) : undefined,
                action: req.query.action as string,
                entityType: req.query.entityType as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const result = await this.activityLogService.paginate({
                page,
                limit,
                condition: this.buildCondition(filters),
                params: this.buildParams(filters),
                orderBy: 'created_at DESC'
            });

            res.json({
                success: true,
                data: result
            });
        } catch (err) {
            next(err);
        }
    }

    // ==================== HELPER METHODS ====================

    private buildCondition(filters: any): string {
        const conditions: string[] = ['1=1'];

        if (filters.userId) {
            conditions.push('user_id = ?');
        }
        if (filters.action) {
            conditions.push('action = ?');
        }
        if (filters.entityType) {
            conditions.push('entity_type = ?');
        }
        if (filters.fromDate) {
            conditions.push('created_at >= ?');
        }
        if (filters.toDate) {
            conditions.push('created_at <= ?');
        }

        return conditions.join(' AND ');
    }

    private buildParams(filters: any): any[] {
        const params: any[] = [];

        if (filters.userId) {
            params.push(filters.userId);
        }
        if (filters.action) {
            params.push(filters.action);
        }
        if (filters.entityType) {
            params.push(filters.entityType);
        }
        if (filters.fromDate) {
            params.push(filters.fromDate);
        }
        if (filters.toDate) {
            params.push(filters.toDate);
        }

        return params;
    }
}

export default ActivityLogController;