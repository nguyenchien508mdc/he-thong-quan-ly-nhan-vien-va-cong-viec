// backend/src/controllers/asset.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { AssetService } from '../services/asset.service';
import { Asset } from '../types';

export class AssetController extends BaseController<Asset> {
    private assetService: AssetService;

    constructor(assetService: AssetService) {
        super(assetService);
        this.assetService = assetService;
    }

    // ==================== ASSET MANAGEMENT ====================

    /**
     * Tạo tài sản mới
     * POST /api/assets
     */
    async createAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const asset = await this.assetService.createAsset({
                ...req.body,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: asset,
                message: 'Asset created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật tài sản
     * PUT /api/assets/:id
     */
    async updateAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const updated = await this.assetService.updateAsset(
                id,
                req.body,
                req.user?.id
            );

            if (!updated) {
                return res.status(404).json({
                    success: false,
                    message: 'Asset not found'
                });
            }

            const asset = await this.assetService.findById(id);
            res.json({
                success: true,
                data: asset,
                message: 'Asset updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa tài sản
     * DELETE /api/assets/:id
     */
    async deleteAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const deleted = await this.assetService.deleteAsset(id, req.user?.id);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Asset not found or cannot be deleted'
                });
            }

            res.json({
                success: true,
                message: 'Asset deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết tài sản
     * GET /api/assets/:id
     */
    async getAssetById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const asset = await this.assetService.findById(id);

            if (!asset) {
                return res.status(404).json({
                    success: false,
                    message: 'Asset not found'
                });
            }

            res.json({
                success: true,
                data: asset
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả tài sản
     * GET /api/assets
     */
    async getAllAssets(req: Request, res: Response, next: NextFunction) {
        try {
            const assets = await this.assetService.findAll();
            res.json({
                success: true,
                data: assets,
                count: assets.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== ASSIGNMENT MANAGEMENT ====================

    /**
     * Gán tài sản cho nhân viên
     * POST /api/assets/:id/assign
     */
    async assignAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { employeeId } = req.body;

            if (!employeeId) {
                return res.status(400).json({
                    success: false,
                    message: 'employeeId is required'
                });
            }

            const asset = await this.assetService.assignAsset(
                id,
                employeeId,
                req.user?.id
            );

            res.json({
                success: true,
                data: asset,
                message: 'Asset assigned successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Thu hồi tài sản
     * POST /api/assets/:id/return
     */
    async returnAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const asset = await this.assetService.returnAsset(id, req.user?.id);

            res.json({
                success: true,
                data: asset,
                message: 'Asset returned successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Đưa tài sản vào bảo trì
     * POST /api/assets/:id/maintenance
     */
    async maintenanceAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { notes } = req.body;

            const asset = await this.assetService.maintenanceAsset(
                id,
                notes,
                req.user?.id
            );

            res.json({
                success: true,
                data: asset,
                message: 'Asset is under maintenance'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Báo hỏng tài sản
     * POST /api/assets/:id/damage
     */
    async damageAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { notes } = req.body;

            const asset = await this.assetService.damageAsset(
                id,
                notes,
                req.user?.id
            );

            res.json({
                success: true,
                data: asset,
                message: 'Asset reported as damaged'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Thanh lý tài sản
     * POST /api/assets/:id/dispose
     */
    async disposeAsset(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { notes } = req.body;

            const asset = await this.assetService.disposeAsset(
                id,
                notes,
                req.user?.id
            );

            res.json({
                success: true,
                data: asset,
                message: 'Asset disposed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== DEPRECIATION MANAGEMENT ====================

    /**
     * Tính khấu hao tài sản
     * GET /api/assets/:id/depreciation
     */
    async calculateDepreciation(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const depreciation = await this.assetService.calculateDepreciation(id);

            if (!depreciation) {
                return res.status(404).json({
                    success: false,
                    message: 'Asset not found or missing purchase info'
                });
            }

            res.json({
                success: true,
                data: depreciation
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tính khấu hao cho tất cả tài sản
     * POST /api/assets/depreciation/calculate-all
     */
    async calculateAllDepreciations(req: Request, res: Response, next: NextFunction) {
        try {
            await this.assetService.calculateAllDepreciations();
            res.json({
                success: true,
                message: 'All depreciations calculated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy tài sản theo mã
     * GET /api/assets/code/:code
     */
    async getAssetByCode(req: Request<{ code: string }>, res: Response, next: NextFunction) {
        try {
            const { code } = req.params;
            const asset = await this.assetService.getAssetByCode(code);

            if (!asset) {
                return res.status(404).json({
                    success: false,
                    message: 'Asset not found'
                });
            }

            res.json({
                success: true,
                data: asset
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tài sản theo trạng thái
     * GET /api/assets/status/:status
     */
    async getAssetsByStatus(req: Request<{ status: string }>, res: Response, next: NextFunction) {
        try {
            const { status } = req.params;
            const assets = await this.assetService.getAssetsByStatus(status);

            res.json({
                success: true,
                data: assets,
                count: assets.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tài sản của nhân viên
     * GET /api/assets/employee/:employeeId
     */
    async getAssetsByEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const assets = await this.assetService.getAssetsByEmployee(employeeId);

            res.json({
                success: true,
                data: assets,
                count: assets.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tài sản đang available
     * GET /api/assets/available
     */
    async getAvailableAssets(req: Request, res: Response, next: NextFunction) {
        try {
            const assets = await this.assetService.getAvailableAssets();
            res.json({
                success: true,
                data: assets,
                count: assets.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tài sản sắp hết khấu hao
     * GET /api/assets/depreciated
     */
    async getDepreciatedAssets(req: Request, res: Response, next: NextFunction) {
        try {
            const threshold = req.query.threshold ? Number(req.query.threshold) : 10;
            const assets = await this.assetService.getDepreciatedAssets(threshold);

            res.json({
                success: true,
                data: assets,
                count: assets.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê tài sản
     * GET /api/assets/stats
     */
    async getAssetStats(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.assetService.getAssetStats();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê tài sản theo loại
     * GET /api/assets/stats/by-type
     */
    async getAssetStatsByType(req: Request, res: Response, next: NextFunction) {
        try {
            const stats = await this.assetService.getAssetStatsByType();
            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy dashboard tài sản
     * GET /api/assets/dashboard
     */
    async getAssetDashboard(req: Request, res: Response, next: NextFunction) {
        try {
            const dashboard = await this.assetService.getAssetDashboard();
            res.json({
                success: true,
                data: dashboard
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SEARCH METHODS ====================

    /**
     * Tìm kiếm tài sản nâng cao
     * GET /api/assets/search
     */
    async searchAssets(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                type: req.query.type as string,
                status: req.query.status as string,
                assignedTo: req.query.assignedTo ? Number(req.query.assignedTo) : undefined,
                minValue: req.query.minValue ? Number(req.query.minValue) : undefined,
                maxValue: req.query.maxValue ? Number(req.query.maxValue) : undefined,
                purchaseDateFrom: req.query.purchaseDateFrom as string,
                purchaseDateTo: req.query.purchaseDateTo as string
            };

            const assets = await this.assetService.searchAssets(filters);
            res.json({
                success: true,
                data: assets,
                count: assets.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export danh sách tài sản
     * GET /api/assets/export/csv
     */
    async exportAssets(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                keyword: req.query.keyword as string,
                type: req.query.type as string,
                status: req.query.status as string
            };

            const assets = await this.assetService.exportAssets(filters);

            // Convert to CSV
            const csv = this.convertToCsv(assets);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename=assets.csv');
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách tài sản có phân trang
     * GET /api/assets/paginated
     */
    async getPaginatedAssets(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                status: req.query.status as string,
                type: req.query.type as string,
                keyword: req.query.keyword as string
            };

            const result = await this.assetService.paginate({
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
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== HELPER METHODS ====================

    private buildCondition(filters: any): string {
        const conditions: string[] = ['1=1'];

        if (filters.status) {
            conditions.push('status = ?');
        }
        if (filters.type) {
            conditions.push('type = ?');
        }
        if (filters.keyword) {
            conditions.push('(name LIKE ? OR asset_code LIKE ? OR serial_number LIKE ?)');
        }

        return conditions.join(' AND ');
    }

    private buildParams(filters: any): any[] {
        const params: any[] = [];

        if (filters.status) {
            params.push(filters.status);
        }
        if (filters.type) {
            params.push(filters.type);
        }
        if (filters.keyword) {
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword);
        }

        return params;
    }

    private convertToCsv(assets: Asset[]): string {
        if (!assets || assets.length === 0) return '';

        const headers = [
            'ID', 'Asset Code', 'Name', 'Type', 'Serial Number',
            'Purchase Date', 'Purchase Price', 'Current Value',
            'Status', 'Assigned To', 'Location', 'Created At'
        ];

        const rows = assets.map(asset => [
            asset.id,
            asset.asset_code,
            asset.name,
            asset.type || '',
            asset.serial_number || '',
            asset.purchase_date || '',
            asset.purchase_price || 0,
            asset.current_value || 0,
            asset.status || '',
            asset.assigned_to || '',
            asset.location || '',
            asset.created_at || ''
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }
}

export default AssetController;