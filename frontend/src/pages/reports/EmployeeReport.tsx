// frontend/src/pages/reports/EmployeeReport.tsx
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
    User,
    Calendar,
    Mail,
    Phone,
    Building2,
    Briefcase,
    DollarSign,
    Star,
    TrendingUp,
    Clock,
    CheckCircle,
    AlertCircle,
    FileText,
    Award,
    Target,
    BarChart3,
    PieChart as PieChartIcon,
    LineChart as LineChartIcon
} from 'lucide-react';

// APIs
import { ReportAPI, EmployeeAPI, DepartmentAPI, TaskAPI, ProjectAPI, AttendanceAPI, LeaveAPI, PerformanceReviewAPI } from '@/api';
// Components
import BarChart from '@/components/charts/BarChart';
import LineChart from '@/components/charts/LineChart';
import PieChart from '@/components/charts/PieChart';
import ProgressChart from '@/components/charts/ProgressChart';

// Types
import type { Employee, Department, Task, Attendance, Leave, PerformanceReview } from '@/types';

// ============================
// TYPES
// ============================
interface EmployeeReportData {
    employee: Employee;
    departmentName: string;
    managerName: string;

    // Task Statistics
    taskStats: {
        total: number;
        completed: number;
        inProgress: number;
        reviewing: number;
        overdue: number;
        completionRate: number;
        byPriority: Array<{ priority: string; count: number }>;
        monthlyTrend: Array<{ month: string; completed: number; assigned: number }>;
    };

    // Attendance Statistics
    attendanceStats: {
        totalDays: number;
        present: number;
        absent: number;
        late: number;
        remote: number;
        totalHours: number;
        overtimeHours: number;
        attendanceRate: number;
        monthlyAttendance: Array<{ month: string; rate: number; hours: number }>;
    };

    // Leave Statistics
    leaveStats: {
        totalRequests: number;
        approved: number;
        pending: number;
        rejected: number;
        totalDays: number;
        byType: Array<{ type: string; days: number }>;
    };

    // Performance Statistics
    performanceStats: {
        totalReviews: number;
        avgScore: number;
        latestScore: number;
        latestRating: string;
        scoreTrend: Array<{ period: string; score: number }>;
        strengths: string[];
        weaknesses: string[];
    };
}

interface ReportFilters {
    employeeId: string;
    startDate: string;
    endDate: string;
}

// ============================
// CONFIGURATION
// ============================
const PERFORMANCE_LABELS: Record<string, { label: string; color: string; bg: string }> = {
    excellent: { label: 'Xuất sắc', color: '#10b981', bg: '#ecfdf5' },
    good: { label: 'Tốt', color: '#3b82f6', bg: '#eff6ff' },
    average: { label: 'Trung bình', color: '#f59e0b', bg: '#fffbeb' },
    poor: { label: 'Cần cải thiện', color: '#ef4444', bg: '#fef2f2' }
};

const getScoreRating = (score: number): string => {
    if (score >= 85) return 'excellent';
    if (score >= 70) return 'good';
    if (score >= 50) return 'average';
    return 'poor';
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
// EMPLOYEE SELECTOR COMPONENT
// ============================
interface EmployeeSelectorProps {
    employees: Employee[];
    selectedId: string;
    onSelect: (id: string) => void;
    loading: boolean;
}

const EmployeeSelector = ({ employees, selectedId, onSelect, loading }: EmployeeSelectorProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    const filteredEmployees = employees.filter(emp =>
        emp.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employee_code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedEmployee = employees.find(emp => emp.id === parseInt(selectedId));

    return (
        <div className="employee-selector">
            <label>Chọn nhân viên <span className="required">*</span></label>
            <div className="selector-wrapper">
                <div className="selector-input" onClick={() => setShowDropdown(!showDropdown)}>
                    {selectedEmployee ? (
                        <div className="selected-employee">
                            <div className="employee-avatar">
                                {selectedEmployee.avatar_url ? (
                                    <img src={selectedEmployee.avatar_url} alt={selectedEmployee.full_name} />
                                ) : (
                                    <div className="avatar-placeholder">
                                        {selectedEmployee.full_name?.charAt(0) || '?'}
                                    </div>
                                )}
                            </div>
                            <div className="employee-info">
                                <div className="employee-name">{selectedEmployee.full_name}</div>
                                <div className="employee-code">{selectedEmployee.employee_code}</div>
                            </div>
                        </div>
                    ) : (
                        <div className="placeholder">Chọn nhân viên...</div>
                    )}
                    <User size={16} className="dropdown-icon" />
                </div>

                {showDropdown && (
                    <div className="dropdown-list">
                        <div className="search-box">
                            <Search size={14} />
                            <input
                                type="text"
                                placeholder="Tìm kiếm nhân viên..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="employees-list">
                            {loading ? (
                                <div className="loading-item">Đang tải...</div>
                            ) : filteredEmployees.length === 0 ? (
                                <div className="empty-item">Không tìm thấy nhân viên</div>
                            ) : (
                                filteredEmployees.map(emp => (
                                    <div
                                        key={emp.id}
                                        className={`employee-item ${selectedId === String(emp.id) ? 'selected' : ''}`}
                                        onClick={() => {
                                            onSelect(String(emp.id));
                                            setShowDropdown(false);
                                            setSearchTerm('');
                                        }}
                                    >
                                        <div className="employee-avatar small">
                                            {emp.avatar_url ? (
                                                <img src={emp.avatar_url} alt={emp.full_name} />
                                            ) : (
                                                <div className="avatar-placeholder">
                                                    {emp.full_name?.charAt(0) || '?'}
                                                </div>
                                            )}
                                        </div>
                                        <div className="employee-info">
                                            <div className="employee-name">{emp.full_name}</div>
                                            <div className="employee-code">{emp.employee_code}</div>
                                            <div className="employee-dept">{emp.department_id || '—'}</div>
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
interface EmployeeInfoProps {
    employee: Employee;
    departmentName: string;
    managerName: string;
}

const EmployeeInfo = ({ employee, departmentName, managerName }: EmployeeInfoProps) => {
    return (
        <div className="employee-info-card">
            <div className="employee-avatar-large">
                {employee.avatar_url ? (
                    <img src={employee.avatar_url} alt={employee.full_name} />
                ) : (
                    <div className="avatar-placeholder-large">
                        {employee.full_name?.charAt(0) || '?'}
                    </div>
                )}
            </div>
            <div className="employee-details">
                <h2>{employee.full_name}</h2>
                <div className="employee-meta">
                    <span className="code">{employee.employee_code}</span>
                    <span className="status" style={{
                        background: employee.status === 'active' ? '#ecfdf5' : '#fef2f2',
                        color: employee.status === 'active' ? '#059669' : '#dc2626'
                    }}>
                        {employee.status === 'active' ? 'Đang làm' :
                            employee.status === 'probation' ? 'Thử việc' :
                                employee.status === 'on_leave' ? 'Nghỉ phép' : 'Đã nghỉ'}
                    </span>
                </div>
                <div className="employee-contact">
                    <div><Mail size={14} /> {employee.email || '—'}</div>
                    <div><Phone size={14} /> {employee.phone || '—'}</div>
                    <div><Building2 size={14} /> {departmentName}</div>
                    <div><Briefcase size={14} /> {employee.position || '—'}</div>
                    <div><User size={14} /> Quản lý: {managerName}</div>
                    <div><Calendar size={14} /> Ngày vào làm: {employee.hire_date ? new Date(employee.hire_date).toLocaleDateString('vi-VN') : '—'}</div>
                </div>
            </div>
        </div>
    );
};

interface TaskStatsProps {
    data: EmployeeReportData['taskStats'];
}

const TaskStatsComponent = ({ data }: TaskStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <FileText size={18} />
                Thống kê công việc
            </h3>

            <div className="stats-mini-grid">
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.total}</div>
                    <div className="stat-mini-label">Tổng công việc</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value" style={{ color: '#10b981' }}>{data.completed}</div>
                    <div className="stat-mini-label">Hoàn thành</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value" style={{ color: '#f59e0b' }}>{data.inProgress}</div>
                    <div className="stat-mini-label">Đang làm</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value" style={{ color: '#dc2626' }}>{data.overdue}</div>
                    <div className="stat-mini-label">Quá hạn</div>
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

            <div className="charts-row">
                <div className="chart-card">
                    <h4>Phân bố theo độ ưu tiên</h4>
                    <PieChart
                        data={data.byPriority.map(p => ({ name: p.priority === 'urgent' ? 'Khẩn cấp' : p.priority === 'high' ? 'Cao' : p.priority === 'medium' ? 'Trung bình' : 'Thấp', value: p.count }))}
                        height={250}
                        showLegend={true}
                    />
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
                        height={250}
                    />
                </div>
            </div>
        </div>
    );
};

interface AttendanceStatsProps {
    data: EmployeeReportData['attendanceStats'];
}

const AttendanceStatsComponent = ({ data }: AttendanceStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <Clock size={18} />
                Thống kê chấm công
            </h3>

            <div className="stats-mini-grid">
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.attendanceRate}%</div>
                    <div className="stat-mini-label">Tỷ lệ đi làm</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.totalHours.toFixed(1)}h</div>
                    <div className="stat-mini-label">Tổng giờ</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.overtimeHours.toFixed(1)}h</div>
                    <div className="stat-mini-label">Tăng ca</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.late}</div>
                    <div className="stat-mini-label">Đi muộn</div>
                </div>
            </div>

            <div className="attendance-breakdown">
                <div className="breakdown-item">
                    <span className="breakdown-label">Đi làm</span>
                    <div className="breakdown-bar">
                        <div className="breakdown-fill green" style={{ width: `${(data.present / data.totalDays) * 100}%` }} />
                    </div>
                    <span className="breakdown-value">{data.present} ngày</span>
                </div>
                <div className="breakdown-item">
                    <span className="breakdown-label">Vắng</span>
                    <div className="breakdown-bar">
                        <div className="breakdown-fill red" style={{ width: `${(data.absent / data.totalDays) * 100}%` }} />
                    </div>
                    <span className="breakdown-value">{data.absent} ngày</span>
                </div>
                <div className="breakdown-item">
                    <span className="breakdown-label">Làm từ xa</span>
                    <div className="breakdown-bar">
                        <div className="breakdown-fill blue" style={{ width: `${(data.remote / data.totalDays) * 100}%` }} />
                    </div>
                    <span className="breakdown-value">{data.remote} ngày</span>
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
                    height={250}
                />
            </div>
        </div>
    );
};

interface LeaveStatsProps {
    data: EmployeeReportData['leaveStats'];
}

const LeaveStatsComponent = ({ data }: LeaveStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <Briefcase size={18} />
                Thống kê nghỉ phép
            </h3>

            <div className="stats-mini-grid">
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.totalRequests}</div>
                    <div className="stat-mini-label">Tổng đơn</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value" style={{ color: '#10b981' }}>{data.approved}</div>
                    <div className="stat-mini-label">Đã duyệt</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value" style={{ color: '#f59e0b' }}>{data.pending}</div>
                    <div className="stat-mini-label">Chờ duyệt</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.totalDays}</div>
                    <div className="stat-mini-label">Tổng ngày</div>
                </div>
            </div>

            <div className="chart-card">
                <h4>Phân bố ngày nghỉ theo loại</h4>
                <PieChart
                    data={data.byType.map(t => {
                        const typeMap: Record<string, string> = {
                            annual: 'Nghỉ phép năm',
                            sick: 'Nghỉ ốm',
                            unpaid: 'Nghỉ không lương',
                            maternity: 'Nghỉ thai sản',
                            paternity: 'Nghỉ thai sản (nam)',
                            bereavement: 'Nghỉ tang lễ',
                            other: 'Nghỉ khác'
                        };
                        return { name: typeMap[t.type] || t.type, value: t.days };
                    })}
                    height={250}
                    showLegend={true}
                />
            </div>
        </div>
    );
};

interface PerformanceStatsProps {
    data: EmployeeReportData['performanceStats'];
}

const PerformanceStatsComponent = ({ data }: PerformanceStatsProps) => {
    const rating = getScoreRating(data.latestScore);
    const ratingConfig = PERFORMANCE_LABELS[rating];

    return (
        <div className="report-section">
            <h3>
                <Star size={18} />
                Đánh giá hiệu suất
            </h3>

            <div className="stats-mini-grid">
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.totalReviews}</div>
                    <div className="stat-mini-label">Số lần đánh giá</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.avgScore}</div>
                    <div className="stat-mini-label">Điểm TB</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value" style={{ color: ratingConfig.color }}>{data.latestScore}</div>
                    <div className="stat-mini-label">Điểm gần nhất</div>
                </div>
                <div className="stat-mini-card">
                    <div className="stat-mini-value" style={{ background: ratingConfig.bg, color: ratingConfig.color, padding: '4px 12px', borderRadius: '20px', fontSize: '12px' }}>
                        {ratingConfig.label}
                    </div>
                    <div className="stat-mini-label">Xếp loại</div>
                </div>
            </div>

            <div className="chart-card">
                <h4>Xu hướng điểm số</h4>
                <LineChart
                    data={data.scoreTrend}
                    xKey="period"
                    series={[
                        { key: "score", name: "Điểm số", color: "#8b5cf6" }
                    ]}
                    height={250}
                />
            </div>

            {data.strengths.length > 0 && (
                <div className="strengths-section">
                    <h4>Điểm mạnh</h4>
                    <ul>
                        {data.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                </div>
            )}

            {data.weaknesses.length > 0 && (
                <div className="weaknesses-section">
                    <h4>Điểm cần cải thiện</h4>
                    <ul>
                        {data.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                    </ul>
                </div>
            )}
        </div>
    );
};

// ============================
// EXPORT FUNCTION
// ============================
const exportToCSV = (data: EmployeeReportData, dateRange: { startDate: string; endDate: string }) => {
    const headers = [
        'Mã NV', 'Họ tên', 'Email', 'SĐT', 'Phòng ban', 'Chức vụ',
        'Tổng công việc', 'Hoàn thành', 'Tỷ lệ HT', 'Quá hạn',
        'Tỷ lệ đi làm', 'Tổng giờ', 'Tăng ca',
        'Tổng đơn nghỉ', 'Tổng ngày nghỉ',
        'Điểm TB', 'Điểm gần nhất'
    ];

    const rows = [[
        data.employee.employee_code,
        data.employee.full_name,
        data.employee.email || '',
        data.employee.phone || '',
        data.departmentName,
        data.employee.position || '',
        data.taskStats.total,
        data.taskStats.completed,
        `${data.taskStats.completionRate}%`,
        data.taskStats.overdue,
        `${data.attendanceStats.attendanceRate}%`,
        `${data.attendanceStats.totalHours.toFixed(1)}h`,
        `${data.attendanceStats.overtimeHours.toFixed(1)}h`,
        data.leaveStats.totalRequests,
        data.leaveStats.totalDays,
        data.performanceStats.avgScore,
        data.performanceStats.latestScore
    ]];

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `bao_cao_nhan_vien_${data.employee.employee_code}_${dateRange.startDate}_${dateRange.endDate}.csv`);
    link.click();
    URL.revokeObjectURL(url);
};

// ============================
// MAIN COMPONENT
// ============================
export default function EmployeeReport() {
    const navigate = useNavigate();
    // const { isAdmin, isHR, isManager } = useUserRole();

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [reportData, setReportData] = useState<EmployeeReportData | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingEmployees, setLoadingEmployees] = useState(true);
    const [filters, setFilters] = useState<ReportFilters>({
        employeeId: '',
        startDate: getDefaultDateRange().startDate,
        endDate: getDefaultDateRange().endDate
    });

    // Fetch employees
    useEffect(() => {
        const fetchEmployees = async () => {
            try {
                const data: any = await EmployeeAPI.getAllEmployees();
                setEmployees(data.data || data);
            } catch (error) {
                console.error('Failed to fetch employees:', error);
            } finally {
                setLoadingEmployees(false);
            }
        };
        fetchEmployees();
    }, []);

    const generateReport = useCallback(async () => {
        if (!filters.employeeId) {
            alert('Vui lòng chọn nhân viên');
            return;
        }

        setLoading(true);
        try {
            const employeeId = parseInt(filters.employeeId);
            const startDate = filters.startDate;
            const endDate = filters.endDate;

            const employeeData: any = await EmployeeAPI.getEmployeeById(String(employeeId));

            const departmentData = employeeData?.data?.department_id
                ? await DepartmentAPI.getDepartmentById(String(employeeData.data.department_id))
                : null;

            const [tasksData, attendanceData, leavesData, reviewsData] = await Promise.all([
                TaskAPI.getTasksByAssignee(String(employeeId)),
                AttendanceAPI.getAttendanceByDateRange({ startDate, endDate, employeeId }),
                LeaveAPI.getLeavesByEmployee(String(employeeId)),
                PerformanceReviewAPI.getReviewsByEmployee(String(employeeId))
            ]);

            // Filter tasks by date range
            const filteredTasks = tasksData.filter((t: Task) =>
                (!t.created_at || new Date(t.created_at) >= new Date(startDate)) &&
                (!t.created_at || new Date(t.created_at) <= new Date(endDate))
            );

            // Task statistics
            const completedTasks = filteredTasks.filter((t: Task) => t.status === 'completed').length;
            const inProgressTasks = filteredTasks.filter((t: Task) => t.status === 'in_progress').length;
            const reviewingTasks = filteredTasks.filter((t: Task) => t.status === 'reviewing').length;
            const overdueTasks = filteredTasks.filter((t: Task) =>
                t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
            ).length;

            const priorityCount = { low: 0, medium: 0, high: 0, urgent: 0 };
            filteredTasks.forEach((t: Task) => {
                if (t.priority) priorityCount[t.priority as keyof typeof priorityCount]++;
            });

            // Attendance statistics
            const presentDays = attendanceData.filter((a: Attendance) => a.status === 'present').length;
            const absentDays = attendanceData.filter((a: Attendance) => a.status === 'absent').length;
            const lateDays = attendanceData.filter((a: Attendance) => a.status === 'late').length;
            const remoteDays = attendanceData.filter((a: Attendance) => a.status === 'remote').length;
            const totalHours = attendanceData.reduce((sum: number, a: Attendance) => sum + (a.total_hours || 0), 0);
            const overtimeHours = attendanceData.reduce((sum: number, a: Attendance) => sum + (a.overtime_hours || 0), 0);

            // Leave statistics
            const approvedLeaves = leavesData.filter((l: Leave) => l.status === 'approved').length;
            const pendingLeaves = leavesData.filter((l: Leave) => l.status === 'pending').length;
            const rejectedLeaves = leavesData.filter((l: Leave) => l.status === 'rejected').length;
            const totalLeaveDays = leavesData.reduce((sum: number, l: Leave) => sum + (l.total_days || 0), 0);

            const leaveByType: Record<string, number> = {};
            leavesData.forEach((l: Leave) => {
                if (l.status === 'approved') {
                    leaveByType[l.leave_type] = (leaveByType[l.leave_type] || 0) + (l.total_days || 0);
                }
            });

            // Performance statistics
            const avgScore = reviewsData.length > 0
                ? Math.round(reviewsData.reduce((sum: number, r: PerformanceReview) => sum + (r.overall_score || 0), 0) / reviewsData.length)
                : 0;
            const latestReview = reviewsData[0];
            const strengths = latestReview?.strengths ? latestReview.strengths.split(',').map((s: any) => s.trim()) : [];
            const weaknesses = latestReview?.weaknesses ? latestReview.weaknesses.split(',').map((s: any) => s.trim()) : [];

            // Monthly trends
            const monthlyTaskTrend: Record<string, { assigned: number; completed: number }> = {};
            filteredTasks.forEach((t: Task) => {
                if (t.created_at) {
                    const month = formatMonth(new Date(t.created_at));
                    if (!monthlyTaskTrend[month]) monthlyTaskTrend[month] = { assigned: 0, completed: 0 };
                    monthlyTaskTrend[month].assigned++;
                    if (t.status === 'completed') monthlyTaskTrend[month].completed++;
                }
            });

            const monthlyAttendanceTrend: Record<string, { rate: number; hours: number, count: number }> = {};
            attendanceData.forEach((a: Attendance) => {
                const month = formatMonth(new Date(a.work_date));
                if (!monthlyAttendanceTrend[month]) monthlyAttendanceTrend[month] = { rate: 0, hours: 0, count: 0 };
                monthlyAttendanceTrend[month].rate += a.status === 'present' ? 1 : 0;
                monthlyAttendanceTrend[month].hours += a.total_hours || 0;
                monthlyAttendanceTrend[month].count++;
            });

            const scoreTrend: Record<string, number> = {};
            reviewsData.forEach((r: PerformanceReview) => {
                const month = formatMonth(new Date(r.review_date));
                scoreTrend[month] = r.overall_score || 0;
            });

            setReportData({
                employee: employeeData,
                departmentName: departmentData?.name || '—',
                managerName: employeeData.managerName || '—',
                taskStats: {
                    total: filteredTasks.length,
                    completed: completedTasks,
                    inProgress: inProgressTasks,
                    reviewing: reviewingTasks,
                    overdue: overdueTasks,
                    completionRate: filteredTasks.length > 0 ? Math.round((completedTasks / filteredTasks.length) * 100) : 0,
                    byPriority: Object.entries(priorityCount).map(([priority, count]) => ({ priority, count })),
                    monthlyTrend: Object.entries(monthlyTaskTrend).map(([month, data]) => ({ month, ...data }))
                },
                attendanceStats: {
                    totalDays: attendanceData.length,
                    present: presentDays,
                    absent: absentDays,
                    late: lateDays,
                    remote: remoteDays,
                    totalHours,
                    overtimeHours,
                    attendanceRate: attendanceData.length > 0 ? Math.round((presentDays / attendanceData.length) * 100) : 0,
                    monthlyAttendance: Object.entries(monthlyAttendanceTrend).map(([month, data]) => ({
                        month,
                        rate: data.count > 0 ? Math.round((data.rate / data.count) * 100) : 0,
                        hours: data.hours
                    }))
                },
                leaveStats: {
                    totalRequests: leavesData.length,
                    approved: approvedLeaves,
                    pending: pendingLeaves,
                    rejected: rejectedLeaves,
                    totalDays: totalLeaveDays,
                    byType: Object.entries(leaveByType).map(([type, days]) => ({ type, days }))
                },
                performanceStats: {
                    totalReviews: reviewsData.length,
                    avgScore,
                    latestScore: latestReview?.overall_score || 0,
                    latestRating: getScoreRating(latestReview?.overall_score || 0),
                    scoreTrend: Object.entries(scoreTrend).map(([period, score]) => ({ period, score })),
                    strengths,
                    weaknesses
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
            exportToCSV(reportData, { startDate: filters.startDate, endDate: filters.endDate });
        }
    };

    const selectedEmployee = employees.find(e => e.id === parseInt(filters.employeeId));

    return (
        <div className="employee-report-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/reports')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Báo cáo nhân viên</h1>
                        <p>Báo cáo chi tiết về công việc, chấm công, nghỉ phép và hiệu suất</p>
                    </div>
                </div>
            </div>

            {/* Filter Section */}
            <div className="filter-section">
                <div className="filter-row">
                    <EmployeeSelector
                        employees={employees}
                        selectedId={filters.employeeId}
                        onSelect={(id) => setFilters({ ...filters, employeeId: id })}
                        loading={loadingEmployees}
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
                    <EmployeeInfo
                        employee={reportData.employee}
                        departmentName={reportData.departmentName}
                        managerName={reportData.managerName}
                    />
                    <TaskStatsComponent data={reportData.taskStats} />
                    <AttendanceStatsComponent data={reportData.attendanceStats} />
                    <LeaveStatsComponent data={reportData.leaveStats} />
                    <PerformanceStatsComponent data={reportData.performanceStats} />
                </div>
            ) : (
                <div className="empty-state">
                    <FileText size={64} />
                    <h3>Chưa có dữ liệu</h3>
                    <p>Vui lòng chọn nhân viên và nhấn "Tạo báo cáo"</p>
                </div>
            )}

            <style>{`
                .employee-report-page {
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

                /* Employee Selector */
                .employee-selector {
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

                .selected-employee {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .employee-avatar {
                    width: 32px;
                    height: 32px;
                    border-radius: 16px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                }

                .employee-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .avatar-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 12px;
                    font-weight: 600;
                }

                .employee-name {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .employee-code {
                    font-size: 10px;
                    color: #94a3b8;
                }

                .placeholder {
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

                .employee-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px;
                    cursor: pointer;
                }

                .employee-item:hover {
                    background: #f8fafc;
                }

                .employee-item.selected {
                    background: #eff6ff;
                }

                .employee-avatar.small {
                    width: 36px;
                    height: 36px;
                    border-radius: 18px;
                }

                .employee-dept {
                    font-size: 10px;
                    color: #3b82f6;
                    margin-top: 2px;
                }

                /* Report Container */
                .report-container {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                /* Employee Info Card */
                .employee-info-card {
                    display: flex;
                    gap: 24px;
                    padding: 20px;
                    background: #f8fafc;
                    border-radius: 16px;
                    margin-bottom: 24px;
                }

                .employee-avatar-large {
                    width: 80px;
                    height: 80px;
                    border-radius: 40px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                }

                .employee-avatar-large img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .avatar-placeholder-large {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 32px;
                    font-weight: 600;
                }

                .employee-details {
                    flex: 1;
                }

                .employee-details h2 {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0 0 8px 0;
                }

                .employee-meta {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .employee-meta .code {
                    font-size: 12px;
                    color: #94a3b8;
                }

                .employee-meta .status {
                    font-size: 11px;
                    padding: 2px 10px;
                    border-radius: 20px;
                    font-weight: 500;
                }

                .employee-contact {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .employee-contact div {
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

                /* Stats Mini Grid */
                .stats-mini-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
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
                    font-size: 28px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .stat-mini-label {
                    font-size: 11px;
                    color: #64748b;
                    margin-top: 4px;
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

                .chart-card h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 16px;
                }

                /* Attendance Breakdown */
                .attendance-breakdown {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-bottom: 20px;
                }

                .breakdown-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .breakdown-label {
                    width: 100px;
                    font-size: 12px;
                    color: #64748b;
                }

                .breakdown-bar {
                    flex: 1;
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .breakdown-fill {
                    height: 100%;
                    border-radius: 4px;
                }

                .breakdown-fill.green { background: #10b981; }
                .breakdown-fill.red { background: #ef4444; }
                .breakdown-fill.blue { background: #3b82f6; }

                .breakdown-value {
                    width: 60px;
                    font-size: 12px;
                    font-weight: 500;
                    color: #1e293b;
                }

                /* Strengths & Weaknesses */
                .strengths-section, .weaknesses-section {
                    margin-top: 20px;
                    padding: 16px;
                    border-radius: 12px;
                }

                .strengths-section {
                    background: #ecfdf5;
                }

                .weaknesses-section {
                    background: #fffbeb;
                }

                .strengths-section h4, .weaknesses-section h4 {
                    font-size: 13px;
                    font-weight: 600;
                    margin: 0 0 8px 0;
                }

                .strengths-section h4 { color: #059669; }
                .weaknesses-section h4 { color: #d97706; }

                .strengths-section ul, .weaknesses-section ul {
                    margin: 0;
                    padding-left: 20px;
                }

                .strengths-section li, .weaknesses-section li {
                    font-size: 12px;
                    margin-bottom: 4px;
                }

                .strengths-section li { color: #065f46; }
                .weaknesses-section li { color: #92400e; }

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
                    .stats-mini-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    
                    .charts-row {
                        grid-template-columns: 1fr;
                    }
                    
                    .employee-contact {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .employee-report-page {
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

                    .employee-info-card {
                        flex-direction: column;
                        text-align: center;
                    }

                    .employee-contact div {
                        justify-content: center;
                    }

                    .stats-mini-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
}