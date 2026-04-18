// pages/admin/EmployeesPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { EmployeeAPI, DepartmentAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const EmployeesPage: React.FC = () => {
    const {
        isAdmin,
        canManageEmployees,
        canViewEmployees,
        hasPermission
    } = usePermissions();

    // 🔒 CHẶN TRUY CẬP TOÀN BỘ PAGE
    if (!isAdmin && !canViewEmployees) {
        return (
            <div className="p-6 text-red-500">
                Bạn không có quyền xem danh sách nhân viên
            </div>
        );
    }

    const columns: ColumnConfig[] = [
        { field: 'employeeCode', apiField: 'employee_code', header: 'Mã NV', required: true, width: '100px' },
        { field: 'fullName', apiField: 'full_name', header: 'Họ tên', required: true, width: '150px' },
        { field: 'email', header: 'Email', type: 'email', required: true, width: '200px' },
        { field: 'phone', header: 'Điện thoại', type: 'tel', width: '120px' },
        { field: 'position', header: 'Chức vụ', required: true, width: '150px' },
        {
            field: 'departmentId',
            apiField: 'department_id',
            dataType: 'number',
            header: 'Phòng ban',
            type: 'select',

            options: async () => {
                const res: any = await DepartmentAPI.getAllDepartments();

                const raw = res?.data ?? res?.result ?? res;
                const list = Array.isArray(raw) ? raw : [];

                return list.map((d: any) => ({
                    value: String(d.id),
                    label: d.name
                }));
            }
        },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'active', label: 'Đang làm' },
                { value: 'probation', label: 'Thử việc' },
                { value: 'on_leave', label: 'Nghỉ phép' },
                { value: 'resigned', label: 'Đã nghỉ' },
                { value: 'terminated', label: 'Bị sa thải' }
            ],
            width: '120px'
        },
        { field: 'hireDate', apiField: 'hire_date', header: 'Ngày vào', type: 'date', width: '120px' },
        { field: 'salary', header: 'Lương', type: 'number', width: '120px' },
        {
            field: 'gender',
            header: 'Giới tính',
            type: 'select',
            options: [
                { value: 'Male', label: 'Nam' },
                { value: 'Female', label: 'Nữ' },
                { value: 'Other', label: 'Khác' }
            ],
            width: '100px'
        },
        { field: 'birthDate', apiField: 'birth_date', header: 'Ngày sinh', type: 'date' },
        { field: 'identityNumber', apiField: 'identity_number', header: 'CMND/CCCD' },
        { field: 'jobTitle', apiField: 'job_title', header: 'Chức danh' },
        {
            field: 'level',
            header: 'Cấp bậc',
            type: 'select',
            options: [
                { value: 'Intern', label: 'Thực tập' },
                { value: 'Junior', label: 'Junior' },
                { value: 'Senior', label: 'Senior' },
                { value: 'Lead', label: 'Lead' },
                { value: 'Manager', label: 'Manager' },
                { value: 'Director', label: 'Director' }
            ]
        },
        {
            field: 'contractType',
            apiField: 'contract_type',
            header: 'Loại HĐ',
            type: 'select',
            options: [
                { value: 'Probation', label: 'Thử việc' },
                { value: 'Labor Contract', label: 'HĐ Lao động' },
                { value: 'Indefinite', label: 'Không thời hạn' },
                { value: 'Part-time', label: 'Bán thời gian' }
            ]
        },
        { field: 'contractEndDate', apiField: 'contract_end_date', header: 'HĐ kết thúc', type: 'date' },
        { field: 'bankAccount', apiField: 'bank_account', header: 'STK ngân hàng' },
        { field: 'bankName', apiField: 'bank_name', header: 'Tên ngân hàng' },
        { field: 'taxCode', apiField: 'tax_code', header: 'Mã số thuế' },
        { field: 'address', header: 'Địa chỉ', type: 'textarea' },
        { field: 'skills', header: 'Kỹ năng', type: 'textarea' },
        { field: 'certificates', header: 'Chứng chỉ', type: 'textarea' },
        { field: 'notes', header: 'Ghi chú', type: 'textarea' }
    ];

    return (
        <CrudTable
            tableName="employees"
            title="Quản lý Nhân viên"
            columns={columns}
            apiFunctions={{
                fetch: EmployeeAPI.getPaginatedEmployees,
                create: EmployeeAPI.createEmployee,
                update: EmployeeAPI.updateEmployee,
                remove: EmployeeAPI.deleteEmployee
            }}
        />
    );
};

export default EmployeesPage;