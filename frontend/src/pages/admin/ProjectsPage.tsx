// pages/admin/ProjectsPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { ProjectAPI, DepartmentAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions'

const ProjectsPage: React.FC = () => {
    const { canManageProjects } = usePermissions();

    const columns: ColumnConfig[] = [
        { field: 'projectCode', apiField: 'project_code', header: 'Mã dự án', required: true, width: '120px' },
        { field: 'name', header: 'Tên dự án', required: true, width: '250px' },
        { field: 'description', header: 'Mô tả', type: 'textarea' },
        {
            field: 'departmentId',
            apiField: 'department_id',
            header: 'Phòng ban',
            type: 'select',
            width: '100px',
            dataType: 'number',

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
            field: 'managerId',
            apiField: 'manager_id',
            dataType: 'number',
            header: 'Quản lý dự án',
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
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'planning', label: 'Lên kế hoạch' },
                { value: 'active', label: 'Đang thực hiện' },
                { value: 'on_hold', label: 'Tạm dừng' },
                { value: 'completed', label: 'Hoàn thành' },
                { value: 'cancelled', label: 'Đã hủy' },
                { value: 'archived', label: 'Lưu trữ' }
            ],
            width: '120px'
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
        { field: 'startDate', apiField: 'start_date', header: 'Ngày bắt đầu', type: 'date', width: '120px' },
        { field: 'endDate', apiField: 'end_date', header: 'Ngày kết thúc', type: 'date', width: '120px' },
        { field: 'actualEndDate', apiField: 'actual_end_date', header: 'Kết thúc thực tế', type: 'date' },
        { field: 'budget', header: 'Ngân sách', type: 'number', width: '150px' },
        { field: 'actualCost', apiField: 'actual_cost', header: 'Chi phí thực tế', type: 'number', width: '150px' },
        { field: 'progressPercent', apiField: 'progress_percent', header: 'Tiến độ %', type: 'number', width: '100px' },
        { field: 'customerId', apiField: 'customer_id', header: 'Khách hàng', type: 'number' },
        { field: 'contractValue', apiField: 'contract_value', header: 'Giá trị hợp đồng', type: 'number', width: '150px' },
        { field: 'tags', header: 'Tags', type: 'textarea' },
        { field: 'createdAt', apiField: 'created_at', header: 'Ngày tạo', type: 'datetime', hiddenInForm: true },
        { field: 'updatedAt', apiField: 'updated_at', header: 'Cập nhật', type: 'datetime', hiddenInForm: true },
    ];

    if (!canManageProjects) {
        return <div>Bạn không có quyền truy cập trang này</div>;
    }
    return (
        <CrudTable
            tableName="projects"
            title="Quản lý Dự Án"
            columns={columns}
            apiFunctions={{
                fetch: ProjectAPI.getPaginatedProjects,
                create: ProjectAPI.createProject,
                update: ProjectAPI.updateProject,
                remove: ProjectAPI.deleteProject,
            }}
        />
    );
};

export default ProjectsPage;