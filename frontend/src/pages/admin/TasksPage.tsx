// pages/admin/TasksPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { TaskAPI, EmployeeAPI, ProjectAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const TasksPage: React.FC = () => {

    const { hasPermission, isAdmin } = usePermissions();

    // Permission checks
    const canManageTasks = isAdmin || hasPermission('manage_tasks');

    if (!canManageTasks) {
        return <div>Bạn không có quyền truy cập trang này</div>;
    }

    const columns: ColumnConfig[] = [
        { field: 'taskCode', apiField: 'task_code', header: 'Mã công việc', required: true, width: '120px' },
        { field: 'title', header: 'Tiêu đề', required: true, width: '250px' },
        { field: 'description', header: 'Mô tả', type: 'textarea' },
        {
            field: 'projectId',
            apiField: 'project_id',
            dataType: 'number',
            header: 'Dự án',
            type: 'select',
            width: '100px',

            options: async () => {
                const res: any = await ProjectAPI.getAllProjects();

                const raw = res?.data ?? res?.result ?? res;
                const projects = Array.isArray(raw) ? raw : [];

                return projects.map((p: any) => ({
                    value: String(p.id),
                    label: p.name
                }));
            }
        },
        {
            field: 'parentTaskId',
            apiField: 'parent_task_id',
            dataType: 'number',
            header: 'Công việc cha',
            type: 'select',
            options: async () => {
                const res: any = await TaskAPI.getAllTasks();

                const raw = res?.data ?? res?.result ?? res;
                const tasks = Array.isArray(raw) ? raw : [];

                return tasks.map((t: any) => ({
                    value: String(t.id),
                    label: t.title || t.name
                }));
            }
        },
        {
            field: 'assigneeId',
            apiField: 'assignee_id',
            dataType: 'number',
            header: 'Người thực hiện',
            type: 'select',
            width: '120px',

            options: async () => {
                const res: any = await EmployeeAPI.getAllEmployees();

                const raw = res?.data ?? res?.result ?? res;
                const list = Array.isArray(raw) ? raw : [];

                return list.map((e: any) => ({
                    value: String(e.id),
                    label: e.full_name || e.employee_code
                }));
            }
        },
        {
            field: 'reviewerId',
            apiField: 'reviewer_id',
            dataType: 'number',
            header: 'Người duyệt',
            type: 'select',
            width: '120px',

            options: async () => {
                const res: any = await EmployeeAPI.getAllEmployees();

                const raw = res?.data ?? res?.result ?? res;
                const list = Array.isArray(raw) ? raw : [];

                return list.map((e: any) => ({
                    value: String(e.id),
                    label: e.full_name || e.employee_code
                }));
            }
        },
        {
            field: 'priority',
            header: 'Ưu tiên',
            type: 'select',
            options: [
                { value: 'low', label: 'Thấp' },
                { value: 'medium', label: 'Trung bình' },
                { value: 'high', label: 'Cao' },
                { value: 'urgent', label: 'Khẩn cấp' }
            ],
            width: '100px'
        },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'pending', label: 'Chờ xử lý' },
                { value: 'assigned', label: 'Đã phân công' },
                { value: 'in_progress', label: 'Đang thực hiện' },
                { value: 'reviewing', label: 'Đang duyệt' },
                { value: 'completed', label: 'Hoàn thành' },
                { value: 'cancelled', label: 'Đã hủy' },
                { value: 'reopened', label: 'Mở lại' }
            ],
            width: '120px'
        },
        {
            field: 'taskType',
            apiField: 'task_type',
            header: 'Loại công việc',
            type: 'select',
            options: [
                { value: 'task', label: 'Công việc' },
                { value: 'bug', label: 'Lỗi' },
                { value: 'feature', label: 'Tính năng' },
                { value: 'improvement', label: 'Cải tiến' },
                { value: 'meeting', label: 'Họp' },
                { value: 'training', label: 'Đào tạo' }
            ],
            width: '120px'
        },
        { field: 'estimatedHours', apiField: 'estimated_hours', header: 'Giờ ước tính', type: 'number', width: '100px' },
        { field: 'actualHours', apiField: 'actual_hours', header: 'Giờ thực tế', type: 'number', width: '100px' },
        { field: 'startDate', apiField: 'start_date', header: 'Ngày bắt đầu', type: 'datetime', width: '150px' },
        { field: 'dueDate', header: 'Hạn chót', type: 'datetime', width: '150px' },
        { field: 'completedDate', apiField: 'due_date', header: 'Ngày hoàn thành', type: 'datetime' },
        { field: 'completionPercent', apiField: 'completion_percent', header: '% Hoàn thành', type: 'number', width: '100px' },
        { field: 'tags', header: 'Tags', type: 'textarea' },
        { field: 'notes', header: 'Ghi chú', type: 'textarea' }
    ];

    return (
        <CrudTable
            tableName="tasks"
            title="Quản lý Công Việc"
            columns={columns}
            apiFunctions={{
                fetch: TaskAPI.getPaginatedTasks,
                create: TaskAPI.createTask,
                update: TaskAPI.updateTask,
                remove: TaskAPI.deleteTask,
            }}
        />
    );
};

export default TasksPage;