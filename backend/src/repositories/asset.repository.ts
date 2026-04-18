import { BaseRepository } from './base.repository';
import { Asset } from '../types';

export class AssetRepository extends BaseRepository<Asset> {
    constructor() {
        super('assets');
    }

    async findByCode(assetCode: string) {
        return this.findOneByCondition('asset_code = ?', [assetCode]);
    }

    async findByStatus(status: string) {
        return this.findByCondition('status = ?', [status]);
    }

    async findAssetsByEmployee(employeeId: number) {
        return this.findByCondition('assigned_to = ?', [employeeId]);
    }

    async assignAsset(assetId: number, employeeId: number) {
        return this.update(assetId, {
            assigned_to: employeeId,
            assigned_date: new Date().toISOString(),
            status: 'assigned'
        });
    }

    async returnAsset(assetId: number) {
        return this.update(assetId, {
            assigned_to: undefined,
            assigned_date: undefined,
            status: 'available'
        });
    }

    async calculateDepreciation(assetId: number, currentDate: Date) {
        const asset = await this.findById(assetId);
        if (!asset || !asset.purchase_date || !asset.purchase_price) return null;

        const yearsOld = (currentDate.getTime() - new Date(asset.purchase_date).getTime()) / (1000 * 60 * 60 * 24 * 365);
        const depreciationRate = 0.2; // 20% per year
        const currentValue = asset.purchase_price * Math.pow(1 - depreciationRate, yearsOld);

        await this.update(assetId, { current_value: Math.max(0, currentValue) });

        return { original: asset.purchase_price, current: Math.max(0, currentValue) };
    }
}