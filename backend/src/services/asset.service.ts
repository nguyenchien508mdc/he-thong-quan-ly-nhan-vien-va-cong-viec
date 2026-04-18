// backend/src/services/asset.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { AssetRepository } from '../repositories/asset.repository';
import { Asset } from '../types';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';

export type CreateAssetDTO = {
    assetCode: string;
    name: string;
    type?: string;
    serialNumber?: string;
    purchaseDate?: string;
    purchasePrice?: number;
    currentValue?: number;
    location?: string;
    notes?: string;
    assignedTo?: number;
    createdBy?: number;
};

export type UpdateAssetDTO = {
    assetCode?: string;
    name?: string;
    type?: string;
    serialNumber?: string;
    purchaseDate?: string;
    purchasePrice?: number;
    currentValue?: number;
    status?: Asset['status'];
    assignedTo?: number;
    assignedDate?: string;
    location?: string;
    notes?: string;
};

export class AssetService extends BaseService<Asset> {
    constructor(
        private assetRepository: AssetRepository,
        private employeeRepository?: EmployeeRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(assetRepository);
    }

    // ==================== ASSET MANAGEMENT ====================

    /**
     * Tạo tài sản mới
     */
    async createAsset(data: CreateAssetDTO): Promise<Asset> {
        // Kiểm tra mã tài sản đã tồn tại chưa
        const existing = await this.assetRepository.findByCode(data.assetCode);
        if (existing) {
            throw new Error(`Asset with code ${data.assetCode} already exists`);
        }

        // Validate purchase price
        if (data.purchasePrice && data.purchasePrice < 0) {
            throw new Error('Purchase price cannot be negative');
        }

        // Set current value if not provided
        const currentValue = data.currentValue || data.purchasePrice;

        const assetId = await this.assetRepository.create({
            asset_code: data.assetCode,
            name: data.name,
            type: data.type,
            serial_number: data.serialNumber,
            purchase_date: data.purchaseDate,
            purchase_price: data.purchasePrice,
            current_value: currentValue,
            location: data.location,
            notes: data.notes,
            assigned_to: data.assignedTo,
            status: 'available',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });

        const newAsset = await this.assetRepository.findById(assetId);

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'CREATE_ASSET',
                entity_type: 'asset',
                entity_id: assetId,
                new_values: JSON.stringify(data)
            });
        }

        return newAsset!;
    }

    /**
     * Cập nhật thông tin tài sản
     */
    async updateAsset(id: number, data: UpdateAssetDTO, updatedBy?: number): Promise<boolean> {
        const oldAsset = await this.assetRepository.findById(id);
        if (!oldAsset) {
            throw new Error('Asset not found');
        }

        // Không cho phép cập nhật nếu tài sản đang được gán
        if (oldAsset.status === 'assigned' && data.status !== 'assigned') {
            throw new Error('Cannot update asset that is currently assigned');
        }

        const updated = await this.assetRepository.update(id, {
            asset_code: data.assetCode,
            name: data.name,
            type: data.type,
            serial_number: data.serialNumber,
            purchase_date: data.purchaseDate,
            purchase_price: data.purchasePrice,
            current_value: data.currentValue,
            status: data.status,
            assigned_to: data.assignedTo,
            assigned_date: data.assignedDate,
            location: data.location,
            notes: data.notes,
            updated_at: new Date().toISOString()
        });

        // Log activity
        if (this.activityLogService && updatedBy && updated) {
            await this.activityLogService.log({
                user_id: updatedBy,
                action: 'UPDATE_ASSET',
                entity_type: 'asset',
                entity_id: id,
                old_values: JSON.stringify(oldAsset),
                new_values: JSON.stringify(data)
            });
        }

        return updated;
    }

    /**
     * Xóa tài sản (chỉ xóa được nếu đang available)
     */
    async deleteAsset(id: number, deletedBy?: number): Promise<boolean> {
        const asset = await this.assetRepository.findById(id);
        if (!asset) {
            throw new Error('Asset not found');
        }

        if (asset.status === 'assigned') {
            throw new Error('Cannot delete asset that is currently assigned to an employee');
        }

        const deleted = await this.assetRepository.delete(id);

        // Log activity
        if (this.activityLogService && deletedBy && deleted) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_ASSET',
                entity_type: 'asset',
                entity_id: id,
                old_values: JSON.stringify(asset)
            });
        }

        return deleted;
    }

    // ==================== ASSIGNMENT MANAGEMENT ====================

    /**
     * Gán tài sản cho nhân viên
     */
    async assignAsset(assetId: number, employeeId: number, assignedBy?: number): Promise<Asset> {
        const asset = await this.assetRepository.findById(assetId);
        if (!asset) {
            throw new Error('Asset not found');
        }

        if (asset.status !== 'available') {
            throw new Error(`Asset is currently ${asset.status} and cannot be assigned`);
        }

        if (!this.employeeRepository) {
            throw new Error('EmployeeRepository not initialized');
        }

        const employee = await this.employeeRepository.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }

        // Assign asset
        const updated = await this.assetRepository.assignAsset(assetId, employeeId);

        if (!updated) {
            throw new Error('Failed to assign asset');
        }

        const updatedAsset = await this.assetRepository.findById(assetId);

        // Send notification to employee
        if (this.notificationService) {
            await this.notificationService.sendToUser({
                userId: employeeId,
                title: 'New Asset Assigned',
                content: `You have been assigned a new asset: ${asset.name} (${asset.asset_code})`,
                type: 'info',
                link: `/assets/${assetId}`
            });
        }

        // Log activity
        if (this.activityLogService && assignedBy) {
            await this.activityLogService.log({
                user_id: assignedBy,
                action: 'ASSIGN_ASSET',
                entity_type: 'asset',
                entity_id: assetId,
                new_values: JSON.stringify({ assigned_to: employeeId, assigned_date: new Date() })
            });
        }

        return updatedAsset!;
    }

    /**
     * Thu hồi tài sản
     */
    async returnAsset(assetId: number, returnedBy?: number): Promise<Asset> {
        const asset = await this.assetRepository.findById(assetId);
        if (!asset) {
            throw new Error('Asset not found');
        }

        if (asset.status !== 'assigned') {
            throw new Error(`Asset is not currently assigned to anyone`);
        }

        const oldEmployeeId = asset.assigned_to;

        // Return asset
        const updated = await this.assetRepository.returnAsset(assetId);

        if (!updated) {
            throw new Error('Failed to return asset');
        }

        const updatedAsset = await this.assetRepository.findById(assetId);

        // Send notification to previous owner
        if (this.notificationService && oldEmployeeId) {
            await this.notificationService.sendToUser({
                userId: oldEmployeeId,
                title: 'Asset Returned',
                content: `The asset ${asset.name} (${asset.asset_code}) has been returned`,
                type: 'info',
                link: `/assets/${assetId}`
            });
        }

        // Log activity
        if (this.activityLogService && returnedBy) {
            await this.activityLogService.log({
                user_id: returnedBy,
                action: 'RETURN_ASSET',
                entity_type: 'asset',
                entity_id: assetId,
                old_values: JSON.stringify({ assigned_to: oldEmployeeId }),
                new_values: JSON.stringify({ assigned_to: null })
            });
        }

        return updatedAsset!;
    }

    /**
     * Bảo trì tài sản
     */
    async maintenanceAsset(assetId: number, notes?: string, updatedBy?: number): Promise<Asset> {
        const asset = await this.assetRepository.findById(assetId);
        if (!asset) {
            throw new Error('Asset not found');
        }

        if (asset.status === 'maintenance') {
            throw new Error('Asset is already under maintenance');
        }

        const updated = await this.assetRepository.update(assetId, {
            status: 'maintenance',
            notes: notes || asset.notes,
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to update asset status');
        }

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.log({
                user_id: updatedBy,
                action: 'MAINTENANCE_ASSET',
                entity_type: 'asset',
                entity_id: assetId,
                new_values: JSON.stringify({ status: 'maintenance', notes })
            });
        }

        return (await this.assetRepository.findById(assetId))!;
    }

    /**
     * Báo hỏng tài sản
     */
    async damageAsset(assetId: number, notes?: string, updatedBy?: number): Promise<Asset> {
        const asset = await this.assetRepository.findById(assetId);
        if (!asset) {
            throw new Error('Asset not found');
        }

        const updated = await this.assetRepository.update(assetId, {
            status: 'damaged',
            notes: notes || asset.notes,
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to update asset status');
        }

        // Notify admin
        if (this.notificationService) {
            await this.notificationService.sendToDepartment?.(
                1, // Admin department ID
                'Asset Damaged',
                `Asset ${asset.name} (${asset.asset_code}) has been reported as damaged`,
                'warning',
                `/assets/${assetId}`
            );
        }

        return (await this.assetRepository.findById(assetId))!;
    }

    /**
     * Thanh lý tài sản
     */
    async disposeAsset(assetId: number, notes?: string, updatedBy?: number): Promise<Asset> {
        const asset = await this.assetRepository.findById(assetId);
        if (!asset) {
            throw new Error('Asset not found');
        }

        if (asset.status === 'assigned') {
            // Auto return before disposal
            await this.returnAsset(assetId, updatedBy);
        }

        const updated = await this.assetRepository.update(assetId, {
            status: 'disposed',
            notes: notes || asset.notes,
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to dispose asset');
        }

        return (await this.assetRepository.findById(assetId))!;
    }

    // ==================== DEPRECIATION MANAGEMENT ====================

    /**
     * Tính khấu hao tài sản
     */
    async calculateDepreciation(assetId: number): Promise<{
        original_price: number;
        current_value: number;
        depreciation_rate: number;
        years_old: number;
    } | null> {
        const asset = await this.assetRepository.findById(assetId);
        if (!asset || !asset.purchase_date || !asset.purchase_price) {
            return null;
        }

        const purchaseDate = new Date(asset.purchase_date);
        const currentDate = new Date();
        const yearsOld = (currentDate.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365);

        const depreciationRate = 0.2; // 20% per year (5 years lifespan)
        const currentValue = asset.purchase_price * Math.pow(1 - depreciationRate, yearsOld);

        // Update current value in database
        await this.assetRepository.update(assetId, {
            current_value: Math.max(0, currentValue),
            updated_at: currentDate.toISOString()
        });

        return {
            original_price: asset.purchase_price,
            current_value: Math.max(0, currentValue),
            depreciation_rate: depreciationRate * 100,
            years_old: yearsOld
        };
    }

    /**
     * Tính khấu hao cho tất cả tài sản
     */
    async calculateAllDepreciations(): Promise<void> {
        const assets = await this.assetRepository.findByCondition("purchase_date IS NOT NULL");

        for (const asset of assets) {
            await this.calculateDepreciation(asset.id);
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy tài sản theo mã
     */
    async getAssetByCode(assetCode: string): Promise<Asset | null> {
        return this.assetRepository.findByCode(assetCode);
    }

    /**
     * Lấy tài sản theo trạng thái
     */
    async getAssetsByStatus(status: string): Promise<Asset[]> {
        return this.assetRepository.findByStatus(status);
    }

    /**
     * Lấy tài sản của nhân viên
     */
    async getAssetsByEmployee(employeeId: number): Promise<Asset[]> {
        return this.assetRepository.findAssetsByEmployee(employeeId);
    }

    /**
     * Lấy tài sản đang available
     */
    async getAvailableAssets(): Promise<Asset[]> {
        return this.assetRepository.findByStatus('available');
    }

    /**
     * Lấy tài sản sắp hết khấu hao (giá trị còn lại < 10%)
     */
    async getDepreciatedAssets(thresholdPercent: number = 10): Promise<Asset[]> {
        const assets = await this.assetRepository.findAll();

        return assets.filter(asset => {
            if (!asset.purchase_price || !asset.current_value) return false;
            const depreciationPercent = (asset.current_value / asset.purchase_price) * 100;
            return depreciationPercent < thresholdPercent;
        });
    }

    /**
     * Lấy thống kê tài sản
     */
    async getAssetStats(): Promise<{
        total: number;
        available: number;
        assigned: number;
        maintenance: number;
        damaged: number;
        disposed: number;
        total_value: number;
        depreciated_value: number;
    }> {
        const allAssets = await this.assetRepository.findAll();

        const stats = {
            total: allAssets.length,
            available: 0,
            assigned: 0,
            maintenance: 0,
            damaged: 0,
            disposed: 0,
            total_value: 0,
            depreciated_value: 0
        };

        for (const asset of allAssets) {
            switch (asset.status) {
                case 'available': stats.available++; break;
                case 'assigned': stats.assigned++; break;
                case 'maintenance': stats.maintenance++; break;
                case 'damaged': stats.damaged++; break;
                case 'disposed': stats.disposed++; break;
            }

            if (asset.purchase_price) {
                stats.total_value += asset.purchase_price;
            }
            if (asset.current_value) {
                stats.depreciated_value += asset.current_value;
            }
        }

        return stats;
    }

    /**
     * Lấy thống kê tài sản theo loại
     */
    async getAssetStatsByType(): Promise<any[]> {
        const assets = await this.assetRepository.findAll();
        const statsMap = new Map();

        for (const asset of assets) {
            const type = asset.type || 'Uncategorized';
            if (!statsMap.has(type)) {
                statsMap.set(type, {
                    type,
                    count: 0,
                    total_value: 0,
                    current_value: 0
                });
            }

            const stat = statsMap.get(type);
            stat.count++;
            stat.total_value += asset.purchase_price || 0;
            stat.current_value += asset.current_value || 0;
        }

        return Array.from(statsMap.values());
    }

    /**
     * Tìm kiếm tài sản nâng cao
     */
    async searchAssets(filters: {
        keyword?: string;
        type?: string;
        status?: string;
        assignedTo?: number;
        minValue?: number;
        maxValue?: number;
        purchaseDateFrom?: string;
        purchaseDateTo?: string;
    }): Promise<Asset[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.keyword) {
            conditions.push('(name LIKE ? OR asset_code LIKE ? OR serial_number LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword);
        }

        if (filters.type) {
            conditions.push('type = ?');
            params.push(filters.type);
        }

        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.assignedTo) {
            conditions.push('assigned_to = ?');
            params.push(filters.assignedTo);
        }

        if (filters.minValue !== undefined) {
            conditions.push('purchase_price >= ?');
            params.push(filters.minValue);
        }

        if (filters.maxValue !== undefined) {
            conditions.push('purchase_price <= ?');
            params.push(filters.maxValue);
        }

        if (filters.purchaseDateFrom) {
            conditions.push('purchase_date >= ?');
            params.push(filters.purchaseDateFrom);
        }

        if (filters.purchaseDateTo) {
            conditions.push('purchase_date <= ?');
            params.push(filters.purchaseDateTo);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.assetRepository.findByCondition(conditionString, params);
    }

    /**
     * Lấy dashboard tài sản cho admin
     */
    async getAssetDashboard(): Promise<any> {
        const stats = await this.getAssetStats();
        const byType = await this.getAssetStatsByType();
        const recentAssets = await this.assetRepository.findByCondition(
            '1',
            [],
            'created_at DESC',
            10
        );
        const topExpensive = await this.assetRepository.findByCondition(
            'purchase_price IS NOT NULL',
            [],
            'purchase_price DESC',
            5
        );

        return {
            stats,
            byType,
            recentAssets,
            topExpensive
        };
    }

    /**
     * Export danh sách tài sản
     */
    async exportAssets(filters?: any): Promise<Asset[]> {
        if (filters) {
            return this.searchAssets(filters);
        }
        return this.assetRepository.findAll();
    }
}

export default AssetService;