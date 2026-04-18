import apiClient from '@/utils/apiClient';
import type { TaskProgress } from '@/types';

export interface CreateProgressData {
    taskId: number;
    employeeId: number;
    progressPercent: number;
    hoursSpent: number;
    comment?: string;
    attachment?: string;
    createdBy?: number;
}

export interface UpdateProgressData extends Partial<CreateProgressData> {
    logDate?: string;
}

export type ProgressReport = {
    taskId: number;
    taskTitle: string;
    taskCode: string;
    assigneeName?: string;
    startDate?: string;
    dueDate?: string;
    currentProgress: number;
    totalHoursSpent: number;
    estimatedHours?: number;
    hoursRemaining?: number;
    efficiency?: number;
    updates: Array<{
        date: string;
        progress: number;
        hours: number;
        comment: string;
        employeeName: string;
    }>;
    trend: Array<{
        date: string;
        progress: number;
        hours: number;
    }>;
};

export type ProgressStats = {
    totalUpdates: number;
    totalHours: number;
    averageProgress: number;
    averageHoursPerUpdate: number;
    byEmployee: Array<{
        employeeId: number;
        employeeName: string;
        updates: number;
        totalHours: number;
        avgProgress: number;
    }>;
    byTask: Array<{
        taskId: number;
        taskTitle: string;
        updates: number;
        totalHours: number;
        latestProgress: number;
    }>;
    byDate: Array<{
        date: string;
        updates: number;
        hours: number;
    }>;
};

/* =========================
   PROGRESS LOGGING
========================= */
export const logProgress = async (data: Partial<CreateProgressData>): Promise<TaskProgress> => {
    const res = await apiClient.post('/task-progress', data);
    return res.data;
};

export const createProgress = async (data: Partial<CreateProgressData>): Promise<TaskProgress> => {
    const res = await apiClient.post('/task-progress', data);
    return res.data;
};

export const updateProgressLog = async (logId: string, data: Partial<UpdateProgressData>): Promise<TaskProgress> => {
    const res = await apiClient.put(`/task-progress/${logId}`, data);
    return res.data;
};

export const deleteProgressLog = async (logId: string) => {
    const res = await apiClient.delete(`/task-progress/${logId}`);
    return res.data;
};

export const getProgressLogById = async (logId: string): Promise<TaskProgress> => {
    const res = await apiClient.get(`/task-progress/${logId}`);
    return res.data;
};

export const getAllProgressLogs = async (): Promise<TaskProgress[]> => {
    const res = await apiClient.get('/task-progress');
    return res.data;
};

/* =========================
   BULK OPERATIONS
========================= */
export const bulkLogProgress = async (logs: Partial<CreateProgressData>[]) => {
    const res = await apiClient.post('/task-progress/bulk',
        {
            params: { logs: logs }
        }
    );
    return res.data;
};

export const bulkTeamProgress = async (taskId: string, data: Array<{
    employeeId: number;
    progressPercent: number;
    hoursSpent: number;
    comment?: string;
}>) => {
    const res = await apiClient.post(`/task-progress/team/${taskId}`, data);
    return res.data;
};

/* =========================
   QUERY METHODS
========================= */
export const getTaskProgressHistory = async (taskId: string): Promise<TaskProgress[]> => {
    const res = await apiClient.get(`/task-progress/task/${taskId}`);
    return res.data;
};

export const getLatestTaskProgress = async (taskId: string): Promise<TaskProgress> => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/latest`);
    return res.data;
};

export const getTotalTaskHours = async (taskId: string): Promise<number> => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/total-hours`);
    return res.data;
};

export const getTaskContributors = async (taskId: string) => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/contributors`);
    return res.data;
};

export const getProgressTimeline = async (taskId: string) => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/timeline`);
    return res.data;
};

export const getTaskProgressReport = async (taskId: string): Promise<ProgressReport> => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/report`);
    return res.data;
};

export const getEmployeeHoursOnTask = async (taskId: string, employeeId: string): Promise<number> => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/employee/${employeeId}/hours`);
    return res.data;
};

export const hasLoggedToday = async (taskId: string, employeeId: string): Promise<boolean> => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/employee/${employeeId}/check-today`);
    return res.data;
};

export const hasMyLoggedToday = async (taskId: string): Promise<boolean> => {
    const res = await apiClient.get(`/task-progress/task/${taskId}/my-check-today`);
    return res.data;
};

/* =========================
   EMPLOYEE PROGRESS
========================= */
export const getEmployeeProgressHistory = async (employeeId: string): Promise<TaskProgress[]> => {
    const res = await apiClient.get(`/task-progress/employee/${employeeId}`);
    return res.data;
};

export const getEmployeeProgressReport = async (employeeId: string, startDate?: string, endDate?: string): Promise<any> => {
    const res = await apiClient.get(`/task-progress/employee/${employeeId}/report`,
        {
            params: { ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) }
        });
    return res.data;
};

export const getWeeklyReport = async (employeeId: string, weekStart?: string) => {
    const res = await apiClient.get(`/task-progress/employee/${employeeId}/weekly`,
        {
            params: { ...(weekStart ? { weekStart } : {}) }
        }
    );
    return res.data;
};

export const getMonthlyReport = async (employeeId: string, month?: string, year?: string) => {
    const res = await apiClient.get(`/task-progress/employee/${employeeId}/monthly`,
        {
            params: { ...(month ? { month } : {}), ...(year ? { year } : {}) }
        }
    );
    return res.data;
};

/* =========================
   MY PROGRESS
========================= */
export const getMyProgressHistory = async (): Promise<TaskProgress[]> => {
    const res = await apiClient.get('/task-progress/my-progress');
    return res.data;
};

export const getMyProgressReport = async (startDate?: string, endDate?: string): Promise<ProgressReport> => {
    const res = await apiClient.get('/task-progress/my-report',
        {
            params: { ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) }
        }
    );
    return res.data;
};

export const getMyWeeklyReport = async (weekStart?: string) => {
    const res = await apiClient.get('/task-progress/my-weekly',
        {
            params: { ...(weekStart ? { weekStart } : {}) }
        }
    );
    return res.data;
};

export const getMyMonthlyReport = async (month?: string, year?: string) => {
    const res = await apiClient.get('/task-progress/my-monthly',
        {
            params: { ...(month ? { month } : {}), ...(year ? { year } : {}) }
        }
    );
    return res.data;
};

/* =========================
   STATISTICS
========================= */
export const getProgressStats = async (startDate?: string, endDate?: string): Promise<ProgressStats> => {
    const res = await apiClient.get('/task-progress/stats',
        {
            params: { ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) }
        }
    );
    return res.data;
};

export const getTopContributors = async (limit?: string, startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/task-progress/top-contributors',
        {
            params: { ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}), ...(limit ? { limit } : {}) }
        }
    );
    return res.data;
};

export const getDashboardStats = async (startDate?: string, endDate?: string) => {
    const res = await apiClient.get('/task-progress/dashboard',
        {
            params: { ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) }
        }
    );
    return res.data;
};

export const getAverageProgressByTask = async (taskIds: number[]) => {
    const res = await apiClient.get('/task-progress/average-by-task',
        {
            params: { taskIds: taskIds.join(',') }
        }
    );
    return res.data;
};

/* =========================
   CLEANUP
========================= */
export const archiveOldLogs = async (daysToKeep?: string) => {
    const res = await apiClient.post('/task-progress/archive',
        {
            params: { daysToKeep: daysToKeep }
        }
    );
    return res.data;
};

/* =========================
   EXPORT
========================= */
export const exportProgressToCsv = async (
    taskId?: string,
    startDate?: string,
    endDate?: string
) => {
    const res = await apiClient.get('/task-progress/export/csv', {
        params: {
            ...(taskId ? { taskId } : {}),
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {})
        },
        responseType: 'blob'
    });

    return res.data;
};

export const exportMyProgressToCsv = async (
    startDate?: string,
    endDate?: string
) => {
    const res = await apiClient.get('/task-progress/my-export/csv', {
        params: {
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {})
        },
        responseType: 'blob'
    });

    return res.data;
};

/* =========================
   PAGINATION
========================= */
export const getPaginatedProgress = async (params: {
    page?: number;
    limit?: number;
    taskId?: number;
    employeeId?: number;
    fromDate?: string;
    toDate?: string;
}) => {
    const res = await apiClient.get('/task-progress/paginated', {
        params: {
            ...(params.page ? { page: params.page } : {}),
            ...(params.limit ? { limit: params.limit } : {}),
            ...(params.taskId ? { taskId: params.taskId } : {}),
            ...(params.employeeId ? { employeeId: params.employeeId } : {}),
            ...(params.fromDate ? { fromDate: params.fromDate } : {}),
            ...(params.toDate ? { toDate: params.toDate } : {})
        }
    });

    return {
        data: res.data.data,
        total: res.data.total
    };
};