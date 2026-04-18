// pages/admin/PerformanceReviewsPage.tsx
import React from 'react';
import CrudTable from '@/components/common/CrudTable';
import type { ColumnConfig } from '@/components/common/CrudTable';
import { PerformanceReviewAPI, EmployeeAPI } from '@/api';
import { usePermissions } from '@/hooks/usePermissions';

const PerformanceReviewsPage: React.FC = () => {

    const { isAdmin } = usePermissions();

    if (!isAdmin) {
        return <div>❌ Bạn không có quyền truy cập</div>;
    }

    const columns: ColumnConfig[] = [
        {
            field: 'employeeId',
            apiField: 'employee_id',
            dataType: 'number',
            header: 'Nhân viên',
            type: 'select',
            required: true,
            width: '200px',
            options: async () => {
                const res: any = await EmployeeAPI.getAllEmployees();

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
            field: 'reviewerId',
            apiField: 'reviewer_id',
            dataType: 'number',
            header: 'Người đánh giá',
            type: 'select',
            required: true,
            width: '200px',
            options: async () => {
                const res: any = await EmployeeAPI.getAllEmployees();

                const employees = Array.isArray(res)
                    ? res
                    : res.data;

                return employees.map((emp: any) => ({
                    value: String(emp.id),
                    label: emp.full_name || emp.name
                }));
            }
        },
        { field: 'reviewDate', apiField: 'review_date', header: 'Ngày đánh giá', type: 'date', required: true, width: '120px' },
        { field: 'reviewPeriodStart', apiField: 'review_period_start', header: 'Kỳ bắt đầu', type: 'date' },
        { field: 'reviewPeriodEnd', apiField: 'review_period_end', header: 'Kỳ kết thúc', type: 'date' },
        { field: 'workQuality', apiField: 'work_quality', header: 'Chất lượng', type: 'number', width: '100px' },
        { field: 'productivity', header: 'Năng suất', type: 'number', width: '100px' },
        { field: 'teamwork', header: 'Làm việc nhóm', type: 'number', width: '120px' },
        { field: 'communication', header: 'Giao tiếp', type: 'number', width: '100px' },
        { field: 'punctuality', header: 'Đúng giờ', type: 'number', width: '100px' },
        { field: 'overallScore', apiField: 'overall_score', header: 'Điểm tổng', type: 'number', width: '100px' },
        { field: 'strengths', header: 'Điểm mạnh', type: 'textarea' },
        { field: 'weaknesses', header: 'Điểm yếu', type: 'textarea' },
        { field: 'goals', header: 'Mục tiêu', type: 'textarea' },
        { field: 'recommendations', header: 'Khuyến nghị', type: 'textarea' },
        {
            field: 'status',
            header: 'Trạng thái',
            type: 'select',
            options: [
                { value: 'draft', label: 'Nháp' },
                { value: 'submitted', label: 'Đã gửi' },
                { value: 'approved', label: 'Đã duyệt' },
                { value: 'completed', label: 'Hoàn thành' }
            ],
            width: '120px'
        }
    ];

    return (
        <CrudTable
            tableName="performance_reviews"
            title="Quản lý Đánh Giá Hiệu Suất"
            columns={columns}
            apiFunctions={{
                fetch: PerformanceReviewAPI.getPaginatedReviews,
                create: PerformanceReviewAPI.createReview,
                update: PerformanceReviewAPI.updateReview,
                remove: PerformanceReviewAPI.deleteReview,
            }}
        />
    );
};

export default PerformanceReviewsPage;