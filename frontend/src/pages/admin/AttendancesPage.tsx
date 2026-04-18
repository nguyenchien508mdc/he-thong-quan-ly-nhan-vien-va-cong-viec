// pages/admin/AttendancesPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { AttendanceAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const AttendancesPage: React.FC = () => {
    const { isAdmin, canManageEmployees } = usePermissions();
    const columns: ColumnConfig[] = [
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
        { field: 'checkIn', apiField: 'check_in', header: 'Check-in', type: 'datetime', width: '150px' },
        { field: 'checkOut', apiField: 'check_out', header: 'Check-out', type: 'datetime', width: '150px' },
        { field: 'workDate', apiField: 'work_date', header: 'Ngày làm việc', type: 'date', required: true, width: '120px' },
        { field: 'totalHours', apiField: 'total_hours', header: 'Tổng giờ', type: 'number', width: '100px' },
        { field: 'overtimeHours', apiField: 'overtime_hours', header: 'Tăng ca', type: 'number', width: '100px' },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'present', label: 'Có mặt' },
                { value: 'absent', label: 'Vắng mặt' },
                { value: 'late', label: 'Đi muộn' },
                { value: 'early_leave', label: 'Về sớm' },
                { value: 'remote', label: 'Làm từ xa' },
                { value: 'holiday', label: 'Nghỉ lễ' },
                { value: 'leave', label: 'Nghỉ phép' }
            ],
            width: '120px'
        },
        { field: 'note', header: 'Ghi chú', type: 'textarea' }
    ];
    if (!canManageEmployees && !isAdmin) {
        return <div>Bạn không có quyền truy cập trang này</div>;
    }
    return (
        <CrudTable
            tableName="attendances"
            title="Quản lý Chấm Công"
            columns={columns}
            apiFunctions={{
                fetch: AttendanceAPI.getPaginatedAttendance,
                create: AttendanceAPI.createAttendance,
                update: AttendanceAPI.updateAttendance,
                remove: AttendanceAPI.deleteAttendance,
            }}
        />
    );
};

export default AttendancesPage;