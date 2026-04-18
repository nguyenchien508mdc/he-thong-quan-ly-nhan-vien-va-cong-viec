// pages/admin/DepartmentsPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { DepartmentAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const DepartmentsPage: React.FC = () => {
    const {
        canManageEmployees,
        isAdmin,
        canManageSettings
    } = usePermissions();

    // 🔒 chặn toàn trang nếu không đủ quyền
    if (!isAdmin && !canManageEmployees) {
        return (
            <div className="p-6 text-red-500">
                Bạn không có quyền truy cập trang này
            </div>
        );
    }
    const columns: ColumnConfig[] = [
        { field: 'code', header: 'Mã phòng ban', required: true, width: '120px' },
        { field: 'name', header: 'Tên phòng ban', required: true, width: '200px' },
        { field: 'description', header: 'Mô tả', type: 'textarea' },
        {
            field: 'managerId',
            apiField: 'manager_id',
            dataType: 'number',
            header: 'Mã quản lý',
            type: 'select',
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
            field: 'parent_department_id',
            header: 'Phòng ban cha',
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
        { field: 'budget', header: 'Ngân sách', type: 'number', width: '150px' },
        { field: 'location', header: 'Địa điểm', width: '150px' },
        { field: 'phone', header: 'Điện thoại', type: 'tel', width: '120px' },
        { field: 'email', header: 'Email', type: 'email', width: '200px' },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'active', label: 'Hoạt động' },
                { value: 'inactive', label: 'Ngừng hoạt động' }
            ],
            width: '120px'
        }
    ];

    return (
        <CrudTable
            tableName="departments"
            title="Quản lý Phòng Ban"
            columns={columns}
            apiFunctions={{
                fetch: DepartmentAPI.getPaginatedDepartments,
                create: DepartmentAPI.createDepartment,
                update: DepartmentAPI.updateDepartment,
                remove: DepartmentAPI.deleteDepartment,
            }}
        />
    );
};

export default DepartmentsPage;