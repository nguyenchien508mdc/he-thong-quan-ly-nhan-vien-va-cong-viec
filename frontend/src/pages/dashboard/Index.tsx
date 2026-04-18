// frontend/src/pages/dashboard/Index.tsx
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useAuth';
import {
    Users,
    FolderKanban,
    CheckCircle2,
    Clock,
    CalendarCheck,
    TrendingUp,
    Bell,
    AlertCircle,
    Briefcase,
    Calendar,
    ChevronRight,
    MoreHorizontal,
    PlusCircle,
    Sparkles,
    Target,
    Award,
    Activity,
    Zap
} from 'lucide-react';
import LineChart from '@/components/charts/LineChart'
import BarChart from '@/components/charts/BarChart'
import PieChart from '@/components/charts/PieChart'

// APIs
import * as EmployeeAPI from '@/api/employee.api';
import * as ProjectAPI from '@/api/project.api';
import * as TaskAPI from '@/api/task.api';
import * as LeaveAPI from '@/api/leave.api';
import * as AttendanceAPI from '@/api/attendance.api';
import * as NotificationAPI from '@/api/notification.api';

// Types
import type { Employee, Project, Task, Leave, Notification } from '@/types';

// ============================
// STATS CARD COMPONENT (Light Theme)
// ============================
interface StatsCardProps {
    title: string;
    value: number | string;
    icon: React.ReactNode;
    trend?: number;
    color: 'blue' | 'green' | 'purple' | 'orange' | 'red' | 'teal' | 'pink' | 'indigo';
    onClick?: () => void;
}

const StatsCard = ({ title, value, icon, trend, color, onClick }: StatsCardProps) => {
    const getColorStyles = () => {
        switch (color) {
            case 'blue': return { bg: '#eff6ff', text: '#2563eb', light: '#dbeafe' };
            case 'green': return { bg: '#ecfdf5', text: '#059669', light: '#d1fae5' };
            case 'purple': return { bg: '#f5f3ff', text: '#7c3aed', light: '#ede9fe' };
            case 'orange': return { bg: '#fff7ed', text: '#ea580c', light: '#fed7aa' };
            case 'red': return { bg: '#fef2f2', text: '#dc2626', light: '#fee2e2' };
            case 'teal': return { bg: '#f0fdfa', text: '#0d9488', light: '#ccfbf1' };
            case 'pink': return { bg: '#fdf2f8', text: '#db2777', light: '#fce7f3' };
            case 'indigo': return { bg: '#eef2ff', text: '#4f46e5', light: '#e0e7ff' };
            default: return { bg: '#eff6ff', text: '#2563eb', light: '#dbeafe' };
        }
    };

    const styles = getColorStyles();

    return (
        <div className="stats-card" onClick={onClick}>
            <div className="stats-card-inner">
                <div className="stats-card-left">
                    <span className="stats-card-title">{title}</span>
                    <span className="stats-card-value">{value}</span>
                    {trend !== undefined && (
                        <div className="stats-card-trend">
                            <TrendingUp size={14} />
                            <span className={trend >= 0 ? 'trend-up' : 'trend-down'}>
                                {Math.abs(trend)}% so với tháng trước
                            </span>
                        </div>
                    )}
                </div>
                <div className="stats-card-right" style={{ backgroundColor: styles.bg, color: styles.text }}>
                    {icon}
                </div>
            </div>
            <div className="stats-card-accent" style={{ backgroundColor: styles.text }} />
        </div>
    );
};

// ============================
// RECENT TASK ROW COMPONENT
// ============================
interface RecentTaskRowProps {
    task: Task;
    onClick: () => void;
}

const RecentTaskRow = ({ task, onClick }: RecentTaskRowProps) => {
    const getPriorityStyle = (priority: string) => {
        switch (priority) {
            case 'urgent': return { bg: '#fef2f2', text: '#dc2626', label: 'Khẩn cấp' };
            case 'high': return { bg: '#fff7ed', text: '#ea580c', label: 'Cao' };
            case 'medium': return { bg: '#fffbeb', text: '#d97706', label: 'Trung bình' };
            default: return { bg: '#ecfdf5', text: '#059669', label: 'Thấp' };
        }
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'completed': return { bg: '#ecfdf5', text: '#059669', label: 'Hoàn thành' };
            case 'in_progress': return { bg: '#eff6ff', text: '#2563eb', label: 'Đang làm' };
            case 'reviewing': return { bg: '#f5f3ff', text: '#7c3aed', label: 'Đang review' };
            case 'pending': return { bg: '#fef3c7', text: '#d97706', label: 'Chờ xử lý' };
            default: return { bg: '#f3f4f6', text: '#6b7280', label: 'Khác' };
        }
    };

    const priorityStyle = getPriorityStyle(task.priority || 'medium');
    const statusStyle = getStatusStyle(task.status || 'pending');
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

    return (
        <div className="task-row" onClick={onClick}>
            <div className="task-row-content">
                <div className="task-info">
                    <div className="task-title-wrapper">
                        <span className="task-title">{task.title}</span>
                        <div className="task-badges">
                            <span className="task-badge" style={{ backgroundColor: priorityStyle.bg, color: priorityStyle.text }}>
                                {priorityStyle.label}
                            </span>
                            <span className="task-badge" style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}>
                                {statusStyle.label}
                            </span>
                            {isOverdue && (
                                <span className="task-badge overdue-badge">
                                    <Clock size={12} />
                                    Quá hạn
                                </span>
                            )}
                        </div>
                    </div>
                    {task.project_id && (
                        <div className="task-project">
                            <FolderKanban size={12} />
                            <span>Dự án {task.project_id}</span>
                        </div>
                    )}
                </div>
                <div className="task-meta">
                    {task.completion_percent !== undefined && (
                        <div className="task-progress-wrapper">
                            <div className="task-progress-bar">
                                <div className="task-progress-fill" style={{ width: `${task.completion_percent}%` }} />
                            </div>
                            <span className="task-progress-value">{task.completion_percent}%</span>
                        </div>
                    )}
                    {task.due_date && (
                        <div className="task-due">
                            <Calendar size={14} />
                            <span className={isOverdue ? 'due-overdue' : 'due-normal'}>
                                {new Date(task.due_date).toLocaleDateString('vi-VN')}
                            </span>
                        </div>
                    )}
                    <ChevronRight size={18} className="task-arrow" />
                </div>
            </div>
        </div>
    );
};

// ============================
// RECENT LEAVE ROW COMPONENT
// ============================
interface RecentLeaveRowProps {
    leave: Leave;
    onClick: () => void;
}

const RecentLeaveRow = ({ leave, onClick }: RecentLeaveRowProps) => {
    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'approved': return { bg: '#ecfdf5', text: '#059669', label: 'Đã duyệt' };
            case 'pending': return { bg: '#fef3c7', text: '#d97706', label: 'Chờ duyệt' };
            case 'rejected': return { bg: '#fef2f2', text: '#dc2626', label: 'Từ chối' };
            default: return { bg: '#f3f4f6', text: '#6b7280', label: 'Khác' };
        }
    };

    const statusStyle = getStatusStyle(leave.status || 'pending');

    const getLeaveTypeText = (type: string) => {
        const types: Record<string, string> = {
            annual: '🏖️ Nghỉ phép năm',
            sick: '🤒 Nghỉ ốm',
            unpaid: '💰 Nghỉ không lương',
            maternity: '👶 Nghỉ thai sản',
            paternity: '👶 Nghỉ thai sản (nam)',
            bereavement: '🕊️ Nghỉ tang lễ',
            other: '📝 Nghỉ khác',
        };
        return types[type] || type;
    };

    return (
        <div className="leave-row" onClick={onClick}>
            <div className="leave-row-content">
                <div className="leave-info">
                    <div className="leave-header">
                        <span className="leave-name">{leave.employee_id || `NV-${leave.employee_id}`}</span>
                        <span className="leave-badge" style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}>
                            {statusStyle.label}
                        </span>
                    </div>
                    <div className="leave-details">
                        <span className="leave-type">{getLeaveTypeText(leave.leave_type)}</span>
                        <span className="leave-days">• {leave.total_days} ngày</span>
                    </div>
                    <div className="leave-date">
                        <Calendar size={12} />
                        <span>{new Date(leave.start_date).toLocaleDateString('vi-VN')} - {new Date(leave.end_date).toLocaleDateString('vi-VN')}</span>
                    </div>
                </div>
                <ChevronRight size={18} className="leave-arrow" />
            </div>
        </div>
    );
};

// ============================
// NOTIFICATION ITEM COMPONENT
// ============================
interface NotificationItemProps {
    notification: Notification;
    onClick: () => void;
}

const NotificationItem = ({ notification, onClick }: NotificationItemProps) => {
    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'success': return <CheckCircle2 size={18} className="notif-success" />;
            case 'warning': return <AlertCircle size={18} className="notif-warning" />;
            case 'error': return <AlertCircle size={18} className="notif-error" />;
            default: return <Bell size={18} className="notif-info" />;
        }
    };

    return (
        <div className={`notification-row ${!notification.is_read ? 'unread' : ''}`} onClick={onClick}>
            <div className="notification-row-content">
                <div className="notification-icon-wrapper">
                    {getTypeIcon(notification.type || 'info')}
                </div>
                <div className="notification-info">
                    <div className="notification-header">
                        <span className="notification-title">{notification.title}</span>
                        {!notification.is_read && <span className="notification-dot" />}
                    </div>
                    <p className="notification-message">{notification.content}</p>
                    <span className="notification-time">
                        {new Date(notification.created_at || '').toLocaleString('vi-VN')}
                    </span>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN DASHBOARD COMPONENT
// ============================
export default function DashboardIndex() {
    const { user, employee } = useAuth();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalEmployees: 0,
        activeProjects: 0,
        pendingTasks: 0,
        overdueTasks: 0,
        pendingLeaves: 0,
        todayAttendance: 0,
        avgPerformance: 0,
    });

    const [recentTasks, setRecentTasks] = useState<Task[]>([]);
    const [pendingLeavesList, setPendingLeavesList] = useState<Leave[]>([]);
    const [recentNotifications, setRecentNotifications] = useState<Notification[]>([]);
    const [projectStats, setProjectStats] = useState<any>(null);
    const [departmentDistribution, setDepartmentDistribution] = useState<any[]>([]);
    const [weeklyProgress, setWeeklyProgress] = useState<any[]>([]);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        setLoading(true);

        try {
            const [
                employeesRes,
                projectsRes,
                tasksRes,
                leavesRes,
                attendanceRes,
                notificationsRes,
                projectStatsRes,
                deptStatsRes,
            ]: any[] = await Promise.all([
                EmployeeAPI.getAllEmployees().catch(() => ({ data: [] })),
                ProjectAPI.getAllProjects().catch(() => ({ data: [] })),
                TaskAPI.getAllTasks().catch(() => ({ data: [] })),
                LeaveAPI.getAllLeaves().catch(() => ({ data: [] })),
                AttendanceAPI.getTodaySummary().catch(() => ({
                    data: { checkinCount: 0 },
                })),
                NotificationAPI.getMyNotifications().catch(() => ({ data: [] })),
                ProjectAPI.getProjectStats().catch(() => ({ data: null })),
                EmployeeAPI.getEmployeeSummaryByDepartment().catch(() => ({ data: [] })),
            ]);

            // ======================
            // SAFE EXTRACT DATA
            // ======================
            const employees = employeesRes.data ?? [];
            const projects = projectsRes.data ?? [];
            const tasks = tasksRes.data ?? [];
            const leaves = leavesRes.data ?? [];
            const attendance = attendanceRes.data ?? { checkinCount: 0 };
            const notifications = notificationsRes.data ?? [];
            const projectStatsData = projectStatsRes.data;
            const deptStats = deptStatsRes.data ?? [];

            // ======================
            // STATS CALCULATION
            // ======================
            const activeProjects = projects.filter(
                (p: Project) => p.status === "active"
            ).length;

            const pendingTasks = tasks.filter(
                (t: Task) => t.status === "pending" || t.status === "assigned"
            ).length;

            const overdueTasks = tasks.filter((t: Task) =>
                t.due_date &&
                new Date(t.due_date).getTime() < Date.now() &&
                t.status !== "completed"
            ).length;

            const pendingLeaves = leaves.filter(
                (l: Leave) => l.status === "pending"
            ).length;

            // ======================
            // USER TASKS
            // ======================
            let userTasks: Task[] = tasks;

            if (!isAdmin && !isHR && employee?.id) {
                userTasks = tasks.filter(
                    (t: Task) => t.assignee_id === employee.id
                );
            }

            // ======================
            // RECENT TASKS (NO MUTATION)
            // ======================
            const recentUserTasks = [...userTasks]
                .sort(
                    (a: Task, b: Task) =>
                        new Date(b.created_at || 0).getTime() -
                        new Date(a.created_at || 0).getTime()
                )
                .slice(0, 5);

            // ======================
            // LEAVES FOR ROLE
            // ======================
            let pendingLeavesForUser: any[] = [];

            if (isHR || isManager) {
                pendingLeavesForUser = leaves
                    .filter((l: Leave) => l.status === "pending")
                    .slice(0, 5);
            }

            // ======================
            // DEPARTMENT STATS
            // ======================
            const deptDistribution = deptStats.map((dept: any) => ({
                name: dept.department_name || `Phòng ${dept.department_id}`,
                value: dept.total_employees || 0,
            }));

            // ======================
            // WEEKLY DATA
            // ======================
            const weeklyData: any = generateWeeklyProgressData();

            // ======================
            // SET STATE
            // ======================
            setStats({
                totalEmployees: employees.length,
                activeProjects,
                pendingTasks,
                overdueTasks,
                pendingLeaves,
                todayAttendance: attendance.checkinCount || 0,
                avgPerformance: 85,
            });

            setRecentTasks(recentUserTasks);
            setPendingLeavesList(pendingLeavesForUser);
            setRecentNotifications(notifications.slice(0, 5));
            setProjectStats(projectStatsData);
            setDepartmentDistribution(deptDistribution);
            setWeeklyProgress(weeklyData);
        } catch (error) {
            console.error("Failed to fetch dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    const generateWeeklyProgressData = () => {
        // const days = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
        // return days.map(day => ({
        //     name: day,
        //     completed: Math.floor(Math.random() * 20) + 5,
        //     pending: Math.floor(Math.random() * 15) + 2,
        // }));
    };

    const handleMarkNotificationAsRead = async (notificationId: string) => {
        try {
            await NotificationAPI.markAsRead(notificationId);
            setRecentNotifications(prev =>
                prev.map(n =>
                    n.id === Number(notificationId)
                        ? { ...n, is_read: true }
                        : n
                )
            );
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
    };

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                    <Sparkles size={24} className="spinner-icon" />
                </div>
                <p>Đang tải dữ liệu...</p>
            </div>
        );
    }

    const departmentData =
        projectStats?.by_department?.length
            ? projectStats.by_department.map((item: any) => ({
                departmentName: item.department_name,
                count: item.count,
            }))
            : [
                { departmentName: 'Phòng Kỹ thuật', count: 24 },
                { departmentName: 'Phòng Kinh doanh', count: 18 },
            ];

    return (
        <div className="dashboard">
            {/* Welcome Banner */}
            <div className="welcome-banner">
                <div className="welcome-content">
                    <div className="welcome-text">
                        <div className="welcome-greeting">
                            <Sparkles size={20} />
                            <span>Chào mừng trở lại!</span>
                        </div>
                        <h1>Xin chào, {employee?.full_name || user?.full_name || user?.username}!</h1>
                        <p>Hôm nay là một ngày mới với nhiều cơ hội. Hãy cùng nhau làm việc hiệu quả nhé! 🚀</p>
                    </div>
                    <div className="welcome-stats">
                        <div className="welcome-stat-item">
                            <Target size={20} />
                            <div>
                                <span>Hoàn thành</span>
                                <strong>78%</strong>
                            </div>
                        </div>
                        <div className="welcome-stat-item">
                            <Award size={20} />
                            <div>
                                <span>Hiệu suất</span>
                                <strong>Xuất sắc</strong>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="welcome-decoration" />
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
                {(isAdmin || isHR) && (
                    <StatsCard
                        title="Tổng nhân viên"
                        value={stats.totalEmployees}
                        icon={<Users size={24} />}
                        trend={5}
                        color="blue"
                        onClick={() => window.location.href = '/employees'}
                    />
                )}
                <StatsCard
                    title="Dự án đang triển khai"
                    value={stats.activeProjects}
                    icon={<FolderKanban size={24} />}
                    color="purple"
                    onClick={() => window.location.href = '/projects?status=active'}
                />
                <StatsCard
                    title="Công việc chờ xử lý"
                    value={stats.pendingTasks}
                    icon={<Clock size={24} />}
                    color="orange"
                    onClick={() => window.location.href = '/tasks?status=pending'}
                />
                <StatsCard
                    title="Công việc quá hạn"
                    value={stats.overdueTasks}
                    icon={<AlertCircle size={24} />}
                    trend={-12}
                    color="red"
                    onClick={() => window.location.href = '/tasks?overdue=true'}
                />
                {(isAdmin || isHR || isManager) && (
                    <StatsCard
                        title="Đơn nghỉ phép chờ duyệt"
                        value={stats.pendingLeaves}
                        icon={<CalendarCheck size={24} />}
                        color="teal"
                        onClick={() => window.location.href = '/pending-leaves'}
                    />
                )}
                <StatsCard
                    title="Đi làm hôm nay"
                    value={`${stats.todayAttendance}/${stats.totalEmployees || 1}`}
                    icon={<Briefcase size={24} />}
                    color="pink"
                    onClick={() => window.location.href = '/attendance'}
                />
            </div>

            {/* Charts Section */}
            <div className="charts-section">
                <div className="chart-card">
                    <div className="chart-header">
                        <h3>Tiến độ dự án</h3>
                        <Activity size={18} />
                    </div>
                    <div className="chart-content">
                        <BarChart
                            data={departmentData}
                            xKey="departmentName"
                            series={[
                                {
                                    key: "count",
                                    name: "Tổng dự án",
                                    color: "#3B82F6",
                                }
                            ]}
                            title="Số lượng dự án theo phòng ban"
                            height={400}
                        />
                    </div>
                </div>
                <div className="chart-card">
                    <div className="chart-header">
                        <h3>Phân bố nhân viên</h3>
                        <Users size={18} />
                    </div>
                    <div className="chart-content">
                        <PieChart
                            data={departmentDistribution?.length ? departmentDistribution.map((item: any) => ({
                                name: item.name,
                                value: item.value,
                                color: item.color
                            })) : [
                                { name: 'Kỹ thuật', value: 35, color: '#3B82F6' },
                                { name: 'Kinh doanh', value: 25, color: '#10B981' },
                                { name: 'Nhân sự', value: 20, color: '#F59E0B' },
                                { name: 'Tài chính', value: 20, color: '#EF4444' },
                            ]}
                            title="Phân bố nhân viên theo phòng ban"
                            height={400}
                            showLegend={true}
                        />
                    </div>
                </div>
            </div>

            {/* Weekly Progress */}
            <div className="chart-card full-width">
                <div className="chart-header">
                    <h3>Tiến độ công việc trong tuần</h3>
                    <TrendingUp size={18} />
                </div>
                <div className="chart-content">
                    <LineChart
                        data={weeklyProgress?.length ? weeklyProgress : [
                            { day: 'Thứ 2', completed: 12, pending: 5 },
                            { day: 'Thứ 3', completed: 18, pending: 3 },
                            { day: 'Thứ 4', completed: 15, pending: 7 },
                            { day: 'Thứ 5', completed: 22, pending: 4 },
                            { day: 'Thứ 6', completed: 28, pending: 6 },
                            { day: 'Thứ 7', completed: 35, pending: 2 },
                            { day: 'Chủ nhật', completed: 42, pending: 1 },
                        ]}
                        xKey="day"
                        series={[
                            { key: "completed", name: "Hoàn thành", color: "#10B981" },
                            { key: "pending", name: "Chờ xử lý", color: "#F59E0B" },
                        ]}
                        title="Tiến độ dự án theo tuần"
                        height={400}
                    />
                </div>
            </div>

            {/* Recent Activity Section */}
            <div className="recent-section" >
                <div className="recent-card">
                    <div className="card-header">
                        <div className="card-header-left">
                            <Clock size={18} />
                            <h3>Công việc gần đây</h3>
                        </div>
                        <button className="view-all-btn" onClick={() => window.location.href = '/my-tasks'}>
                            Xem tất cả
                            <ChevronRight size={16} />
                        </button>
                    </div>
                    <div className="card-list">
                        {recentTasks.length === 0 ? (
                            <div className="empty-state">
                                <CheckCircle2 size={48} />
                                <h4>Chưa có công việc nào</h4>
                                <p>Bạn chưa được giao công việc nào gần đây</p>
                            </div>
                        ) : (
                            recentTasks.map((task) => (
                                <RecentTaskRow
                                    key={task.id}
                                    task={task}
                                    onClick={() => window.location.href = `/tasks/${task.id}`}
                                />
                            ))
                        )}
                    </div>
                </div>

                {(isAdmin || isHR || isManager) ? (
                    <div className="recent-card">
                        <div className="card-header">
                            <div className="card-header-left">
                                <CalendarCheck size={18} />
                                <h3>Đơn nghỉ phép chờ duyệt</h3>
                            </div>
                            <button className="view-all-btn" onClick={() => window.location.href = '/pending-leaves'}>
                                Xem tất cả
                                <ChevronRight size={16} />
                            </button>
                        </div>
                        <div className="card-list">
                            {pendingLeavesList.length === 0 ? (
                                <div className="empty-state">
                                    <CalendarCheck size={48} />
                                    <h4>Không có đơn chờ duyệt</h4>
                                    <p>Tất cả đơn nghỉ phép đã được xử lý</p>
                                </div>
                            ) : (
                                pendingLeavesList.map((leave) => (
                                    <RecentLeaveRow
                                        key={leave.id}
                                        leave={leave}
                                        onClick={() => window.location.href = `/leaves/${leave.id}`}
                                    />
                                ))
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="recent-card">
                        <div className="card-header">
                            <div className="card-header-left">
                                <Bell size={18} />
                                <h3>Thông báo mới nhất</h3>
                            </div>
                            <button className="view-all-btn" onClick={() => window.location.href = '/notifications'}>
                                Xem tất cả
                                <ChevronRight size={16} />
                            </button>
                        </div>
                        <div className="card-list">
                            {recentNotifications.length === 0 ? (
                                <div className="empty-state">
                                    <Bell size={48} />
                                    <h4>Không có thông báo</h4>
                                    <p>Bạn chưa có thông báo nào mới</p>
                                </div>
                            ) : (
                                recentNotifications.map((notification) => (
                                    <NotificationItem
                                        key={notification.id}
                                        notification={notification}
                                        onClick={() => {
                                            handleMarkNotificationAsRead(notification.id.toString());
                                            if (notification.link) {
                                                window.location.href = notification.link;
                                            }
                                        }}
                                    />
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Quick Actions */}
            <div className="quick-actions">
                <div className="quick-actions-header">
                    <Zap size={18} />
                    <h3>Thao tác nhanh</h3>
                </div>
                <div className="quick-actions-grid">
                    <button className="action-btn" onClick={() => window.location.href = '/tasks/create'}>
                        <PlusCircle size={20} />
                        <span>Tạo công việc</span>
                    </button>
                    <button className="action-btn" onClick={() => window.location.href = '/leaves/create'}>
                        <Calendar size={20} />
                        <span>Đăng ký nghỉ</span>
                    </button>
                    <button className="action-btn" onClick={() => window.location.href = '/attendance'}>
                        <Clock size={20} />
                        <span>Chấm công</span>
                    </button>
                    {(isAdmin || isHR) && (
                        <button className="action-btn" onClick={() => window.location.href = '/employees/create'}>
                            <Users size={20} />
                            <span>Thêm nhân viên</span>
                        </button>
                    )}
                    <button className="action-btn" onClick={() => window.location.href = '/projects/create'}>
                        <FolderKanban size={20} />
                        <span>Tạo dự án</span>
                    </button>
                </div>
            </div>

            <style>{`
                /* Base styles - Light theme */
                .dashboard {
                    padding: 24px 32px;
                    max-width: 1440px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                    display: flex;
                    flex-direction: column;
                    gap: 28px;
                }

                /* Welcome Banner */
                .welcome-banner {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    border-radius: 24px;
                    padding: 28px 32px;
                    margin-bottom: 28px;
                    position: relative;
                    overflow: hidden;
                    color: white;
                }

                .welcome-content {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    position: relative;
                    z-index: 2;
                }

                .welcome-text {
                    flex: 1;
                }

                .welcome-greeting {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    background: rgba(255, 255, 255, 0.2);
                    padding: 6px 14px;
                    border-radius: 50px;
                    font-size: 13px;
                    margin-bottom: 16px;
                    backdrop-filter: blur(10px);
                }

                .welcome-text h1 {
                    font-size: 28px;
                    font-weight: 700;
                    margin-bottom: 8px;
                }

                .welcome-text p {
                    font-size: 14px;
                    opacity: 0.9;
                }

                .welcome-stats {
                    display: flex;
                    gap: 32px;
                    background: rgba(255, 255, 255, 0.15);
                    padding: 16px 24px;
                    border-radius: 16px;
                    backdrop-filter: blur(10px);
                }

                .welcome-stat-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .welcome-stat-item div {
                    display: flex;
                    flex-direction: column;
                }

                .welcome-stat-item span {
                    font-size: 12px;
                    opacity: 0.8;
                }

                .welcome-stat-item strong {
                    font-size: 18px;
                    font-weight: 700;
                }

                .welcome-decoration {
                    position: absolute;
                    top: -50%;
                    right: -10%;
                    width: 300px;
                    height: 300px;
                    background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
                    border-radius: 50%;
                    z-index: 1;
                }

                /* Stats Grid */
                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
                    gap: 20px;
                    margin-bottom: 28px;
                }

                .stats-card {
                    background: white;
                    border-radius: 20px;
                    cursor: pointer;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    position: relative;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                }

                .stats-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.1);
                }

                .stats-card-inner {
                    padding: 20px;
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                }

                .stats-card-left {
                    flex: 1;
                }

                .stats-card-title {
                    font-size: 13px;
                    font-weight: 500;
                    color: #64748b;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }

                .stats-card-value {
                    font-size: 32px;
                    font-weight: 700;
                    color: #1e293b;
                    margin-top: 8px;
                    display: block;
                }

                .stats-card-trend {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    margin-top: 12px;
                    font-size: 12px;
                }

                .trend-up {
                    color: #10b981;
                }

                .trend-down {
                    color: #ef4444;
                }

                .stats-card-right {
                    padding: 12px;
                    border-radius: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stats-card-accent {
                    height: 3px;
                    width: 100%;
                    position: absolute;
                    bottom: 0;
                    left: 0;
                }

                /* Charts Section */
                .charts-section {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
                    gap: 24px;
                    margin-bottom: 28px;
                }

                .chart-card {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                    transition: all 0.3s ease;
                }

                .chart-card:hover {
                    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
                }

                .chart-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                    padding-bottom: 12px;
                    border-bottom: 2px solid #f1f5f9;
                }

                .chart-header h3 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .chart-header svg {
                    color: #94a3b8;
                }

                .chart-content {
                    min-height: 320px;
                }

                .full-width {
                    grid-column: 1 / -1;
                }

                /* Recent Section */
                .recent-section {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(450px, 1fr));
                    gap: 24px;
                    margin-bottom: 28px;
                }

                .recent-card {
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                    transition: all 0.3s ease;
                }

                .recent-card:hover {
                    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
                }

                .card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 18px 20px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .card-header-left {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .card-header-left svg {
                    color: #667eea;
                }

                .card-header-left h3 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .view-all-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    background: none;
                    border: none;
                    font-size: 13px;
                    color: #667eea;
                    cursor: pointer;
                    padding: 6px 12px;
                    border-radius: 8px;
                    transition: all 0.2s ease;
                }

                .view-all-btn:hover {
                    background: #f1f5f9;
                }

                .card-list {
                    max-height: 420px;
                    overflow-y: auto;
                }

                /* Task Row */
                .task-row {
                    padding: 12px 20px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    border-bottom: 1px solid #f8fafc;
                }

                .task-row:hover {
                    background: #f8fafc;
                }

                .task-row-content {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .task-info {
                    flex: 1;
                }

                .task-title-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex-wrap: wrap;
                    margin-bottom: 6px;
                }

                .task-title {
                    font-size: 14px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .task-badges {
                    display: flex;
                    gap: 6px;
                }

                .task-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 2px 10px;
                    font-size: 11px;
                    font-weight: 500;
                    border-radius: 20px;
                }

                .overdue-badge {
                    background: #fef2f2;
                    color: #dc2626;
                }

                .task-project {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    color: #94a3b8;
                }

                .task-meta {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                }

                .task-progress-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-width: 100px;
                }

                .task-progress-bar {
                    flex: 1;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .task-progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #667eea, #764ba2);
                    border-radius: 4px;
                    transition: width 0.3s ease;
                }

                .task-progress-value {
                    font-size: 11px;
                    font-weight: 600;
                    color: #64748b;
                }

                .task-due {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 11px;
                }

                .due-normal {
                    color: #94a3b8;
                }

                .due-overdue {
                    color: #ef4444;
                    font-weight: 500;
                }

                .task-arrow {
                    color: #cbd5e1;
                    opacity: 0;
                    transition: opacity 0.2s ease;
                }

                .task-row:hover .task-arrow {
                    opacity: 1;
                }

                /* Leave Row */
                .leave-row {
                    padding: 12px 20px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    border-bottom: 1px solid #f8fafc;
                }

                .leave-row:hover {
                    background: #f8fafc;
                }

                .leave-row-content {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .leave-info {
                    flex: 1;
                }

                .leave-header {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 6px;
                }

                .leave-name {
                    font-size: 14px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .leave-badge {
                    padding: 2px 10px;
                    font-size: 11px;
                    font-weight: 500;
                    border-radius: 20px;
                }

                .leave-details {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 12px;
                    color: #64748b;
                    margin-bottom: 4px;
                }

                .leave-type {
                    color: #475569;
                }

                .leave-days {
                    font-size: 11px;
                }

                .leave-date {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    color: #94a3b8;
                }

                .leave-arrow {
                    color: #cbd5e1;
                    opacity: 0;
                    transition: opacity 0.2s ease;
                }

                .leave-row:hover .leave-arrow {
                    opacity: 1;
                }

                /* Notification Row */
                .notification-row {
                    padding: 12px 20px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    border-bottom: 1px solid #f8fafc;
                }

                .notification-row:hover {
                    background: #f8fafc;
                }

                .notification-row.unread {
                    background: linear-gradient(90deg, #f0f9ff 0%, transparent 100%);
                }

                .notification-row-content {
                    display: flex;
                    gap: 12px;
                }

                .notification-icon-wrapper {
                    flex-shrink: 0;
                }

                .notif-success {
                    color: #10b981;
                }

                .notif-warning {
                    color: #f59e0b;
                }

                .notif-error {
                    color: #ef4444;
                }

                .notif-info {
                    color: #3b82f6;
                }

                .notification-info {
                    flex: 1;
                }

                .notification-header {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 4px;
                }

                .notification-title {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .notification-dot {
                    width: 6px;
                    height: 6px;
                    background: #3b82f6;
                    border-radius: 50%;
                }

                .notification-message {
                    font-size: 12px;
                    color: #64748b;
                    margin-bottom: 4px;
                    line-height: 1.4;
                }

                .notification-time {
                    font-size: 10px;
                    color: #94a3b8;
                }

                /* Empty State */
                .empty-state {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    padding: 48px 24px;
                    text-align: center;
                }

                .empty-state svg {
                    color: #cbd5e1;
                    margin-bottom: 12px;
                }

                .empty-state h4 {
                    font-size: 15px;
                    font-weight: 500;
                    color: #475569;
                    margin-bottom: 4px;
                }

                .empty-state p {
                    font-size: 13px;
                    color: #94a3b8;
                }

                /* Quick Actions */
                .quick-actions {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                }

                .quick-actions-header {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-bottom: 20px;
                    padding-bottom: 12px;
                    border-bottom: 2px solid #f1f5f9;
                }

                .quick-actions-header svg {
                    color: #667eea;
                }

                .quick-actions-header h3 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .quick-actions-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
                    gap: 12px;
                }

                .action-btn {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 8px;
                    padding: 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                }

                .action-btn:hover {
                    background: #f1f5f9;
                    border-color: #cbd5e1;
                    transform: translateY(-2px);
                }

                .action-btn svg {
                    color: #667eea;
                }

                /* Loading */
                .loading-container {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 60vh;
                    gap: 16px;
                }

                .loading-spinner {
                    position: relative;
                    width: 60px;
                    height: 60px;
                }

                .spinner-circle {
                    width: 60px;
                    height: 60px;
                    border: 3px solid #e2e8f0;
                    border-top-color: #667eea;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                .spinner-icon {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    color: #667eea;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                .loading-container p {
                    color: #94a3b8;
                    font-size: 14px;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .dashboard {
                        padding: 16px;
                    }

                    .welcome-content {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 20px;
                    }

                    .welcome-stats {
                        width: 100%;
                        justify-content: space-around;
                    }

                    .stats-grid {
                        grid-template-columns: 1fr;
                    }

                    .charts-section {
                        grid-template-columns: 1fr;
                    }

                    .recent-section {
                        grid-template-columns: 1fr;
                    }

                    .quick-actions-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .task-row-content {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 10px;
                    }

                    .task-meta {
                        width: 100%;
                        justify-content: space-between;
                    }
                }

                /* Scrollbar */
                .card-list::-webkit-scrollbar {
                    width: 6px;
                }

                .card-list::-webkit-scrollbar-track {
                    background: #f1f5f9;
                    border-radius: 10px;
                }

                .card-list::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 10px;
                }

                .card-list::-webkit-scrollbar-thumb:hover {
                    background: #94a3b8;
                }
            `}</style>
        </div>
    );
}