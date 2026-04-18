import apiClient from '@/utils/apiClient';
import type {
    PerformanceReview
} from '@/types';

export type PerformanceReviewDTO = {
    employeeId: number;
    reviewerId: number;
    reviewDate: string;
    reviewPeriodStart?: string;
    reviewPeriodEnd?: string;
    workQuality?: number;
    productivity?: number;
    teamwork?: number;
    communication?: number;
    punctuality?: number;
    strengths?: string;
    weaknesses?: string;
    goals?: string;
    recommendations?: string;
    status?: 'draft' | 'submitted' | 'approved' | 'completed';
    createdBy?: number;
};

/**
 * Thống kê tổng quan review
 */
export type ReviewStats = {
    totalReviews: number;
    draft: number;
    submitted: number;
    approved: number;
    completed: number;
    averageScore: number;
    byDepartment: Array<{
        departmentId: number;
        departmentName: string;
        count: number;
        avgScore: number;
    }>;
    byRating: Array<{
        rating: string;
        count: number;
        percentage: number;
    }>;
    monthlyTrend: Array<{
        month: number;
        year: number;
        count: number;
        avgScore: number;
    }>;
};

/* =========================
   REVIEW MANAGEMENT
========================= */

export const createReview = async (payload: PerformanceReviewDTO) => {
    const res = await apiClient.post('/performance-reviews', payload);
    return res.data;
};

export const updateReview = async (id: string, payload: PerformanceReviewDTO) => {
    const res = await apiClient.put(`/performance-reviews/${id}`, payload);
    return res.data;
};

export const deleteReview = async (id: string) => {
    const res = await apiClient.delete(`/performance-reviews/${id}`);
    return res.data;
};

export const getReviewById = async (id: string): Promise<PerformanceReview> => {
    const res = await apiClient.get(`/performance-reviews/${id}`);
    return res.data;
};

export const getAllReviews = async (): Promise<PerformanceReview[]> => {
    const res = await apiClient.get('/performance-reviews');
    return res.data;
};

/* =========================
   WORKFLOW METHODS
========================= */

export const submitReview = async (id: string) => {
    const res = await apiClient.post(`/performance-reviews/${id}/submit`);
    return res.data;
};

export const approveReview = async (id: string) => {
    const res = await apiClient.post(`/performance-reviews/${id}/approve`);
    return res.data;
};

export const completeReview = async (
    id: string,
    employeeAcknowledged: boolean = true,
    completedBy?: number
) => {
    const res = await apiClient.post(`/performance-reviews/${id}/complete`, {
        employeeAcknowledged,
        ...(completedBy && { completedBy })
    });

    return res.data.data;
};

/* =========================
   QUERY METHODS
========================= */

export const getReviewsByEmployee = async (employeeId: string, year?: string): Promise<PerformanceReview[]> => {
    const res = await apiClient.get(`/performance-reviews/employee/${employeeId}`, {
        params: {
            ...(year && { year })
        }
    });
    return res.data;
};

export const getMyReviews = async (year?: string): Promise<PerformanceReview[]> => {
    const res = await apiClient.get('/performance-reviews/my-reviews', {
        params: {
            ...(year && { year })
        }
    });

    return res.data;
};

export const getReviewsByReviewer = async (reviewerId: string): Promise<PerformanceReview[]> => {
    const res = await apiClient.get(`/performance-reviews/reviewer/${reviewerId}`);
    return res.data;
};

export const getReviewsByStatus = async (status: string): Promise<PerformanceReview[]> => {
    const res = await apiClient.get(`/performance-reviews/status/${status}`);
    return res.data;
};

export const getLatestReview = async (employeeId: string): Promise<PerformanceReview> => {
    const res = await apiClient.get(`/performance-reviews/employee/${employeeId}/latest`);
    return res.data;
};

export const getMyLatestReview = async (): Promise<PerformanceReview> => {
    const res = await apiClient.get('/performance-reviews/my-latest');
    return res.data;
};

export const getReviewWithDetails = async (id: string): Promise<PerformanceReview> => {
    const res = await apiClient.get(`/performance-reviews/${id}/details`);
    return res.data;
};

export const getAllReviewsWithDetails = async (params?: {
    departmentId?: number;
    status?: string;
    fromDate?: string;
    toDate?: string;
}): Promise<PerformanceReview[]> => {
    const res = await apiClient.get('/performance-reviews/with-details', {
        params: {
            ...(params?.departmentId !== undefined && { departmentId: params.departmentId }),
            ...(params?.status && { status: params.status }),
            ...(params?.fromDate && { fromDate: params.fromDate }),
            ...(params?.toDate && { toDate: params.toDate }),
        }
    });

    return res.data;
};

export const searchReviews = async (params: {
    employeeId?: number;
    reviewerId?: number;
    status?: string;
    minScore?: number;
    maxScore?: number;
    fromDate?: string;
    toDate?: string;
    keyword?: string;
}): Promise<PerformanceReview[]> => {
    const res = await apiClient.get('/performance-reviews/search', {
        params: {
            ...(params.employeeId !== undefined && { employeeId: params.employeeId }),
            ...(params.reviewerId !== undefined && { reviewerId: params.reviewerId }),
            ...(params.status && { status: params.status }),
            ...(params.minScore !== undefined && { minScore: params.minScore }),
            ...(params.maxScore !== undefined && { maxScore: params.maxScore }),
            ...(params.fromDate && { fromDate: params.fromDate }),
            ...(params.toDate && { toDate: params.toDate }),
            ...(params.keyword && { keyword: params.keyword }),
        }
    });

    return res.data;
};

/* =========================
   STATISTICS
========================= */

export const getReviewStats = async (params?: {
    year?: string;
}): Promise<ReviewStats> => {
    const res = await apiClient.get('/performance-reviews/stats', {
        params: {
            ...(params?.year !== undefined && { year: params.year }),
        }
    });

    return res.data;
};

export const getDepartmentReviewStats = async (
    departmentId: string,
    params?: { year?: string }
): Promise<ReviewStats> => {
    const res = await apiClient.get(
        `/performance-reviews/stats/department/${departmentId}`,
        {
            params: {
                ...(params?.year !== undefined && { year: params.year }),
            },
        }
    );

    return res.data;
};

export const getTopPerformers = async (params?: {
    limit?: string;
    year?: string;
}): Promise<PerformanceReview[]> => {
    const res = await apiClient.get('/performance-reviews/top-performers', {
        params: {
            ...(params?.limit !== undefined && { limit: params.limit }),
            ...(params?.year !== undefined && { year: params.year }),
        }
    });

    return res.data;
};

export const getUnderperformers = async (params?: {
    threshold?: string;
    year?: string;
}): Promise<PerformanceReview[]> => {
    const res = await apiClient.get('/performance-reviews/underperformers', {
        params: {
            ...(params?.threshold !== undefined && { threshold: params.threshold }),
            ...(params?.year !== undefined && { year: params.year }),
        }
    });

    return res.data.data;
};

export const getScoreTrend = async (employeeId: string): Promise<number[]> => {
    const res = await apiClient.get(`/performance-reviews/trend/employee/${employeeId}`);
    return res.data;
};

export const getMyScoreTrend = async (): Promise<number[]> => {
    const res = await apiClient.get('/performance-reviews/my-trend');
    return res.data;
};

/* =========================
   SCHEDULED ACTIONS
========================= */

export const sendReviewReminders = async () => {
    const res = await apiClient.post('/performance-reviews/send-reminders');
    return res.data;
};

/* =========================
   EXPORT
========================= */

export const exportToCsv = async (year?: string) => {
    const res = await apiClient.get('/performance-reviews/export/csv', { params: { ...(year ? { year } : {}) }, responseType: 'blob' });
    return res.data;
};

export const exportMyReviewsToCsv = async (year?: string) => {
    const res = await apiClient.get('/performance-reviews/my-export/csv', { params: { ...(year ? { year } : {}) }, responseType: 'blob' });
    return res.data;
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedReviews = async (params: {
    page?: number;
    limit?: number;
    employeeId?: number;
    reviewerId?: number;
    status?: string;
    fromDate?: string;
    toDate?: string;
}) => {
    const res = await apiClient.get('/performance-reviews/paginated', {
        params: {
            ...(params.page && { page: params.page }),
            ...(params.limit && { limit: params.limit }),
            ...(params.employeeId && { employeeId: params.employeeId }),
            ...(params.reviewerId && { reviewerId: params.reviewerId }),
            ...(params.status && { status: params.status }),
            ...(params.fromDate && { fromDate: params.fromDate }),
            ...(params.toDate && { toDate: params.toDate }),
        }
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};