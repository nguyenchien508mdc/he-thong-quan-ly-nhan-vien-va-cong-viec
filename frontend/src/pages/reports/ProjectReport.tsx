// frontend/src/pages/reports/ProjectReport.tsx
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
    FolderKanban,
    Users,
    DollarSign,
    Calendar,
    TrendingUp,
    Clock,
    CheckCircle,
    AlertCircle,
    FileText,
    BarChart3,
    PieChart as PieChartIcon,
    Award,
    Flag,
    Pause,
    Archive,
    DownloadCloud,
    Printer
} from 'lucide-react';

// APIs
import * as ProjectAPI from '@/api/project.api';
import * as DepartmentAPI from '@/api/department.api';
import * as EmployeeAPI from '@/api/employee.api';
import * as TaskAPI from '@/api/task.api';
import * as AssignmentAPI from '@/api/assignment.api';
import * as TaskProgressAPI from '@/api/taskProgress.api';

// Components
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';
import LineChart from '@/components/charts/LineChart';
import ProgressChart from '@/components/charts/ProgressChart';

// Types
import type { Project, Department, Employee, Task, Assignment } from '@/types';

// ============================
// TYPES
// ============================
interface ProjectReportData {
    project: Project;
    departmentName: string;
    managerName: string;

    // Task Statistics
    taskStats: {
        total: number;
        completed: number;
        inProgress: number;
        reviewing: number;
        pending: number;
        cancelled: number;
        overdue: number;
        completionRate: number;
        byPriority: Array<{ priority: string; count: number }>;
        byStatus: Array<{ status: string; count: number }>;
        monthlyTrend: Array<{ month: string; completed: number; assigned: number }>;
    };

    // Time Tracking
    timeStats: {
        estimatedHours: number;
        actualHours: number;
        variance: number;
        variancePercent: number;
        efficiency: number;
        byMember: Array<{ memberId: number; memberName: string; estimated: number; actual: number; efficiency: number }>;
    };

    // Team Statistics
    teamStats: {
        totalMembers: number;
        byRole: Array<{ role: string; count: number }>;
        topContributors: Array<{ memberId: number; memberName: string; tasksCompleted: number; hoursSpent: number }>;
    };

    // Budget Statistics
    budgetStats: {
        budget: number;
        actualCost: number;
        remaining: number;
        usagePercent: number;
        byCategory: Array<{ category: string; amount: number }>;
    };

    // Progress History
    progressHistory: Array<{ date: string; progress: number; tasksCompleted: number }>;
}

interface ReportFilters {
    projectId: string;
    startDate: string;
    endDate: string;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    planning: { label: 'Lên kế hoạch', color: '#8b5cf6', bg: '#f5f3ff' },
    active: { label: 'Đang triển khai', color: '#3b82f6', bg: '#eff6ff' },
    on_hold: { label: 'Tạm dừng', color: '#f59e0b', bg: '#fffbeb' },
    completed: { label: 'Hoàn thành', color: '#10b981', bg: '#ecfdf5' },
    cancelled: { label: 'Đã hủy', color: '#ef4444', bg: '#fef2f2' },
    archived: { label: 'Lưu trữ', color: '#64748b', bg: '#f1f5f9' }
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    low: { label: 'Thấp', color: '#10b981', bg: '#ecfdf5' },
    medium: { label: 'Trung bình', color: '#3b82f6', bg: '#eff6ff' },
    high: { label: 'Cao', color: '#f59e0b', bg: '#fffbeb' },
    urgent: { label: 'Khẩn cấp', color: '#dc2626', bg: '#fef2f2' }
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
// PROJECT SELECTOR
// ============================
interface ProjectSelectorProps {
    projects: Project[];
    selectedId: string;
    onSelect: (id: string) => void;
    loading: boolean;
}

const ProjectSelector = ({ projects, selectedId, onSelect, loading }: ProjectSelectorProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    const filteredProjects = projects.filter(proj =>
        proj.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        proj.project_code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedProject = projects.find(proj => proj.id === parseInt(selectedId));

    return (
        <div className="project-selector">
            <label>Chọn dự án <span className="required">*</span></label>
            <div className="selector-wrapper">
                <div className="selector-input" onClick={() => setShowDropdown(!showDropdown)}>
                    {selectedProject ? (
                        <div className="selected-project">
                            <FolderKanban size={16} />
                            <div className="project-info">
                                <div className="project-name">{selectedProject.name}</div>
                                <div className="project-code">{selectedProject.project_code}</div>
                            </div>
                        </div>
                    ) : (
                        <div className="placeholder">Chọn dự án...</div>
                    )}
                    <ChevronDown size={16} className="dropdown-icon" />
                </div>

                {showDropdown && (
                    <div className="dropdown-list">
                        <div className="search-box">
                            <Search size={14} />
                            <input
                                type="text"
                                placeholder="Tìm kiếm dự án..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="projects-list">
                            {loading ? (
                                <div className="loading-item">Đang tải...</div>
                            ) : filteredProjects.length === 0 ? (
                                <div className="empty-item">Không tìm thấy dự án</div>
                            ) : (
                                filteredProjects.map(proj => (
                                    <div
                                        key={proj.id}
                                        className={`project-item ${selectedId === String(proj.id) ? 'selected' : ''}`}
                                        onClick={() => {
                                            onSelect(String(proj.id));
                                            setShowDropdown(false);
                                            setSearchTerm('');
                                        }}
                                    >
                                        <FolderKanban size={14} />
                                        <div className="project-info">
                                            <div className="project-name">{proj.name}</div>
                                            <div className="project-code">{proj.project_code}</div>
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
interface ProjectHeaderProps {
    project: Project;
    departmentName: string;
    managerName: string;
}

const ProjectHeader = ({ project, departmentName, managerName }: ProjectHeaderProps) => {
    const statusConfig = STATUS_CONFIG[project.status ?? 'planning'] || STATUS_CONFIG.planning;
    const priorityConfig = PRIORITY_CONFIG[project.priority ?? 'medium'] || PRIORITY_CONFIG.medium;
    const isOverdue = project.end_date && new Date(project.end_date) < new Date() && project.status !== 'completed';

    return (
        <div className="project-header-card">
            <div className="project-icon-large">
                <FolderKanban size={48} />
            </div>
            <div className="project-info">
                <h2>{project.name}</h2>
                <div className="project-meta">
                    <span className="code">Mã: {project.project_code}</span>
                    <span className="status" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.label}
                    </span>
                    <span className="priority" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                        {priorityConfig.label}
                    </span>
                    {isOverdue && <span className="overdue">Quá hạn</span>}
                </div>
                <div className="project-details">
                    <div><Building2 size={14} /> Phòng ban: {departmentName}</div>
                    <div><User size={14} /> Quản lý: {managerName}</div>
                    <div><Calendar size={14} /> Thời gian: {project.start_date ? new Date(project.start_date).toLocaleDateString('vi-VN') : '—'} → {project.end_date ? new Date(project.end_date).toLocaleDateString('vi-VN') : '—'}</div>
                    <div><Target size={14} /> Tiến độ: {project.progress_percent || 0}%</div>
                </div>
            </div>
        </div>
    );
};

interface TaskStatsProps {
    data: ProjectReportData['taskStats'];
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

            <div className="charts-row">
                <div className="chart-card">
                    <h4>Phân bố theo trạng thái</h4>
                    <PieChart
                        data={data.byStatus.map(s => ({
                            name: s.status === 'completed' ? 'Hoàn thành' :
                                s.status === 'in_progress' ? 'Đang làm' :
                                    s.status === 'reviewing' ? 'Đang review' :
                                        s.status === 'pending' ? 'Chờ xử lý' : 'Đã hủy',
                            value: s.count
                        }))}
                        height={250}
                        showLegend={true}
                    />
                </div>
                <div className="chart-card">
                    <h4>Phân bố theo độ ưu tiên</h4>
                    <PieChart
                        data={data.byPriority.map(p => ({
                            name: p.priority === 'urgent' ? 'Khẩn cấp' :
                                p.priority === 'high' ? 'Cao' :
                                    p.priority === 'medium' ? 'Trung bình' : 'Thấp',
                            value: p.count
                        }))}
                        height={250}
                        showLegend={true}
                    />
                </div>
            </div>

            <div className="chart-card full-width">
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

interface TimeStatsProps {
    data: ProjectReportData['timeStats'];
}

const TimeStatsComponent = ({ data }: TimeStatsProps) => {
    const varianceClass = data.variance >= 0 ? 'positive' : 'negative';
    const varianceText = data.variance >= 0 ? `+${data.variance.toFixed(1)}h` : `${data.variance.toFixed(1)}h`;

    return (
        <div className="report-section">
            <h3>
                <Clock size={18} />
                Theo dõi thời gian
            </h3>

            <div className="time-summary">
                <div className="time-card">
                    <div className="time-label">Giờ dự kiến</div>
                    <div className="time-value">{data.estimatedHours.toFixed(1)}h</div>
                </div>
                <div className="time-card">
                    <div className="time-label">Giờ thực tế</div>
                    <div className="time-value">{data.actualHours.toFixed(1)}h</div>
                </div>
                <div className="time-card">
                    <div className="time-label">Chênh lệch</div>
                    <div className={`time-value ${varianceClass}`}>{varianceText}</div>
                </div>
                <div className="time-card">
                    <div className="time-label">Hiệu suất</div>
                    <div className="time-value">{data.efficiency.toFixed(1)}%</div>
                </div>
            </div>

            <div className="chart-card full-width">
                <h4>Phân bố thời gian theo thành viên</h4>
                <BarChart
                    data={data.byMember.slice(0, 10)}
                    xKey="memberName"
                    series={[
                        { key: "estimated", name: "Giờ dự kiến", color: "#94a3b8" },
                        { key: "actual", name: "Giờ thực tế", color: "#3b82f6" }
                    ]}
                    height={350}
                />
            </div>

            <div className="efficiency-list">
                <h4>Hiệu suất thành viên</h4>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Thành viên</th>
                                <th>Giờ dự kiến</th>
                                <th>Giờ thực tế</th>
                                <th>Hiệu suất</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.byMember.map(member => (
                                <tr key={member.memberId}>
                                    <td className="member-name">{member.memberName}</td>
                                    <td>{member.estimated.toFixed(1)}h</td>
                                    <td>{member.actual.toFixed(1)}h</td>
                                    <td>
                                        <div className="efficiency-cell">
                                            <div className="progress-bar">
                                                <div className="progress-fill" style={{ width: `${Math.min(member.efficiency, 100)}%`, background: member.efficiency >= 90 ? '#10b981' : member.efficiency >= 70 ? '#f59e0b' : '#ef4444' }} />
                                            </div>
                                            <span>{member.efficiency.toFixed(1)}%</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

interface TeamStatsProps {
    data: ProjectReportData['teamStats'];
}

const TeamStatsComponent = ({ data }: TeamStatsProps) => {
    const roleLabels: Record<string, string> = {
        leader: 'Trưởng nhóm',
        member: 'Thành viên',
        reviewer: 'Người review',
        supporter: 'Hỗ trợ',
        observer: 'Quan sát'
    };

    return (
        <div className="report-section">
            <h3>
                <Users size={18} />
                Thành viên dự án
            </h3>

            <div className="stats-mini-grid">
                <div className="stat-mini-card">
                    <div className="stat-mini-value">{data.totalMembers}</div>
                    <div className="stat-mini-label">Tổng thành viên</div>
                </div>
                {data.byRole.map(role => (
                    <div key={role.role} className="stat-mini-card">
                        <div className="stat-mini-value">{role.count}</div>
                        <div className="stat-mini-label">{roleLabels[role.role] || role.role}</div>
                    </div>
                ))}
            </div>

            <div className="top-contributors">
                <h4>Top đóng góp</h4>
                <div className="contributors-list">
                    {data.topContributors.map((contributor, idx) => (
                        <div key={contributor.memberId} className="contributor-item">
                            <div className="contributor-rank">{idx + 1}</div>
                            <div className="contributor-name">{contributor.memberName}</div>
                            <div className="contributor-stats">
                                <span><CheckCircle size={12} /> {contributor.tasksCompleted} tasks</span>
                                <span><Clock size={12} /> {contributor.hoursSpent.toFixed(1)}h</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

interface BudgetStatsProps {
    data: ProjectReportData['budgetStats'];
}

const BudgetStatsComponent = ({ data }: BudgetStatsProps) => {
    return (
        <div className="report-section">
            <h3>
                <DollarSign size={18} />
                Ngân sách & Chi phí
            </h3>

            <div className="budget-summary">
                <div className="budget-card">
                    <div className="budget-label">Ngân sách dự kiến</div>
                    <div className="budget-value">{data.budget.toLocaleString('vi-VN')}đ</div>
                </div>
                <div className="budget-card">
                    <div className="budget-label">Chi phí thực tế</div>
                    <div className="budget-value actual">{data.actualCost.toLocaleString('vi-VN')}đ</div>
                </div>
                <div className="budget-card">
                    <div className="budget-label">Còn lại</div>
                    <div className="budget-value remaining">{data.remaining.toLocaleString('vi-VN')}đ</div>
                </div>
            </div>

            <div className="usage-section">
                <div className="usage-header">
                    <span>Sử dụng ngân sách</span>
                    <span className="usage-value">{data.usagePercent.toFixed(1)}%</span>
                </div>
                <div className="usage-bar">
                    <div className="usage-fill" style={{ width: `${Math.min(data.usagePercent, 100)}%`, background: data.usagePercent > 100 ? '#dc2626' : '#10b981' }} />
                </div>
            </div>

            {data.byCategory.length > 0 && (
                <div className="chart-card">
                    <h4>Phân bố chi phí theo hạng mục</h4>
                    <PieChart
                        data={data.byCategory.map(c => ({ name: c.category, value: c.amount }))}
                        height={300}
                        showLegend={true}
                    />
                </div>
            )}
        </div>
    );
};

interface ProgressHistoryProps {
    data: ProjectReportData['progressHistory'];
    currentProgress: number;
}

const ProgressHistoryComponent = ({ data, currentProgress }: ProgressHistoryProps) => {
    return (
        <div className="report-section">
            <h3>
                <TrendingUp size={18} />
                Lịch sử tiến độ
            </h3>

            <div className="chart-card full-width">
                <LineChart
                    data={data}
                    xKey="date"
                    series={[
                        { key: "progress", name: "Tiến độ (%)", color: "#3b82f6" },
                        { key: "tasksCompleted", name: "Số task hoàn thành", color: "#10b981" }
                    ]}
                    height={350}
                />
            </div>

            <div className="history-table">
                <h4>Chi tiết cập nhật</h4>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Ngày cập nhật</th>
                                <th>Tiến độ</th>
                                <th>Task hoàn thành</th>
                                <th>Thay đổi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((item, idx) => {
                                const prevProgress = idx > 0 ? data[idx - 1].progress : 0;
                                const change = item.progress - prevProgress;
                                return (
                                    <tr key={idx}>
                                        <td>{new Date(item.date).toLocaleDateString('vi-VN')}</td>
                                        <td>
                                            <div className="progress-cell">
                                                <div className="progress-bar">
                                                    <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                                                </div>
                                                <span>{item.progress}%</span>
                                            </div>
                                        </td>
                                        <td>{item.tasksCompleted}</td>
                                        <td className={change >= 0 ? 'positive' : 'negative'}>
                                            {change >= 0 ? `+${change}%` : `${change}%`}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

// Helper components
const Building2 = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2h-5v-7H9v7H4a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>;
const User = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>;
const Target = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg>;
const ChevronDown = (props: any) => <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9" /></svg>;

// ============================
// EXPORT FUNCTION
// ============================
const exportToCSV = (data: ProjectReportData, dateRange: { startDate: string; endDate: string }) => {
    const headers = ['Chỉ tiêu', 'Giá trị'];
    const rows = [
        ['Tên dự án', data.project.name],
        ['Mã dự án', data.project.project_code],
        ['Phòng ban', data.departmentName],
        ['Quản lý', data.managerName],
        ['Trạng thái', STATUS_CONFIG[data.project.status ?? 'planning']?.label || data.project.status],
        ['--- CÔNG VIỆC ---', ''],
        ['Tổng công việc', data.taskStats.total],
        ['Hoàn thành', data.taskStats.completed],
        ['Đang làm', data.taskStats.inProgress],
        ['Quá hạn', data.taskStats.overdue],
        ['Tỷ lệ hoàn thành (%)', data.taskStats.completionRate],
        ['--- THỜI GIAN ---', ''],
        ['Giờ dự kiến (h)', data.timeStats.estimatedHours.toFixed(1)],
        ['Giờ thực tế (h)', data.timeStats.actualHours.toFixed(1)],
        ['Hiệu suất (%)', data.timeStats.efficiency.toFixed(1)],
        ['--- NGÂN SÁCH ---', ''],
        ['Ngân sách (đ)', data.budgetStats.budget],
        ['Chi phí thực tế (đ)', data.budgetStats.actualCost],
        ['Sử dụng ngân sách (%)', data.budgetStats.usagePercent.toFixed(1)],
        ['--- TIẾN ĐỘ ---', ''],
        ['Tiến độ hiện tại (%)', data.project.progress_percent || 0]
    ];

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `bao_cao_du_an_${data.project.project_code}_${dateRange.startDate}_${dateRange.endDate}.csv`);
    link.click();
    URL.revokeObjectURL(url);
};

// ============================
// MAIN COMPONENT
// ============================
export default function ProjectReport() {
    const navigate = useNavigate();
    // const { isAdmin, isHR, isManager } = useUserRole();

    const [projects, setProjects] = useState<Project[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [reportData, setReportData] = useState<ProjectReportData | null>(null);
    const [loading, setLoading] = useState(false);
    const [loadingProjects, setLoadingProjects] = useState(true);
    const [filters, setFilters] = useState<ReportFilters>({
        projectId: '',
        startDate: getDefaultDateRange().startDate,
        endDate: getDefaultDateRange().endDate
    });

    // Fetch projects
    useEffect(() => {
        const fetchProjects = async () => {
            try {
                const data = await ProjectAPI.getAllProjects();
                setProjects(data);
            } catch (error) {
                console.error('Failed to fetch projects:', error);
            } finally {
                setLoadingProjects(false);
            }
        };
        fetchProjects();
    }, []);

    const generateReport = useCallback(async () => {
        if (!filters.projectId) {
            alert('Vui lòng chọn dự án');
            return;
        }

        setLoading(true);
        try {
            const projectId = parseInt(filters.projectId);
            const startDate = filters.startDate;
            const endDate = filters.endDate;

            const [projectData, departmentsData, employeesData, tasksData, assignmentsData, progressData]: any[] = await Promise.all([
                ProjectAPI.getProjectById(String(projectId)),
                DepartmentAPI.getAllDepartments(),
                EmployeeAPI.getAllEmployees(),
                TaskAPI.getTasksByProject(String(projectId)),
                AssignmentAPI.getAssignmentsByTask(String(projectId)),
                ProjectAPI.getProgressHistory(String(projectId))
            ]);

            const department = departmentsData.data.find((d: any) => d.id === projectData.data.departmentId);
            const manager = employeesData.data.find((e: any) => e.id === projectData.data.managerId);

            // Filter tasks by date range
            const filteredTasks = tasksData.data.filter((t: Task) =>
                (!t.created_at || (new Date(t.created_at) >= new Date(startDate) && new Date(t.created_at) <= new Date(endDate)))
            );

            // Task statistics
            const completedTasks = filteredTasks.filter((t: Task) => t.status === 'completed').length;
            const inProgressTasks = filteredTasks.filter((t: Task) => t.status === 'in_progress').length;
            const reviewingTasks = filteredTasks.filter((t: Task) => t.status === 'reviewing').length;
            const pendingTasks = filteredTasks.filter((t: Task) => t.status === 'pending' || t.status === 'assigned').length;
            const cancelledTasks = filteredTasks.filter((t: Task) => t.status === 'cancelled').length;
            const overdueTasks = filteredTasks.filter((t: Task) =>
                t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
            ).length;

            const priorityCount = { low: 0, medium: 0, high: 0, urgent: 0 };
            const statusCount = { completed: 0, in_progress: 0, reviewing: 0, pending: 0, cancelled: 0 };

            filteredTasks.forEach((t: Task) => {
                if (t.priority) priorityCount[t.priority as keyof typeof priorityCount]++;
                if (t.status) statusCount[t.status as keyof typeof statusCount]++;
            });

            // Monthly task trend
            const monthlyTaskTrend: Record<string, { assigned: number; completed: number }> = {};
            filteredTasks.forEach((t: Task) => {
                if (t.created_at) {
                    const month = formatMonth(new Date(t.created_at));
                    if (!monthlyTaskTrend[month]) monthlyTaskTrend[month] = { assigned: 0, completed: 0 };
                    monthlyTaskTrend[month].assigned++;
                    if (t.status === 'completed') monthlyTaskTrend[month].completed++;
                }
            });

            // Time tracking
            let totalEstimated = 0;
            let totalActual = 0;
            const memberTimeMap = new Map<number, { estimated: number; actual: number }>();

            filteredTasks.forEach((t: Task) => {
                totalEstimated += t.estimated_hours || 0;
                totalActual += t.actual_hours || 0;
                if (t.assignee_id) {
                    const current = memberTimeMap.get(t.assignee_id) || { estimated: 0, actual: 0 };
                    memberTimeMap.set(t.assignee_id, {
                        estimated: current.estimated + (t.estimated_hours || 0),
                        actual: current.actual + (t.actual_hours || 0)
                    });
                }
            });

            const variance = totalActual - totalEstimated;
            const efficiency = totalEstimated > 0 ? (totalEstimated / totalActual) * 100 : 0;

            const memberTimeStats = Array.from(memberTimeMap.entries()).map(([id, times]) => {
                const emp = employeesData.data.find((e: any) => e.id === id);
                const memberEfficiency = times.estimated > 0 ? (times.estimated / times.actual) * 100 : 0;
                return {
                    memberId: id,
                    memberName: emp?.full_name || `NV-${id}`,
                    estimated: times.estimated,
                    actual: times.actual,
                    efficiency: memberEfficiency
                };
            }).sort((a, b) => b.actual - a.actual);

            // Team statistics
            const roleCount: Record<string, number> = {};
            assignmentsData.data.forEach((a: Assignment) => {
                roleCount[a.role] = (roleCount[a.role] || 0) + 1;
            });

            const taskCountByMember = new Map<number, { completed: number; hours: number }>();
            filteredTasks.forEach((t: Task) => {
                if (t.assignee_id && t.status === 'completed') {
                    const current = taskCountByMember.get(t.assignee_id) || { completed: 0, hours: 0 };
                    taskCountByMember.set(t.assignee_id, {
                        completed: current.completed + 1,
                        hours: current.hours + (t.actual_hours || 0)
                    });
                }
            });

            const topContributors = Array.from(taskCountByMember.entries())
                .map(([id, data]) => {
                    const emp = employeesData.data.find((e: any) => e.id === id);
                    return {
                        memberId: id,
                        memberName: emp?.full_name || `NV-${id}`,
                        tasksCompleted: data.completed,
                        hoursSpent: data.hours
                    };
                })
                .sort((a, b) => b.tasksCompleted - a.tasksCompleted)
                .slice(0, 10);

            // Budget statistics
            const budgetUsage = projectData.data.budget && projectData.data.actualCost
                ? (projectData.data.actualCost / projectData.data.budget) * 100
                : 0;

            // Progress history
            const progressHistory = progressData || [];

            setReportData({
                project: projectData.data,
                departmentName: department?.name || '—',
                managerName: manager?.full_name || '—',
                taskStats: {
                    total: filteredTasks.length,
                    completed: completedTasks,
                    inProgress: inProgressTasks,
                    reviewing: reviewingTasks,
                    pending: pendingTasks,
                    cancelled: cancelledTasks,
                    overdue: overdueTasks,
                    completionRate: filteredTasks.length > 0 ? Math.round((completedTasks / filteredTasks.length) * 100) : 0,
                    byPriority: Object.entries(priorityCount).map(([priority, count]) => ({ priority, count })),
                    byStatus: Object.entries(statusCount).map(([status, count]) => ({ status, count })),
                    monthlyTrend: Object.entries(monthlyTaskTrend).map(([month, data]) => ({ month, ...data }))
                },
                timeStats: {
                    estimatedHours: totalEstimated,
                    actualHours: totalActual,
                    variance,
                    variancePercent: totalEstimated > 0 ? (variance / totalEstimated) * 100 : 0,
                    efficiency: Math.min(efficiency, 100),
                    byMember: memberTimeStats
                },
                teamStats: {
                    totalMembers: assignmentsData.data.length,
                    byRole: Object.entries(roleCount).map(([role, count]) => ({ role, count })),
                    topContributors
                },
                budgetStats: {
                    budget: projectData.data.budget || 0,
                    actualCost: projectData.data.actual_cost || 0,
                    remaining: (projectData.data.budget || 0) - (projectData.data.actual_cost || 0),
                    usagePercent: budgetUsage,
                    byCategory: []
                },
                progressHistory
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

    const selectedProject = projects.find(p => p.id === parseInt(filters.projectId));

    return (
        <div className="project-report-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/reports')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Báo cáo dự án</h1>
                        <p>Báo cáo chi tiết về tiến độ, công việc, ngân sách và hiệu suất dự án</p>
                    </div>
                </div>
            </div>

            {/* Filter Section */}
            <div className="filter-section">
                <div className="filter-row">
                    <ProjectSelector
                        projects={projects}
                        selectedId={filters.projectId}
                        onSelect={(id) => setFilters({ ...filters, projectId: id })}
                        loading={loadingProjects}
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
                    <ProjectHeader
                        project={reportData.project}
                        departmentName={reportData.departmentName}
                        managerName={reportData.managerName}
                    />
                    <TaskStatsComponent data={reportData.taskStats} />
                    <TimeStatsComponent data={reportData.timeStats} />
                    <TeamStatsComponent data={reportData.teamStats} />
                    <BudgetStatsComponent data={reportData.budgetStats} />
                    <ProgressHistoryComponent
                        data={reportData.progressHistory}
                        currentProgress={reportData.project.progress_percent || 0}
                    />
                </div>
            ) : (
                <div className="empty-state">
                    <FolderKanban size={64} />
                    <h3>Chưa có dữ liệu</h3>
                    <p>Vui lòng chọn dự án và nhấn "Tạo báo cáo"</p>
                </div>
            )}

            <style>{`
                .project-report-page {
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

                /* Project Selector */
                .project-selector {
                    min-width: 280px;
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

                .selected-project {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .project-info {
                    display: flex;
                    flex-direction: column;
                }

                .project-name {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .project-code {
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

                .project-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px;
                    cursor: pointer;
                }

                .project-item:hover {
                    background: #f8fafc;
                }

                .project-item.selected {
                    background: #eff6ff;
                }

                /* Report Container */
                .report-container {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                /* Project Header */
                .project-header-card {
                    display: flex;
                    gap: 24px;
                    padding: 20px;
                    background: linear-gradient(135deg, #667eea15, #764ba215);
                    border-radius: 16px;
                    margin-bottom: 24px;
                }

                .project-icon-large {
                    width: 80px;
                    height: 80px;
                    background: white;
                    border-radius: 40px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #667eea;
                }

                .project-info {
                    flex: 1;
                }

                .project-info h2 {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0 0 8px 0;
                }

                .project-meta {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 12px;
                    flex-wrap: wrap;
                }

                .project-meta .code {
                    font-size: 12px;
                    color: #94a3b8;
                }

                .project-meta .status, .project-meta .priority {
                    font-size: 11px;
                    padding: 2px 10px;
                    border-radius: 20px;
                    font-weight: 500;
                }

                .project-meta .overdue {
                    font-size: 11px;
                    padding: 2px 10px;
                    background: #fef2f2;
                    color: #dc2626;
                    border-radius: 20px;
                }

                .project-details {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .project-details div {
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

                /* Time Summary */
                .time-summary {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .time-card {
                    text-align: center;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .time-label {
                    font-size: 11px;
                    color: #64748b;
                    margin-bottom: 4px;
                }

                .time-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .time-value.positive {
                    color: #10b981;
                }

                .time-value.negative {
                    color: #dc2626;
                }

                /* Efficiency List */
                .efficiency-list {
                    margin-top: 20px;
                }

                .efficiency-list h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 12px;
                }

                .efficiency-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-width: 100px;
                }

                /* Top Contributors */
                .top-contributors {
                    margin-top: 20px;
                }

                .top-contributors h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 12px;
                }

                .contributors-list {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }

                .contributor-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 10px 12px;
                    background: #f8fafc;
                    border-radius: 10px;
                }

                .contributor-rank {
                    width: 28px;
                    height: 28px;
                    background: #e2e8f0;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 600;
                    font-size: 12px;
                    color: #64748b;
                }

                .contributor-name {
                    flex: 1;
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .contributor-stats {
                    display: flex;
                    gap: 16px;
                    font-size: 11px;
                    color: #64748b;
                }

                .contributor-stats span {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }

                /* Budget Summary */
                .budget-summary {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                    margin-bottom: 20px;
                }

                .budget-card {
                    text-align: center;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .budget-label {
                    font-size: 11px;
                    color: #64748b;
                    margin-bottom: 4px;
                }

                .budget-value {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .budget-value.actual {
                    color: #3b82f6;
                }

                .budget-value.remaining {
                    color: #10b981;
                }

                .usage-section {
                    margin-bottom: 20px;
                }

                .usage-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .usage-value {
                    font-weight: 600;
                    color: #3b82f6;
                }

                .usage-bar {
                    height: 8px;
                    background: #e2e8f0;
                    border-radius: 6px;
                    overflow: hidden;
                }

                .usage-fill {
                    height: 100%;
                    border-radius: 6px;
                }

                /* Progress Cell */
                .progress-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-width: 100px;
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
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 4px;
                }

                /* History Table */
                .history-table {
                    margin-top: 20px;
                }

                .history-table h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 12px;
                }

                .table-wrapper {
                    overflow-x: auto;
                }

                .data-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .data-table th {
                    text-align: left;
                    padding: 10px 12px;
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

                .positive {
                    color: #10b981;
                    font-weight: 500;
                }

                .negative {
                    color: #dc2626;
                    font-weight: 500;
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
                    
                    .stats-mini-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    
                    .time-summary {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    
                    .budget-summary {
                        grid-template-columns: 1fr;
                    }
                    
                    .charts-row {
                        grid-template-columns: 1fr;
                    }
                    
                    .project-details {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .project-report-page {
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

                    .project-header-card {
                        flex-direction: column;
                        text-align: center;
                    }

                    .project-details div {
                        justify-content: center;
                    }

                    .stats-grid {
                        grid-template-columns: 1fr;
                    }

                    .stats-mini-grid {
                        grid-template-columns: 1fr;
                    }

                    .time-summary {
                        grid-template-columns: 1fr;
                    }

                    .contributor-item {
                        flex-direction: column;
                        text-align: center;
                    }

                    .contributor-stats {
                        justify-content: center;
                    }
                }
            `}</style>
        </div>
    );
}