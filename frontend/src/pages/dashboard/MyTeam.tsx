// frontend/src/pages/dashboard/MyTeam.tsx
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
    Users,
    UserPlus,
    UserCheck,
    UserX,
    TrendingUp,
    Clock,
    CheckCircle2,
    AlertCircle,
    Calendar,
    Mail,
    Phone,
    MoreVertical,
    Search,
    Filter,
    ChevronDown,
    ChevronUp,
    Star,
    Award,
    BarChart3,
    PieChart as PieChartIcon,
    Activity,
    Zap,
    Sparkles,
    Eye,
    MessageCircle,
    Download,
    RefreshCw
} from 'lucide-react';

// APIs
import * as EmployeeAPI from '@/api/employee.api';
import * as TaskAPI from '@/api/task.api';
import * as ProjectAPI from '@/api/project.api';
import * as AttendanceAPI from '@/api/attendance.api';
import * as PerformanceReviewAPI from '@/api/performanceReview.api';

// Types
import type { Employee, Task, Project } from '@/types';

interface TeamMember extends Employee {
    taskStats?: {
        total: number;
        completed: number;
        inProgress: number;
        overdue: number;
        completionRate: number;
    };
    projectStats?: {
        total: number;
        active: number;
    };
    attendanceStats?: {
        present: number;
        late: number;
        absent: number;
        totalDays: number;
        attendanceRate: number;
    };
    performanceScore?: number;
}

type SortField = 'name' | 'completionRate' | 'overdue' | 'tasks' | 'performance';
type SortOrder = 'asc' | 'desc';

export default function MyTeam() {
    const { employee, user } = useAuth();
    const [members, setMembers] = useState<TeamMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortField, setSortField] = useState<SortField>('name');
    const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
    const [showMemberModal, setShowMemberModal] = useState(false);

    const fetchTeamData = useCallback(async () => {
        setLoading(true);
        try {
            // Get subordinates (team members)
            let teamMembers: Employee[] = [];

            if (employee?.id) {
                const subordinates = await EmployeeAPI.getSubordinates(String(employee.id));
                teamMembers = subordinates;
            }

            if (teamMembers.length === 0) {
                setMembers([]);
                setLoading(false);
                return;
            }

            // Fetch data for all members in parallel
            const enrichedMembers = await Promise.all(
                teamMembers.map(async (member) => {
                    const [tasks, projects, attendance, performance] = await Promise.all([
                        TaskAPI.getTasksByAssignee(String(member.id)).catch(() => []),
                        ProjectAPI.getProjectsByManager(String(member.id)).catch(() => []),
                        AttendanceAPI.getEmployeeStats(String(member.id), { startDate: "2026-01-01", endDate: "2026-01-04" }).catch(() => ({})),
                        PerformanceReviewAPI.getLatestReview(String(member.id)).catch(() => null)
                    ]);

                    const completedTasks = tasks.filter((t: Task) => t.status === 'completed').length;
                    const inProgressTasks = tasks.filter((t: Task) => t.status === 'in_progress').length;
                    const overdueTasks = tasks.filter((t: Task) =>
                        t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
                    ).length;

                    return {
                        ...member,
                        taskStats: {
                            total: tasks.length,
                            completed: completedTasks,
                            inProgress: inProgressTasks,
                            overdue: overdueTasks,
                            completionRate: tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0
                        },
                        projectStats: {
                            total: projects.length,
                            active: projects.filter((p: Project) => p.status === 'active').length
                        },
                        attendanceStats: {
                            present: attendance.presentDays || 0,
                            late: attendance.lateDays || 0,
                            absent: attendance.absentDays || 0,
                            totalDays: (attendance.presentDays || 0) + (attendance.absentDays || 0),
                            attendanceRate: attendance.attendanceRate || 0
                        },
                        performanceScore: performance?.overall_score || 0
                    };
                })
            );

            setMembers(enrichedMembers);
        } catch (error) {
            console.error('Failed to fetch team data:', error);
        } finally {
            setLoading(false);
        }
    }, [employee?.id]);

    useEffect(() => {
        fetchTeamData();
    }, [fetchTeamData]);

    // Filter and sort members
    const filteredMembers = members
        .filter(member =>
            member.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            member.employee_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            member.email?.toLowerCase().includes(searchTerm.toLowerCase())
        )
        .sort((a, b) => {
            let aVal: any, bVal: any;
            switch (sortField) {
                case 'name':
                    aVal = a.full_name || '';
                    bVal = b.full_name || '';
                    break;
                case 'completionRate':
                    aVal = a.taskStats?.completionRate || 0;
                    bVal = b.taskStats?.completionRate || 0;
                    break;
                case 'overdue':
                    aVal = a.taskStats?.overdue || 0;
                    bVal = b.taskStats?.overdue || 0;
                    break;
                case 'tasks':
                    aVal = a.taskStats?.total || 0;
                    bVal = b.taskStats?.total || 0;
                    break;
                case 'performance':
                    aVal = a.performanceScore || 0;
                    bVal = b.performanceScore || 0;
                    break;
                default:
                    aVal = a.full_name || '';
                    bVal = b.full_name || '';
            }

            if (sortOrder === 'asc') {
                return aVal > bVal ? 1 : -1;
            } else {
                return aVal < bVal ? 1 : -1;
            }
        });

    // Team statistics
    const teamStats = {
        totalMembers: members.length,
        totalTasks: members.reduce((sum, m) => sum + (m.taskStats?.total || 0), 0),
        completedTasks: members.reduce((sum, m) => sum + (m.taskStats?.completed || 0), 0),
        overdueTasks: members.reduce((sum, m) => sum + (m.taskStats?.overdue || 0), 0),
        avgCompletionRate: members.length > 0
            ? Math.round(members.reduce((sum, m) => sum + (m.taskStats?.completionRate || 0), 0) / members.length)
            : 0,
        avgPerformance: members.length > 0
            ? Math.round(members.reduce((sum, m) => sum + (m.performanceScore || 0), 0) / members.length)
            : 0,
        topPerformer: members.length > 0
            ? [...members].sort((a, b) => (b.performanceScore || 0) - (a.performanceScore || 0))[0]
            : null
    };

    const getPerformanceLabel = (score: number) => {
        if (score >= 90) return { label: 'Xuất sắc', color: '#10b981', icon: '🏆' };
        if (score >= 75) return { label: 'Tốt', color: '#3b82f6', icon: '⭐' };
        if (score >= 60) return { label: 'Đạt', color: '#f59e0b', icon: '👍' };
        if (score >= 40) return { label: 'Cần cải thiện', color: '#ef4444', icon: '⚠️' };
        return { label: 'Yếu', color: '#dc2626', icon: '❌' };
    };

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };

    const SortIcon = ({ field }: { field: SortField }) => {
        if (sortField !== field) return <ChevronDown size={14} className="opacity-30" />;
        return sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
    };

    if (loading) {
        return (
            <div className="myteam-loading">
                <div className="myteam-loading-spinner">
                    <div className="myteam-spinner-circle" />
                    <Sparkles size={24} className="myteam-spinner-icon" />
                </div>
                <p>Đang tải thông tin team...</p>
            </div>
        );
    }

    if (members.length === 0) {
        return (
            <div className="myteam-empty">
                <Users size={64} />
                <h3>Chưa có thành viên trong team</h3>
                <p>Bạn chưa được phân công quản lý thành viên nào</p>
                <button className="empty-btn" onClick={() => window.location.href = '/employees'}>
                    Xem danh sách nhân viên
                </button>
            </div>
        );
    }

    return (
        <div className="myteam">
            {/* Header */}
            <div className="myteam-header">
                <div className="myteam-header-left">
                    <h1>Đội ngũ của tôi</h1>
                    <p>Quản lý và theo dõi hiệu suất làm việc của các thành viên trong team</p>
                </div>
                <button className="myteam-refresh-btn" onClick={fetchTeamData}>
                    <RefreshCw size={16} />
                    Làm mới
                </button>
            </div>

            {/* Team Stats Overview */}
            <div className="myteam-stats-grid">
                <div className="team-stat-card">
                    <div className="team-stat-icon purple">
                        <Users size={22} />
                    </div>
                    <div className="team-stat-info">
                        <span className="team-stat-value">{teamStats.totalMembers}</span>
                        <span className="team-stat-label">Thành viên</span>
                    </div>
                </div>
                <div className="team-stat-card">
                    <div className="team-stat-icon blue">
                        <CheckCircle2 size={22} />
                    </div>
                    <div className="team-stat-info">
                        <span className="team-stat-value">{teamStats.completedTasks}</span>
                        <span className="team-stat-label">Hoàn thành</span>
                        <span className="team-stat-sub">/ {teamStats.totalTasks} tasks</span>
                    </div>
                </div>
                <div className="team-stat-card">
                    <div className="team-stat-icon orange">
                        <Clock size={22} />
                    </div>
                    <div className="team-stat-info">
                        <span className="team-stat-value">{teamStats.overdueTasks}</span>
                        <span className="team-stat-label">Quá hạn</span>
                    </div>
                </div>
                <div className="team-stat-card">
                    <div className="team-stat-icon green">
                        <TrendingUp size={22} />
                    </div>
                    <div className="team-stat-info">
                        <span className="team-stat-value">{teamStats.avgCompletionRate}%</span>
                        <span className="team-stat-label">TB hoàn thành</span>
                    </div>
                </div>
                <div className="team-stat-card">
                    <div className="team-stat-icon yellow">
                        <Award size={22} />
                    </div>
                    <div className="team-stat-info">
                        <span className="team-stat-value">{teamStats.avgPerformance}</span>
                        <span className="team-stat-label">Điểm TB</span>
                    </div>
                </div>
            </div>

            {/* Top Performer Banner */}
            {teamStats.topPerformer && (
                <div className="top-performer-banner">
                    <div className="top-performer-icon">
                        <Award size={28} />
                    </div>
                    <div className="top-performer-content">
                        <span className="top-performer-label">🌟 Thành viên xuất sắc nhất tháng</span>
                        <div className="top-performer-name">
                            {teamStats.topPerformer.full_name}
                            <span className="top-performer-score">{teamStats.topPerformer.performanceScore} điểm</span>
                        </div>
                    </div>
                    <div className="top-performer-decoration" />
                </div>
            )}

            {/* Toolbar */}
            <div className="myteam-toolbar">
                <div className="toolbar-left">
                    <div className="search-wrapper">
                        <Search size={16} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm theo tên, mã NV, email..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                </div>
                <div className="toolbar-right">
                    <div className="view-toggle">
                        <button
                            className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                            onClick={() => setViewMode('grid')}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <rect x="3" y="3" width="7" height="7" rx="1" />
                                <rect x="14" y="3" width="7" height="7" rx="1" />
                                <rect x="3" y="14" width="7" height="7" rx="1" />
                                <rect x="14" y="14" width="7" height="7" rx="1" />
                            </svg>
                        </button>
                        <button
                            className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
                            onClick={() => setViewMode('table')}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 6h18M3 12h18M3 18h18" />
                                <path d="M8 6v12M16 6v12" />
                            </svg>
                        </button>
                    </div>
                    <button className="export-btn" onClick={() => { }}>
                        <Download size={16} />
                        Xuất báo cáo
                    </button>
                </div>
            </div>

            {/* Sort Bar */}
            <div className="myteam-sort-bar">
                <span className="sort-label">Sắp xếp theo:</span>
                <button className={`sort-btn ${sortField === 'name' ? 'active' : ''}`} onClick={() => handleSort('name')}>
                    Tên <SortIcon field="name" />
                </button>
                <button className={`sort-btn ${sortField === 'completionRate' ? 'active' : ''}`} onClick={() => handleSort('completionRate')}>
                    Tỷ lệ HT <SortIcon field="completionRate" />
                </button>
                <button className={`sort-btn ${sortField === 'overdue' ? 'active' : ''}`} onClick={() => handleSort('overdue')}>
                    Quá hạn <SortIcon field="overdue" />
                </button>
                <button className={`sort-btn ${sortField === 'tasks' ? 'active' : ''}`} onClick={() => handleSort('tasks')}>
                    Số tasks <SortIcon field="tasks" />
                </button>
                <button className={`sort-btn ${sortField === 'performance' ? 'active' : ''}`} onClick={() => handleSort('performance')}>
                    Điểm số <SortIcon field="performance" />
                </button>
            </div>

            {/* Result Count */}
            <div className="myteam-result-count">
                <span>Tìm thấy <strong>{filteredMembers.length}</strong> thành viên</span>
            </div>

            {/* Grid View */}
            {viewMode === 'grid' && (
                <div className="myteam-grid">
                    {filteredMembers.map((member) => {
                        const performance = getPerformanceLabel(member.performanceScore || 0);
                        return (
                            <div key={member.id} className="member-card">
                                <div className="member-card-header">
                                    <div className="member-avatar">
                                        {member.avatar_url ? (
                                            <img src={member.avatar_url} alt={member.full_name} />
                                        ) : (
                                            <div className="avatar-placeholder">
                                                {member.full_name?.charAt(0) || '?'}
                                            </div>
                                        )}
                                    </div>
                                    <div className="member-info">
                                        <h3 className="member-name">{member.full_name}</h3>
                                        <span className="member-code">{member.employee_code}</span>
                                    </div>
                                    <button
                                        className="member-more-btn"
                                        onClick={() => {
                                            setSelectedMember(member);
                                            setShowMemberModal(true);
                                        }}
                                    >
                                        <Eye size={16} />
                                    </button>
                                </div>

                                <div className="member-contact">
                                    {member.email && (
                                        <div className="contact-item">
                                            <Mail size={12} />
                                            <span>{member.email}</span>
                                        </div>
                                    )}
                                    {member.phone && (
                                        <div className="contact-item">
                                            <Phone size={12} />
                                            <span>{member.phone}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="member-stats">
                                    <div className="member-stat">
                                        <div className="stat-header">
                                            <CheckCircle2 size={12} />
                                            <span>Hoàn thành</span>
                                        </div>
                                        <div className="stat-value">
                                            {member.taskStats?.completed}/{member.taskStats?.total}
                                        </div>
                                        <div className="stat-progress">
                                            <div
                                                className="stat-progress-fill green"
                                                style={{ width: `${member.taskStats?.completionRate || 0}%` }}
                                            />
                                        </div>
                                    </div>
                                    <div className="member-stat">
                                        <div className="stat-header">
                                            <AlertCircle size={12} />
                                            <span>Quá hạn</span>
                                        </div>
                                        <div className="stat-value overdue-value">
                                            {member.taskStats?.overdue || 0}
                                        </div>
                                    </div>
                                    <div className="member-stat">
                                        <div className="stat-header">
                                            <Award size={12} />
                                            <span>Hiệu suất</span>
                                        </div>
                                        <div className="stat-value" style={{ color: performance.color }}>
                                            {member.performanceScore || 0}
                                        </div>
                                        <div className="stat-label-small">{performance.label}</div>
                                    </div>
                                </div>

                                <div className="member-card-footer">
                                    <button
                                        className="footer-btn"
                                        onClick={() => window.location.href = `/employees/${member.id}`}
                                    >
                                        <UserCheck size={14} />
                                        Xem chi tiết
                                    </button>
                                    <button
                                        className="footer-btn primary"
                                        onClick={() => window.location.href = `/tasks?assignee=${member.id}`}
                                    >
                                        <BarChart3 size={14} />
                                        Xem tasks
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Table View */}
            {viewMode === 'table' && (
                <div className="myteam-table-wrapper">
                    <table className="myteam-table">
                        <thead>
                            <tr>
                                <th>Thành viên</th>
                                <th>Vị trí</th>
                                <th>Tổng tasks</th>
                                <th>Hoàn thành</th>
                                <th>Quá hạn</th>
                                <th>Tỷ lệ HT</th>
                                <th>Điểm số</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredMembers.map((member) => {
                                const performance = getPerformanceLabel(member.performanceScore || 0);
                                return (
                                    <tr key={member.id} className="table-row">
                                        <td className="member-cell">
                                            <div className="member-avatar-small">
                                                {member.avatar_url ? (
                                                    <img src={member.avatar_url} alt={member.full_name} />
                                                ) : (
                                                    <div className="avatar-small-placeholder">
                                                        {member.full_name?.charAt(0) || '?'}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="member-cell-info">
                                                <span className="member-cell-name">{member.full_name}</span>
                                                <span className="member-cell-code">{member.employee_code}</span>
                                            </div>
                                        </td>
                                        <td>{member.position || '-'}</td>
                                        <td>{member.taskStats?.total || 0}</td>
                                        <td className="completed-cell">{member.taskStats?.completed || 0}</td>
                                        <td className="overdue-cell">{member.taskStats?.overdue || 0}</td>
                                        <td>
                                            <div className="table-progress">
                                                <div className="table-progress-bar">
                                                    <div
                                                        className="table-progress-fill"
                                                        style={{ width: `${member.taskStats?.completionRate || 0}%` }}
                                                    />
                                                </div>
                                                <span>{member.taskStats?.completionRate || 0}%</span>
                                            </div>
                                        </td>
                                        <td>
                                            <span className="performance-badge" style={{ backgroundColor: `${performance.color}15`, color: performance.color }}>
                                                {performance.icon} {member.performanceScore || 0}
                                            </span>
                                        </td>
                                        <td className="actions-cell">
                                            <button
                                                className="table-action"
                                                onClick={() => window.location.href = `/employees/${member.id}`}
                                                title="Chi tiết"
                                            >
                                                <Eye size={14} />
                                            </button>
                                            <button
                                                className="table-action"
                                                onClick={() => window.location.href = `/tasks?assignee=${member.id}`}
                                                title="Công việc"
                                            >
                                                <BarChart3 size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Member Detail Modal */}
            {showMemberModal && selectedMember && (
                <div className="modal-overlay" onClick={() => setShowMemberModal(false)}>
                    <div className="modal-container large" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Chi tiết thành viên</h3>
                            <button className="modal-close" onClick={() => setShowMemberModal(false)}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M18 6L6 18M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="modal-body">
                            {/* Member Profile */}
                            <div className="modal-profile">
                                <div className="modal-avatar">
                                    {selectedMember.avatar_url ? (
                                        <img src={selectedMember.avatar_url} alt={selectedMember.full_name} />
                                    ) : (
                                        <div className="modal-avatar-placeholder">
                                            {selectedMember.full_name?.charAt(0) || '?'}
                                        </div>
                                    )}
                                </div>
                                <div className="modal-profile-info">
                                    <h2>{selectedMember.full_name}</h2>
                                    <p className="modal-code">{selectedMember.employee_code}</p>
                                    <div className="modal-contact">
                                        {selectedMember.email && <span>📧 {selectedMember.email}</span>}
                                        {selectedMember.phone && <span>📞 {selectedMember.phone}</span>}
                                    </div>
                                    <p className="modal-position">{selectedMember.position || 'Nhân viên'}</p>
                                </div>
                            </div>

                            {/* Stats Grid in Modal */}
                            <div className="modal-stats-grid">
                                <div className="modal-stat">
                                    <div className="modal-stat-icon blue">
                                        <CheckCircle2 size={18} />
                                    </div>
                                    <div>
                                        <div className="modal-stat-value">{selectedMember.taskStats?.completionRate || 0}%</div>
                                        <div className="modal-stat-label">Tỷ lệ hoàn thành</div>
                                    </div>
                                </div>
                                <div className="modal-stat">
                                    <div className="modal-stat-icon orange">
                                        <Clock size={18} />
                                    </div>
                                    <div>
                                        <div className="modal-stat-value">{selectedMember.taskStats?.overdue || 0}</div>
                                        <div className="modal-stat-label">Công việc quá hạn</div>
                                    </div>
                                </div>
                                <div className="modal-stat">
                                    <div className="modal-stat-icon purple">
                                        <Award size={18} />
                                    </div>
                                    <div>
                                        <div className="modal-stat-value">{selectedMember.performanceScore || 0}</div>
                                        <div className="modal-stat-label">Điểm hiệu suất</div>
                                    </div>
                                </div>
                                <div className="modal-stat">
                                    <div className="modal-stat-icon green">
                                        <TrendingUp size={18} />
                                    </div>
                                    <div>
                                        <div className="modal-stat-value">{selectedMember.attendanceStats?.attendanceRate || 0}%</div>
                                        <div className="modal-stat-label">Chấm công</div>
                                    </div>
                                </div>
                            </div>

                            {/* Task Breakdown */}
                            <div className="modal-section">
                                <h4>Phân bố công việc</h4>
                                <div className="task-breakdown">
                                    <div className="breakdown-item">
                                        <span className="breakdown-label">Đã hoàn thành</span>
                                        <div className="breakdown-bar">
                                            <div className="breakdown-fill green" style={{ width: `${(selectedMember.taskStats?.completed || 0) / (selectedMember.taskStats?.total || 1) * 100}%` }} />
                                        </div>
                                        <span className="breakdown-value">{selectedMember.taskStats?.completed || 0}</span>
                                    </div>
                                    <div className="breakdown-item">
                                        <span className="breakdown-label">Đang làm</span>
                                        <div className="breakdown-bar">
                                            <div className="breakdown-fill blue" style={{ width: `${(selectedMember.taskStats?.inProgress || 0) / (selectedMember.taskStats?.total || 1) * 100}%` }} />
                                        </div>
                                        <span className="breakdown-value">{selectedMember.taskStats?.inProgress || 0}</span>
                                    </div>
                                    <div className="breakdown-item">
                                        <span className="breakdown-label">Quá hạn</span>
                                        <div className="breakdown-bar">
                                            <div className="breakdown-fill red" style={{ width: `${(selectedMember.taskStats?.overdue || 0) / (selectedMember.taskStats?.total || 1) * 100}%` }} />
                                        </div>
                                        <span className="breakdown-value">{selectedMember.taskStats?.overdue || 0}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="modal-btn cancel" onClick={() => setShowMemberModal(false)}>
                                Đóng
                            </button>
                            <button className="modal-btn submit" onClick={() => window.location.href = `/employees/${selectedMember.id}`}>
                                Xem chi tiết đầy đủ
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                /* ============================================
                   MY TEAM PAGE - COMPLETE CSS
                ============================================ */
                
                .myteam {
                    padding: 24px 32px;
                    max-width: 1400px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .myteam-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 28px;
                }

                .myteam-header-left h1 {
                    font-size: 28px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 8px;
                }

                .myteam-header-left p {
                    color: #64748b;
                    font-size: 14px;
                }

                .myteam-refresh-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .myteam-refresh-btn:hover {
                    background: #f8fafc;
                    border-color: #cbd5e1;
                }

                /* Team Stats Grid */
                .myteam-stats-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .team-stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 16px 20px;
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: transform 0.2s, box-shadow 0.2s;
                }

                .team-stat-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(0,0,0,0.08);
                }

                .team-stat-icon {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .team-stat-icon.purple { background: #f5f3ff; color: #7c3aed; }
                .team-stat-icon.blue { background: #eff6ff; color: #2563eb; }
                .team-stat-icon.orange { background: #fff7ed; color: #ea580c; }
                .team-stat-icon.green { background: #ecfdf5; color: #059669; }
                .team-stat-icon.yellow { background: #fffbeb; color: #d97706; }

                .team-stat-info {
                    flex: 1;
                }

                .team-stat-value {
                    font-size: 28px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .team-stat-label {
                    font-size: 12px;
                    color: #64748b;
                }

                .team-stat-sub {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-left: 4px;
                }

                /* Top Performer Banner */
                .top-performer-banner {
                    background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
                    border-radius: 16px;
                    padding: 16px 24px;
                    margin-bottom: 24px;
                    display: flex;
                    align-items: center;
                    gap: 20px;
                    position: relative;
                    overflow: hidden;
                }

                .top-performer-icon {
                    width: 56px;
                    height: 56px;
                    background: #fbbf24;
                    border-radius: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                }

                .top-performer-content {
                    flex: 1;
                }

                .top-performer-label {
                    font-size: 12px;
                    font-weight: 500;
                    color: #92400e;
                    text-transform: uppercase;
                    letter-spacing: 0.5px;
                }

                .top-performer-name {
                    font-size: 18px;
                    font-weight: 700;
                    color: #78350f;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-top: 4px;
                }

                .top-performer-score {
                    font-size: 14px;
                    font-weight: 600;
                    background: #fbbf24;
                    padding: 4px 12px;
                    border-radius: 20px;
                    color: #78350f;
                }

                .top-performer-decoration {
                    position: absolute;
                    right: -20px;
                    top: -20px;
                    width: 100px;
                    height: 100px;
                    background: radial-gradient(circle, rgba(251,191,36,0.3) 0%, transparent 70%);
                    border-radius: 50%;
                }

                /* Toolbar */
                .myteam-toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    flex-wrap: wrap;
                    gap: 12px;
                }

                .toolbar-left {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .search-wrapper {
                    position: relative;
                }

                .search-icon {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .search-input {
                    padding: 8px 12px 8px 36px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    width: 280px;
                    font-size: 13px;
                    background: white;
                    transition: all 0.2s;
                }

                .search-input:focus {
                    outline: none;
                    border-color: #3b82f6;
                    box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
                }

                .toolbar-right {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .view-toggle {
                    display: flex;
                    gap: 4px;
                    background: #f1f5f9;
                    padding: 4px;
                    border-radius: 12px;
                }

                .view-btn {
                    padding: 6px 12px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: all 0.2s;
                }

                .view-btn.active {
                    background: white;
                    color: #3b82f6;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                }

                .export-btn {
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

                .export-btn:hover {
                    background: #f8fafc;
                }

                /* Sort Bar */
                .myteam-sort-bar {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex-wrap: wrap;
                    margin-bottom: 16px;
                    padding: 12px 16px;
                    background: white;
                    border-radius: 12px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .sort-label {
                    font-size: 12px;
                    color: #64748b;
                }

                .sort-btn {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    padding: 6px 12px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .sort-btn:hover {
                    background: #f1f5f9;
                }

                .sort-btn.active {
                    background: #eff6ff;
                    color: #2563eb;
                }

                /* Result Count */
                .myteam-result-count {
                    margin-bottom: 20px;
                }

                .myteam-result-count span {
                    font-size: 13px;
                    color: #64748b;
                }

                .myteam-result-count strong {
                    color: #1e293b;
                    font-weight: 600;
                }

                /* Grid View */
                .myteam-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
                    gap: 20px;
                    margin-bottom: 32px;
                }

                .member-card {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: all 0.3s ease;
                }

                .member-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 12px 24px rgba(0,0,0,0.1);
                }

                .member-card-header {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 16px;
                }

                .member-avatar {
                    width: 56px;
                    height: 56px;
                    border-radius: 28px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                }

                .member-avatar img {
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
                    font-size: 24px;
                    font-weight: 600;
                    color: white;
                }

                .member-info {
                    flex: 1;
                }

                .member-name {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 4px 0;
                }

                .member-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .member-more-btn {
                    width: 32px;
                    height: 32px;
                    border-radius: 8px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: #f8fafc;
                    border: none;
                    cursor: pointer;
                    color: #64748b;
                    transition: all 0.2s;
                }

                .member-more-btn:hover {
                    background: #f1f5f9;
                    color: #3b82f6;
                }

                .member-contact {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    padding: 12px 0;
                    margin-bottom: 12px;
                    border-top: 1px solid #f1f5f9;
                    border-bottom: 1px solid #f1f5f9;
                }

                .contact-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .member-stats {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 16px;
                    margin-bottom: 16px;
                }

                .member-stat {
                    text-align: center;
                }

                .stat-header {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 4px;
                    font-size: 11px;
                    color: #94a3b8;
                    margin-bottom: 6px;
                }

                .stat-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .overdue-value {
                    color: #dc2626;
                }

                .stat-progress {
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                    margin-top: 8px;
                }

                .stat-progress-fill {
                    height: 100%;
                    border-radius: 4px;
                    transition: width 0.3s ease;
                }

                .stat-progress-fill.green {
                    background: linear-gradient(90deg, #10b981, #059669);
                }

                .stat-label-small {
                    font-size: 10px;
                    color: #94a3b8;
                    margin-top: 4px;
                }

                .member-card-footer {
                    display: flex;
                    gap: 10px;
                }

                .footer-btn {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    padding: 10px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: 1px solid #e2e8f0;
                    background: white;
                    color: #475569;
                }

                .footer-btn:hover {
                    background: #f8fafc;
                }

                .footer-btn.primary {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    color: white;
                }

                .footer-btn.primary:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                /* Table View */
                .myteam-table-wrapper {
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    margin-bottom: 32px;
                }

                .myteam-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .myteam-table th {
                    text-align: left;
                    padding: 16px 20px;
                    background: #f8fafc;
                    font-size: 13px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .myteam-table td {
                    padding: 14px 20px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .member-cell {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .member-avatar-small {
                    width: 36px;
                    height: 36px;
                    border-radius: 18px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                }

                .member-avatar-small img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .avatar-small-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 14px;
                    font-weight: 600;
                    color: white;
                }

                .member-cell-info {
                    display: flex;
                    flex-direction: column;
                }

                .member-cell-name {
                    font-weight: 600;
                    color: #1e293b;
                }

                .member-cell-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .completed-cell {
                    color: #059669;
                    font-weight: 500;
                }

                .overdue-cell {
                    color: #dc2626;
                    font-weight: 500;
                }

                .table-progress {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    min-width: 100px;
                }

                .table-progress-bar {
                    flex: 1;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .table-progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 4px;
                }

                .performance-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                .actions-cell {
                    display: flex;
                    gap: 8px;
                }

                .table-action {
                    padding: 6px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: all 0.2s;
                }

                .table-action:hover {
                    background: #f1f5f9;
                    color: #3b82f6;
                }

                /* Modal */
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0,0,0,0.5);
                    backdrop-filter: blur(4px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                }

                .modal-container {
                    background: white;
                    border-radius: 24px;
                    max-width: 90%;
                    max-height: 90vh;
                    overflow-y: auto;
                    animation: modalSlideIn 0.3s ease;
                }

                .modal-container.large {
                    width: 600px;
                }

                @keyframes modalSlideIn {
                    from {
                        opacity: 0;
                        transform: translateY(-20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px 24px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .modal-header h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .modal-close {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: color 0.2s;
                }

                .modal-close:hover {
                    color: #475569;
                }

                .modal-body {
                    padding: 24px;
                }

                .modal-profile {
                    display: flex;
                    gap: 20px;
                    margin-bottom: 24px;
                    padding-bottom: 20px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .modal-avatar {
                    width: 80px;
                    height: 80px;
                    border-radius: 40px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                }

                .modal-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .modal-avatar-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 32px;
                    font-weight: 600;
                    color: white;
                }

                .modal-profile-info h2 {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0 0 4px 0;
                }

                .modal-code {
                    font-size: 12px;
                    color: #94a3b8;
                    margin-bottom: 8px;
                }

                .modal-contact {
                    display: flex;
                    gap: 16px;
                    font-size: 12px;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                .modal-position {
                    font-size: 13px;
                    color: #3b82f6;
                    font-weight: 500;
                }

                .modal-stats-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .modal-stat {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .modal-stat-icon {
                    width: 36px;
                    height: 36px;
                    border-radius: 10px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .modal-stat-icon.blue { background: #eff6ff; color: #2563eb; }
                .modal-stat-icon.orange { background: #fff7ed; color: #ea580c; }
                .modal-stat-icon.purple { background: #f5f3ff; color: #7c3aed; }
                .modal-stat-icon.green { background: #ecfdf5; color: #059669; }

                .modal-stat-value {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .modal-stat-label {
                    font-size: 11px;
                    color: #64748b;
                }

                .modal-section {
                    margin-top: 20px;
                }

                .modal-section h4 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 12px 0;
                }

                .task-breakdown {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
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
                    height: 8px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .breakdown-fill {
                    height: 100%;
                    border-radius: 4px;
                }

                .breakdown-fill.green { background: #10b981; }
                .breakdown-fill.blue { background: #3b82f6; }
                .breakdown-fill.red { background: #ef4444; }

                .breakdown-value {
                    width: 40px;
                    font-size: 12px;
                    font-weight: 500;
                    color: #1e293b;
                    text-align: right;
                }

                .modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    padding: 16px 24px 24px;
                    border-top: 1px solid #f1f5f9;
                }

                .modal-btn {
                    padding: 10px 20px;
                    border-radius: 12px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: none;
                }

                .modal-btn.cancel {
                    background: #f1f5f9;
                    color: #475569;
                }

                .modal-btn.cancel:hover {
                    background: #e2e8f0;
                }

                .modal-btn.submit {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .modal-btn.submit:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                /* Loading & Empty States */
                .myteam-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 60vh;
                    gap: 16px;
                }

                .myteam-loading-spinner {
                    position: relative;
                    width: 60px;
                    height: 60px;
                }

                .myteam-spinner-circle {
                    width: 60px;
                    height: 60px;
                    border: 3px solid #e2e8f0;
                    border-top-color: #667eea;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                .myteam-spinner-icon {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    color: #667eea;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                .myteam-loading p {
                    color: #94a3b8;
                    font-size: 14px;
                }

                .myteam-empty {
                    text-align: center;
                    padding: 80px 20px;
                    background: white;
                    border-radius: 24px;
                }

                .myteam-empty svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .myteam-empty h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .myteam-empty p {
                    color: #94a3b8;
                    margin-bottom: 24px;
                }

                .empty-btn {
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                    border: none;
                    border-radius: 12px;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .empty-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .myteam {
                        padding: 16px;
                    }

                    .myteam-stats-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .myteam-grid {
                        grid-template-columns: 1fr;
                    }

                    .modal-stats-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .modal-profile {
                        flex-direction: column;
                        align-items: center;
                        text-align: center;
                    }

                    .modal-contact {
                        justify-content: center;
                    }

                    .myteam-table-wrapper {
                        overflow-x: auto;
                    }

                    .myteam-table {
                        min-width: 800px;
                    }

                    .toolbar-left {
                        flex-direction: column;
                        width: 100%;
                    }

                    .search-input {
                        width: 100%;
                    }

                    .toolbar-right {
                        width: 100%;
                        justify-content: space-between;
                    }
                }
            `}</style>
        </div>
    );
}