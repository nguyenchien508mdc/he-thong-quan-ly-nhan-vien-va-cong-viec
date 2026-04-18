// frontend/src/pages/reports/Index.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import {
    FileText,
    Download,
    Calendar,
    Users,
    Building2,
    FolderKanban,
    Clock,
    Briefcase,
    Star,
    TrendingUp,
    BarChart3,
    Filter,
    ChevronDown,
    X
} from 'lucide-react';

// APIs - import từ file API của bạn
import {
    getExecutiveSummary,
    getAllEmployeesReport,
    getAllDepartmentsReport,
    getAllProjectsReport,
    getAttendanceSummaryReport,
    getLeaveSummaryReport,
    getPerformanceSummaryReport,
    getProductivityReport,
    getFinancialReport,
    generateCompanyReport,
    exportEmployeeReportToCsv,
    exportDepartmentReportToCsv,
    exportProjectReportToCsv,
    exportCompanyReportToCsv,
    getEmployeeReport,
    getDepartmentReport,
    getProjectReport,
    type ExecutiveSummary,
    type EmployeeReport,
    type DepartmentReport,
    type ProjectReport,
    type DateRange
} from '@/api/report.api';

import { EmployeeAPI, DepartmentAPI, ProjectAPI } from '@/api';

// Types
import type { Department, Project } from '@/types';

// ============================
// TYPES
// ============================
type ReportType = 'executive' | 'employee' | 'department' | 'project' | 'attendance' | 'leave' | 'performance' | 'productivity' | 'financial' | 'company';

interface ReportFilters {
    type: ReportType;
    startDate: string;
    endDate: string;
    departmentId: string;
    projectId: string;
    employeeId: string;
    year: string;
}

// ============================
// CONFIGURATION
// ============================
const REPORT_TYPES: { value: ReportType; label: string; icon: JSX.Element }[] = [
    { value: 'executive', label: 'Tổng quan điều hành', icon: <TrendingUp size={16} /> },
    { value: 'employee', label: 'Báo cáo nhân viên', icon: <Users size={16} /> },
    { value: 'department', label: 'Báo cáo phòng ban', icon: <Building2 size={16} /> },
    { value: 'project', label: 'Báo cáo dự án', icon: <FolderKanban size={16} /> },
    { value: 'attendance', label: 'Báo cáo chấm công', icon: <Clock size={16} /> },
    { value: 'leave', label: 'Báo cáo nghỉ phép', icon: <Briefcase size={16} /> },
    { value: 'performance', label: 'Báo cáo hiệu suất', icon: <Star size={16} /> },
    { value: 'productivity', label: 'Báo cáo năng suất', icon: <BarChart3 size={16} /> },
    { value: 'financial', label: 'Báo cáo tài chính', icon: <FileText size={16} /> },
    { value: 'company', label: 'Báo cáo công ty', icon: <Building2 size={16} /> }
];

const getDefaultDateRange = (): DateRange => {
    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - 1);
    return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
    };
};

const getCurrentYear = () => new Date().getFullYear().toString();

// ============================
// HELPER FUNCTIONS
// ============================
const formatCurrency = (value: number) => {
    if (!value && value !== 0) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
};

const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
        'active': 'Đang thực hiện',
        'completed': 'Hoàn thành',
        'on_hold': 'Tạm dừng',
        'cancelled': 'Đã hủy',
        'planning': 'Lên kế hoạch',
        'in_progress': 'Đang tiến hành'
    };
    return statusMap[status] || status;
};

const getTaskStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
        'todo': 'Chưa làm',
        'in_progress': 'Đang làm',
        'review': 'Đang review',
        'completed': 'Hoàn thành',
        'pending': 'Chờ xử lý'
    };
    return statusMap[status] || status;
};

const getPriorityText = (priority: string) => {
    const priorityMap: Record<string, string> = {
        'high': 'Cao',
        'medium': 'Trung bình',
        'low': 'Thấp',
        'urgent': 'Khẩn cấp'
    };
    return priorityMap[priority] || priority;
};

// Helper components
const CheckCircle = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5" /></svg>;
const TrendingDown = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6" /><polyline points="17 18 23 18 23 12" /></svg>;

// ============================
// REPORT COMPONENTS
// ============================

// Executive Summary Report Component
const ExecutiveSummaryComponent = ({ data, onExport }: { data: ExecutiveSummary; onExport: () => void }) => {
    if (!data) return <div className="empty-state">Không có dữ liệu</div>;

    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo tổng quan điều hành</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>

            <div className="period-info">
                <span>Kỳ báo cáo: {data?.period?.startDate} - {data?.period?.endDate}</span>
            </div>

            {/* Overview Section */}
            <div className="section-title">Tổng quan nhân sự & dự án</div>
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple"><Users size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.overview?.total_employees || 0}</span>
                        <span className="stat-label">Tổng nhân viên</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><Users size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.overview?.active_employees || 0}</span>
                        <span className="stat-label">Đang làm việc</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue"><FolderKanban size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.overview?.total_projects || 0}</span>
                        <span className="stat-label">Tổng dự án</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><FolderKanban size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.overview?.active_projects || 0}</span>
                        <span className="stat-label">Dự án đang triển khai</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon cyan"><FileText size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.overview?.total_tasks || 0}</span>
                        <span className="stat-label">Tổng công việc</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon teal"><TrendingUp size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.overview?.task_completion_rate || 0}%</span>
                        <span className="stat-label">Tỷ lệ hoàn thành công việc</span>
                    </div>
                </div>
            </div>

            {/* Attendance Section */}
            <div className="section-title">Chấm công</div>
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon green"><Clock size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.attendance?.avg_attendance_rate || 0}%</span>
                        <span className="stat-label">Tỷ lệ chấm công TB</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Clock size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.attendance?.total_overtime_hours || 0}h</span>
                        <span className="stat-label">Tổng giờ tăng ca</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red"><Clock size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.attendance?.total_late_days || 0}</span>
                        <span className="stat-label">Tổng ngày đi muộn</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon purple"><Clock size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.attendance?.total_absent_days || 0}</span>
                        <span className="stat-label">Tổng ngày vắng</span>
                    </div>
                </div>
            </div>

            {/* Leave Section */}
            <div className="section-title">Nghỉ phép</div>
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon blue"><FileText size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.leave?.total_leave_requests || 0}</span>
                        <span className="stat-label">Tổng đơn nghỉ</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><CheckCircle size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.leave?.approved_leaves || 0}</span>
                        <span className="stat-label">Đã duyệt</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Calendar size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.leave?.total_leave_days || 0}</span>
                        <span className="stat-label">Tổng ngày nghỉ</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon purple"><Users size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.leave?.avg_leave_days_per_employee || 0}</span>
                        <span className="stat-label">Ngày nghỉ TB/NV</span>
                    </div>
                </div>
            </div>

            {/* Performance Section */}
            <div className="section-title">Hiệu suất</div>
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple"><Star size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.performance?.avg_performance_score || 0}</span>
                        <span className="stat-label">Điểm hiệu suất TB</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><TrendingUp size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.performance?.top_performers_count || 0}</span>
                        <span className="stat-label">Nhân viên xuất sắc</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red"><TrendingDown size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.performance?.underperformers_count || 0}</span>
                        <span className="stat-label">Nhân viên yếu kém</span>
                    </div>
                </div>
            </div>

            {/* Financial Section */}
            <div className="section-title">Tài chính</div>
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon blue"><FileText size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{formatCurrency(data?.financial?.total_salary_cost)}</span>
                        <span className="stat-label">Tổng chi phí lương</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon purple"><FolderKanban size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{formatCurrency(data?.financial?.total_project_budget)}</span>
                        <span className="stat-label">Tổng ngân sách dự án</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><FileText size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{formatCurrency(data?.financial?.total_actual_cost)}</span>
                        <span className="stat-label">Chi phí thực tế</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon teal"><TrendingUp size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data?.financial?.budget_usage_percent || 0}%</span>
                        <span className="stat-label">Tỷ lệ sử dụng ngân sách</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Employee Report Component
const EmployeeReportComponent = ({ data, onExport }: { data: EmployeeReport[]; onExport: () => void }) => {
    if (!data || data.length === 0) return <div className="empty-state">Không có dữ liệu</div>;

    const stats = {
        total: data.length,
        active: data.filter(e => e?.status === 'active' || e?.status === 'working').length,
        avgPerformance: (data.reduce((sum, e) => sum + (e?.performance?.avg_score || 0), 0) / data.length).toFixed(1),
        avgAttendance: (data.reduce((sum, e) => sum + (e?.attendance?.attendance_rate || 0), 0) / data.length).toFixed(1)
    };

    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo nhân viên</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple"><Users size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng nhân viên</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><Users size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.active}</span>
                        <span className="stat-label">Đang làm việc</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue"><Star size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.avgPerformance}</span>
                        <span className="stat-label">Điểm hiệu suất TB</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Clock size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.avgAttendance}%</span>
                        <span className="stat-label">Tỷ lệ chấm công TB</span>
                    </div>
                </div>
            </div>

            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Mã NV</th>
                            <th>Họ tên</th>
                            <th>Phòng ban</th>
                            <th>Chức vụ</th>
                            <th>Hiệu suất</th>
                            <th>Hoàn thành CV</th>
                            <th>Chấm công</th>
                            <th>Nghỉ phép</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(emp => (
                            <tr key={emp.employee_id}>
                                <td>{emp.employee_code}</td>
                                <td className="employee-name">{emp.employee_name}</td>
                                <td>{emp.department}</td>
                                <td>{emp.position}</td>
                                <td className={emp.performance?.avg_score >= 8 ? 'score-high' : emp.performance?.avg_score >= 6 ? 'score-medium' : 'score-low'}>
                                    {emp.performance?.avg_score || 0}
                                </td>
                                <td>{emp.tasks?.completion_rate || 0}%</td>
                                <td>{emp.attendance?.attendance_rate || 0}%</td>
                                <td>{emp.leave?.total_days || 0} ngày</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// Department Report Component
const DepartmentReportComponent = ({ data, onExport }: { data: DepartmentReport[]; onExport: () => void }) => {
    if (!data || data.length === 0) return <div className="empty-state">Không có dữ liệu</div>;

    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo phòng ban</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>

            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Phòng ban</th>
                            <th>Trưởng phòng</th>
                            <th>Số nhân viên</th>
                            <th>Số dự án</th>
                            <th>Hoàn thành CV</th>
                            <th>Chấm công</th>
                            <th>Hiệu suất</th>
                            <th>Sử dụng ngân sách</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(dept => (
                            <tr key={dept.department_id}>
                                <td className="dept-name">{dept.department_name}</td>
                                <td>{dept.manager_name || '—'}</td>
                                <td>{dept.employee_count}</td>
                                <td>{dept.active_projects}/{dept.project_count}</td>
                                <td>{dept.task_stats?.completion_rate || 0}%</td>
                                <td>{dept.attendance?.avg_attendance_rate || 0}%</td>
                                <td className={dept.performance?.avg_score >= 8 ? 'score-high' : dept.performance?.avg_score >= 6 ? 'score-medium' : 'score-low'}>
                                    {dept.performance?.avg_score || 0}
                                </td>
                                <td>{dept.budget?.usage_percent || 0}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// Project Report Component
const ProjectReportComponent = ({ data, onExport }: { data: ProjectReport[]; onExport: () => void }) => {
    if (!data || data.length === 0) return <div className="empty-state">Không có dữ liệu</div>;

    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo dự án</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>

            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Mã dự án</th>
                            <th>Tên dự án</th>
                            <th>Phòng ban</th>
                            <th>Trạng thái</th>
                            <th>Tiến độ</th>
                            <th>Hoàn thành CV</th>
                            <th>Sử dụng ngân sách</th>
                            <th>Quá hạn</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(proj => (
                            <tr key={proj.project_id}>
                                <td>{proj.project_code}</td>
                                <td className="project-name">{proj.project_name}</td>
                                <td>{proj.department}</td>
                                <td>
                                    <span className={`status-badge status-${proj.status}`}>
                                        {getStatusText(proj.status)}
                                    </span>
                                </td>
                                <td>
                                    <div className="progress-cell">
                                        <div className="mini-progress">
                                            <div className="mini-progress-fill" style={{ width: `${proj.progress?.current || 0}%` }} />
                                        </div>
                                        <span>{proj.progress?.current || 0}%</span>
                                    </div>
                                </td>
                                <td>{proj.tasks?.completion_rate || 0}%</td>
                                <td className={proj.budget?.usage_percent > 100 ? 'text-danger' : ''}>
                                    {proj.budget?.usage_percent || 0}%
                                </td>
                                <td>{proj.timeline?.is_overdue ? 'Có' : 'Không'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// Attendance Report Component
const AttendanceReportComponent = ({ data, onExport }: { data: any; onExport: () => void }) => {
    if (!data) return <div className="empty-state">Không có dữ liệu</div>;

    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo chấm công</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon green"><TrendingUp size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data.avg_attendance_rate || data.average_rate || 0}%</span>
                        <span className="stat-label">Tỷ lệ chấm công TB</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange"><Clock size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data.total_overtime || 0}h</span>
                        <span className="stat-label">Tổng tăng ca</span>
                    </div>
                </div>
            </div>
            {data.details && data.details.length > 0 && (
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Nhân viên</th>
                                <th>Ngày công</th>
                                <th>Đi muộn</th>
                                <th>Tăng ca</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.details.map((item: any, idx: number) => (
                                <tr key={idx}>
                                    <td>{item.employee_name}</td>
                                    <td>{item.working_days}</td>
                                    <td>{item.late_days}</td>
                                    <td>{item.overtime_hours}h</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

// Leave Report Component
const LeaveReportComponent = ({ data, onExport }: { data: any; onExport: () => void }) => {
    if (!data) return <div className="empty-state">Không có dữ liệu</div>;

    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo nghỉ phép</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple"><FileText size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data.total_requests || 0}</span>
                        <span className="stat-label">Tổng đơn nghỉ</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><CheckCircle size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data.approved_requests || 0}</span>
                        <span className="stat-label">Đã duyệt</span>
                    </div>
                </div>
            </div>
            {data.details && data.details.length > 0 && (
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Nhân viên</th>
                                <th>Loại nghỉ</th>
                                <th>Số ngày</th>
                                <th>Trạng thái</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.details.map((item: any, idx: number) => (
                                <tr key={idx}>
                                    <td>{item.employee_name}</td>
                                    <td>{item.leave_type}</td>
                                    <td>{item.days}</td>
                                    <td>{item.status}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

// Performance Report Component
const PerformanceReportComponent = ({ data, onExport }: { data: any; onExport: () => void }) => {
    if (!data) return <div className="empty-state">Không có dữ liệu</div>;

    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo hiệu suất</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple"><Star size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data.avg_score || 0}</span>
                        <span className="stat-label">Điểm trung bình</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green"><TrendingUp size={20} /></div>
                    <div className="stat-info">
                        <span className="stat-value">{data.total_reviews || 0}</span>
                        <span className="stat-label">Tổng đánh giá</span>
                    </div>
                </div>
            </div>
            {data.employees && data.employees.length > 0 && (
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Nhân viên</th>
                                <th>Điểm số</th>
                                <th>Xếp loại</th>
                                <th>Ngày đánh giá</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.employees.map((item: any, idx: number) => (
                                <tr key={idx}>
                                    <td>{item.employee_name}</td>
                                    <td className={item.score >= 8 ? 'score-high' : item.score >= 6 ? 'score-medium' : 'score-low'}>
                                        {item.score}
                                    </td>
                                    <td>{item.rating}</td>
                                    <td>{item.review_date}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

// Productivity Report Component
const ProductivityReportComponent = ({ data, onExport }: { data: any; onExport: () => void }) => {
    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo năng suất</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>
            {data ? (
                <div className="info-text">Dữ liệu báo cáo năng suất đã sẵn sàng</div>
            ) : (
                <div className="info-text">Chưa có dữ liệu báo cáo năng suất</div>
            )}
        </div>
    );
};

// Financial Report Component
const FinancialReportComponent = ({ data, onExport }: { data: any; onExport: () => void }) => {
    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo tài chính</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>
            {data ? (
                <div className="info-text">Dữ liệu báo cáo tài chính đã sẵn sàng</div>
            ) : (
                <div className="info-text">Chưa có dữ liệu báo cáo tài chính</div>
            )}
        </div>
    );
};

// Company Report Component
const CompanyReportComponent = ({ data, onExport }: { data: any; onExport: () => void }) => {
    return (
        <div className="report-content">
            <div className="report-header">
                <h3>Báo cáo công ty</h3>
                <button className="export-btn" onClick={onExport}>
                    <Download size={14} />
                    Xuất CSV
                </button>
            </div>
            {data ? (
                <div className="info-text">Dữ liệu báo cáo công ty đã sẵn sàng</div>
            ) : (
                <div className="info-text">Chưa có dữ liệu báo cáo công ty</div>
            )}
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function ReportIndex() {
    const [filters, setFilters] = useState<ReportFilters>({
        type: 'executive',
        startDate: getDefaultDateRange().startDate,
        endDate: getDefaultDateRange().endDate,
        departmentId: 'all',
        projectId: 'all',
        employeeId: 'all',
        year: getCurrentYear()
    });

    const [reportData, setReportData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);
    const [showAdvanced, setShowAdvanced] = useState(false);

    // Fetch filter options
    useEffect(() => {
        const fetchOptions = async () => {
            try {
                const [deptsRes, projsRes, empsRes]: any[] = await Promise.all([
                    DepartmentAPI.getAllDepartments(),
                    ProjectAPI.getAllProjects(),
                    EmployeeAPI.getAllEmployees().catch(() => ({ data: [] }))
                ]);
                setDepartments(deptsRes.data || []);
                setProjects(projsRes.data || []);
                setEmployees(empsRes.data || []);
            } catch (error) {
                console.error('Failed to fetch filter options:', error);
            }
        };
        fetchOptions();
    }, []);

    const generateReport = useCallback(async () => {
        setLoading(true);
        try {
            let data: any;
            const dateRange: DateRange = { startDate: filters.startDate, endDate: filters.endDate };

            switch (filters.type) {
                case 'executive':
                    data = await getExecutiveSummary(dateRange);
                    break;
                case 'employee':
                    if (filters.employeeId !== 'all') {
                        const singleData = await getEmployeeReport(filters.employeeId, dateRange);
                        data = [singleData];
                    } else {
                        data = await getAllEmployeesReport(dateRange);
                    }
                    break;
                case 'department':
                    if (filters.departmentId !== 'all') {
                        const singleData = await getDepartmentReport(filters.departmentId);
                        data = [singleData];
                    } else {
                        data = await getAllDepartmentsReport();
                    }
                    break;
                case 'project':
                    if (filters.projectId !== 'all') {
                        const singleData = await getProjectReport(filters.projectId);
                        data = [singleData];
                    } else {
                        data = await getAllProjectsReport();
                    }
                    break;
                case 'attendance':
                    if (filters.departmentId !== 'all') {
                        data = await import('@/api/report.api').then(m => m.getDepartmentAttendanceReport(filters.departmentId, filters.year));
                    } else {
                        data = await getAttendanceSummaryReport(dateRange);
                    }
                    break;
                case 'leave':
                    data = await getLeaveSummaryReport(filters.year);
                    break;
                case 'performance':
                    if (filters.departmentId !== 'all') {
                        data = await import('@/api/report.api').then(m => m.getDepartmentPerformanceReport(filters.departmentId, filters.year));
                    } else {
                        data = await getPerformanceSummaryReport(filters.year);
                    }
                    break;
                case 'productivity':
                    data = await getProductivityReport(dateRange);
                    break;
                case 'financial':
                    data = await getFinancialReport(filters.year);
                    break;
                case 'company':
                    data = await generateCompanyReport(dateRange);
                    break;
                default:
                    data = null;
            }

            setReportData(data);
        } catch (error) {
            console.error('Failed to generate report:', error);
            setReportData(null);
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        generateReport();
    }, [generateReport]);

    const handleExportCSV = async () => {
        try {
            let blob: Blob;
            const dateRange: DateRange = { startDate: filters.startDate, endDate: filters.endDate };

            switch (filters.type) {
                case 'employee':
                    if (filters.employeeId !== 'all') {
                        blob = await exportEmployeeReportToCsv(filters.employeeId, dateRange);
                    } else {
                        blob = await exportCompanyReportToCsv(dateRange);
                    }
                    break;
                case 'department':
                    if (filters.departmentId !== 'all') {
                        blob = await exportDepartmentReportToCsv(filters.departmentId);
                    } else {
                        blob = await exportCompanyReportToCsv(dateRange);
                    }
                    break;
                case 'project':
                    if (filters.projectId !== 'all') {
                        blob = await exportProjectReportToCsv(filters.projectId);
                    } else {
                        blob = await exportCompanyReportToCsv(dateRange);
                    }
                    break;
                case 'company':
                    blob = await exportCompanyReportToCsv(dateRange);
                    break;
                default:
                    alert('Tính năng xuất CSV cho loại báo cáo này đang được phát triển');
                    return;
            }

            // Download file
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `report_${filters.type}_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Export failed:', error);
            alert('Xuất file thất bại');
        }
    };

    const renderReportComponent = () => {
        if (!reportData) return null;

        switch (filters.type) {
            case 'executive':
                return <ExecutiveSummaryComponent data={reportData.data} onExport={handleExportCSV} />;
            case 'employee':
                return <EmployeeReportComponent data={Array.isArray(reportData.data) ? reportData.data : [reportData.data]} onExport={handleExportCSV} />;
            case 'department':
                return <DepartmentReportComponent data={Array.isArray(reportData.data) ? reportData.data : [reportData.data]} onExport={handleExportCSV} />;
            case 'project':
                return <ProjectReportComponent data={Array.isArray(reportData.data) ? reportData.data : [reportData.data]} onExport={handleExportCSV} />;
            case 'attendance':
                return <AttendanceReportComponent data={reportData.data} onExport={handleExportCSV} />;
            case 'leave':
                return <LeaveReportComponent data={reportData.data} onExport={handleExportCSV} />;
            case 'performance':
                return <PerformanceReportComponent data={reportData.data} onExport={handleExportCSV} />;
            case 'productivity':
                return <ProductivityReportComponent data={reportData.data} onExport={handleExportCSV} />;
            case 'financial':
                return <FinancialReportComponent data={reportData} onExport={handleExportCSV} />;
            case 'company':
                return <CompanyReportComponent data={reportData} onExport={handleExportCSV} />;
            default:
                return null;
        }
    };

    const currentReportType = REPORT_TYPES.find(t => t.value === filters.type);

    return (
        <div className="reports-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Báo cáo & Thống kê</h1>
                    <p>Tổng hợp dữ liệu và phân tích hiệu suất</p>
                </div>
            </div>

            {/* Filter Section */}
            <div className="filter-section">
                <div className="filter-row">
                    <div className="filter-group">
                        <label>Loại báo cáo</label>
                        <div className="report-type-selector">
                            {REPORT_TYPES.map(type => (
                                <button
                                    key={type.value}
                                    className={`type-btn ${filters.type === type.value ? 'active' : ''}`}
                                    onClick={() => setFilters({ ...filters, type: type.value })}
                                >
                                    {type.icon}
                                    {type.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="filter-row">
                    {(filters.type === 'executive' || filters.type === 'employee' || filters.type === 'attendance' || filters.type === 'productivity' || filters.type === 'company') && (
                        <>
                            <div className="filter-group">
                                <label>Từ ngày</label>
                                <div className="date-input">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={filters.startDate}
                                        onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="filter-group">
                                <label>Đến ngày</label>
                                <div className="date-input">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={filters.endDate}
                                        onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {(filters.type === 'leave' || filters.type === 'performance' || filters.type === 'financial') && (
                        <div className="filter-group">
                            <label>Năm</label>
                            <div className="date-input">
                                <Calendar size={16} />
                                <input
                                    type="number"
                                    value={filters.year}
                                    onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                                    min={2020}
                                    max={2030}
                                />
                            </div>
                        </div>
                    )}

                    <button className="advanced-toggle" onClick={() => setShowAdvanced(!showAdvanced)}>
                        <Filter size={14} />
                        Bộ lọc nâng cao
                        <ChevronDown size={14} className={showAdvanced ? 'rotated' : ''} />
                    </button>
                </div>

                {showAdvanced && (
                    <div className="advanced-filters">
                        {filters.type === 'employee' && (
                            <div className="filter-group">
                                <label>Nhân viên</label>
                                <select
                                    value={filters.employeeId}
                                    onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })}
                                >
                                    <option value="all">Tất cả nhân viên</option>
                                    {employees.map(emp => (
                                        <option key={emp.id} value={emp.id}>{emp.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                        {(filters.type === 'department' || filters.type === 'attendance' || filters.type === 'performance') && (
                            <div className="filter-group">
                                <label>Phòng ban</label>
                                <select
                                    value={filters.departmentId}
                                    onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
                                >
                                    <option value="all">Tất cả phòng ban</option>
                                    {departments.map(dept => (
                                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                        {filters.type === 'project' && (
                            <div className="filter-group">
                                <label>Dự án</label>
                                <select
                                    value={filters.projectId}
                                    onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}
                                >
                                    <option value="all">Tất cả dự án</option>
                                    {projects.map(proj => (
                                        <option key={proj.id} value={proj.id}>{proj.name}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>
                )}

                <div className="filter-actions">
                    <button className="generate-btn" onClick={generateReport} disabled={loading}>
                        {loading ? (
                            <>Đang tạo...</>
                        ) : (
                            <>
                                <BarChart3 size={16} />
                                Tạo báo cáo
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Report Content */}
            <div className="report-container">
                {loading ? (
                    <div className="loading-state">
                        <div className="loading-spinner">
                            <div className="spinner-circle" />
                        </div>
                        <p>Đang tạo báo cáo...</p>
                    </div>
                ) : reportData ? (
                    renderReportComponent()
                ) : (
                    <div className="empty-state">
                        <FileText size={64} />
                        <h3>Chưa có dữ liệu</h3>
                        <p>Vui lòng chọn loại báo cáo và nhấn "Tạo báo cáo"</p>
                    </div>
                )}
            </div>

            <style>{`
                .reports-page {
                    padding: 24px 32px;
                    max-width: 1400px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                .page-header {
                    margin-bottom: 28px;
                }

                .page-header h1 {
                    font-size: 24px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 6px;
                }

                .page-header p {
                    color: #64748b;
                    font-size: 13px;
                }

                .filter-section {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    margin-bottom: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .filter-row {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: flex-end;
                    gap: 20px;
                    margin-bottom: 20px;
                }

                .filter-row:last-child {
                    margin-bottom: 0;
                }

                .filter-group {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .filter-group label {
                    font-size: 12px;
                    font-weight: 500;
                    color: #64748b;
                }

                .report-type-selector {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                }

                .type-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .type-btn.active {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-color: transparent;
                    color: white;
                }

                .date-input {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    background: white;
                }

                .date-input input {
                    border: none;
                    outline: none;
                    font-size: 13px;
                }

                .date-input input[type="number"] {
                    width: 80px;
                }

                .advanced-toggle {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .advanced-toggle .rotated {
                    transform: rotate(180deg);
                }

                .advanced-filters {
                    display: flex;
                    gap: 20px;
                    padding-top: 20px;
                    margin-top: 20px;
                    border-top: 1px solid #e2e8f0;
                }

                .advanced-filters select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    min-width: 180px;
                }

                .filter-actions {
                    display: flex;
                    justify-content: flex-end;
                    margin-top: 20px;
                    padding-top: 20px;
                    border-top: 1px solid #e2e8f0;
                }

                .generate-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                }

                .report-container {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .report-content {
                    animation: fadeIn 0.3s ease;
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .report-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 24px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .report-header h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .export-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                }

                .period-info {
                    margin-bottom: 20px;
                    padding: 8px 12px;
                    background: #f1f5f9;
                    border-radius: 8px;
                    font-size: 13px;
                    color: #475569;
                }

                .section-title {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 20px 0 16px;
                    padding-left: 12px;
                    border-left: 3px solid #667eea;
                }

                .section-title:first-of-type {
                    margin-top: 0;
                }

                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .stat-card {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 16px;
                }

                .stat-icon {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.red { background: #fef2f2; color: #ef4444; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.cyan { background: #ecfeff; color: #06b6d4; }
                .stat-icon.teal { background: #f0fdfa; color: #14b8a6; }

                .stat-value {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 11px;
                    color: #64748b;
                }

                .table-wrapper {
                    overflow-x: auto;
                    margin-top: 20px;
                }

                .data-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .data-table th {
                    text-align: left;
                    padding: 12px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .data-table td {
                    padding: 10px 12px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .employee-name, .dept-name, .project-name {
                    font-weight: 500;
                    color: #1e293b;
                }

                .score-high { color: #10b981; font-weight: 600; }
                .score-medium { color: #f59e0b; font-weight: 600; }
                .score-low { color: #ef4444; font-weight: 600; }

                .status-badge {
                    display: inline-block;
                    padding: 4px 8px;
                    border-radius: 6px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .status-active { background: #ecfdf5; color: #10b981; }
                .status-completed { background: #eff6ff; color: #3b82f6; }
                .status-on_hold { background: #fffbeb; color: #f59e0b; }
                .status-cancelled { background: #fef2f2; color: #ef4444; }
                .status-planning { background: #f5f3ff; color: #8b5cf6; }

                .progress-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .mini-progress {
                    width: 60px;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 2px;
                    overflow: hidden;
                }

                .mini-progress-fill {
                    height: 100%;
                    background: #10b981;
                    border-radius: 2px;
                }

                .text-danger {
                    color: #ef4444;
                }

                .info-text {
                    text-align: center;
                    padding: 40px;
                    color: #94a3b8;
                    font-size: 14px;
                }

                .loading-state, .empty-state {
                    text-align: center;
                    padding: 60px 20px;
                }

                .loading-spinner {
                    width: 50px;
                    height: 50px;
                    margin: 0 auto 16px;
                }

                .spinner-circle {
                    width: 100%;
                    height: 100%;
                    border: 3px solid #e2e8f0;
                    border-top-color: #667eea;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                .empty-state svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                @media (max-width: 1024px) {
                    .stats-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .reports-page {
                        padding: 16px;
                    }

                    .report-type-selector {
                        flex-direction: column;
                    }

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .stats-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
}