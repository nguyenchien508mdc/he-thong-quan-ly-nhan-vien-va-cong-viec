// frontend/src/pages/reports/DepartmentReport.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Download,
    Search,
    Filter,
    X,
    ChevronLeft,
    ChevronRight,
    Building2,
    Users,
    DollarSign,
    Calendar,
    TrendingUp,
    Briefcase,
    Star,
    Clock,
    CheckCircle,
    AlertCircle,
    FileText,
    PieChart as PieChartIcon,
    BarChart3,
    DownloadCloud,
    Printer
} from 'lucide-react';

// APIs
import { ReportAPI, EmployeeAPI, DepartmentAPI, TaskAPI, ProjectAPI, AttendanceAPI, LeaveAPI, PerformanceReviewAPI } from '@/api';

// Components
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';
import LineChart from '@/components/charts/LineChart';
import ProgressChart from '@/components/charts/ProgressChart';

// Types
import type { Department, Employee, Project, Task, Attendance, PerformanceReview } from '@/types';

// ============================
// TYPES
// ============================
interface DepartmentReportData {
    department: Department;
    managerName: string;

    // Employee Statistics
    employeeStats: {
        total: number;
        active: number;
        probation: number;
        onLeave: number;
        resigned: number;
        byGender: Array<{ gender: string; count: number }>;
        byPosition: Array<{ position: string; count: number }>;
        averageAge: number;
        averageTenure: number;
        turnoverRate: number;
    };

    // Project Statistics
    projectStats: {
        total: number;
        active: number;
        completed: number;
        onHold: number;
        avgProgress: number;
        totalBudget: number;
        totalActualCost: number;
        budgetUsage: number;
        byStatus: Array<{ status: string; count: number; progress: number }>;
        topProjects: Array<{ id: number; name: string; progress: number; budget: number }>;
    };

    // Task Statistics
    taskStats: {
        total: number;
        completed: number;
        inProgress: number;
        overdue: number;
        completionRate: number;
        monthlyTrend: Array<{ month: string; completed: number; assigned: number }>;
    };

    // Attendance Statistics
    attendanceStats: {
        totalDays: number;
        avgAttendanceRate: number;
        totalHours: number;
        overtimeHours: number;
        monthlyAttendance: Array<{ month: string; rate: number; hours: number }>;
    };

    // Performance Statistics
    performanceStats: {
        totalReviews: number;
        avgScore: number;
        scoreDistribution: Array<{ rating: string; count: number; percentage: number }>;
        topPerformers: Array<{ id: number; name: string; score: number }>;
        scoreTrend: Array<{ period: string; score: number }>;
    };
}

interface ReportFilters {
    departmentId: string;
    startDate: string;
    endDate: string;
}

// ============================
// CONFIGURATION
// ============================
const PERFORMANCE_RATINGS = [
    { label: 'Xuất sắc', min: 85, max: 100, color: '#10b981', bg: '#ecfdf5' },
    { label: 'Tốt', min: 70, max: 84, color: '#3b82f6', bg: '#eff6ff' },
    { label: 'Trung bình', min: 50, max: 69, color: '#f59e0b', bg: '#fffbeb' },
    { label: 'Cần cải thiện', min: 0, max: 49, color: '#ef4444', bg: '#fef2f2' }
];

const getScoreRating = (score: number): string => {
    if (score >= 85) return 'Xuất sắc';
    if (score >= 70) return 'Tốt';
    if (score >= 50) return 'Trung bình';
    return 'Cần cải thiện';
};

const formatMonth = (date: Date): string => {
    return `${date.getMonth() + 1}/${date.getFullYear()}`;
};

const getDefaultDateRange = () => {
    const end = new Date();
    const start = new Date();
    start.setMonth(start.getMonth() - 6);
    return {
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
    };
};

// ============================
// DEPARTMENT SELECTOR
// ============================
interface DepartmentSelectorProps {
    departments: Department[];
    selectedId: string;
    onSelect: (id: string) => void;
    loading: boolean;
}

const DepartmentSelector = ({ departments, selectedId, onSelect, loading }: DepartmentSelectorProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    const filteredDepartments = departments.filter(dept =>
        dept.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dept.code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedDepartment = departments.find(dept => dept.id === parseInt(selectedId));

    return (
        <div className="department-selector">
            <label>Chọn phòng ban <span className="required">*</span></label>
            <div className="selector-wrapper">
                <div className="selector-input" onClick={() => setShowDropdown(!showDropdown)}>
                    {selectedDepartment ? (
                        <div className="selected-department">
                            <Building2 size={16} />
                            <div className="dept-info">
                                <div className="dept-name">{selectedDepartment.name}</div>
                                <div className="dept-code">{selectedDepartment.code}</div>
                            </div>
                        </div>
                    ) : (
                        <div className="placeholder">Chọn phòng ban...</div>
                    )}
                    <ChevronDown size={16} className="dropdown-icon" />
                </div>

                {showDropdown && (
                    <div className="dropdown-list">
                        <div className="search-box">
                            <Search size={14} />
                            <input
                                type="text"
                                placeholder="Tìm kiếm phòng ban..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="departments-list">
                            {loading ? (
                                <div className="loading-item">Đang tải...</div>
                            ) : filteredDepartments.length === 0 ? (
                                <div className="empty-item">Không tìm thấy phòng ban</div>
                            ) : (
                                filteredDepartments.map(dept => (
                                    <div
                                        key={dept.id}
                                        className={`dept-item ${selectedId === String(dept.id) ? 'selected' : ''}`}
                                        onClick={() => {
                                            onSelect(String(dept.id));
                                            setShowDropdown(false);
                                            setSearchTerm('');
                                        }}
                                    >
                                        <Building2 size={14} />
                                        <div className="dept-info">
                                            <div className="dept-name">{dept.name}</div>
                                            <div className="dept-code">{dept.code}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// ============================
// REPORT COMPONENTS
// ============================
interface DepartmentHeaderProps {
    department: Department;
    managerName: string;
    employeeCount: number;
}

const DepartmentHeader = ({ department, managerName, employeeCount }: DepartmentHeaderProps) => {
    const statusConfig = department.status === 'active'
        ? { label: 'Đang hoạt động', color: '#10b981', bg: '#ecfdf5' }
        : { label: 'Ngừng hoạt động', color: '#dc2626', bg: '#fef2f2' };

    return (
        <div className="dept-header-card">
            <div className="dept-icon-large">
                <Building2 size={48} />
            </div>
            <div className="dept-info">
                <h2>{department.name}</h2>
                <div className="dept-meta">
                    <span className="code">Mã: {department.code}</span>
                    <span className="status" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.label}
                    </span>
                </div>
                <div className="dept-details">
                    <div><Users size={14} /> {employeeCount} nhân viên</div>
                    <div><User size={14} /> Trưởng phòng: {managerName}</div>
                    <div><DollarSign size={14} /> Ngân sách: {department.budget?.toLocaleString('vi-VN') || 0}đ</div>
                    <div><MapPin size={14} /> Địa điểm: {department.location || '—'}</div>
                    {department.phone && <div><Phone size={14} /> {department.phone}</div>}
                    {department.email && <div><Mail size={14} /> {department.email}</div>}
                </div>
            </div>
        </div>
    );
};

interface EmployeeStatsProps {
    data: DepartmentReportData['employeeStats'];
    departmentName: string;
}

const EmployeeStatsComponent = ({ data, departmentName }: EmployeeStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <Users size={18} />
                Thống kê nhân sự
            </h3>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{data.total}</div>
                    <div className="stat-label">Tổng nhân viên</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#10b981' }}>{data.active}</div>
                    <div className="stat-label">Đang làm</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#f59e0b' }}>{data.probation}</div>
                    <div className="stat-label">Thử việc</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#dc2626' }}>{data.resigned}</div>
                    <div className="stat-label">Đã nghỉ</div>
                </div>
            </div>

            <div className="stats-mini-grid">
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.averageAge}</div>
                    <div className="stat-mini-label">Tuổi TB</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.averageTenure}</div>
                    <div className="stat-mini-label">Thâm niên TB (năm)</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.turnoverRate}%</div>
                    <div className="stat-mini-label">Tỷ lệ nghỉ việc</div>
                </div>
            </div>

            <div className="charts-row">
                <div className="chart-card">
                    <h4>Phân bố theo giới tính</h4>
                    <PieChart
                        data={data.byGender.map(g => ({
                            name: g.gender === 'male' ? 'Nam' : g.gender === 'female' ? 'Nữ' : 'Khác',
                            value: g.count
                        }))}
                        height={250}
                        showLegend={true}
                    />
                </div>
                <div className="chart-card">
                    <h4>Phân bố theo chức vụ</h4>
                    <BarChart
                        data={data.byPosition.slice(0, 5)}
                        xKey="position"
                        series={[{ key: "count", name: "Số lượng", color: "#8b5cf6" }]}
                        height={250}
                    />
                </div>
            </div>
        </div>
    );
};

interface ProjectStatsProps {
    data: DepartmentReportData['projectStats'];
}

const ProjectStatsComponent = ({ data }: ProjectStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <Briefcase size={18} />
                Thống kê dự án
            </h3>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{data.total}</div>
                    <div className="stat-label">Tổng dự án</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#3b82f6' }}>{data.active}</div>
                    <div className="stat-label">Đang triển khai</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#10b981' }}>{data.completed}</div>
                    <div className="stat-label">Hoàn thành</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{data.avgProgress}%</div>
                    <div className="stat-label">Tiến độ TB</div>
                </div>
            </div>

            <div className="budget-summary">
                <div className="budget-item">
                    <span>Tổng ngân sách:</span>
                    <strong>{data.totalBudget.toLocaleString('vi-VN')}đ</strong>
                </div>
                <div className="budget-item">
                    <span>Chi phí thực tế:</span>
                    <strong>{data.totalActualCost.toLocaleString('vi-VN')}đ</strong>
                </div>
                <div className="budget-item">
                    <span>Sử dụng ngân sách:</span>
                    <div className="progress-wrapper">
                        <div className="progress-bar">
                            <div className="progress-fill" style={{ width: `${Math.min(data.budgetUsage, 100)}%`, background: data.budgetUsage > 100 ? '#dc2626' : '#10b981' }} />
                        </div>
                        <span className={data.budgetUsage > 100 ? 'over' : ''}>{data.budgetUsage.toFixed(1)}%</span>
                    </div>
                </div>
            </div>

            <div className="chart-card full-width">
                <h4>Top dự án theo tiến độ</h4>
                <BarChart
                    data={data.topProjects.slice(0, 5)}
                    xKey="name"
                    series={[
                        { key: "progress", name: "Tiến độ (%)", color: "#10b981" }
                    ]}
                    height={300}
                />
            </div>
        </div>
    );
};

interface TaskStatsProps {
    data: DepartmentReportData['taskStats'];
}

const TaskStatsComponent = ({ data }: TaskStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <FileText size={18} />
                Thống kê công việc
            </h3>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{data.total}</div>
                    <div className="stat-label">Tổng công việc</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#10b981' }}>{data.completed}</div>
                    <div className="stat-label">Hoàn thành</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#f59e0b' }}>{data.inProgress}</div>
                    <div className="stat-label">Đang làm</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value" style={{ color: '#dc2626' }}>{data.overdue}</div>
                    <div className="stat-label">Quá hạn</div>
                </div>
            </div>

            <div className="completion-section">
                <div className="completion-header">
                    <span>Tỷ lệ hoàn thành</span>
                    <span className="completion-value">{data.completionRate}%</span>
                </div>
                <div className="completion-bar">
                    <div className="completion-fill" style={{ width: `${data.completionRate}%` }} />
                </div>
            </div>

            <div className="chart-card">
                <h4>Xu hướng công việc theo tháng</h4>
                <LineChart
                    data={data.monthlyTrend}
                    xKey="month"
                    series={[
                        { key: "assigned", name: "Được giao", color: "#3b82f6" },
                        { key: "completed", name: "Hoàn thành", color: "#10b981" }
                    ]}
                    height={300}
                />
            </div>
        </div>
    );
};

interface AttendanceStatsProps {
    data: DepartmentReportData['attendanceStats'];
}

const AttendanceStatsComponent = ({ data }: AttendanceStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <Clock size={18} />
                Thống kê chấm công
            </h3>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{data.avgAttendanceRate}%</div>
                    <div className="stat-label">Tỷ lệ đi làm TB</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{data.totalHours.toFixed(1)}h</div>
                    <div className="stat-label">Tổng giờ làm</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{data.overtimeHours.toFixed(1)}h</div>
                    <div className="stat-label">Tổng tăng ca</div>
                </div>
            </div>

            <div className="chart-card">
                <h4>Xu hướng chấm công theo tháng</h4>
                <LineChart
                    data={data.monthlyAttendance}
                    xKey="month"
                    series={[
                        { key: "rate", name: "Tỷ lệ đi làm (%)", color: "#10b981" },
                        { key: "hours", name: "Tổng giờ làm", color: "#3b82f6" }
                    ]}
                    height={300}
                />
            </div>
        </div>
    );
};

interface PerformanceStatsProps {
    data: DepartmentReportData['performanceStats'];
}

const PerformanceStatsComponent = ({ data }: PerformanceStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <Star size={18} />
                Đánh giá hiệu suất
            </h3>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-value">{data.totalReviews}</div>
                    <div className="stat-label">Tổng đánh giá</div>
                </div>
                <div className="stat-card">
                    <div className="stat-value">{data.avgScore}</div>
                    <div className="stat-label">Điểm trung bình</div>
                </div>
            </div>

            <div className="charts-row">
                <div className="chart-card">
                    <h4>Phân bố xếp loại</h4>
                    <PieChart
                        data={data.scoreDistribution.map(r => ({ name: r.rating, value: r.count }))}
                        height={250}
                        showLegend={true}
                    />
                </div>
                <div className="chart-card">
                    <h4>Xu hướng điểm số</h4>
                    <LineChart
                        data={data.scoreTrend}
                        xKey="period"
                        series={[
                            { key: "score", name: "Điểm trung bình", color: "#8b5cf6" }
                        ]}
                        height={250}
                    />
                </div>
            </div>

            {data.topPerformers.length > 0 && (
                <div className="top-performers">
                    <h4>Top 5 nhân viên xuất sắc</h4>
                    <div className="performers-list">
                        {data.topPerformers.slice(0, 5).map((performer, idx) => (
                            <div key={performer.id} className="performer-item">
                                <div className="performer-rank">{idx + 1}</div>
                                <div className="performer-name">{performer.name}</div>
                                <div className="performer-score">{performer.score}</div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// Helper components
const User = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>;
const MapPin = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" /></svg>;
const Phone = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></svg>;
const Mail = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" /></svg>;
const ChevronDown = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>;

// ============================
// EXPORT FUNCTION
// ============================
const exportToCSV = (data: DepartmentReportData, departmentName: string, dateRange: { startDate: string; endDate: string }) => {
    const headers = [
        'Chỉ tiêu', 'Giá trị'
    ];

    const rows = [
        ['Tên phòng ban', departmentName],
        ['Mã phòng ban', data.department.code],
        ['Trưởng phòng', data.managerName],
        ['Trạng thái', data.department.status === 'active' ? 'Đang hoạt động' : 'Ngừng hoạt động'],
        ['--- NHÂN SỰ ---', ''],
        ['Tổng nhân viên', data.employeeStats.total],
        ['Đang làm', data.employeeStats.active],
        ['Thử việc', data.employeeStats.probation],
        ['Đã nghỉ', data.employeeStats.resigned],
        ['Tuổi trung bình', data.employeeStats.averageAge],
        ['Thâm niên trung bình (năm)', data.employeeStats.averageTenure],
        ['Tỷ lệ nghỉ việc (%)', data.employeeStats.turnoverRate],
        ['--- DỰ ÁN ---', ''],
        ['Tổng dự án', data.projectStats.total],
        ['Đang triển khai', data.projectStats.active],
        ['Hoàn thành', data.projectStats.completed],
        ['Tiến độ trung bình (%)', data.projectStats.avgProgress],
        ['Tổng ngân sách (đ)', data.projectStats.totalBudget],
        ['Chi phí thực tế (đ)', data.projectStats.totalActualCost],
        ['Sử dụng ngân sách (%)', data.projectStats.budgetUsage],
        ['--- CÔNG VIỆC ---', ''],
        ['Tổng công việc', data.taskStats.total],
        ['Hoàn thành', data.taskStats.completed],
        ['Đang làm', data.taskStats.inProgress],
        ['Quá hạn', data.taskStats.overdue],
        ['Tỷ lệ hoàn thành (%)', data.taskStats.completionRate],
        ['--- CHẤM CÔNG ---', ''],
        ['Tỷ lệ đi làm trung bình (%)', data.attendanceStats.avgAttendanceRate],
        ['Tổng giờ làm', data.attendanceStats.totalHours.toFixed(1)],
        ['Tổng tăng ca', data.attendanceStats.overtimeHours.toFixed(1)],
        ['--- HIỆU SUẤT ---', ''],
        ['Tổng đánh giá', data.performanceStats.totalReviews],
        ['Điểm trung bình', data.performanceStats.avgScore]
    ];

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `bao_cao_phong_ban_${data.department.code}_${dateRange.startDate}_${dateRange.endDate}.csv`);
    link.click();
    URL.revokeObjectURL(url);
};

// ============================
// MAIN COMPONENT
// ============================
export default function DepartmentReport() {
    const navigate = useNavigate();
    // const { isAdmin, isHR, isManager } = useUserRole();

    const [departments, setDepartments] = useState<Department[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [reportData, setReportData] = useState<DepartmentReportData | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingDepartments, setLoadingDepartments] = useState(true);
    const [filters, setFilters] = useState<ReportFilters>({
        departmentId: '',
        startDate: getDefaultDateRange().startDate,
        endDate: getDefaultDateRange().endDate
    });

    // Fetch departments
    useEffect(() => {
        const fetchDepartments = async () => {
            try {
                const data: any = await DepartmentAPI.getAllDepartments();
                setDepartments(data || data.data);
            } catch (error) {
                console.error('Failed to fetch departments:', error);
            } finally {
                setLoadingDepartments(false);
            }
        };
        fetchDepartments();
    }, []);

    const generateReport = useCallback(async () => {
        if (!filters.departmentId) {
            alert('Vui lòng chọn phòng ban');
            return;
        }

        setLoading(true);
        try {
            const departmentId = parseInt(filters.departmentId);
            const startDate = filters.startDate;
            const endDate = filters.endDate;

            const [departmentData, employeesData, projectsData, tasksData, attendanceData, reviewsData] = await Promise.all([
                DepartmentAPI.getDepartmentById(String(departmentId)),
                EmployeeAPI.getEmployeesByDepartment(String(departmentId)),
                ProjectAPI.getProjectsByDepartment(String(departmentId)),
                TaskAPI.getAllTasks(),
                AttendanceAPI.getDepartmentMonthlyReport(String(departmentId)),
                PerformanceReviewAPI.getReviewsByEmployee('') // Would need to filter by department
            ]);

            // Filter tasks for department employees
            const employeeIds = employeesData.map(emp => emp.id);
            const departmentTasks = tasksData.filter((t: Task) =>
                t.assignee_id && employeeIds.includes(t.assignee_id) &&
                (!t.created_at || (new Date(t.created_at) >= new Date(startDate) && new Date(t.created_at) <= new Date(endDate)))
            );

            // Employee statistics
            const activeEmployees = employeesData.filter(emp => emp.status === 'active').length;
            const probationEmployees = employeesData.filter(emp => emp.status === 'probation').length;
            const resignedEmployees = employeesData.filter(emp => emp.status === 'resigned').length;
            const onLeaveEmployees = employeesData.filter(emp => emp.status === 'on_leave').length;

            const genderCount = { male: 0, female: 0, other: 0 };
            const positionCount: Record<string, number> = {};
            let totalAge = 0;
            let totalTenure = 0;

            employeesData.forEach(emp => {
                if (emp.gender) genderCount[emp.gender as keyof typeof genderCount]++;
                if (emp.position) positionCount[emp.position] = (positionCount[emp.position] || 0) + 1;
                if (emp.birth_date) {
                    const age = new Date().getFullYear() - new Date(emp.birth_date).getFullYear();
                    totalAge += age;
                }
                if (emp.hire_date) {
                    const tenure = new Date().getFullYear() - new Date(emp.hire_date).getFullYear();
                    totalTenure += tenure;
                }
            });

            // Project statistics
            const activeProjects = projectsData.filter(p => p.status === 'active').length;
            const completedProjects = projectsData.filter(p => p.status === 'completed').length;
            const onHoldProjects = projectsData.filter(p => p.status === 'on_hold').length;
            const avgProgress = projectsData.length > 0
                ? Math.round(projectsData.reduce((sum, p) => sum + (p.progress_percent || 0), 0) / projectsData.length)
                : 0;
            const totalBudget = projectsData.reduce((sum, p) => sum + (p.budget || 0), 0);
            const totalActualCost = projectsData.reduce((sum, p) => sum + (p.actual_cost || 0), 0);
            const budgetUsage = totalBudget > 0 ? (totalActualCost / totalBudget) * 100 : 0;

            const topProjects = [...projectsData]
                .sort((a, b) => (b.progress_percent || 0) - (a.progress_percent || 0))
                .slice(0, 5)
                .map(p => ({ id: p.id, name: p.name, progress: p.progress_percent || 0, budget: p.budget || 0 }));

            // Task statistics
            const completedTasks = departmentTasks.filter((t: Task) => t.status === 'completed').length;
            const inProgressTasks = departmentTasks.filter((t: Task) => t.status === 'in_progress').length;
            const overdueTasks = departmentTasks.filter((t: Task) =>
                t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
            ).length;

            // Monthly task trend
            const monthlyTaskTrend: Record<string, { assigned: number; completed: number }> = {};
            departmentTasks.forEach((t: Task) => {
                if (t.created_at) {
                    const month = formatMonth(new Date(t.created_at));
                    if (!monthlyTaskTrend[month]) monthlyTaskTrend[month] = { assigned: 0, completed: 0 };
                    monthlyTaskTrend[month].assigned++;
                    if (t.status === 'completed') monthlyTaskTrend[month].completed++;
                }
            });

            // Performance statistics
            const departmentReviews = reviewsData.filter((r: PerformanceReview) =>
                employeesData.some(emp => emp.id === r.employee_id)
            );
            const avgScore = departmentReviews.length > 0
                ? Math.round(departmentReviews.reduce((sum, r) => sum + (r.overall_score || 0), 0) / departmentReviews.length)
                : 0;

            const scoreDistribution = PERFORMANCE_RATINGS.map(rating => ({
                rating: rating.label,
                count: departmentReviews.filter(r => (r.overall_score || 0) >= rating.min && (r.overall_score || 0) <= rating.max).length,
                percentage: departmentReviews.length > 0
                    ? Math.round((departmentReviews.filter(r => (r.overall_score || 0) >= rating.min && (r.overall_score || 0) <= rating.max).length / departmentReviews.length) * 100)
                    : 0
            }));

            const employeeScores = new Map<number, number>();
            departmentReviews.forEach(r => {
                const current = employeeScores.get(r.employee_id) || 0;
                employeeScores.set(r.employee_id, Math.max(current, r.overall_score || 0));
            });
            const topPerformers = Array.from(employeeScores.entries())
                .map(([id, score]) => {
                    const emp = employeesData.find(e => e.id === id);
                    return { id, name: emp?.full_name || '', score };
                })
                .sort((a, b) => b.score - a.score)
                .slice(0, 5);

            const scoreTrend: Record<string, { total: number; count: number }> = {};
            departmentReviews.forEach(r => {
                const month = formatMonth(new Date(r.review_date));
                if (!scoreTrend[month]) scoreTrend[month] = { total: 0, count: 0 };
                scoreTrend[month].total += r.overall_score || 0;
                scoreTrend[month].count++;
            });

            setReportData({
                department: departmentData,
                managerName: String(departmentData.manager_id) || '—',
                employeeStats: {
                    total: employeesData.length,
                    active: activeEmployees,
                    probation: probationEmployees,
                    onLeave: onLeaveEmployees,
                    resigned: resignedEmployees,
                    byGender: Object.entries(genderCount).map(([gender, count]) => ({ gender, count })),
                    byPosition: Object.entries(positionCount).map(([position, count]) => ({ position, count })),
                    averageAge: employeesData.length > 0 ? Math.round(totalAge / employeesData.length) : 0,
                    averageTenure: employeesData.length > 0 ? Math.round((totalTenure / employeesData.length) * 10) / 10 : 0,
                    turnoverRate: employeesData.length > 0 ? Math.round((resignedEmployees / (employeesData.length + resignedEmployees)) * 100) : 0
                },
                projectStats: {
                    total: projectsData.length,
                    active: activeProjects,
                    completed: completedProjects,
                    onHold: onHoldProjects,
                    avgProgress,
                    totalBudget,
                    totalActualCost,
                    budgetUsage,
                    byStatus: [
                        { status: 'Đang triển khai', count: activeProjects, progress: avgProgress },
                        { status: 'Hoàn thành', count: completedProjects, progress: 100 },
                        { status: 'Tạm dừng', count: onHoldProjects, progress: 0 }
                    ],
                    topProjects
                },
                taskStats: {
                    total: departmentTasks.length,
                    completed: completedTasks,
                    inProgress: inProgressTasks,
                    overdue: overdueTasks,
                    completionRate: departmentTasks.length > 0 ? Math.round((completedTasks / departmentTasks.length) * 100) : 0,
                    monthlyTrend: Object.entries(monthlyTaskTrend).map(([month, data]) => ({ month, ...data }))
                },
                attendanceStats: {
                    totalDays: 0,
                    avgAttendanceRate: 0,
                    totalHours: 0,
                    overtimeHours: 0,
                    monthlyAttendance: []
                },
                performanceStats: {
                    totalReviews: departmentReviews.length,
                    avgScore,
                    scoreDistribution,
                    topPerformers,
                    scoreTrend: Object.entries(scoreTrend).map(([period, data]) => ({ period, score: Math.round(data.total / data.count) }))
                }
            });
        } catch (error) {
            console.error('Failed to generate report:', error);
            alert('Có lỗi xảy ra khi tạo báo cáo');
        } finally {
            setLoading(false);
        }
    }, [filters]);

    const handleExport = () => {
        if (reportData) {
            exportToCSV(reportData, reportData.department.name, { startDate: filters.startDate, endDate: filters.endDate });
        }
    };

    const selectedDepartment = departments.find(d => d.id === parseInt(filters.departmentId));

    return (
        <div className="department-report-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/reports')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Báo cáo phòng ban</h1>
                        <p>Báo cáo chi tiết về nhân sự, dự án, công việc và hiệu suất theo phòng ban</p>
                    </div>
                </div>
            </div>

            {/* Filter Section */}
            <div className="filter-section">
                <div className="filter-row">
                    <DepartmentSelector
                        departments={departments}
                        selectedId={filters.departmentId}
                        onSelect={(id) => setFilters({ ...filters, departmentId: id })}
                        loading={loadingDepartments}
                    />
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
                    <button className="generate-btn" onClick={generateReport} disabled={loading}>
                        {loading ? 'Đang tạo...' : 'Tạo báo cáo'}
                    </button>
                    {reportData && (
                        <button className="export-btn" onClick={handleExport}>
                            <Download size={16} />
                            Xuất CSV
                        </button>
                    )}
                </div>
            </div>

            {/* Report Content */}
            {loading ? (
                <div className="loading-state">
                    <div className="loading-spinner">
                        <div className="spinner-circle" />
                    </div>
                    <p>Đang tạo báo cáo...</p>
                </div>
            ) : reportData ? (
                <div className="report-container">
                    <DepartmentHeader
                        department={reportData.department}
                        managerName={reportData.managerName}
                        employeeCount={reportData.employeeStats.total}
                    />
                    <EmployeeStatsComponent
                        data={reportData.employeeStats}
                        departmentName={reportData.department.name}
                    />
                    <ProjectStatsComponent data={reportData.projectStats} />
                    <TaskStatsComponent data={reportData.taskStats} />
                    <AttendanceStatsComponent data={reportData.attendanceStats} />
                    <PerformanceStatsComponent data={reportData.performanceStats} />
                </div>
            ) : (
                <div className="empty-state">
                    <Building2 size={64} />
                    <h3>Chưa có dữ liệu</h3>
                    <p>Vui lòng chọn phòng ban và nhấn "Tạo báo cáo"</p>
                </div>
            )}

            <style>{`
                .department-report-page {
                    padding: 24px 32px;
                    max-width: 1200px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                .page-header {
                    margin-bottom: 28px;
                }

                .header-left {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                }

                .back-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .page-header h1 {
                    font-size: 24px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 4px;
                }

                .page-header p {
                    color: #64748b;
                    font-size: 13px;
                }

                /* Filter Section */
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

                .generate-btn, .export-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 20px;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                }

                .generate-btn {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    color: white;
                }

                .export-btn {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    color: #475569;
                }

                /* Department Selector */
                .department-selector {
                    min-width: 260px;
                }

                .selector-wrapper {
                    position: relative;
                }

                .selector-input {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    background: white;
                    cursor: pointer;
                }

                .selected-department {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .dept-info {
                    display: flex;
                    flex-direction: column;
                }

                .dept-name {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .dept-code {
                    font-size: 10px;
                    color: #94a3b8;
                }

                .dropdown-list {
                    position: absolute;
                    top: 100%;
                    left: 0;
                    right: 0;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    margin-top: 4px;
                    z-index: 10;
                    max-height: 280px;
                    overflow-y: auto;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                }

                .search-box {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .search-box input {
                    flex: 1;
                    border: none;
                    outline: none;
                    font-size: 13px;
                }

                .dept-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px;
                    cursor: pointer;
                }

                .dept-item:hover {
                    background: #f8fafc;
                }

                .dept-item.selected {
                    background: #eff6ff;
                }

                /* Report Container */
                .report-container {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                /* Department Header */
                .dept-header-card {
                    display: flex;
                    gap: 24px;
                    padding: 20px;
                    background: linear-gradient(135deg, #667eea15, #764ba215);
                    border-radius: 16px;
                    margin-bottom: 24px;
                }

                .dept-icon-large {
                    width: 80px;
                    height: 80px;
                    background: white;
                    border-radius: 40px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #667eea;
                }

                .dept-info {
                    flex: 1;
                }

                .dept-info h2 {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0 0 8px 0;
                }

                .dept-meta {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .dept-meta .code {
                    font-size: 12px;
                    color: #94a3b8;
                }

                .dept-meta .status {
                    font-size: 11px;
                    padding: 2px 10px;
                    border-radius: 20px;
                    font-weight: 500;
                }

                .dept-details {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .dept-details div {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                /* Report Sections */
                .report-section {
                    margin-bottom: 32px;
                    padding-bottom: 24px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .report-section:last-child {
                    border-bottom: none;
                    margin-bottom: 0;
                    padding-bottom: 0;
                }

                .report-section h3 {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 20px;
                }

                /* Stats Grid */
                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 16px;
                    margin-bottom: 20px;
                }

                .stat-card {
                    text-align: center;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .stat-value {
                    font-size: 28px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .stat-label {
                    font-size: 11px;
                    color: #64748b;
                    margin-top: 4px;
                }

                .stats-mini-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                    margin-bottom: 20px;
                }

                .stat-mini-card {
                    text-align: center;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .stat-mini-value {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .stat-mini-label {
                    font-size: 11px;
                    color: #64748b;
                    margin-top: 4px;
                }

                /* Charts */
                .charts-row {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                }

                .chart-card {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                }

                .chart-card.full-width {
                    grid-column: 1 / -1;
                }

                .chart-card h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 16px;
                }

                /* Budget Summary */
                .budget-summary {
                    display: flex;
                    gap: 24px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                    margin-bottom: 20px;
                }

                .budget-item {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .progress-wrapper {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .progress-bar {
                    flex: 1;
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    border-radius: 4px;
                }

                /* Completion Section */
                .completion-section {
                    margin-bottom: 20px;
                }

                .completion-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .completion-value {
                    font-weight: 600;
                    color: #3b82f6;
                }

                .completion-bar {
                    height: 8px;
                    background: #e2e8f0;
                    border-radius: 6px;
                    overflow: hidden;
                }

                .completion-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 6px;
                }

                /* Top Performers */
                .top-performers {
                    margin-top: 20px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .top-performers h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 12px;
                }

                .performers-list {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                .performer-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 8px 12px;
                    background: white;
                    border-radius: 8px;
                }

                .performer-rank {
                    width: 28px;
                    height: 28px;
                    background: #f1f5f9;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 600;
                    font-size: 12px;
                    color: #64748b;
                }

                .performer-name {
                    flex: 1;
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .performer-score {
                    font-size: 16px;
                    font-weight: 700;
                    color: #10b981;
                }

                /* Loading & Empty States */
                .loading-state, .empty-state {
                    text-align: center;
                    padding: 60px 20px;
                    background: white;
                    border-radius: 20px;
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

                .empty-state h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .empty-state p {
                    color: #94a3b8;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    
                    .charts-row {
                        grid-template-columns: 1fr;
                    }
                    
                    .budget-summary {
                        flex-direction: column;
                    }
                    
                    .dept-details {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .department-report-page {
                        padding: 16px;
                    }

                    .header-left {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .filter-row {
                        flex-direction: column;
                    }

                    .filter-group {
                        width: 100%;
                    }

                    .date-input {
                        width: 100%;
                    }

                    .dept-header-card {
                        flex-direction: column;
                        text-align: center;
                    }

                    .dept-details div {
                        justify-content: center;
                    }

                    .stats-grid {
                        grid-template-columns: 1fr;
                    }

                    .stats-mini-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
}