// pages/admin/AssetsPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { AssetAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';
import apiClient from '@/utils/apiClient';

const AssetsPage: React.FC = () => {
    const { canManageEmployees, isAdmin } = usePermissions();
    const columns: ColumnConfig[] = [
        { field: 'assetCode', apiField: 'asset_code', header: 'Mã tài sản', required: true, width: '120px' },
        { field: 'name', header: 'Tên tài sản', required: true, width: '250px' },
        { field: 'type', header: 'Loại', width: '150px' },
        { field: 'serialNumber', apiField: 'serial_number', header: 'Số serial', width: '150px' },
        { field: 'purchaseDate', apiField: 'purchase_date', header: 'Ngày mua', type: 'date' },
        { field: 'purchasePrice', apiField: 'purchase_price', header: 'Giá mua', type: 'number', width: '150px' },
        { field: 'currentValue', apiField: 'current_value', header: 'Giá trị hiện tại', type: 'number', width: '150px' },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'available', label: 'Có sẵn' },
                { value: 'assigned', label: 'Đã cấp phát' },
                { value: 'maintenance', label: 'Bảo trì' },
                { value: 'damaged', label: 'Hư hỏng' },
                { value: 'disposed', label: 'Thanh lý' }
            ],
            width: '120px'
        },
        {
            field: 'assignedTo',
            apiField: 'assigned_to',
            dataType: 'number',
            header: 'Cấp cho',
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
        { field: 'assignedDate', apiField: 'assigned_date', header: 'Ngày cấp', type: 'date' },
        { field: 'location', header: 'Vị trí', width: '200px' },
        { field: 'notes', header: 'Ghi chú', type: 'textarea' }
    ];
    if (!canManageEmployees && !isAdmin) {
        return <div>Bạn không có quyền truy cập trang này</div>;
    }
    return (
        <CrudTable
            tableName="assets"
            title="Quản lý Tài Sản"
            columns={columns}
            apiFunctions={{
                fetch: AssetAPI.getPaginatedAssets,
                create: AssetAPI.createAsset,
                update: AssetAPI.updateAsset,
                remove: AssetAPI.deleteAsset,
            }}
        />
    );
};

export default AssetsPage;