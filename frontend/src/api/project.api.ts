import apiClient from '@/utils/apiClient';
import type {
    Project
} from '@/types';

/**
 * Dùng để tạo hoặc cập nhật project từ FE
 */
export type ProjectDTO = {
    projectCode: string;
    name: string;
    description?: string;
    departmentId?: number;
    managerId?: number;
    status?: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled' | 'archived';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    startDate?: string;
    endDate?: string;
    budget?: number;
    customerId?: number;
    contractValue?: number;
    tags?: string[];
    createdBy?: number;

    // cho update
    actualCost?: number;
    actualEndDate?: string;
    progressPercent?: number;
};

/**
 * Thống kê tổng quan các project
 */
export type ProjectStats = {
    total: number;
    planning: number;
    active: number;
    onHold: number;
    completed: number;
    cancelled: number;
    archived: number;
    byPriority: Array<{ priority: string; count: number }>;
    byDepartment: Array<{ departmentId: number; departmentName: string; count: number }>;
    totalBudget: number;
    totalActualCost: number;
    avgProgress: number;
    avgBudgetUsage: number;
};

/**
 * Thống kê ngân sách
 */
export type BudgetStats = {
    totalBudget: number;
    totalActualCost: number;
    remainingBudget: number;
    usagePercent: number;
};

/* =========================
   PROJECT MANAGEMENT
========================= */

export const createProject = async (payload: ProjectDTO) => {
    console.log(payload);

    const res = await apiClient.post('/projects', payload);
    return res.data;
};

export const updateProject = async (id: string, payload: ProjectDTO) => {
    console.log(payload);
    const res = await apiClient.put(`/projects/${id}`, payload);
    return res.data;
};

export const deleteProject = async (id: string) => {
    const res = await apiClient.delete(`/projects/${id}`);
    return res.data;
};

export const getProjectById = async (id: string): Promise<Project> => {
    const res = await apiClient.get(`/projects/${id}`);
    return res.data;
};

export const getAllProjects = async (): Promise<Project[]> => {
    const res = await apiClient.get('/projects');
    return res.data;
};

/* =========================
   DETAILED QUERIES
========================= */

export const getProjectDetails = async (id: string): Promise<Project> => {
    const res = await apiClient.get(`/projects/${id}/details`);
    return res.data;
};

export const getProjectsByDepartment = async (departmentId: string): Promise<Project[]> => {
    const res = await apiClient.get(`/projects/department/${departmentId}`);
    return res.data;
};

export const getProjectsByManager = async (managerId: string): Promise<Project[]> => {
    const res = await apiClient.get(`/projects/manager/${managerId}`);
    return res.data;
};

export const getProjectsByStatus = async (status: string): Promise<Project[]> => {
    const res = await apiClient.get(`/projects/status/${status}`);
    return res.data;
};

export const getActiveProjects = async (): Promise<Project[]> => {
    const res = await apiClient.get('/projects/active');
    return res.data;
};

export const getProjectsEndingSoon = async (days?: string): Promise<Project[]> => {
    const res = await apiClient.get('/projects/ending-soon',
        {
            params: { ...(days ? { days } : {}) }
        }
    );
    return res.data;
};

export const getOverdueProjects = async (): Promise<Project[]> => {
    const res = await apiClient.get('/projects/overdue');
    return res.data;
};

export const getProjectsByPriority = async (priority: string): Promise<Project[]> => {
    const res = await apiClient.get(`/projects/priority/${priority}`);
    return res.data;
};

export const getProjectsByTag = async (tag: string): Promise<Project[]> => {
    const res = await apiClient.get(`/projects/tag/${tag}`);
    return res.data;
};

export const getProjectsExceedingBudget = async (threshold?: string): Promise<Project[]> => {
    const res = await apiClient.get('/projects/budget-overrun',
        {
            params: { ...(threshold ? { threshold } : {}) }
        }
    );
    return res.data;
};

/* =========================
   STATUS MANAGEMENT
========================= */

export const startProject = async (id: string) => apiClient.post(`/projects/${id}/start`);
export const holdProject = async (id: string) => apiClient.post(`/projects/${id}/hold`);
export const resumeProject = async (id: string) => apiClient.post(`/projects/${id}/resume`);
export const completeProject = async (id: string) => apiClient.post(`/projects/${id}/complete`);
export const cancelProject = async (id: string) => apiClient.post(`/projects/${id}/cancel`);
export const archiveProject = async (id: string) => apiClient.post(`/projects/${id}/archive`);

/* =========================
   PROGRESS MANAGEMENT
========================= */

export const updateProgress = async (id: string, progress: number) =>
    apiClient.put(`/projects/${id}/progress`, { progress });

export const autoUpdateProgress = async (id: string) =>
    apiClient.post(`/projects/${id}/auto-progress`);

/* =========================
   BUDGET MANAGEMENT
========================= */

export const updateBudget = async (id: string, budget: number) =>
    apiClient.put(`/projects/${id}/budget`, { budget });

export const updateActualCost = async (id: string, actualCost: number) =>
    apiClient.put(`/projects/${id}/actual-cost`, { actualCost });

export const autoUpdateActualCost = async (id: string) =>
    apiClient.post(`/projects/${id}/auto-cost`);

/* =========================
   SEARCH
========================= */

export const searchProjects = async (query: string): Promise<Project[]> => {
    const res = await apiClient.get('/projects/search', { params: { q: query } });
    return res.data;
};

/* =========================
   STATISTICS
========================= */

export const getProjectStats = async (): Promise<ProjectStats> => {
    const res = await apiClient.get('/projects/stats');
    return res.data;
};

export const getBudgetStatsByDepartment = async (): Promise<BudgetStats[]> => {
    const res = await apiClient.get('/projects/budget-stats');
    return res.data;
};

export const getManagerDashboard = async (managerId: string) => {
    const res = await apiClient.get(`/projects/manager-dashboard/${managerId}`);
    return res.data;
};

export const getMyManagerDashboard = async (managerId?: string) => {
    const res = await apiClient.get('/projects/my-dashboard',
        {
            params: { managerId: managerId }
        }
    );
    return res.data;
};

export const getTopPerformingProjects = async (limit?: string): Promise<Project[]> => {
    const res = await apiClient.get('/projects/top-performing',
        {
            params: { limit: limit }
        }
    );
    return res.data;
};

export const getProgressHistory = async (id: string) => {
    const res = await apiClient.get(`/projects/${id}/progress-history`);
    return res.data;
};

/* =========================
   CLONE
========================= */

export const cloneProject = async (id: string, newCode: string, newName: string, cloneTasks: boolean) =>
    apiClient.post(`/projects/${id}/clone`,
        {
            params: { newCode: newCode, newName: newName, cloneTasks: cloneTasks }
        }
    );

/* =========================
   EXPORT
========================= */

export const exportToCsv = async (filters?: {
    keyword?: string;
    status?: string;
    departmentId?: number;
}) => {
    const res = await apiClient.get('/projects/export/csv', {
        params: {
            ...(filters?.keyword ? { keyword: filters.keyword } : {}),
            ...(filters?.status ? { status: filters.status } : {}),
            ...(filters?.departmentId ? { departmentId: filters.departmentId } : {}),
        },
        responseType: 'blob'
    });

    return res.data;
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedProjects = async (params: {
    page?: number;
    limit?: number;
    departmentId?: number;
    managerId?: number;
    status?: string;
    priority?: string;
    keyword?: string;
}) => {
    const res = await apiClient.get('/projects/paginated', {
        params: {
            ...(params.page && { page: params.page }),
            ...(params.limit && { limit: params.limit }),
            ...(params.departmentId && { departmentId: params.departmentId }),
            ...(params.managerId && { managerId: params.managerId }),
            ...(params.status && { status: params.status }),
            ...(params.priority && { priority: params.priority }),
            ...(params.keyword && { keyword: params.keyword }),
        }
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};