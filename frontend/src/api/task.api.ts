import apiClient from '@/utils/apiClient';
import type { Task } from '@/types';
export interface CreateTaskData {
    taskCode: string;
    title: string;
    description?: string;
    projectId?: number;
    parentTaskId?: number;
    assigneeId?: number;
    reviewerId?: number;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    taskType?: 'task' | 'bug' | 'feature' | 'improvement' | 'meeting' | 'training';
    estimatedHours?: number;
    startDate?: string;
    dueDate?: string;
    tags?: string[];
    attachments?: string;
    createdBy?: number;
}

export interface UpdateTaskData extends Partial<CreateTaskData> {
    status?: 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled' | 'reopened';
    completionPercent?: number;
    actualHours?: number;
    completedDate?: string;
}

export interface TaskStats {
    total: number;
    by_status: Array<{ status: string; count: number }>;
    by_priority: Array<{ priority: string; count: number }>;
    by_type: Array<{ task_type: string; count: number }>;
    by_assignee: Array<{ assignee_id: number; assignee_name: string; count: number }>;
    completion_rate: number;
    average_completion_time: number;
    overdue_count: number;
    total_estimated_hours: number;
    total_actual_hours: number;
    efficiency: number;
}

export interface TaskDetails extends Task {
    project_name?: string;
    project_code?: string;
    assignee_name?: string;
    assignee_email?: string;
    reviewer_name?: string;
    parent_task_title?: string;
    subtasks?: Task[];
    created_by_name?: string;
    time_tracking?: {
        estimated_hours: number;
        actual_hours: number;
        remaining_hours: number;
        variance: number;
        variance_percent: number;
    };
    progress_history?: Array<{
        date: string;
        percent: number;
        comment: string;
    }>;
}

/* =========================
   TASK MANAGEMENT
========================= */
export const createTask = async (data: Partial<CreateTaskData>): Promise<Task> => {
    const res = await apiClient.post('/tasks', data);
    return res.data;
};

export const updateTask = async (taskId: string, data: Partial<UpdateTaskData>): Promise<Task> => {
    const res = await apiClient.put(`/tasks/${taskId}`, data);
    return res.data;
};

export const deleteTask = async (taskId: string) => {
    const res = await apiClient.delete(`/tasks/${taskId}`);
    return res.data;
};

export const getTaskById = async (taskId: string): Promise<Task> => {
    const res = await apiClient.get(`/tasks/${taskId}`);
    return res.data;
};

export const getAllTasks = async (): Promise<Task[]> => {
    const res = await apiClient.get('/tasks');
    return res.data;
};

/* =========================
   DETAILED QUERIES
========================= */
export const getTaskDetails = async (taskId: string): Promise<TaskDetails> => {
    const res = await apiClient.get(`/tasks/${taskId}/details`);
    return res.data;
};

export const getTaskTree = async (taskId: string): Promise<TaskDetails> => {
    const res = await apiClient.get(`/tasks/${taskId}/tree`);
    return res.data;
};

export const getTasksByProject = async (projectId: string): Promise<Task[]> => {
    const res = await apiClient.get(`/tasks/project/${projectId}`);
    return res.data;
};

export const getTasksByAssignee = async (assigneeId: string): Promise<Task[]> => {
    const res = await apiClient.get(`/tasks/assignee/${assigneeId}`);
    return res.data;
};

export const getMyTasks = async (): Promise<Task[]> => {
    const res = await apiClient.get('/tasks/my-tasks');
    return res.data;
};

export const getTasksByReviewer = async (reviewerId: string): Promise<Task[]> => {
    const res = await apiClient.get(`/tasks/reviewer/${reviewerId}`);
    return res.data;
};

export const getPendingTasks = async (): Promise<Task[]> => {
    const res = await apiClient.get('/tasks/pending');
    return res.data;
};

export const getOverdueTasks = async (): Promise<Task[]> => {
    const res = await apiClient.get('/tasks/overdue');
    return res.data;
};

export const getUpcomingTasks = async (days?: string): Promise<Task[]> => {
    const res = await apiClient.get('/tasks/upcoming',
        {
            params: { ...(days ? { days } : {}) }
        }
    );
    return res.data;
};

export const getTasksNeedingReview = async (): Promise<Task[]> => {
    const res = await apiClient.get('/tasks/needs-review');
    return res.data;
};

export const getTasksByPriority = async (priority: string): Promise<Task[]> => {
    const res = await apiClient.get(`/tasks/priority/${priority}`);
    return res.data;
};

export const getTasksByType = async (taskType: string): Promise<Task[]> => {
    const res = await apiClient.get(`/tasks/type/${taskType}`);
    return res.data;
};

export const getTasksByTag = async (tag: string): Promise<Task[]> => {
    const res = await apiClient.get(`/tasks/tag/${tag}`);
    return res.data;
};

/* =========================
   STATUS MANAGEMENT
========================= */
export const assignTask = async (taskId: string, data: { assigneeId: string }) => {
    const res = await apiClient.post(`/tasks/${taskId}/assign`, data);
    return res.data;
};

export const startTask = async (taskId: string): Promise<Task[]> => {
    const res = await apiClient.post(`/tasks/${taskId}/start`);
    return res.data;
};

export const submitForReview = async (taskId: string): Promise<Task[]> => {
    const res = await apiClient.post(`/tasks/${taskId}/submit-review`);
    return res.data;
};

export const approveTask = async (taskId: string): Promise<Task[]> => {
    const res = await apiClient.post(`/tasks/${taskId}/approve`);
    return res.data;
};

export const rejectTask = async (taskId: string) => {
    const res = await apiClient.post(`/tasks/${taskId}/reject`);
    return res.data;
};

export const markCompleted = async (taskId: string) => {
    const res = await apiClient.post(`/tasks/${taskId}/complete`);
    return res.data;
};

export const reopenTask = async (taskId: string) => {
    const res = await apiClient.post(`/tasks/${taskId}/reopen`);
    return res.data;
};

export const cancelTask = async (taskId: string) => {
    const res = await apiClient.post(`/tasks/${taskId}/cancel`);
    return res.data;
};

/* =========================
   PROGRESS MANAGEMENT
========================= */
export const updateProgress = async (taskId: string, progress: number) => {
    const res = await apiClient.put(`/tasks/${taskId}/progress`, { progress });
    return res.data;
};

export const updateActualHours = async (taskId: string, hours: number) => {
    const res = await apiClient.put(`/tasks/${taskId}/actual-hours`, { hours });
    return res.data;
};

/* =========================
   STATISTICS
========================= */
export const getEmployeeTaskStats = async (employeeId: string): Promise<any> => {
    const res = await apiClient.get(`/tasks/employee/${employeeId}/stats`);
    return res.data;
};

export const getMyTaskStats = async (): Promise<any> => {
    const res = await apiClient.get('/tasks/my-stats');
    return res.data;
};

export const getTaskStats = async (): Promise<TaskStats> => {
    const res = await apiClient.get('/tasks/stats');
    return res.data;
};

export const getProjectTaskStats = async (projectId: string): Promise<TaskStats> => {
    const res = await apiClient.get(`/tasks/project/${projectId}/stats`);
    return res.data;
};

export const getTaskSummaryByEmployee = async (): Promise<any[]> => {
    const res = await apiClient.get('/tasks/summary');
    return res.data;
};

export const getMonthlyTaskStats = async (month?: string, year?: string): Promise<any[]> => {
    const res = await apiClient.get('/tasks/monthly-stats',
        {
            params: { ...(month ? { markCompleted } : {}), ...(year ? { year } : {}) }
        }
    );
    return res.data;
};

/* =========================
   SEARCH
========================= */
export const searchTasks = async (query: string): Promise<Task[]> => {
    const res = await apiClient.get(`/tasks/search?query=${encodeURIComponent(query)}`);
    return res.data;
};

/* =========================
   EXPORT
========================= */
export const exportTasksToCsv = async (projectId?: string) => {
    const res = await apiClient.get('/tasks/export/csv', { params: { ...(projectId ? { projectId } : {}) }, responseType: 'blob' });
    return res.data;
};

export const exportMyTasksToCsv = async () => {
    const res = await apiClient.get('/tasks/my-export/csv', { responseType: 'blob' });
    return res.data;
};

/* =========================
   PAGINATION
========================= */
export const getPaginatedTasks = async (params: {
    page?: number;
    limit?: number;
    projectId?: string;
    assigneeId?: string;
    status?: string;
    priority?: string;
    keyword?: string;
}): Promise<{
    data: Task[];
    total: number;
}> => {
    const res = await apiClient.get('/tasks/paginated', {
        params: {
            ...(params.page && { page: params.page }),
            ...(params.limit && { limit: params.limit }),
            ...(params.projectId && { projectId: params.projectId }),
            ...(params.assigneeId && { assigneeId: params.assigneeId }),
            ...(params.status && { status: params.status }),
            ...(params.priority && { priority: params.priority }),
            ...(params.keyword && { keyword: params.keyword }),
        }
    });

    return {
        data: res.data.data,
        total: res.data.total
    };
};