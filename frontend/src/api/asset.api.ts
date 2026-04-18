import apiClient from '@/utils/apiClient';
import type {
    Asset
} from '@/types';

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

/* =========================
   CRUD ASSETS
========================= */

export const createAsset = async (payload: CreateAssetDTO): Promise<Asset> => {
    const res = await apiClient.post('/assets', payload);
    return res.data;
};

export const updateAsset = async (id: string, payload: UpdateAssetDTO): Promise<Asset> => {
    const res = await apiClient.put(`/assets/${id}`, payload);
    return res.data;
};

export const deleteAsset = async (id: string): Promise<void> => {
    await apiClient.delete(`/assets/${id}`);
};

export const getAssetById = async (id: string): Promise<Asset> => {
    const res = await apiClient.get(`/assets/${id}`);
    return res.data;
};

export const getAllAssets = async (): Promise<Asset[]> => {
    const res = await apiClient.get('/assets');
    return res.data;
};

/* =========================
   ASSIGNMENT / STATUS
========================= */

export const assignAsset = async (id: string, employeeId: string): Promise<void> => {
    await apiClient.post(`/assets/${id}/assign`, { employeeId });
};

export const returnAsset = async (id: string): Promise<void> => {
    await apiClient.post(`/assets/${id}/return`);
};

export const maintenanceAsset = async (params: {
    id: number;
    notes?: string;
}): Promise<Asset> => {
    const res = await apiClient.post(`/assets/${params.id}/maintenance`, {
        notes: params.notes,
    });

    return res.data;
};

export const damageAsset = async (params: {
    id: number;
    notes?: string;
}): Promise<Asset> => {
    const res = await apiClient.post(`/assets/${params.id}/damage`, {
        notes: params.notes,
    });

    return res.data;
};

export const disposeAsset = async (params: {
    id: number;
    notes?: string;
}): Promise<Asset> => {
    const res = await apiClient.post(`/assets/${params.id}/dispose`, {
        notes: params.notes,
    });

    return res.data;
};

/* =========================
   DEPRECIATION
========================= */

export const calculateDepreciation = async (id: string): Promise<number> => {
    const res = await apiClient.get(`/assets/${id}/depreciation`);
    return res.data;
};

export const calculateAllDepreciations = async (): Promise<void> => {
    await apiClient.post('/assets/depreciation/calculate-all');
};

/* =========================
   FILTER / QUERY
========================= */

export const getAssetByCode = async (code: string): Promise<Asset> => {
    const res = await apiClient.get(`/assets/code/${code}`);
    return res.data;
};

export const getAssetsByStatus = async (status: string): Promise<Asset[]> => {
    const res = await apiClient.get(`/assets/status/${status}`);
    return res.data;
};

export const getAssetsByEmployee = async (employeeId: string): Promise<Asset[]> => {
    const res = await apiClient.get(`/assets/employee/${employeeId}`);
    return res.data;
};

export const getAvailableAssets = async (): Promise<Asset[]> => {
    const res = await apiClient.get('/assets/available');
    return res.data;
};

export const getDepreciatedAssets = async (params?: {
    threshold?: number;
}): Promise<Asset[]> => {
    const res = await apiClient.get('/assets/depreciated', {
        params: {
            ...(params?.threshold !== undefined && {
                threshold: params.threshold,
            }),
        },
    });

    return res.data;
};

/* =========================
   STATISTICS / DASHBOARD
========================= */

export const getAssetStats = async (): Promise<any> => {
    const res = await apiClient.get('/assets/stats');
    return res.data;
};

export const getAssetStatsByType = async (): Promise<any> => {
    const res = await apiClient.get('/assets/stats/by-type');
    return res.data;
};

export const getAssetDashboard = async (): Promise<any> => {
    const res = await apiClient.get('/assets/dashboard');
    return res.data;
};

/* =========================
   SEARCH / EXPORT
========================= */

export const searchAssets = async (params: {
    keyword?: string;
    type?: string;
    status?: string;
    assignedTo?: number;
    minValue?: number;
    maxValue?: number;
    purchaseDateFrom?: string;
    purchaseDateTo?: string;
}): Promise<Asset[]> => {
    const res = await apiClient.get('/assets/search', {
        params: {
            ...(params.keyword && { keyword: params.keyword }),
            ...(params.type && { type: params.type }),
            ...(params.status && { status: params.status }),
            ...(params.assignedTo !== undefined && {
                assignedTo: params.assignedTo,
            }),
            ...(params.minValue !== undefined && { minValue: params.minValue }),
            ...(params.maxValue !== undefined && { maxValue: params.maxValue }),
            ...(params.purchaseDateFrom && {
                purchaseDateFrom: params.purchaseDateFrom,
            }),
            ...(params.purchaseDateTo && {
                purchaseDateTo: params.purchaseDateTo,
            }),
        },
    });

    return res.data;
};

export const exportAssetsToCSV = async (params?: {
    keyword?: string;
    type?: string;
    status?: string;
}): Promise<void> => {
    const res = await apiClient.get('/assets/export/csv', {
        params: {
            ...(params?.keyword && { keyword: params.keyword }),
            ...(params?.type && { type: params.type }),
            ...(params?.status && { status: params.status }),
        },
        responseType: 'blob',
    });

    const blob = new Blob([res.data], { type: 'text/csv' });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'assets.csv';

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedAssets = async (params: {
    page?: number;
    limit?: number;
    status?: string;
    type?: string;
    keyword?: string;
}): Promise<{
    data: Asset[];
    total: number;
}> => {
    const res = await apiClient.get('/assets/paginated', {
        params: {
            ...(params.page !== undefined && { page: params.page }),
            ...(params.limit !== undefined && { limit: params.limit }),
            ...(params.status && { status: params.status }),
            ...(params.type && { type: params.type }),
            ...(params.keyword && { keyword: params.keyword }),
        },
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};