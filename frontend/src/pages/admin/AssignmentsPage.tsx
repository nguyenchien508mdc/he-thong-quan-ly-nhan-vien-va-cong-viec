// pages/admin/AssignmentsPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { AssignmentAPI, EmployeeAPI, TaskAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';
import apiClient from '@/utils/apiClient';

const AssignmentsPage: React.FC = () => {
    const { canManageTasks, isAdmin, canViewEmployees } = usePermissions();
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
            width: '100px',
            options: async () => {
                const res: any = await EmployeeAPI.getAllEmployees();
                console.log(res);

                const employees = Array.isArray(res)
                    ? res
                    : res.data;

                return employees.map((emp: any) => ({
                    value: String(emp.id),
                    label: emp.full_name || emp.name
                }));
            }
        },
        {
            field: 'role',
            header: 'Vai trò',
            type: 'select',
            options: [
                { value: 'leader', label: 'Trưởng nhóm' },
                { value: 'member', label: 'Thành viên' },
                { value: 'reviewer', label: 'Người duyệt' },
                { value: 'supporter', label: 'Hỗ trợ' },
                { value: 'observer', label: 'Quan sát' }
            ],
            width: '120px'
        },
        {
            field: 'assignedBy',
            apiField: 'assigned_by',
            dataType: 'number',
            header: 'Phân công bởi',
            type: 'select',
            required: true,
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
        { field: 'assignedDate', apiField: 'assigned_date', header: 'Ngày phân công', type: 'datetime', width: '150px' },
        { field: 'startDate', apiField: 'start_date', header: 'Ngày bắt đầu', type: 'datetime' },
        { field: 'endDate', apiField: 'end_date', header: 'Ngày kết thúc', type: 'datetime' },
        { field: 'plannedHours', apiField: 'planned_hours', header: 'Giờ dự kiến', type: 'number', width: '100px' },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'active', label: 'Đang thực hiện' },
                { value: 'completed', label: 'Hoàn thành' },
                { value: 'cancelled', label: 'Đã hủy' },
                { value: 'pending', label: 'Chờ xử lý' }
            ],
            width: '120px'
        },
        { field: 'notes', header: 'Ghi chú', type: 'textarea' }
    ];
    if (!canManageTasks && !isAdmin) {
        return <div>Bạn không có quyền truy cập trang này</div>;
    }
    return (
        <CrudTable
            tableName="assignments"
            title="Quản lý Phân Công Công Việc"
            columns={columns}
            apiFunctions={{
                fetch: AssignmentAPI.getPaginatedAssignments,
                create: AssignmentAPI.createAssignment,
                update: AssignmentAPI.updateAssignment,
                remove: AssignmentAPI.deleteAssignment,
            }}
        />
    );
};

export default AssignmentsPage;