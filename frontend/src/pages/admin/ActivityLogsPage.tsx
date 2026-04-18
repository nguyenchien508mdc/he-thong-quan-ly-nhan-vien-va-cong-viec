// pages/admin/ActivityLogsPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { ActivityLogAPI, UserAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const ActivityLogsPage: React.FC = () => {
    const { isAdmin } = usePermissions();
    const columns: ColumnConfig[] = [
        {
            field: 'userId',
            apiField: 'user_id',
            dataType: 'number',
            header: 'Người dùng',
            type: 'select',
            width: '100px',

            options: async () => {
                const res: any = await UserAPI.getAllUsers();

                const raw = res?.data ?? res?.result ?? res;
                const users = Array.isArray(raw) ? raw : [];

                return users.map((u: any) => ({
                    value: String(u.id),
                    label: u.full_name || u.username || u.email
                }));
            }
        },
        { field: 'action', header: 'Hành động', required: true, width: '150px' },
        { field: 'entityType', apiField: 'entity_type', header: 'Loại đối tượng', width: '150px' },
        { field: 'entityId', apiField: 'entity_id', header: 'ID đối tượng', type: 'number', width: '100px' },
        { field: 'oldValues', apiField: 'old_values', header: 'Giá trị cũ', type: 'textarea' },
        { field: 'newValues', apiField: 'new_values', header: 'Giá trị mới', type: 'textarea' },
        { field: 'ipAddress', apiField: 'ip_address', header: 'IP', width: '120px' },
        { field: 'userAgent', apiField: 'user_agent', header: 'User Agent', width: '250px' }
    ];
    if (!isAdmin) {
        return <div>Bạn không có quyền truy cập trang này</div>;
    }
    return (
        <CrudTable
            tableName="activity_logs"
            title="Nhật Ký Hoạt Động"
            columns={columns}
            apiFunctions={{
                fetch: ActivityLogAPI.getPaginatedLogs,
                create: ActivityLogAPI.createLog,
                update: ActivityLogAPI.updateLog,
                remove: ActivityLogAPI.deleteLog,
            }}
        />
    );
};

export default ActivityLogsPage;