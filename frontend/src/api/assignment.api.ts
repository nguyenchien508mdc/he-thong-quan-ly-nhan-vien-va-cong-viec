import apiClient from '@/utils/apiClient';
import type {
    Assignment
} from '@/types';


export type CreateAssignmentDTO = {
    taskId: number;
    employeeId: number;
    role?: 'leader' | 'member' | 'reviewer' | 'supporter' | 'observer';
    assignedBy: number;
    startDate?: string;
    endDate?: string;
    plannedHours?: number;
    notes?: string;
};

export type UpdateAssignmentDTO = {
    taskId?: number;
    employeeId?: number;
    role?: 'leader' | 'member' | 'reviewer' | 'supporter' | 'observer';
    assignedBy?: number;
    assignedDate?: string;
    startDate?: string;
    endDate?: string;
    plannedHours?: number;
    status?: 'active' | 'completed' | 'cancelled' | 'pending';
    notes?: string;
};

/* =========================
   CRUD ASSIGNMENTS
========================= */

export const createAssignment = async (payload: CreateAssignmentDTO): Promise<Assignment> => {
    const res = await apiClient.post('/assignments', payload);
    return res.data;
};

export const createBulkAssignments = async (
    assignments: CreateAssignmentDTO[]
): Promise<{
    success: Assignment[];
    failed: any[];
    message: string;
}> => {
    const res = await apiClient.post('/assignments/bulk', {
        assignments,
    });

    return res.data;
};

export const updateAssignment = async (id: string, payload: UpdateAssignmentDTO): Promise<Assignment> => {
    const res = await apiClient.put(`/assignments/${id}`, payload);
    return res.data;
};

export const deleteAssignment = async (id: string): Promise<void> => {
    await apiClient.delete(`/assignments/${id}`);
};

export const getAssignmentById = async (id: string): Promise<Assignment> => {
    const res = await apiClient.get(`/assignments/${id}`);
    return res.data;
};

export const getAllAssignments = async (): Promise<Assignment[]> => {
    const res = await apiClient.get('/assignments');
    return res.data;
};

/* =========================
   STATUS MANAGEMENT
========================= */

export const completeAssignment = async (id: string): Promise<void> => {
    await apiClient.post(`/assignments/${id}/complete`);
};

export const cancelAssignment = async (id: string): Promise<void> => {
    await apiClient.post(`/assignments/${id}/cancel`);
};

export const reactivateAssignment = async (id: string): Promise<void> => {
    await apiClient.post(`/assignments/${id}/reactivate`);
};

/* =========================
   ROLE MANAGEMENT
========================= */

export const changeRole = async (id: string, role: string): Promise<void> => {
    await apiClient.put(`/assignments/${id}/role`, { role });
};

export const setTaskLeader = async (taskId: string, employeeId: string): Promise<void> => {
    await apiClient.post(`/assignments/task/${taskId}/leader`, { employeeId });
};

/* =========================
   QUERY BY TASK / EMPLOYEE
========================= */

export const getAssignmentsByTask = async (taskId: string): Promise<Assignment[]> => {
    const res = await apiClient.get(`/assignments/task/${taskId}`);
    return res.data;
};

export const getTaskLeader = async (taskId: string): Promise<Assignment | null> => {
    const res = await apiClient.get(`/assignments/task/${taskId}/leader`);
    return res.data;
};

export const getTaskTeam = async (taskId: string): Promise<Assignment[]> => {
    const res = await apiClient.get(`/assignments/task/${taskId}/team`);
    return res.data;
};

export const getTeamPerformance = async (taskId: string): Promise<any> => {
    const res = await apiClient.get(`/assignments/task/${taskId}/performance`);
    return res.data;
};

export const getAssignmentsByEmployee = async (employeeId: string, status: string): Promise<Assignment[]> => {
    const res = await apiClient.get(`/assignments/employee/${employeeId}`, { params: { status: status } });
    return res.data;
};

export const getActiveAssignmentsByEmployee = async (employeeId: string): Promise<Assignment[]> => {
    const res = await apiClient.get(`/assignments/employee/${employeeId}/active`);
    return res.data;
};

export const getEmployeeWorkload = async (employeeId: string): Promise<any> => {
    const res = await apiClient.get(`/assignments/employee/${employeeId}/workload`);
    return res.data;
};

export const getAssignmentsByRole = async (role: string): Promise<Assignment[]> => {
    const res = await apiClient.get(`/assignments/role/${role}`);
    return res.data;
};

/* =========================
   STATISTICS
========================= */

export const getAssignmentStats = async (params?: {
    startDate?: string;
    endDate?: string;
}): Promise<any> => {
    const res = await apiClient.get('/assignments/stats', {
        params: {
            ...(params?.startDate && { startDate: params.startDate }),
            ...(params?.endDate && { endDate: params.endDate }),
        },
    });

    return res.data;
};

/* =========================
   SEARCH / BATCH OPERATIONS
========================= */

export const searchAssignments = async (params: {
    taskId?: number;
    employeeId?: number;
    role?: string;
    status?: string;
    assignedBy?: number;
    fromDate?: string;
    toDate?: string;
}): Promise<Assignment[]> => {
    const res = await apiClient.get('/assignments/search', {
        params: {
            ...(params.taskId !== undefined && { taskId: params.taskId }),
            ...(params.employeeId !== undefined && { employeeId: params.employeeId }),
            ...(params.role && { role: params.role }),
            ...(params.status && { status: params.status }),
            ...(params.assignedBy !== undefined && { assignedBy: params.assignedBy }),
            ...(params.fromDate && { fromDate: params.fromDate }),
            ...(params.toDate && { toDate: params.toDate }),
        },
    });

    return res.data;
};

export const getAssignmentsWithDetails = async (params?: {
    id?: number;
}): Promise<Assignment[]> => {
    const res = await apiClient.get('/assignments/with-details', {
        params: {
            ...(params?.id !== undefined && { id: params.id }),
        },
    });

    return res.data;
};

export const reassignAll = async (payload: {
    fromEmployeeId: number;
    toEmployeeId: number;
}): Promise<{
    count: number;
    message: string;
}> => {
    const res = await apiClient.post('/assignments/reassign', payload);

    return res.data;
};

export const cleanupStaleAssignments = async (): Promise<void> => {
    await apiClient.post('/assignments/cleanup');
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedAssignments = async (params: {
    page?: number;
    limit?: number;
    taskId?: number;
    employeeId?: number;
    status?: string;
    role?: string;
}): Promise<{
    data: Assignment[];
    total: number;
}> => {
    const res = await apiClient.get('/assignments/paginated', {
        params: {
            ...(params.page !== undefined && { page: params.page }),
            ...(params.limit !== undefined && { limit: params.limit }),
            ...(params.taskId !== undefined && { taskId: params.taskId }),
            ...(params.employeeId !== undefined && { employeeId: params.employeeId }),
            ...(params.status && { status: params.status }),
            ...(params.role && { role: params.role }),
        },
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};