// pages/admin/NotificationsPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { NotificationAPI, UserAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const NotificationsPage: React.FC = () => {

    const {
        isAdmin,
        hasPermission
    } = usePermissions();

    const canView = isAdmin || hasPermission('view_employees');

    if (!canView) {
        return (
            <div className="p-6 text-red-500">
                Bạn không có quyền truy cập thông báo
            </div>
        );
    }

    const columns: ColumnConfig[] = [
        {
            field: 'userId',
            apiField: 'user_id',
            dataType: 'number',
            header: 'Người dùng',
            type: 'select',
            required: true,
            width: '120px',
            options: async () => {
                const res: any = await UserAPI.getAllUsers();

                const users = Array.isArray(res)
                    ? res
                    : res.data;

                return users.map((u: any) => ({
                    value: String(u.id),
                    label: u.full_name || u.username || u.email
                }));
            }
        },
        { field: 'title', header: 'Tiêu đề', required: true, width: '250px' },
        { field: 'content', header: 'Nội dung', type: 'textarea' },
        {
            field: 'type',
            header: 'Loại',
            type: 'select',
            options: [
                { value: 'info', label: 'Thông tin' },
                { value: 'success', label: 'Thành công' },
                { value: 'warning', label: 'Cảnh báo' },
                { value: 'error', label: 'Lỗi' },
                { value: 'task', label: 'Công việc' },
                { value: 'leave', label: 'Nghỉ phép' },
                { value: 'meeting', label: 'Họp' }
            ],
            width: '120px'
        },
        {
            field: 'isRead',
            apiField: 'is_read',
            header: 'Đã đọc',
            type: 'select',
            options: [
                { value: '1', label: 'Đã đọc' },
                { value: '0', label: 'Chưa đọc' }
            ],
            width: '100px'
        },
        { field: 'readAt', apiField: 'read_at', header: 'Thời gian đọc', type: 'datetime' },
        { field: 'link', header: 'Link', width: '200px' }
    ];

    return (
        <CrudTable
            tableName="notifications"
            title="Quản lý Thông Báo"
            columns={columns}
            apiFunctions={{
                fetch: NotificationAPI.getPaginatedNotifications,
                create: NotificationAPI.createNotification,
                update: NotificationAPI.updateNotification,
                remove: NotificationAPI.deleteNotification,
            }}
        />
    );
};

export default NotificationsPage;