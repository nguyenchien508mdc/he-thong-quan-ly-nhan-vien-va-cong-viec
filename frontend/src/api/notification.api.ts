import apiClient from '@/utils/apiClient';
import type {
    Notification,
    PaginationParams
} from '@/types';

export type NotificationDTO = {
    userId?: number;          // gửi 1 người
    userIds?: number[];       // gửi nhiều người
    title: string;
    content: string;
    type?: 'info' | 'warning' | 'success' | 'error'; // tương ứng NotificationType
    link?: string;
    senderId?: number;
};

export type NotificationStats = {
    total: number;
    unread: number;
    read: number;
    byType: Array<{ type: string; count: number }>;
    lastWeek: Array<{ date: string; count: number }>;
};

/* =========================
   SEND NOTIFICATIONS
========================= */

export const sendNotification = async (payload: NotificationDTO) => {
    const res = await apiClient.post('/notifications/send', payload);
    return res.data;
};

export const sendToMany = async (payload: NotificationDTO & { userIds: string[] }) => {
    const res = await apiClient.post('/notifications/send-to-many', payload);
    return res.data;
};

export const sendToAll = async (payload: NotificationDTO & { excludeUserIds: number[] }) => {
    const res = await apiClient.post('/notifications/send-to-all', payload);
    return res.data;
};

export const sendToDepartment = async (payload: NotificationDTO & { departmentId: string }) => {
    const res = await apiClient.post('/notifications/send-to-department', payload);
    return res.data;
};

export const sendToRole = async (payload: NotificationDTO & { role: string }) => {
    const res = await apiClient.post('/notifications/send-to-role', payload);
    return res.data;
};

/* =========================
   TEMPLATE NOTIFICATIONS
========================= */

export const notifyTaskAssigned = async (payload: {
    userId: number;
    taskId: number;
    taskTitle: string;
    assignedBy?: string;
}) => {
    const res = await apiClient.post('/notifications/task-assigned', payload);
    return res.data;
};

export const notifyTaskDeadline = async (payload: {
    userId: number;
    taskId: number;
    taskTitle: string;
    dueDate: string;
}) => {
    const res = await apiClient.post('/notifications/task-deadline', payload);
    return res.data;
};

export const notifyTaskCompleted = async (payload: {
    userId: number;
    taskId: number;
    taskTitle: string;
    completedBy?: string;
}) => {
    const res = await apiClient.post('/notifications/task-completed', payload);
    return res.data;
};

export const notifyLeaveApproved = async (payload: {
    userId: number;
    leaveId: number;
    startDate: string;
    endDate: string;
}) => {
    const res = await apiClient.post('/notifications/leave-approved', payload);
    return res.data;
};

export const notifyLeaveRejected = async (payload: {
    userId: number;
    leaveId: number;
    startDate: string;
    endDate: string;
    reason?: string;
}) => {
    const res = await apiClient.post('/notifications/leave-rejected', payload);
    return res.data;
};

/* =========================
   QUERY METHODS
========================= */

export const getMyNotifications = async (params?: {
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
}) => {
    const res = await apiClient.get('/notifications/my-notifications', {
        params: {
            ...(params?.unreadOnly !== undefined && { unreadOnly: params.unreadOnly }),
            ...(params?.limit !== undefined && { limit: params.limit }),
            ...(params?.offset !== undefined && { offset: params.offset }),
        }
    });

    return res.data;
};

export const getMyUnreadNotifications = async (): Promise<Notification[]> => {
    const res = await apiClient.get('/notifications/my-unread');
    return res.data;
};

export const getUnreadCount = async (): Promise<number> => {
    const res = await apiClient.get('/notifications/unread-count');
    return res.data;
};

export const getNotificationsByType = async (type: string): Promise<Notification[]> => {
    const res = await apiClient.get(`/notifications/type/${type}`);
    return res.data;
};

export const getNotificationsByUser = async (params?: {
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
}) => {
    const res = await apiClient.get('/notifications/user', {
        params: {
            ...(params?.unreadOnly !== undefined && { unreadOnly: params.unreadOnly }),
            ...(params?.limit !== undefined && { limit: params.limit }),
            ...(params?.offset !== undefined && { offset: params.offset }),
        }
    });

    return res.data;
};

export const searchNotifications = async (params: {
    keyword: string;
    limit?: number;
}) => {
    const res = await apiClient.get('/notifications/search', {
        params: {
            keyword: params.keyword,
            ...(params.limit !== undefined && { limit: params.limit }),
        }
    });

    return res.data;
};

/* =========================
   UPDATE METHODS
========================= */

export const markAsRead = async (id: string) => {
    const res = await apiClient.put(`/notifications/${id}/read`);
    return res.data;
};

export const markAllAsRead = async () => {
    const res = await apiClient.put('/notifications/read-all');
    return res.data;
};

export const markMultipleAsRead = async (ids: string[]) => {
    const res = await apiClient.put('/notifications/mark-multiple-read', { ids });
    return res.data;
};

/* =========================
   CRUD
========================= */

export const getAllNotifications = async (): Promise<Notification[]> => {
    const res = await apiClient.get('/notifications');
    return res.data;
};

export const getNotificationById = async (
    id: string
): Promise<Notification> => {
    const res = await apiClient.get(`/notifications/${id}`);
    return res.data;
};

export const createNotification = async (
    payload: NotificationDTO
): Promise<Notification> => {
    const res = await apiClient.post('/notifications', payload);
    return res.data;
};

export const updateNotification = async (
    id: string,
    payload: Partial<NotificationDTO>
): Promise<Notification> => {
    const res = await apiClient.put(`/notifications/${id}`, payload);
    return res.data;
};

export const deleteNotification = async (id: string): Promise<void> => {
    const res = await apiClient.delete(`/notifications/${id}`);
    return res.data;
};

/* =========================
   DELETE METHODS
========================= */

export const deleteAllMyNotifications = async () => {
    const res = await apiClient.delete('/notifications/delete-all');
    return res.data;
};

export const deleteOldNotifications = async (daysOld?: number) => {
    const res = await apiClient.delete('/notifications/cleanup', {
        data: {
            ...(daysOld !== undefined && { daysOld }),
        }
    });

    return res.data;
};

/* =========================
   STATISTICS
========================= */

export const getMyNotificationStats = async (): Promise<NotificationStats> => {
    const res = await apiClient.get('/notifications/my-stats');
    return res.data;
};

export const getUserNotificationStats = async (userId: string): Promise<NotificationStats> => {
    const res = await apiClient.get(`/notifications/stats/user/${userId}`);
    return res.data;
};

export const getGlobalNotificationStats = async (
    days?: number
): Promise<NotificationStats> => {
    const res = await apiClient.get('/notifications/global-stats', {
        params: {
            ...(days !== undefined && { days }),
        }
    });

    return res.data;
};

/* =========================
   SCHEDULED NOTIFICATIONS
========================= */

export const sendDailyReminders = async () => {
    const res = await apiClient.post('/notifications/send-daily-reminders');
    return res.data;
};

export const sendWeeklySummary = async (userId: string) => {
    const res = await apiClient.post(`/notifications/send-weekly-summary/${userId}`);
    return res.data;
};

export const sendMyWeeklySummary = async () => {
    const res = await apiClient.post('/notifications/my-weekly-summary');
    return res.data;
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedNotifications = async (
    params: PaginationParams
): Promise<{
    data: Notification[];
    total: number;
    unread_count: number;
}> => {
    const res = await apiClient.get('/notifications/paginated', { params });

    return {
        data: res.data.data,
        total: res.data.total,
        unread_count: res.data.unread_count,
    };
};