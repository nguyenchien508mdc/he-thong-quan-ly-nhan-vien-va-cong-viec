import apiClient from '@/utils/apiClient';
import type { ActivityLog } from '@/types';

export type CreateActivityLogDTO = {
    userId?: number;
    action: string;
    entityType?: string;
    entityId?: number;
    oldValues?: string;
    newValues?: string;
    ipAddress?: string;
    userAgent?: string;
};

/* =========================
   BASIC CRUD (ADMIN)
========================= */

// CREATE
export const createLog = async (payload: Partial<CreateActivityLogDTO>): Promise<ActivityLog> => {
    const res = await apiClient.post('/activity-logs', payload);
    return res.data;
};

// UPDATE
export const updateLog = async (
    id: string,
    payload: Partial<CreateActivityLogDTO>
): Promise<ActivityLog> => {
    const res = await apiClient.put(`/activity-logs/${id}`, payload);
    return res.data;
};

// DELETE (QUAN TRỌNG: return void để match CrudTable)
export const deleteLog = async (id: string): Promise<void> => {
    await apiClient.delete(`/activity-logs/${id}`);
};

/* =========================
   QUERY
========================= */

// Theo user
export const getLogsByUser = async (userId: string, limit?: string): Promise<ActivityLog[]> => {
    const res = await apiClient.get(`/activity-logs/user/${userId}`, { params: { limit: limit } });
    return res.data;
};

// Theo entity
export const getLogsByEntity = async (
    entityType: string,
    entityId: string
): Promise<ActivityLog[]> => {
    const res = await apiClient.get(`/activity-logs/entity/${entityType}/${entityId}`);
    return res.data;
};

// Theo action
export const getLogsByAction = async (action: string, limit?: string): Promise<ActivityLog[]> => {
    const res = await apiClient.get(`/activity-logs/action/${action}`, { params: { limit: limit } });
    return res.data;
};

// Logs gần đây
export const getRecentLogs = async (limit?: string): Promise<ActivityLog[]> => {
    const res = await apiClient.get('/activity-logs/recent', { params: { limit: limit } });
    return res.data;
};

// Theo khoảng ngày
export const getLogsByDateRange = async (params: {
    startDate: string;
    endDate: string;
}): Promise<ActivityLog[]> => {
    const res = await apiClient.get('/activity-logs/date-range', { params });
    return res.data;
};

// Logs kèm user info
export const getLogsWithUserDetails = async (limit?: string): Promise<ActivityLog[]> => {
    const res = await apiClient.get('/activity-logs/with-details', { params: { limit: limit } });
    return res.data;
};

// Detail activity của user
export const getUserActivityDetail = async (userId: string, days?: string): Promise<any> => {
    const res = await apiClient.get(`/activity-logs/user/${userId}/detail`, { params: { days: days } });
    return res.data;
};


/* =========================
   STATISTICS
========================= */

export const getActivityStats = async (params: {
    startDate: string;
    endDate: string;
}): Promise<any> => {
    const res = await apiClient.get('/activity-logs/stats', {
        params,
    });

    return res.data;
};

export const getUserStats = async (params: {
    userId: number;
    days?: number;
}): Promise<any> => {
    const res = await apiClient.get(
        `/activity-logs/stats/user/${params.userId}`,
        {
            params: {
                ...(params.days !== undefined && { days: params.days }),
            },
        }
    );

    return res.data;
};

export const getEntityStats = async (
    entityType: string,
    entityId: string
): Promise<any> => {
    const res = await apiClient.get(`/activity-logs/stats/entity/${entityType}/${entityId}`);
    return res.data;
};


/* =========================
   AUDIT
========================= */

// Audit entity
export const auditEntity = async (
    entityType: string,
    entityId: string
): Promise<ActivityLog[]> => {
    const res = await apiClient.get(`/activity-logs/audit/${entityType}/${entityId}`);
    return res.data;
};

// Lịch sử field
export const getFieldHistory = async (
    entityType: string,
    entityId: string,
    fieldName: string
): Promise<ActivityLog[]> => {
    const res = await apiClient.get(
        `/activity-logs/audit/${entityType}/${entityId}/field/${fieldName}`
    );
    return res.data;
};

// Timeline entity
export const getEntityTimeline = async (
    entityType: string,
    entityId: string
): Promise<ActivityLog[]> => {
    const res = await apiClient.get(
        `/activity-logs/timeline/${entityType}/${entityId}`
    );
    return res.data;
};


/* =========================
   CLEANUP
========================= */

// Xóa log cũ
export const cleanupOldLogs = async (params?: { daysToKeep?: number }): Promise<void> => {
    await apiClient.delete('/activity-logs/cleanup', { params });
};

// Xóa theo entity
export const deleteLogsByEntity = async (
    entityType: string,
    entityId: string
): Promise<void> => {
    await apiClient.delete(`/activity-logs/entity/${entityType}/${entityId}`);
};

// Xóa theo user
export const deleteLogsByUser = async (userId: string): Promise<void> => {
    await apiClient.delete(`/activity-logs/user/${userId}`);
};


/* =========================
   EXPORT
========================= */

export const exportLogsToJson = async (params?: {
    startDate?: string;
    endDate?: string;
}): Promise<void> => {
    const res = await apiClient.get('/activity-logs/export/json', {
        params: {
            ...(params?.startDate && { startDate: params.startDate }),
            ...(params?.endDate && { endDate: params.endDate }),
        },
        responseType: 'blob',
    });

    const blob = new Blob([res.data], {
        type: 'application/json',
    });

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `activity-logs-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;

    document.body.appendChild(a);
    a.click();
    a.remove();

    window.URL.revokeObjectURL(url);
};

export const exportLogsToCsv = async (params?: {
    startDate?: string;
    endDate?: string;
}): Promise<void> => {
    const res = await apiClient.get('/activity-logs/export/csv', {
        params: {
            ...(params?.startDate && { startDate: params.startDate }),
            ...(params?.endDate && { endDate: params.endDate }),
        },
        responseType: 'blob',
    });

    const blob = new Blob([res.data], { type: 'text/csv' });

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = url;
    a.download = `activity-logs-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

    document.body.appendChild(a);
    a.click();
    a.remove();

    window.URL.revokeObjectURL(url);
};


/* =========================
   PAGINATION
========================= */

export const getPaginatedLogs = async (params: {
    page?: number;
    limit?: number;
    userId?: number;
    action?: string;
    entityType?: string;
    fromDate?: string;
    toDate?: string;
}): Promise<{
    data: ActivityLog[];
    total: number;
}> => {
    const res = await apiClient.get('/activity-logs/paginated', {
        params: {
            ...(params.page !== undefined && { page: params.page }),
            ...(params.limit !== undefined && { limit: params.limit }),
            ...(params.userId !== undefined && { userId: params.userId }),
            ...(params.action && { action: params.action }),
            ...(params.entityType && { entityType: params.entityType }),
            ...(params.fromDate && { fromDate: params.fromDate }),
            ...(params.toDate && { toDate: params.toDate }),
        },
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};


/* =========================
   BASIC CRUD
========================= */

export const getAllLogs = async (): Promise<ActivityLog[]> => {
    const res = await apiClient.get('/activity-logs');
    return res.data;
};

export const getLogById = async (id: string): Promise<ActivityLog> => {
    const res = await apiClient.get(`/activity-logs/${id}`);
    return res.data;
};