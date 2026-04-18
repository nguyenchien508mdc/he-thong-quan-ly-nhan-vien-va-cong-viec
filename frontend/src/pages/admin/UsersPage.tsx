// pages/admin/UsersPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { UserAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const UsersPage: React.FC = () => {

    const { isAdmin, hasPermission } = usePermissions();

    // CHỈ admin / super_admin mới được quản lý user
    const canManageUsers = isAdmin || hasPermission('manage_users');

    if (!canManageUsers) {
        return (
            <div className="p-4 text-red-600 font-medium">
                ❌ Bạn không có quyền truy cập trang quản lý người dùng
            </div>
        );
    }

    const columns: ColumnConfig[] = [
        { field: 'username', header: 'Tên đăng nhập', required: true, width: '150px' },
        { field: 'email', header: 'Email', type: 'email', required: true, width: '250px' },
        { field: 'fullName', apiField: 'full_name', header: 'Họ tên', width: '200px' },
        {
            field: 'role',
            header: 'Vai trò',
            type: 'select',
            required: true,
            options: [
                { value: 'super_admin', label: 'Super Admin' },
                { value: 'admin', label: 'Admin' },
                { value: 'hr_manager', label: 'HR Manager' },
                { value: 'project_manager', label: 'Project Manager' },
                { value: 'team_lead', label: 'Team Lead' },
                { value: 'employee', label: 'Nhân viên' },
                { value: 'viewer', label: 'Người xem' }
            ],
            width: '150px'
        },
        {
            field: 'employeeId',
            apiField: 'employee_id',
            header: 'Nhân viên',
            type: 'select',
            dataType: 'number',
            required: false,
            options: async () => {
                const res: any = await EmployeeAPI.getAllEmployees();

                const employees = Array.isArray(res)
                    ? res
                    : res.data;

                return employees.map((emp: any) => ({
                    value: String(emp.id),
                    label: emp.full_name || emp.name
                }));
            },
            width: '200px'
        },
        {
            field: 'permissions',
            header: 'Quyền bổ sung',
            type: 'multi-select',
            options: [
                { value: 'manage_users', label: 'Quản lý user' },
                { value: 'manage_employees', label: 'Quản lý nhân viên' },
                { value: 'view_employees', label: 'Xem nhân viên' },
                { value: 'manage_projects', label: 'Quản lý dự án' },
                { value: 'manage_tasks', label: 'Quản lý công việc' },
                { value: 'view_reports', label: 'Xem báo cáo' },
                { value: 'export_data', label: 'Xuất dữ liệu' },
                { value: 'manage_settings', label: 'Cài đặt hệ thống' }
            ],
            width: '200px',
            required: false,
        },
        {
            field: 'isActive',
            apiField: 'is_active',
            header: 'Hoạt động',
            type: 'select',
            dataType: 'boolean',
            options: [
                { value: "1", label: 'Hoạt động' },
                { value: "0", label: 'Khóa' }
            ],
            width: '100px'
        },
        {
            field: 'passwordHash',
            apiField: 'password_hash',
            header: 'Mật khẩu',
            type: 'password',
            required: true,
            hiddenInTable: true,
            width: '200px'
        },
        { field: 'lastLogin', apiField: 'last_login', header: 'Đăng nhập cuối', type: 'datetime' },
        { field: 'lastLoginIp', apiField: 'last_login_ip', header: 'IP cuối', width: '120px' }
    ];

    return (
        <CrudTable
            tableName="users"
            title="Quản lý Tài Khoản"
            columns={columns}
            apiFunctions={{
                fetch: UserAPI.getPaginatedUsers,
                create: UserAPI.createUser,
                update: UserAPI.updateUser,
                remove: UserAPI.deleteUser,
            }}
        />
    );
};

export default UsersPage;