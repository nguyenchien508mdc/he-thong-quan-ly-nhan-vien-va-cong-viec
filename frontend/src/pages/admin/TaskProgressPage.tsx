import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { TaskProgressAPI, TaskAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const TaskProgressPage: React.FC = () => {
    const { isAdmin } = usePermissions();

    const columns: ColumnConfig[] = [
        {
            field: 'taskId',
            apiField: 'task_id',
            dataType: 'number',
            header: 'Công việc',
            type: 'select',
            required: true,
            options: async () => {
                const res: any = await TaskAPI.getAllTasks();

                const tasks = Array.isArray(res)
                    ? res
                    : res.data;

                return tasks.map((task: any) => ({
                    value: String(task.id),
                    label: task.title || task.name
                }));
            },
            width: '200px'
        },
        {
            field: 'employeeId',
            apiField: 'employee_id',
            dataType: 'number',
            header: 'Nhân viên',
            type: 'select',
            required: true,
            options: async () => {
                const res: any = await EmployeeAPI.getAllEmployees();
                const list = res?.data ?? res;

                return list.map((e: any) => ({
                    value: String(e.id),
                    label: e.employee_name || e.full_name
                }));
            }
        },
        {
            field: 'progressPercent',
            apiField: 'progress_percent',
            header: 'Tiến độ (%)',
            type: 'number',
            required: true,
            width: '120px'
        },

        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'not_started', label: 'Chưa bắt đầu' },
                { value: 'in_progress', label: 'Đang thực hiện' },
                { value: 'review', label: 'Chờ review' },
                { value: 'done', label: 'Hoàn thành' }
            ],
            width: '150px'
        },

        {
            field: 'comment',
            header: 'Ghi chú',
            type: 'textarea'
        },
        {
            field: 'attachment',
            header: 'File',
            type: 'file'
        },

        {
            field: 'hoursSpent',
            apiField: 'hours_spent',
            header: 'Giờ làm',
            type: 'number'
        },

        {
            field: 'logDate',
            apiField: 'log_date',
            header: 'Cập nhật lúc',
            type: 'datetime',
            width: '180px',
            hiddenInForm: true
        }
    ];

    if (!isAdmin) {
        return <div>Bạn không có quyền truy cập trang này</div>;
    }

    return (
        <CrudTable
            tableName="task_progress"
            title="Quản lý Tiến độ Công việc"
            columns={columns}
            apiFunctions={{
                fetch: TaskProgressAPI.getPaginatedProgress,
                create: TaskProgressAPI.createProgress,
                update: TaskProgressAPI.updateProgressLog,
                remove: TaskProgressAPI.deleteProgressLog
            }}
        />
    );
};

export default TaskProgressPage;