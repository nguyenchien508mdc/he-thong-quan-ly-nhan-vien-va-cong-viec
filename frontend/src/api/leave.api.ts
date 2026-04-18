import apiClient from '@/utils/apiClient';
import type {
    Leave
} from '@/types';

export type LeaveDTO = {
    employeeId: number;
    leaveType: 'annual' | 'sick' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'other';
    startDate: string;
    endDate: string;
    reason?: string;
    attachments?: string;
    createdBy?: number;

    // Optional khi cập nhật
    status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
    approvedBy?: number;
    approvedDate?: string;
    notes?: string;
};

export type LeaveStats = {
    totalRequests: number;
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
    byType: Array<{ type: string; count: number }>;
    byMonth: Array<{ month: number; year: number; count: number }>;
    totalDays: number;
    averageDaysPerRequest: number;
};

/* =========================
   CRUD
========================= */

export const createLeave = async (payload: LeaveDTO): Promise<Leave> => {
    const res = await apiClient.post('/leaves', payload);
    return res.data;
};

export const updateLeave = async (id: string, payload: Partial<LeaveDTO>): Promise<Leave> => {
    const res = await apiClient.put(`/leaves/${id}`, payload);
    return res.data;
};

export const cancelLeave = async (id: string): Promise<void> => {
    await apiClient.delete(`/leaves/${id}`);
};

export const getLeaveById = async (id: string): Promise<Leave> => {
    const res = await apiClient.get(`/leaves/${id}`);
    return res.data;
};

export const getAllLeaves = async (): Promise<Leave[]> => {
    const res = await apiClient.get('/leaves');
    return res.data;
};

/* =========================
   APPROVAL WORKFLOW
========================= */

export const approveLeave = async (
    id: string,
    comments?: string
): Promise<Leave> => {
    const res = await apiClient.post(`/leaves/${id}/approve`, {
        ...(comments !== undefined && { comments }),
    });

    return res.data;
};

export const rejectLeave = async (
    id: string,
    reason: string
): Promise<Leave> => {
    const res = await apiClient.post(`/leaves/${id}/reject`, {
        reason,
    });

    return res.data;
};

export const bulkApproveLeaves = async (ids: string[]): Promise<Leave[]> => {
    const res = await apiClient.post('/leaves/bulk/approve', { ids });
    return res.data;
};

export const bulkRejectLeaves = async (
    ids: string[],
    reason: string
) => {
    const res = await apiClient.post('/leaves/bulk/reject', {
        ids,
        reason,
    });

    return res.data;
};

/* =========================
   QUERY METHODS
========================= */

export const getLeavesByEmployee = async (
    employeeId: string,
    year?: number
): Promise<Leave[]> => {
    const res = await apiClient.get(`/leaves/employee/${employeeId}`, {
        params: {
            ...(year !== undefined && { year }),
        },
    });

    return res.data;
};

export const getMyLeaves = async (year?: number): Promise<Leave[]> => {
    const res = await apiClient.get('/leaves/my-leaves', {
        params: {
            ...(year !== undefined && { year }),
        },
    });

    return res.data;
};

export const getLeavesByStatus = async (status: string): Promise<Leave[]> => {
    const res = await apiClient.get(`/leaves/status/${status}`);
    return res.data;
};

export const getPendingLeaves = async (): Promise<Leave[]> => {
    const res = await apiClient.get('/leaves/pending');
    return res.data;
};

export const getLeavesByDateRange = async (startDate: string, endDate: string): Promise<Leave[]> => {
    const res = await apiClient.get('/leaves/date-range', { params: { startDate, endDate } });
    return res.data;
};

export const getLeavesWithDetails = async (filters?: {
    status?: string;
    departmentId?: number;
    fromDate?: string;
    toDate?: string;
}): Promise<Leave[]> => {
    const res = await apiClient.get('/leaves/with-details', {
        params: {
            ...(filters?.status !== undefined && { status: filters.status }),
            ...(filters?.departmentId !== undefined && { departmentId: filters.departmentId }),
            ...(filters?.fromDate !== undefined && { fromDate: filters.fromDate }),
            ...(filters?.toDate !== undefined && { toDate: filters.toDate }),
        },
    });

    return res.data;
};

export const getEmployeesOnLeaveToday = async (): Promise<any[]> => {
    const res = await apiClient.get('/leaves/on-leave-today');
    return res.data;
};

export const searchLeaves = async (filters: {
    employeeId?: number;
    leaveType?: string;
    status?: string;
    fromDate?: string;
    toDate?: string;
    keyword?: string;
}): Promise<Leave[]> => {
    const res = await apiClient.get('/leaves/search', {
        params: {
            ...(filters.employeeId !== undefined && { employeeId: filters.employeeId }),
            ...(filters.leaveType !== undefined && { leaveType: filters.leaveType }),
            ...(filters.status !== undefined && { status: filters.status }),
            ...(filters.fromDate !== undefined && { fromDate: filters.fromDate }),
            ...(filters.toDate !== undefined && { toDate: filters.toDate }),
            ...(filters.keyword !== undefined && { keyword: filters.keyword }),
        },
    });

    return res.data;
};

/* =========================
   LEAVE BALANCE
========================= */

export const getLeaveBalance = async (
    employeeId: string,
    year?: number
): Promise<number> => {
    const res = await apiClient.get(`/leaves/balance/${employeeId}`, {
        params: {
            ...(year !== undefined && { year }),
        },
    });

    return res.data;
};

export const getMyLeaveBalance = async (
    year?: number
): Promise<number> => {
    const res = await apiClient.get('/leaves/my-balance', {
        params: {
            ...(year !== undefined && { year }),
        },
    });

    return res.data;
};

export const getEmployeesLowOnLeave = async (
    threshold?: number,
    year?: number
): Promise<any[]> => {
    const res = await apiClient.get('/leaves/low-balance', {
        params: {
            ...(threshold !== undefined && { threshold }),
            ...(year !== undefined && { year }),
        },
    });

    return res.data;
};

/* =========================
   STATISTICS
========================= */

export const getLeaveStats = async (
    year?: number
): Promise<LeaveStats[]> => {
    const res = await apiClient.get('/leaves/stats', {
        params: {
            ...(year !== undefined && { year }),
        },
    });

    return res.data;
};

export const getLeaveStatsByDepartment = async (
    departmentId: string,
    year?: number
): Promise<LeaveStats[]> => {
    const res = await apiClient.get(
        `/leaves/stats/department/${departmentId}`,
        {
            params: {
                ...(year !== undefined && { year }),
            },
        }
    );

    return res.data;
};

export const getDepartmentLeaveCalendar = async (
    departmentId: string,
    month?: number,
    year?: number
): Promise<any[]> => {
    const res = await apiClient.get(
        `/leaves/calendar/department/${departmentId}`,
        {
            params: {
                ...(month !== undefined && { month }),
                ...(year !== undefined && { year }),
            },
        }
    );

    return res.data;
};

/* =========================
   EXPORT
========================= */

export const exportLeavesToCsv = async (
    year?: number
): Promise<Blob> => {
    const res = await apiClient.get('/leaves/export/csv', {
        params: {
            ...(year !== undefined && { year }),
        },
        responseType: 'blob',
    });

    return res.data;
};

export const exportMyLeavesToCsv = async (
    year?: number
): Promise<Blob> => {
    const res = await apiClient.get('/leaves/my-export/csv', {
        params: {
            ...(year !== undefined && { year }),
        },
        responseType: 'blob',
    });

    return res.data;
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedLeaves = async (
    params: {
        page?: number;
        limit?: number;
        employeeId?: number;
        status?: string;
        leaveType?: string;
        fromDate?: string;
        toDate?: string;
    }
): Promise<{
    data: Leave[];
    total: number;
}> => {
    const res = await apiClient.get('/leaves/paginated', {
        params: {
            ...(params.page !== undefined && { page: params.page }),
            ...(params.limit !== undefined && { limit: params.limit }),
            ...(params.employeeId !== undefined && { employeeId: params.employeeId }),
            ...(params.status !== undefined && { status: params.status }),
            ...(params.leaveType !== undefined && { leaveType: params.leaveType }),
            ...(params.fromDate !== undefined && { fromDate: params.fromDate }),
            ...(params.toDate !== undefined && { toDate: params.toDate }),
        },
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};