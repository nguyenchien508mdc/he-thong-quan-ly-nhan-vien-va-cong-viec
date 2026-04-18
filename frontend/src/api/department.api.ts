import apiClient from '@/utils/apiClient';
import type {
    Department
} from '@/types';

export type DepartmentDTO = {
    code: string;
    name: string;
    description?: string;
    managerId?: number;
    parentDepartmentId?: number;
    budget?: number;
    location?: string;
    phone?: string;
    email?: string;
    status?: 'active' | 'inactive'; // dùng cho update
    createdBy?: number;
};

export type DepartmentStats = {
    total: number;
    active: number;
    inactive: number;
    totalEmployees: number;
    totalBudget: number;
    avgBudget: number;
    avgEmployees: number;
    byStatus: Array<{
        status: string;
        count: number;
    }>;
};

export type DepartmentPerformance = {
    departmentId: number;
    departmentName: string;

    employeeCount: number;
    activeEmployeeCount: number;

    projectCount: number;
    activeProjectCount: number;

    totalBudgetAllocated: number;
    totalActualCost: number;
    budgetUsagePercent: number;
};

/* =========================
   CRUD
========================= */

export const createDepartment = async (payload: DepartmentDTO): Promise<Department> => {
    const res = await apiClient.post('/departments', payload);
    return res.data;
};

export const updateDepartment = async (id: string, payload: DepartmentDTO): Promise<Department> => {
    const res = await apiClient.put(`/departments/${id}`, payload);
    return res.data;
};

export const deleteDepartment = async (
    id: string,
    force?: boolean
): Promise<void> => {
    await apiClient.delete(`/departments/${id}`, {
        params: {
            ...(force !== undefined && { force }),
        },
    });
};

export const getDepartmentById = async (id: string): Promise<Department> => {
    const res = await apiClient.get(`/departments/${id}`);
    return res.data;
};

export const getAllDepartments = async (): Promise<Department[]> => {
    const res = await apiClient.get('/departments');
    return res.data;
};

/* =========================
   DETAILED QUERIES
========================= */

export const getDepartmentTree = async (): Promise<Department[]> => {
    const res = await apiClient.get('/departments/tree');
    return res.data;
};

export const getAllDepartmentsWithStats = async (): Promise<DepartmentStats[]> => {
    const res = await apiClient.get('/departments/with-stats');
    return res.data;
};

export const getDepartmentDetails = async (id: string): Promise<any> => {
    const res = await apiClient.get(`/departments/${id}/details`);
    return res.data;
};

export const getDepartmentEmployees = async (id: string): Promise<any[]> => {
    const res = await apiClient.get(`/departments/${id}/employees`);
    return res.data;
};

export const getDepartmentProjects = async (id: string): Promise<any[]> => {
    const res = await apiClient.get(`/departments/${id}/projects`);
    return res.data;
};

/* =========================
   QUERY BY CRITERIA
========================= */

export const getDepartmentsByManager = async (managerId: string): Promise<Department[]> => {
    const res = await apiClient.get(`/departments/manager/${managerId}`);
    return res.data;
};

export const getDepartmentsByStatus = async (status: string): Promise<Department[]> => {
    const res = await apiClient.get(`/departments/status/${status}`);
    return res.data;
};

export const getDepartmentByCode = async (code: string): Promise<Department> => {
    const res = await apiClient.get(`/departments/code/${code}`);
    return res.data;
};

/* =========================
   SEARCH
========================= */

export const searchDepartments = async (params: {
    keyword?: string;
    code?: string;
    name?: string;
    status?: string;
    managerId?: number;
    minBudget?: number;
    maxBudget?: number;
    hasParent?: boolean;
    hasChildren?: boolean;
}): Promise<Department[]> => {
    const res = await apiClient.get('/departments/search', {
        params: {
            ...(params.keyword !== undefined && { keyword: params.keyword }),
            ...(params.code !== undefined && { code: params.code }),
            ...(params.name !== undefined && { name: params.name }),
            ...(params.status !== undefined && { status: params.status }),
            ...(params.managerId !== undefined && { managerId: params.managerId }),
            ...(params.minBudget !== undefined && { minBudget: params.minBudget }),
            ...(params.maxBudget !== undefined && { maxBudget: params.maxBudget }),
            ...(params.hasParent !== undefined && { hasParent: params.hasParent }),
            ...(params.hasChildren !== undefined && { hasChildren: params.hasChildren }),
        },
    });

    return res.data;
};

/* =========================
   STATISTICS
========================= */

export const getDepartmentStats = async (): Promise<DepartmentStats[]> => {
    const res = await apiClient.get('/departments/stats');
    return res.data;
};

export const getBudgetStats = async (): Promise<any> => {
    const res = await apiClient.get('/departments/budget-stats');
    return res.data;
};

export const getDepartmentPerformance = async (
    startDate: string,
    endDate: string
): Promise<DepartmentPerformance[]> => {
    const res = await apiClient.get('/departments/performance', {
        params: {
            startDate,
            endDate,
        },
    });

    return res.data;
};

export const getLargestDepartments = async (
    limit?: number
): Promise<Department[]> => {
    const res = await apiClient.get('/departments/largest', {
        params: {
            ...(limit !== undefined && { limit }),
        },
    });

    return res.data;
};

export const getSalaryCostStats = async (
    year?: number,
    month?: number
): Promise<any> => {
    const res = await apiClient.get('/departments/salary-costs', {
        params: {
            ...(year !== undefined && { year }),
            ...(month !== undefined && { month }),
        },
    });

    return res.data;
};

/* =========================
   BUSINESS OPERATIONS
========================= */

export const updateBudget = async (id: string, budget: number): Promise<Department> => {
    const res = await apiClient.put(`/departments/${id}/budget`, { budget });
    return res.data;
};

export const changeManager = async (id: string, managerId: string): Promise<Department> => {
    const res = await apiClient.put(`/departments/${id}/manager`, { managerId });
    return res.data;
};

export const mergeDepartments = async (sourceId: string, targetId: string): Promise<Department> => {
    const res = await apiClient.post('/departments/merge', { sourceId, targetId });
    return res.data;
};

export const activateDepartment = async (id: string): Promise<Department> => {
    const res = await apiClient.post(`/departments/${id}/activate`);
    return res.data;
};

export const deactivateDepartment = async (
    id: string,
    reason: string
): Promise<void> => {
    await apiClient.post(`/departments/${id}/deactivate`, {
        reason,
    });
};

/* =========================
   EXPORT
========================= */

export const exportDepartmentsToCsv = async (
    filters?: {
        keyword?: string;
        status?: string;
    }
): Promise<Blob> => {
    const res = await apiClient.get('/departments/export/csv', {
        params: {
            ...(filters?.keyword !== undefined && { keyword: filters.keyword }),
            ...(filters?.status !== undefined && { status: filters.status }),
        },
        responseType: 'blob',
    });

    return res.data;
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedDepartments = async (
    params: {
        page?: number;
        limit?: number;
        status?: string;
        keyword?: string;
        parentDepartmentId?: number | null;
    }
): Promise<{
    data: Department[];
    total: number;
}> => {
    const res = await apiClient.get('/departments/paginated', {
        params: {
            ...(params.page !== undefined && { page: params.page }),
            ...(params.limit !== undefined && { limit: params.limit }),
            ...(params.status !== undefined && { status: params.status }),
            ...(params.keyword !== undefined && { keyword: params.keyword }),
            ...(params.parentDepartmentId !== undefined && {
                parentDepartmentId:
                    params.parentDepartmentId === null
                        ? 'null'
                        : params.parentDepartmentId,
            }),
        },
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};