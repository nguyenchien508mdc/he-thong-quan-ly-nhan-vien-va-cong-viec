// frontend\src\pages\employees\EmployeeDetail.tsx
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    User,
    Briefcase,
    DollarSign,
    FolderKanban,
    CheckSquare,
    Calendar as CalendarIcon,
    Clock,
    Star,
    Laptop,
    Edit2,
    Mail,
    Phone,
    MapPin,
    Cake,
    Heart,
    Building2,
    FileText,
    CreditCard,
    Hash,
    Download,
    Eye,
    ChevronLeft,
    ChevronRight,
    TrendingUp,
    Award,
    CheckCircle,
    AlertCircle,
    XCircle
} from 'lucide-react';

// APIs
import * as EmployeeAPI from '@/api/employee.api';
import * as DepartmentAPI from '@/api/department.api';
import * as ProjectAPI from '@/api/project.api';
import * as TaskAPI from '@/api/task.api';
import * as LeaveAPI from '@/api/leave.api';
import * as AttendanceAPI from '@/api/attendance.api';
import * as PerformanceReviewAPI from '@/api/performanceReview.api';
import * as AssetAPI from '@/api/asset.api';

// Types
import type { Employee, Department, Project, Task, Leave, Attendance, PerformanceReview, Asset } from '@/types';

// ============================
// TYPES
// ============================
type TabType = 'profile' | 'contract' | 'projects' | 'tasks' | 'leaves' | 'attendance' | 'performance' | 'assets';

interface TabConfig {
    id: TabType;
    label: string;
    icon: React.ReactNode;
}

// ============================
// STATUS CONFIG
// ============================
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    active: { label: 'Đang làm', color: '#059669', bg: '#ecfdf5' },
    probation: { label: 'Thử việc', color: '#d97706', bg: '#fffbeb' },
    on_leave: { label: 'Nghỉ phép', color: '#0284c7', bg: '#f0f9ff' },
    resigned: { label: 'Đã nghỉ', color: '#dc2626', bg: '#fef2f2' },
    terminated: { label: 'Bị sa thải', color: '#991b1b', bg: '#fef2f2' }
};

const CONTRACT_TYPE_CONFIG: Record<string, { label: string; color: string }> = {
    official: { label: 'Chính thức', color: '#059669' },
    probation: { label: 'Thử việc', color: '#d97706' },
    parttime: { label: 'Bán thời gian', color: '#3b82f6' },
    contractor: { label: 'Thầu khoán', color: '#8b5cf6' }
};

// ============================
// AVATAR COMPONENT
// ============================
const EmployeeAvatar = ({ employee, size = 'lg' }: { employee: Employee; size?: 'sm' | 'md' | 'lg' }) => {
    const sizeClass = size === 'sm' ? 'w-10 h-10' : size === 'md' ? 'w-16 h-16' : 'w-24 h-24';
    const textSize = size === 'sm' ? 'text-sm' : size === 'md' ? 'text-xl' : 'text-3xl';

    if (employee.avatar_url) {
        return (
            <img
                src={employee.avatar_url}
                alt={employee.full_name}
                className={`${sizeClass} rounded-full object-cover`}
            />
        );
    }

    const initials = employee.full_name
        ?.split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || '?';

    const colors = ['#667eea', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899'];
    const colorIndex = (employee.full_name?.length || 0) % colors.length;

    return (
        <div
            className={`${sizeClass} rounded-full flex items-center justify-center text-white font-medium ${textSize}`}
            style={{ background: colors[colorIndex] }}
        >
            {initials}
        </div>
    );
};

// ============================
// STATS CARD COMPONENT
// ============================
interface StatsCardProps {
    label: string;
    value: string | number;
    icon: React.ReactNode;
    color: string;
}

const StatsCard = ({ label, value, icon, color }: StatsCardProps) => (
    <div className="stats-card">
        <div className="stats-card-icon" style={{ background: `${color}15`, color }}>
            {icon}
        </div>
        <div className="stats-card-info">
            <span className="stats-card-value">{value}</span>
            <span className="stats-card-label">{label}</span>
        </div>
    </div>
);

// ============================
// INFO ROW COMPONENT
// ============================
interface InfoRowProps {
    icon: React.ReactNode;
    label: string;
    value: string | React.ReactNode;
}

const InfoRow = ({ icon, label, value }: InfoRowProps) => (
    <div className="info-row">
        <div className="info-row-icon">{icon}</div>
        <div className="info-row-content">
            <span className="info-row-label">{label}</span>
            <span className="info-row-value">{value || '—'}</span>
        </div>
    </div>
);

// ============================
// PROFILE TAB
// ============================
interface ProfileTabProps {
    employee: any;
    departmentName: string;
}

const ProfileTab = ({ employee, departmentName }: ProfileTabProps) => {
    const statusConfig = STATUS_CONFIG[employee.status] || STATUS_CONFIG.active;

    return (
        <div className="profile-tab">
            <div className="profile-header">
                <EmployeeAvatar employee={employee} size="lg" />
                <div className="profile-header-info">
                    <h2>{employee.fullName}</h2>
                    <p className="profile-code">{employee.employeeCode}</p>
                    <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.label}
                    </span>
                </div>
            </div>

            <div className="profile-grid">
                <div className="profile-section">
                    <h3>
                        <User size={16} />
                        Thông tin cá nhân
                    </h3>
                    <div className="info-grid">
                        <InfoRow icon={<Mail size={14} />} label="Email" value={employee.email} />
                        <InfoRow icon={<Phone size={14} />} label="Số điện thoại" value={employee.phone} />
                        <InfoRow icon={<Cake size={14} />} label="Ngày sinh" value={employee.birthday ? new Date(employee.birthday).toLocaleDateString('vi-VN') : '—'} />
                        <InfoRow icon={<Heart size={14} />} label="Giới tính" value={employee.gender === 'male' ? 'Nam' : employee.gender === 'female' ? 'Nữ' : 'Khác'} />
                        <InfoRow icon={<MapPin size={14} />} label="Địa chỉ" value={employee.address} />
                    </div>
                </div>

                <div className="profile-section">
                    <h3>
                        <Briefcase size={16} />
                        Thông tin công việc
                    </h3>
                    <div className="info-grid">
                        <InfoRow icon={<Building2 size={14} />} label="Phòng ban" value={departmentName} />
                        <InfoRow icon={<Briefcase size={14} />} label="Chức vụ" value={employee.position} />
                        <InfoRow icon={<CalendarIcon size={14} />} label="Ngày vào làm" value={employee.join_date ? new Date(employee.joinDate).toLocaleDateString('vi-VN') : '—'} />
                        <InfoRow icon={<User size={14} />} label="Quản lý trực tiếp" value={employee.manager_name || '—'} />
                    </div>
                </div>

                <div className="profile-section">
                    <h3>
                        <FileText size={16} />
                        Kỹ năng
                    </h3>
                    <div className="skills-list">
                        {employee.skills && employee.skills.length > 0 ? (
                            employee.skills.map((skill: string, idx: number) => (
                                <span key={idx} className="skill-tag">{skill}</span>
                            ))
                        ) : (
                            <span className="empty-text">Chưa có kỹ năng nào</span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// ============================
// CONTRACT TAB
// ============================
interface ContractTabProps {
    employee: any;
}

const ContractTab = ({ employee }: ContractTabProps) => {
    const contractType = CONTRACT_TYPE_CONFIG[employee.contract_type] || { label: employee.contract_type || '—', color: '#64748b' };

    return (
        <div className="contract-tab">
            <div className="contract-summary">
                <div className="contract-card">
                    <div className="contract-card-header">
                        <FileText size={20} />
                        <h3>Thông tin hợp đồng hiện tại</h3>
                    </div>
                    <div className="contract-card-body">
                        <div className="contract-row">
                            <span className="contract-label">Loại hợp đồng</span>
                            <span className="contract-value" style={{ color: contractType.color }}>{contractType.label}</span>
                        </div>
                        <div className="contract-row">
                            <span className="contract-label">Ngày ký</span>
                            <span className="contract-value">{employee.join_date ? new Date(employee.join_date).toLocaleDateString('vi-VN') : '—'}</span>
                        </div>
                        <div className="contract-row">
                            <span className="contract-label">Ngày kết thúc</span>
                            <span className="contract-value">{employee.contract_end_date ? new Date(employee.contract_end_date).toLocaleDateString('vi-VN') : 'Không xác định'}</span>
                        </div>
                        <div className="contract-row">
                            <span className="contract-label">Lương cơ bản</span>
                            <span className="contract-value salary">{employee.salary?.toLocaleString('vi-VN')}đ</span>
                        </div>
                    </div>
                </div>

                <div className="contract-card">
                    <div className="contract-card-header">
                        <CreditCard size={20} />
                        <h3>Thông tin thanh toán</h3>
                    </div>
                    <div className="contract-card-body">
                        <div className="contract-row">
                            <span className="contract-label">Số tài khoản</span>
                            <span className="contract-value">{employee.bank_account || '—'}</span>
                        </div>
                        <div className="contract-row">
                            <span className="contract-label">Ngân hàng</span>
                            <span className="contract-value">{employee.bank_name || '—'}</span>
                        </div>
                        <div className="contract-row">
                            <span className="contract-label">Mã số thuế</span>
                            <span className="contract-value">{employee.tax_code || '—'}</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="salary-history">
                <h3>Lịch sử thay đổi lương</h3>
                <div className="history-table-wrapper">
                    <table className="history-table">
                        <thead>
                            <tr>
                                <th>Ngày hiệu lực</th>
                                <th>Lương cũ</th>
                                <th>Lương mới</th>
                                <th>% tăng</th>
                                <th>Lý do</th>
                                <th>Người duyệt</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td colSpan={6} className="empty-row">Chưa có lịch sử thay đổi lương</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

// ============================
// PROJECTS TAB
// ============================
interface ProjectsTabProps {
    employeeId: number;
}

const ProjectsTab = ({ employeeId }: ProjectsTabProps) => {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProjects = async () => {
            try {
                const data: any = await ProjectAPI.getProjectsByManager(String(employeeId));
                setProjects(data.data);
            } catch (error) {
                console.error('Failed to fetch projects:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchProjects();
    }, [employeeId]);

    if (loading) {
        return <div className="tab-loading">Đang tải...</div>;
    }

    if (projects.length === 0) {
        return <div className="empty-state">Chưa tham gia dự án nào</div>;
    }

    return (
        <div className="projects-tab">
            <div className="projects-stats">
                <StatsCard label="Tổng dự án" value={projects.length} icon={<FolderKanban size={18} />} color="#3b82f6" />
                <StatsCard label="Đang triển khai" value={projects.filter(p => p.status === 'active').length} icon={<TrendingUp size={18} />} color="#10b981" />
                <StatsCard label="Hoàn thành" value={projects.filter(p => p.status === 'completed').length} icon={<CheckCircle size={18} />} color="#8b5cf6" />
            </div>
            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Mã dự án</th>
                            <th>Tên dự án</th>
                            <th>Vai trò</th>
                            <th>Trạng thái</th>
                            <th>Tiến độ</th>
                            <th>Ngày bắt đầu</th>
                            <th>Ngày kết thúc</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {projects.map(project => (
                            <tr key={project.id}>
                                <td>{project.project_code}</td>
                                <td className="project-name">{project.name}</td>
                                <td>—</td>
                                <td>
                                    <span className={`status-tag status-${project.status}`}>
                                        {project.status === 'active' ? 'Đang triển khai' :
                                            project.status === 'completed' ? 'Hoàn thành' :
                                                project.status === 'planning' ? 'Lên kế hoạch' : project.status}
                                    </span>
                                </td>
                                <td>
                                    <div className="progress-cell">
                                        <div className="progress-bar">
                                            <div className="progress-fill" style={{ width: `${project.progress_percent || 0}%` }} />
                                        </div>
                                        <span>{project.progress_percent || 0}%</span>
                                    </div>
                                </td>
                                <td>{project.start_date ? new Date(project.start_date).toLocaleDateString('vi-VN') : '—'}</td>
                                <td>{project.end_date ? new Date(project.end_date).toLocaleDateString('vi-VN') : '—'}</td>
                                <td>
                                    <button className="view-btn" onClick={() => window.location.href = `/projects/${project.id}`}>
                                        <Eye size={14} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ============================
// TASKS TAB
// ============================
interface TasksTabProps {
    employeeId: number;
}

const TasksTab = ({ employeeId }: TasksTabProps) => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchTasks = async () => {
            try {
                const data: any = await TaskAPI.getTasksByAssignee(employeeId.toString());
                setTasks(data.data);
            } catch (error) {
                console.error('Failed to fetch tasks:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchTasks();
    }, [employeeId]);

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'completed': return { bg: '#ecfdf5', color: '#059669', label: 'Hoàn thành' };
            case 'in_progress': return { bg: '#eff6ff', color: '#2563eb', label: 'Đang làm' };
            case 'reviewing': return { bg: '#f5f3ff', color: '#7c3aed', label: 'Đang review' };
            case 'pending': return { bg: '#fef3c7', color: '#d97706', label: 'Chờ xử lý' };
            default: return { bg: '#f3f4f6', color: '#6b7280', label: status };
        }
    };

    const getPriorityStyle = (priority: string) => {
        switch (priority) {
            case 'urgent': return { bg: '#fef2f2', color: '#dc2626', label: 'Khẩn cấp' };
            case 'high': return { bg: '#fff7ed', color: '#ea580c', label: 'Cao' };
            case 'medium': return { bg: '#fffbeb', color: '#d97706', label: 'Trung bình' };
            default: return { bg: '#ecfdf5', color: '#059669', label: 'Thấp' };
        }
    };

    if (loading) {
        return <div className="tab-loading">Đang tải...</div>;
    }

    if (tasks.length === 0) {
        return <div className="empty-state">Chưa có công việc nào được giao</div>;
    }

    const stats = {
        total: tasks.length,
        completed: tasks.filter(t => t.status === 'completed').length,
        inProgress: tasks.filter(t => t.status === 'in_progress').length,
        overdue: tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed').length
    };

    return (
        <div className="tasks-tab">
            <div className="tasks-stats">
                <StatsCard label="Tổng công việc" value={stats.total} icon={<CheckSquare size={18} />} color="#3b82f6" />
                <StatsCard label="Hoàn thành" value={stats.completed} icon={<CheckCircle size={18} />} color="#10b981" />
                <StatsCard label="Đang làm" value={stats.inProgress} icon={<Clock size={18} />} color="#f59e0b" />
                <StatsCard label="Quá hạn" value={stats.overdue} icon={<AlertCircle size={18} />} color="#ef4444" />
            </div>
            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Công việc</th>
                            <th>Dự án</th>
                            <th>Độ ưu tiên</th>
                            <th>Trạng thái</th>
                            <th>Hạn</th>
                            <th>Tiến độ</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {tasks.map(task => {
                            const statusStyle = getStatusStyle(task.status || 'pending');
                            const priorityStyle = getPriorityStyle(task.priority || 'medium');
                            const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
                            return (
                                <tr key={task.id}>
                                    <td className="task-name">{task.title}</td>
                                    <td>{task.project_id || '—'}</td>
                                    <td>
                                        <span className="priority-tag" style={{ background: priorityStyle.bg, color: priorityStyle.color }}>
                                            {priorityStyle.label}
                                        </span>
                                    </td>
                                    <td>
                                        <span className="status-tag" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                                            {statusStyle.label}
                                        </span>
                                    </td>
                                    <td className={isOverdue ? 'overdue-date' : ''}>
                                        {task.due_date ? new Date(task.due_date).toLocaleDateString('vi-VN') : '—'}
                                    </td>
                                    <td>
                                        <div className="progress-cell">
                                            <div className="progress-bar">
                                                <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                                            </div>
                                            <span>{task.completion_percent || 0}%</span>
                                        </div>
                                    </td>
                                    <td>
                                        <button className="view-btn" onClick={() => window.location.href = `/tasks/${task.id}`}>
                                            <Eye size={14} />
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ============================
// LEAVES TAB
// ============================
interface LeavesTabProps {
    employeeId: number;
}

const LeavesTab = ({ employeeId }: LeavesTabProps) => {
    const [leaves, setLeaves] = useState<Leave[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLeaves = async () => {
            try {
                const data: any = await LeaveAPI.getLeavesByEmployee(String(employeeId));
                setLeaves(data.data);
            } catch (error) {
                console.error('Failed to fetch leaves:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchLeaves();
    }, [employeeId]);

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'approved': return { bg: '#ecfdf5', color: '#059669', label: 'Đã duyệt' };
            case 'pending': return { bg: '#fef3c7', color: '#d97706', label: 'Chờ duyệt' };
            case 'rejected': return { bg: '#fef2f2', color: '#dc2626', label: 'Từ chối' };
            default: return { bg: '#f3f4f6', color: '#6b7280', label: status };
        }
    };

    const getLeaveTypeLabel = (type: string) => {
        const types: Record<string, string> = {
            annual: 'Nghỉ phép năm',
            sick: 'Nghỉ ốm',
            unpaid: 'Nghỉ không lương',
            maternity: 'Nghỉ thai sản',
            paternity: 'Nghỉ thai sản (nam)',
            bereavement: 'Nghỉ tang lễ',
            other: 'Nghỉ khác'
        };
        return types[type] || type;
    };

    if (loading) {
        return <div className="tab-loading">Đang tải...</div>;
    }

    if (leaves.length === 0) {
        return <div className="empty-state">Chưa có đơn nghỉ phép nào</div>;
    }

    return (
        <div className="leaves-tab">
            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Loại nghỉ</th>
                            <th>Ngày bắt đầu</th>
                            <th>Ngày kết thúc</th>
                            <th>Số ngày</th>
                            <th>Lý do</th>
                            <th>Trạng thái</th>
                            <th>Ngày duyệt</th>
                        </tr>
                    </thead>
                    <tbody>
                        {leaves.map(leave => {
                            const statusStyle = getStatusStyle(leave.status || 'pending');
                            return (
                                <tr key={leave.id}>
                                    <td>{getLeaveTypeLabel(leave.leave_type)}</td>
                                    <td>{new Date(leave.start_date).toLocaleDateString('vi-VN')}</td>
                                    <td>{new Date(leave.end_date).toLocaleDateString('vi-VN')}</td>
                                    <td>{leave.total_days}</td>
                                    <td className="reason-cell">{leave.reason || '—'}</td>
                                    <td>
                                        <span className="status-tag" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                                            {statusStyle.label}
                                        </span>
                                    </td>
                                    <td>{leave.approved_date ? new Date(leave.approved_date).toLocaleDateString('vi-VN') : '—'}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ============================
// ATTENDANCE TAB
// ============================
interface AttendanceTabProps {
    employeeId: number;
}

const AttendanceTab = ({ employeeId }: AttendanceTabProps) => {
    const [attendance, setAttendance] = useState<Attendance[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    useEffect(() => {
        const fetchAttendance = async () => {
            try {
                const startDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
                const endDate = new Date(selectedYear, selectedMonth, 0).toISOString().split('T')[0];
                const data: any = await AttendanceAPI.getAttendanceByDateRange({ employeeId, startDate, endDate });
                setAttendance(data.data.filter((a: any) => a.employee_id === employeeId));
            } catch (error) {
                console.error('Failed to fetch attendance:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAttendance();
    }, [employeeId, selectedMonth, selectedYear]);

    const getAttendanceStatus = (status: string) => {
        switch (status) {
            case 'present': return { label: 'Có mặt', color: '#10b981', icon: '✅' };
            case 'absent': return { label: 'Vắng', color: '#ef4444', icon: '❌' };
            case 'late': return { label: 'Đi muộn', color: '#f59e0b', icon: '⚠️' };
            case 'early_leave': return { label: 'Về sớm', color: '#f59e0b', icon: '🏃' };
            case 'remote': return { label: 'Làm từ xa', color: '#3b82f6', icon: '💻' };
            case 'holiday': return { label: 'Nghỉ lễ', color: '#8b5cf6', icon: '🎉' };
            default: return { label: status, color: '#64748b', icon: '📅' };
        }
    };

    const summary = {
        total: attendance.length,
        present: attendance.filter(a => a.status === 'present').length,
        absent: attendance.filter(a => a.status === 'absent').length,
        late: attendance.filter(a => a.status === 'late').length,
        totalHours: attendance.reduce((sum, a) => sum + (a.total_hours || 0), 0),
        overtime: attendance.reduce((sum, a) => sum + (a.overtime_hours || 0), 0)
    };

    if (loading) {
        return <div className="tab-loading">Đang tải...</div>;
    }

    return (
        <div className="attendance-tab">
            <div className="attendance-header">
                <div className="month-selector">
                    <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))}>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                            <option key={m} value={m}>Tháng {m}</option>
                        ))}
                    </select>
                    <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))}>
                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="attendance-stats">
                <StatsCard label="Ngày công" value={summary.present} icon={<CheckCircle size={18} />} color="#10b981" />
                <StatsCard label="Vắng" value={summary.absent} icon={<XCircle size={18} />} color="#ef4444" />
                <StatsCard label="Đi muộn" value={summary.late} icon={<AlertCircle size={18} />} color="#f59e0b" />
                <StatsCard label="Tổng giờ" value={`${summary.totalHours}h`} icon={<Clock size={18} />} color="#3b82f6" />
                <StatsCard label="Tăng ca" value={`${summary.overtime}h`} icon={<TrendingUp size={18} />} color="#8b5cf6" />
            </div>

            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Ngày</th>
                            <th>Check-in</th>
                            <th>Check-out</th>
                            <th>Tổng giờ</th>
                            <th>Tăng ca</th>
                            <th>Trạng thái</th>
                            <th>Ghi chú</th>
                        </tr>
                    </thead>
                    <tbody>
                        {attendance.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="empty-row">Không có dữ liệu chấm công</td>
                            </tr>
                        ) : (
                            attendance.map(record => {
                                const status = getAttendanceStatus(record.status || 'present');
                                return (
                                    <tr key={record.id}>
                                        <td>{new Date(record.work_date).toLocaleDateString('vi-VN')}</td>
                                        <td>{record.check_in || '—'}</td>
                                        <td>{record.check_out || '—'}</td>
                                        <td>{record.total_hours || 0}h</td>
                                        <td>{record.overtime_hours || 0}h</td>
                                        <td>
                                            <span className="attendance-status" style={{ color: status.color }}>
                                                {status.icon} {status.label}
                                            </span>
                                        </td>
                                        <td className="note-cell">{record.note || '—'}</td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ============================
// PERFORMANCE TAB
// ============================
interface PerformanceTabProps {
    employeeId: number;
}

const PerformanceTab = ({ employeeId }: PerformanceTabProps) => {
    const [reviews, setReviews] = useState<PerformanceReview[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReviews = async () => {
            try {
                const data: any = await PerformanceReviewAPI.getReviewsByEmployee(employeeId.toString());
                setReviews(data.data);
            } catch (error) {
                console.error('Failed to fetch reviews:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchReviews();
    }, [employeeId]);

    const getScoreColor = (score: number) => {
        if (score >= 85) return '#10b981';
        if (score >= 70) return '#3b82f6';
        if (score >= 50) return '#f59e0b';
        return '#ef4444';
    };

    const getScoreLabel = (score: number) => {
        if (score >= 85) return 'Xuất sắc';
        if (score >= 70) return 'Tốt';
        if (score >= 50) return 'Đạt';
        return 'Cần cải thiện';
    };

    if (loading) {
        return <div className="tab-loading">Đang tải...</div>;
    }

    if (reviews.length === 0) {
        return <div className="empty-state">Chưa có đánh giá hiệu suất nào</div>;
    }

    const latestReview = reviews[0];
    const avgScore = reviews.reduce((sum, r) => sum + (r.overall_score || 0), 0) / reviews.length;

    return (
        <div className="performance-tab">
            <div className="performance-summary">
                <div className="avg-score-card">
                    <div className="avg-score-value" style={{ color: getScoreColor(avgScore) }}>
                        {Math.round(avgScore)}
                    </div>
                    <div className="avg-score-label">Điểm trung bình</div>
                    <div className="avg-score-badge" style={{ background: getScoreColor(avgScore) }}>
                        {getScoreLabel(avgScore)}
                    </div>
                </div>
                <div className="total-reviews-card">
                    <div className="total-reviews-value">{reviews.length}</div>
                    <div className="total-reviews-label">Số lần đánh giá</div>
                </div>
            </div>

            <div className="reviews-list">
                <h3>Lịch sử đánh giá</h3>
                {reviews.map(review => (
                    <div key={review.id} className="review-card">
                        <div className="review-header">
                            <div className="review-date">
                                <CalendarIcon size={14} />
                                {new Date(review.review_date).toLocaleDateString('vi-VN')}
                            </div>
                            <div className="review-score" style={{ color: getScoreColor(review.overall_score || 0) }}>
                                <Award size={14} />
                                {review.overall_score} điểm
                            </div>
                        </div>
                        <div className="review-criteria">
                            <div className="criteria-item">
                                <span>Chất lượng công việc</span>
                                <div className="criteria-bar">
                                    <div className="criteria-fill" style={{ width: `${(review.work_quality || 0) * 10}%`, background: getScoreColor((review.work_quality || 0) * 10) }} />
                                </div>
                                <span>{review.work_quality}/10</span>
                            </div>
                            <div className="criteria-item">
                                <span>Năng suất</span>
                                <div className="criteria-bar">
                                    <div className="criteria-fill" style={{ width: `${(review.productivity || 0) * 10}%`, background: getScoreColor((review.productivity || 0) * 10) }} />
                                </div>
                                <span>{review.productivity}/10</span>
                            </div>
                            <div className="criteria-item">
                                <span>Làm việc nhóm</span>
                                <div className="criteria-bar">
                                    <div className="criteria-fill" style={{ width: `${(review.teamwork || 0) * 10}%`, background: getScoreColor((review.teamwork || 0) * 10) }} />
                                </div>
                                <span>{review.teamwork}/10</span>
                            </div>
                        </div>
                        {review.strengths && (
                            <div className="review-section">
                                <strong>Điểm mạnh:</strong> {review.strengths}
                            </div>
                        )}
                        {review.weaknesses && (
                            <div className="review-section">
                                <strong>Điểm yếu:</strong> {review.weaknesses}
                            </div>
                        )}
                        <div className="review-footer">
                            <span>Người đánh giá: {review.reviewer_id || '—'}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

// ============================
// ASSETS TAB
// ============================
interface AssetsTabProps {
    employeeId: number;
}

const AssetsTab = ({ employeeId }: AssetsTabProps) => {
    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAssets = async () => {
            try {
                const data: any = await AssetAPI.getAssetsByEmployee(employeeId.toString());
                setAssets(data.data);
            } catch (error) {
                console.error('Failed to fetch assets:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAssets();
    }, [employeeId]);

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'available': return { bg: '#ecfdf5', color: '#059669', label: 'Có sẵn' };
            case 'assigned': return { bg: '#eff6ff', color: '#2563eb', label: 'Đã cấp' };
            case 'maintenance': return { bg: '#fef3c7', color: '#d97706', label: 'Bảo trì' };
            case 'damaged': return { bg: '#fef2f2', color: '#dc2626', label: 'Hư hỏng' };
            case 'disposed': return { bg: '#f3f4f6', color: '#6b7280', label: 'Thanh lý' };
            default: return { bg: '#f3f4f6', color: '#6b7280', label: status };
        }
    };

    if (loading) {
        return <div className="tab-loading">Đang tải...</div>;
    }

    if (assets.length === 0) {
        return <div className="empty-state">Chưa được cấp tài sản nào</div>;
    }

    return (
        <div className="assets-tab">
            <div className="table-wrapper">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Mã tài sản</th>
                            <th>Tên tài sản</th>
                            <th>Loại</th>
                            <th>Tình trạng</th>
                            <th>Ngày cấp</th>
                            <th>Giá trị</th>
                            <th>Ghi chú</th>
                        </tr>
                    </thead>
                    <tbody>
                        {assets.map(asset => {
                            const statusStyle = getStatusStyle(asset.status);
                            return (
                                <tr key={asset.id}>
                                    <td className="asset-code">{asset.asset_code}</td>
                                    <td className="asset-name">{asset.name}</td>
                                    <td>{asset.type || '—'}</td>
                                    <td>
                                        <span className="status-tag" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                                            {statusStyle.label}
                                        </span>
                                    </td>
                                    <td>{asset.assigned_date ? new Date(asset.assigned_date).toLocaleDateString('vi-VN') : '—'}</td>
                                    <td>{asset.current_value?.toLocaleString('vi-VN') || '—'}đ</td>
                                    <td className="note-cell">{asset.notes || '—'}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function EmployeeDetail() {
    // const { id } = useParams<{ id: string }>();
    const id = "1";
    const navigate = useNavigate();
    const { isAdmin, isHR } = useUserRole();

    const [employee, setEmployee] = useState<Employee | null>(null);
    const [departmentName, setDepartmentName] = useState<string>('');
    const [activeTab, setActiveTab] = useState<TabType>('profile');
    const [loading, setLoading] = useState(true);

    const tabs: TabConfig[] = [
        { id: 'profile', label: 'Thông tin cá nhân', icon: <User size={16} /> },
        { id: 'contract', label: 'Hợp đồng & Lương', icon: <DollarSign size={16} /> },
        { id: 'projects', label: 'Dự án', icon: <FolderKanban size={16} /> },
        { id: 'tasks', label: 'Công việc', icon: <CheckSquare size={16} /> },
        { id: 'leaves', label: 'Nghỉ phép', icon: <CalendarIcon size={16} /> },
        { id: 'attendance', label: 'Chấm công', icon: <Clock size={16} /> },
        { id: 'performance', label: 'Đánh giá', icon: <Star size={16} /> },
        { id: 'assets', label: 'Tài sản', icon: <Laptop size={16} /> }
    ];

    const fetchEmployee = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const data: any = await EmployeeAPI.getEmployeeById(id);
            console.log("data ", data);

            setEmployee(data.data);
            const deptId = data?.data?.department_id;
            if (deptId) {
                const dept: any = await DepartmentAPI.getDepartmentById(String(deptId));
                console.log("dept", dept);

                setDepartmentName(dept.data.name);
            }
        } catch (error) {
            console.error('Failed to fetch employee:', error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchEmployee();
    }, [fetchEmployee]);

    if (loading) {
        return (
            <div className="detail-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải thông tin nhân viên...</p>
            </div>
        );
    }

    if (!employee) {
        return (
            <div className="detail-error">
                <AlertCircle size={48} />
                <h2>Không tìm thấy nhân viên</h2>
                <button onClick={() => navigate('/employees')}>Quay lại danh sách</button>
            </div>
        );
    }

    return (
        <div className="employee-detail">
            {/* Header */}
            <div className="detail-header">
                <button className="back-btn" onClick={() => navigate('/employees')}>
                    <ArrowLeft size={18} />
                    Quay lại
                </button>
                {(isAdmin || isHR) && (
                    <button className="edit-btn" onClick={() => navigate(`/employees/${id}/edit`)}>
                        <Edit2 size={16} />
                        Chỉnh sửa
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div className="detail-tabs">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="tab-content">
                {activeTab === 'profile' && <ProfileTab employee={employee} departmentName={departmentName} />}
                {activeTab === 'contract' && <ContractTab employee={employee} />}
                {activeTab === 'projects' && <ProjectsTab employeeId={employee.id} />}
                {activeTab === 'tasks' && <TasksTab employeeId={employee.id} />}
                {activeTab === 'leaves' && <LeavesTab employeeId={employee.id} />}
                {activeTab === 'attendance' && <AttendanceTab employeeId={employee.id} />}
                {activeTab === 'performance' && <PerformanceTab employeeId={employee.id} />}
                {activeTab === 'assets' && <AssetsTab employeeId={employee.id} />}
            </div>

            <style>{`
                .employee-detail {
                    padding: 24px 32px;
                    max-width: 1200px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                .detail-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 24px;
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
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .back-btn:hover {
                    background: #f8fafc;
                }

                .edit-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .edit-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                .detail-tabs {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    background: white;
                    padding: 8px 16px;
                    border-radius: 16px;
                    margin-bottom: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .tab-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 20px;
                    background: transparent;
                    border: none;
                    border-radius: 12px;
                    font-size: 13px;
                    font-weight: 500;
                    color: #64748b;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .tab-btn:hover {
                    background: #f1f5f9;
                    color: #1e293b;
                }

                .tab-btn.active {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .tab-content {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                /* Profile Tab */
                .profile-tab {
                    display: flex;
                    flex-direction: column;
                    gap: 24px;
                }

                .profile-header {
                    display: flex;
                    align-items: center;
                    gap: 24px;
                    padding-bottom: 24px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .profile-header-info h2 {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0 0 4px 0;
                }

                .profile-code {
                    color: #94a3b8;
                    font-size: 13px;
                    margin-bottom: 8px;
                }

                .status-badge {
                    display: inline-flex;
                    padding: 4px 12px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                .profile-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 24px;
                }

                .profile-section {
                    background: #f8fafc;
                    border-radius: 16px;
                    padding: 16px;
                }

                .profile-section h3 {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 16px 0;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .info-grid {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .info-row {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                }

                .info-row-icon {
                    color: #94a3b8;
                    flex-shrink: 0;
                }

                .info-row-content {
                    flex: 1;
                }

                .info-row-label {
                    display: block;
                    font-size: 11px;
                    color: #94a3b8;
                    margin-bottom: 2px;
                }

                .info-row-value {
                    font-size: 13px;
                    color: #1e293b;
                    font-weight: 500;
                }

                .skills-list {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .skill-tag {
                    padding: 4px 12px;
                    background: #e0e7ff;
                    color: #4338ca;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                /* Stats Cards */
                .stats-card {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 16px;
                }

                .stats-card-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stats-card-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stats-card-label {
                    font-size: 11px;
                    color: #64748b;
                }

                /* Contract Tab */
                .contract-summary {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                    margin-bottom: 32px;
                }

                .contract-card {
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    overflow: hidden;
                }

                .contract-card-header {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 16px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }

                .contract-card-header h3 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .contract-card-body {
                    padding: 16px;
                }

                .contract-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 10px 0;
                    border-bottom: 1px solid #f1f5f9;
                }

                .contract-row:last-child {
                    border-bottom: none;
                }

                .contract-label {
                    font-size: 12px;
                    color: #64748b;
                }

                .contract-value {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .contract-value.salary {
                    color: #059669;
                    font-weight: 700;
                }

                /* Tables */
                .table-wrapper {
                    overflow-x: auto;
                }

                .data-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .data-table th {
                    text-align: left;
                    padding: 12px 16px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .data-table td {
                    padding: 12px 16px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .data-table tr:hover {
                    background: #f8fafc;
                }

                .project-name, .task-name, .asset-name {
                    font-weight: 500;
                    color: #1e293b;
                }

                .asset-code {
                    font-family: monospace;
                    font-size: 12px;
                }

                .status-tag, .priority-tag {
                    display: inline-block;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .progress-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-width: 100px;
                }

                .progress-bar {
                    flex: 1;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 4px;
                }

                .overdue-date {
                    color: #dc2626;
                    font-weight: 500;
                }

                .reason-cell, .note-cell {
                    max-width: 200px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .view-btn {
                    padding: 6px;
                    background: transparent;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: all 0.2s;
                }

                .view-btn:hover {
                    background: #f1f5f9;
                    color: #3b82f6;
                }

                /* Attendance Tab */
                .attendance-header {
                    display: flex;
                    justify-content: flex-end;
                    margin-bottom: 20px;
                }

                .month-selector {
                    display: flex;
                    gap: 10px;
                }

                .month-selector select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                }

                .attendance-stats {
                    display: grid;
                    grid-template-columns: repeat(5, 1fr);
                    gap: 12px;
                    margin-bottom: 24px;
                }

                .attendance-status {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 12px;
                }

                /* Performance Tab */
                .performance-summary {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                    margin-bottom: 32px;
                }

                .avg-score-card {
                    text-align: center;
                    padding: 24px;
                    background: linear-gradient(135deg, #667eea15, #764ba215);
                    border-radius: 20px;
                }

                .avg-score-value {
                    font-size: 48px;
                    font-weight: 700;
                }

                .avg-score-label {
                    font-size: 13px;
                    color: #64748b;
                    margin-top: 8px;
                }

                .avg-score-badge {
                    display: inline-block;
                    padding: 4px 16px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                    color: white;
                    margin-top: 12px;
                }

                .total-reviews-card {
                    text-align: center;
                    padding: 24px;
                    background: #f8fafc;
                    border-radius: 20px;
                }

                .total-reviews-value {
                    font-size: 48px;
                    font-weight: 700;
                    color: #3b82f6;
                }

                .total-reviews-label {
                    font-size: 13px;
                    color: #64748b;
                    margin-top: 8px;
                }

                .reviews-list h3 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 20px;
                }

                .review-card {
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    padding: 16px;
                    margin-bottom: 16px;
                }

                .review-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .review-date {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 12px;
                    color: #64748b;
                }

                .review-score {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 16px;
                    font-weight: 700;
                }

                .review-criteria {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-bottom: 16px;
                }

                .criteria-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 12px;
                }

                .criteria-item > span:first-child {
                    width: 110px;
                    color: #64748b;
                }

                .criteria-bar {
                    flex: 1;
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .criteria-fill {
                    height: 100%;
                    border-radius: 4px;
                }

                .criteria-item > span:last-child {
                    width: 35px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .review-section {
                    font-size: 13px;
                    color: #475569;
                    margin-top: 12px;
                    padding-top: 12px;
                    border-top: 1px solid #f1f5f9;
                }

                .review-footer {
                    margin-top: 12px;
                    font-size: 11px;
                    color: #94a3b8;
                    text-align: right;
                }

                /* Empty & Loading States */
                .empty-state {
                    text-align: center;
                    padding: 60px 20px;
                    color: #94a3b8;
                }

                .empty-row td {
                    text-align: center;
                    padding: 40px;
                    color: #94a3b8;
                }

                .tab-loading {
                    text-align: center;
                    padding: 40px;
                    color: #94a3b8;
                }

                .detail-loading, .detail-error {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 60vh;
                    gap: 16px;
                }

                .loading-spinner {
                    width: 50px;
                    height: 50px;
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

                .detail-error button {
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    cursor: pointer;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .employee-detail {
                        padding: 16px;
                    }

                    .detail-tabs {
                        overflow-x: auto;
                        flex-wrap: nowrap;
                    }

                    .profile-grid {
                        grid-template-columns: 1fr;
                    }

                    .profile-header {
                        flex-direction: column;
                        text-align: center;
                    }

                    .contract-summary {
                        grid-template-columns: 1fr;
                    }

                    .attendance-stats {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .performance-summary {
                        grid-template-columns: 1fr;
                    }

                    .data-table {
                        min-width: 600px;
                    }
                }
            `}</style>
        </div>
    );
}