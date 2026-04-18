// pages/admin/LeavesPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { LeaveAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const LeavesPage: React.FC = () => {

    const {
        isAdmin,
        canManageEmployees,
        hasPermission
    } = usePermissions();

    const canView = isAdmin || canManageEmployees || hasPermission('manage_leaves');

    if (!canView) {
        return (
            <div className="p-6 text-red-500">
                Bạn không có quyền xem dữ liệu nghỉ phép
            </div>
        );
    }

    const columns: ColumnConfig[] = [
        {
            field: 'employeeId',
            apiField: 'employee_id',
            dataType: 'number',
            header: 'Nhân viên',
            type: 'select',
            width: '100px',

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
            field: 'leave_Type',
            apiField: 'leave_type',
            header: 'Loại nghỉ',
            type: 'select',
            required: true,
            options: [
                { value: 'annual', label: 'Nghỉ phép năm' },
                { value: 'sick', label: 'Nghỉ ốm' },
                { value: 'unpaid', label: 'Nghỉ không lương' },
                { value: 'maternity', label: 'Nghỉ thai sản' },
                { value: 'paternity', label: 'Nghỉ thai sản (nam)' },
                { value: 'bereavement', label: 'Nghỉ tang' },
                { value: 'other', label: 'Khác' }
            ],
            width: '150px'
        },
        { field: 'startDate', apiField: 'start_date', header: 'Ngày bắt đầu', type: 'date', required: true, width: '120px' },
        { field: 'endDate', apiField: 'end_date', header: 'Ngày kết thúc', type: 'date', required: true, width: '120px' },
        { field: 'totalDays', apiField: 'total_days', header: 'Tổng ngày', type: 'number', required: true, width: '100px' },
        { field: 'reason', header: 'Lý do', type: 'textarea' },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'pending', label: 'Chờ duyệt' },
                { value: 'approved', label: 'Đã duyệt' },
                { value: 'rejected', label: 'Từ chối' },
                { value: 'cancelled', label: 'Đã hủy' }
            ],
            width: '120px'
        },
        {
            field: 'approvedBy',
            apiField: 'approved_by',
            dataType: 'number',
            header: 'Người duyệt',
            type: 'select',
            width: '100px',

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
        { field: 'approvedDate', apiField: 'approved_date', header: 'Ngày duyệt', type: 'datetime' },
        { field: 'notes', header: 'Ghi chú', type: 'textarea' }
    ];

    return (
        <CrudTable
            tableName="leaves"
            title="Quản lý Nghỉ Phép"
            columns={columns}
            apiFunctions={{
                fetch: LeaveAPI.getPaginatedLeaves,
                create: LeaveAPI.createLeave,
                update: LeaveAPI.updateLeave,
                remove: LeaveAPI.cancelLeave,
            }}
        />
    );
};

export default LeavesPage;