// frontend/src/pages/attendance/TeamAttendance.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useAuth, useUserRole } from '@/hooks/useAuth';
import {
    Users,
    Search,
    Filter,
    Download,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Calendar,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    Eye,
    FileText,
    TrendingUp,
    Zap,
    Wifi,
    Briefcase,
    User,
    Mail,
    Phone,
    ChevronDown,
    ChevronUp,
    X
} from 'lucide-react';

// APIs
import * as AttendanceAPI from '@/api/attendance.api';
import * as EmployeeAPI from '@/api/employee.api';
import * as DepartmentAPI from '@/api/department.api';

// Types
import type { Attendance, Employee, Department } from '@/types';

// ============================
// TYPES
// ============================
type AttendanceStatus = 'present' | 'absent' | 'late' | 'early_leave' | 'remote' | 'holiday' | 'leave';

interface TeamMemberAttendance {
    employee: Employee;
    monthlyStats: {
        totalWorkDays: number;
        presentDays: number;
        absentDays: number;
        lateDays: number;
        remoteDays: number;
        leaveDays: number;
        totalHours: number;
        overtimeHours: number;
        attendanceRate: number;
    };
    dailyRecords: Attendance[];
}

interface TeamFilters {
    search: string;
    departmentId: string;
    status: string;
    minAttendanceRate: number;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<AttendanceStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    present: { label: 'Đi làm', color: '#10b981', bg: '#ecfdf5', icon: <CheckCircle size={12} /> },
    absent: { label: 'Vắng', color: '#ef4444', bg: '#fef2f2', icon: <XCircle size={12} /> },
    late: { label: 'Đi muộn', color: '#f59e0b', bg: '#fffbeb', icon: <AlertCircle size={12} /> },
    early_leave: { label: 'Về sớm', color: '#f59e0b', bg: '#fffbeb', icon: <AlertCircle size={12} /> },
    remote: { label: 'Làm từ xa', color: '#3b82f6', bg: '#eff6ff', icon: <Wifi size={12} /> },
    holiday: { label: 'Nghỉ lễ', color: '#8b5cf6', bg: '#f5f3ff', icon: <Calendar size={12} /> },
    leave: { label: 'Nghỉ phép', color: '#64748b', bg: '#f1f5f9', icon: <Briefcase size={12} /> }
};

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// ============================
// EXPORT TO CSV FUNCTION
// ============================
const exportToCSV = (data: TeamMemberAttendance[], year: number, month: number) => {
    const headers = [
        'Mã NV', 'Họ tên', 'Phòng ban', 'Email', 'Số điện thoại',
        'Tổng ngày công', 'Đi làm', 'Vắng', 'Đi muộn', 'Làm từ xa', 'Nghỉ phép',
        'Tổng giờ', 'Tăng ca', 'Tỷ lệ chấm công'
    ];

    const rows = data.map(member => [
        member.employee.employee_code,
        member.employee.full_name,
        member.employee.department_id || '',
        member.employee.email || '',
        member.employee.phone || '',
        member.monthlyStats.totalWorkDays,
        member.monthlyStats.presentDays,
        member.monthlyStats.absentDays,
        member.monthlyStats.lateDays,
        member.monthlyStats.remoteDays,
        member.monthlyStats.leaveDays,
        member.monthlyStats.totalHours.toFixed(1),
        member.monthlyStats.overtimeHours.toFixed(1),
        `${member.monthlyStats.attendanceRate}%`
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `bang_cham_cong_team_${month}_${year}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

// ============================
// MEMBER DETAIL MODAL
// ============================
interface MemberDetailModalProps {
    isOpen: boolean;
    member: TeamMemberAttendance | null;
    onClose: () => void;
    year: number;
    month: number;
}

const MemberDetailModal = ({ isOpen, member, onClose, year, month }: MemberDetailModalProps) => {
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 15;

    if (!isOpen || !member) return null;

    const totalPages = Math.ceil(member.dailyRecords.length / pageSize);
    const paginatedRecords = member.dailyRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    const getStatusBadge = (status: string) => {
        const config = STATUS_CONFIG[status as AttendanceStatus];
        if (!config) return <span className="status-badge">—</span>;
        return (
            <span className="status-badge" style={{ background: config.bg, color: config.color }}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container member-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Chi tiết chấm công - {member.employee.full_name}</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="member-info-summary">
                        <div className="info-item">
                            <User size={14} />
                            <span>{member.employee.full_name}</span>
                        </div>
                        <div className="info-item">
                            <Mail size={14} />
                            <span>{member.employee.email || '—'}</span>
                        </div>
                        <div className="info-item">
                            <Phone size={14} />
                            <span>{member.employee.phone || '—'}</span>
                        </div>
                    </div>

                    <div className="modal-stats">
                        <div className="stat">
                            <span className="stat-label">Ngày công</span>
                            <span className="stat-value">{member.monthlyStats.presentDays}</span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Đi muộn</span>
                            <span className="stat-value">{member.monthlyStats.lateDays}</span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Tổng giờ</span>
                            <span className="stat-value">{member.monthlyStats.totalHours.toFixed(1)}h</span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Tăng ca</span>
                            <span className="stat-value">{member.monthlyStats.overtimeHours.toFixed(1)}h</span>
                        </div>
                        <div className="stat">
                            <span className="stat-label">Tỷ lệ HT</span>
                            <span className="stat-value">{member.monthlyStats.attendanceRate}%</span>
                        </div>
                    </div>

                    <div className="daily-records">
                        <h4>Chi tiết theo ngày - Tháng {month}/{year}</h4>
                        <div className="table-wrapper">
                            <table className="detail-table">
                                <thead>
                                    <tr>
                                        <th>Ngày</th>
                                        <th>Thứ</th>
                                        <th>Trạng thái</th>
                                        <th>Check-in</th>
                                        <th>Check-out</th>
                                        <th>Tổng giờ</th>
                                        <th>Tăng ca</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paginatedRecords.map((record, idx) => {
                                        const date = new Date(record.work_date);
                                        return (
                                            <tr key={idx}>
                                                <td>{record.work_date}</td>
                                                <td>{WEEKDAYS[date.getDay()]}</td>
                                                <td>{getStatusBadge(record.status)}</td>
                                                <td>{record.check_in || '—'}</td>
                                                <td>{record.check_out || '—'}</td>
                                                <td>{record.total_hours?.toFixed(1) || 0}h</td>
                                                <td>{record.overtime_hours?.toFixed(1) || 0}h</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {totalPages > 1 && (
                            <div className="pagination">
                                <button
                                    className="pagination-btn"
                                    disabled={currentPage === 1}
                                    onClick={() => setCurrentPage(p => p - 1)}
                                >
                                    Trước
                                </button>
                                <span>Trang {currentPage}/{totalPages}</span>
                                <button
                                    className="pagination-btn"
                                    disabled={currentPage === totalPages}
                                    onClick={() => setCurrentPage(p => p + 1)}
                                >
                                    Sau
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function TeamAttendance() {
    const { employee } = useAuth();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [currentDate, setCurrentDate] = useState(new Date());
    const [teamMembers, setTeamMembers] = useState<TeamMemberAttendance[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<TeamFilters>({
        search: '',
        departmentId: 'all',
        status: 'all',
        minAttendanceRate: 0
    });
    const [sortField, setSortField] = useState<'name' | 'attendanceRate' | 'totalHours' | 'lateDays'>('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
    const [showFilters, setShowFilters] = useState(false);
    const [selectedMember, setSelectedMember] = useState<TeamMemberAttendance | null>(null);
    const [showMemberModal, setShowMemberModal] = useState(false);
    const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR && !isManager) {
            window.location.href = '/attendance';
        }
    }, [isAdmin, isHR, isManager]);

    const fetchTeamData = useCallback(async () => {
        if (!employee?.id) return;
        setLoading(true);

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

        try {
            // Get subordinates (team members)
            let teamMembersList: any = [];

            if (isAdmin || isHR) {
                // Admin/HR can see all employees
                teamMembersList = await EmployeeAPI.getAllEmployees();
                teamMembersList = teamMembersList.data;
            } else if (employee.id) {
                // Manager sees only their team
                const subordinates: any = await EmployeeAPI.getSubordinates(String(employee.id));
                teamMembersList = subordinates.data;
            }

            // Get departments
            const departmentsData: any = await DepartmentAPI.getAllDepartments();
            setDepartments(departmentsData.data);

            // Get attendance for each member
            const membersWithAttendance = await Promise.all(
                teamMembersList.map(async (member: any) => {
                    const attendanceRecords: any = await AttendanceAPI.getAttendanceByDateRange({
                        startDate,
                        endDate,
                        employeeId: member.id
                    }).catch(() => []);

                    const monthRecords = attendanceRecords.data.filter((a: Attendance) =>
                        new Date(a.work_date).getMonth() + 1 === month &&
                        new Date(a.work_date).getFullYear() === year
                    );

                    // Calculate stats
                    let presentDays = 0, absentDays = 0, lateDays = 0, remoteDays = 0, leaveDays = 0;
                    let totalHours = 0, overtimeHours = 0;

                    monthRecords.forEach((record: Attendance) => {
                        if (record.status === 'present') presentDays++;
                        else if (record.status === 'absent') absentDays++;
                        else if (record.status === 'late') lateDays++;
                        else if (record.status === 'remote') remoteDays++;
                        else if (record.status === 'leave') leaveDays++;

                        totalHours += record.total_hours || 0;
                        overtimeHours += record.overtime_hours || 0;
                    });

                    const totalWorkDays = lastDay;
                    const attendanceRate = totalWorkDays > 0 ? Math.round((presentDays / totalWorkDays) * 100) : 0;

                    // Get department name
                    const dept = departmentsData.find((d: any) => d.id === member.department_id);

                    return {
                        employee: { ...member, departmentName: dept?.name },
                        monthlyStats: {
                            totalWorkDays,
                            presentDays,
                            absentDays,
                            lateDays,
                            remoteDays,
                            leaveDays,
                            totalHours,
                            overtimeHours,
                            attendanceRate
                        },
                        dailyRecords: monthRecords
                    };
                })
            );

            setTeamMembers(membersWithAttendance);
        } catch (error) {
            console.error('Failed to fetch team attendance:', error);
        } finally {
            setLoading(false);
        }
    }, [currentDate, employee?.id, isAdmin, isHR]);

    useEffect(() => {
        fetchTeamData();
    }, [fetchTeamData]);

    // Filter and sort members
    const filteredMembers = teamMembers
        .filter(member => {
            if (filters.search && !member.employee.full_name?.toLowerCase().includes(filters.search.toLowerCase()) &&
                !member.employee.employee_code?.toLowerCase().includes(filters.search.toLowerCase())) {
                return false;
            }
            if (filters.departmentId !== 'all' && member.employee.department_id !== parseInt(filters.departmentId)) {
                return false;
            }
            if (filters.minAttendanceRate > 0 && member.monthlyStats.attendanceRate < filters.minAttendanceRate) {
                return false;
            }
            return true;
        })
        .sort((a, b) => {
            let aVal: any, bVal: any;
            switch (sortField) {
                case 'name':
                    aVal = a.employee.full_name || '';
                    bVal = b.employee.full_name || '';
                    break;
                case 'attendanceRate':
                    aVal = a.monthlyStats.attendanceRate;
                    bVal = b.monthlyStats.attendanceRate;
                    break;
                case 'totalHours':
                    aVal = a.monthlyStats.totalHours;
                    bVal = b.monthlyStats.totalHours;
                    break;
                case 'lateDays':
                    aVal = a.monthlyStats.lateDays;
                    bVal = b.monthlyStats.lateDays;
                    break;
                default:
                    aVal = a.employee.full_name || '';
                    bVal = b.employee.full_name || '';
            }
            if (sortOrder === 'asc') {
                return aVal > bVal ? 1 : -1;
            } else {
                return aVal < bVal ? 1 : -1;
            }
        });

    const toggleSort = (field: typeof sortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortField(field);
            setSortOrder('asc');
        }
    };

    const toggleExpandRow = (employeeId: number) => {
        const newExpanded = new Set(expandedRows);
        if (newExpanded.has(employeeId)) {
            newExpanded.delete(employeeId);
        } else {
            newExpanded.add(employeeId);
        }
        setExpandedRows(newExpanded);
    };

    const handleExport = () => {
        exportToCSV(filteredMembers, currentDate.getFullYear(), currentDate.getMonth() + 1);
    };

    const getAttendanceRateColor = (rate: number) => {
        if (rate >= 90) return '#10b981';
        if (rate >= 70) return '#f59e0b';
        return '#ef4444';
    };

    const SortIcon = ({ field }: { field: typeof sortField }) => {
        if (sortField !== field) return <ChevronDown size={14} className="opacity-30" />;
        return sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />;
    };

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + 1;

    if (loading) {
        return (
            <div className="team-attendance-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải dữ liệu chấm công của team...</p>
            </div>
        );
    }

    return (
        <div className="team-attendance-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Chấm công team</h1>
                    <p>Theo dõi chấm công của các thành viên trong team</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchTeamData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    <button className="export-btn" onClick={handleExport}>
                        <Download size={16} />
                        Xuất CSV
                    </button>
                </div>
            </div>

            {/* Month Selector */}
            <div className="month-selector">
                <button className="nav-btn" onClick={() => setCurrentDate(new Date(year, month - 2, 1))}>
                    <ChevronLeft size={18} />
                </button>
                <div className="month-title">
                    Tháng {month}/{year}
                </div>
                <button className="nav-btn" onClick={() => setCurrentDate(new Date(year, month, 1))}>
                    <ChevronRight size={18} />
                </button>
                <button className="today-btn" onClick={() => setCurrentDate(new Date())}>
                    Tháng này
                </button>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên, mã NV..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>
                <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
                    <Filter size={16} />
                    Bộ lọc
                </button>
                {(filters.departmentId !== 'all' || filters.minAttendanceRate > 0 || filters.search) && (
                    <button
                        className="clear-filter"
                        onClick={() => setFilters({ search: '', departmentId: 'all', status: 'all', minAttendanceRate: 0 })}
                    >
                        <X size={14} />
                        Xóa lọc
                    </button>
                )}
            </div>

            {/* Advanced Filters */}
            {showFilters && (
                <div className="advanced-filters">
                    <div className="filter-group">
                        <label>Phòng ban</label>
                        <select
                            value={filters.departmentId}
                            onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả phòng ban</option>
                            {departments.map(dept => (
                                <option key={dept.id} value={dept.id}>{dept.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="filter-group">
                        <label>Tỷ lệ chấm công tối thiểu</label>
                        <select
                            value={filters.minAttendanceRate}
                            onChange={(e) => setFilters({ ...filters, minAttendanceRate: parseInt(e.target.value) })}
                            className="filter-select"
                        >
                            <option value="0">Tất cả</option>
                            <option value="90">≥ 90%</option>
                            <option value="80">≥ 80%</option>
                            <option value="70">≥ 70%</option>
                            <option value="60">≥ 60%</option>
                        </select>
                    </div>
                </div>
            )}

            {/* Result Count */}
            <div className="result-count">
                Tìm thấy <strong>{filteredMembers.length}</strong> thành viên
            </div>

            {/* Team Table */}
            <div className="table-wrapper">
                <table className="team-table">
                    <thead>
                        <tr>
                            <th></th>
                            <th className="sortable" onClick={() => toggleSort('name')}>
                                Thành viên <SortIcon field="name" />
                            </th>
                            <th>Phòng ban</th>
                            <th className="sortable" onClick={() => toggleSort('attendanceRate')}>
                                Tỷ lệ HT <SortIcon field="attendanceRate" />
                            </th>
                            <th>Đi làm</th>
                            <th>Vắng</th>
                            <th className="sortable" onClick={() => toggleSort('lateDays')}>
                                Đi muộn <SortIcon field="lateDays" />
                            </th>
                            <th>Làm từ xa</th>
                            <th>Nghỉ phép</th>
                            <th className="sortable" onClick={() => toggleSort('totalHours')}>
                                Tổng giờ <SortIcon field="totalHours" />
                            </th>
                            <th>Tăng ca</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredMembers.length === 0 ? (
                            <tr>
                                <td colSpan={12} className="empty-row">
                                    <div className="empty-state">
                                        <Users size={48} />
                                        <p>Không tìm thấy thành viên nào</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            filteredMembers.map((member) => {
                                const rateColor = getAttendanceRateColor(member.monthlyStats.attendanceRate);
                                const isExpanded = expandedRows.has(member.employee.id);

                                return (
                                    <>
                                        <tr key={member.employee.id} className="table-row">
                                            <td>
                                                <button className="expand-row-btn" onClick={() => toggleExpandRow(member.employee.id)}>
                                                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                                </button>
                                            </td>
                                            <td className="employee-cell">
                                                <div className="employee-avatar">
                                                    {member.employee.avatar_url ? (
                                                        <img src={member.employee.avatar_url} alt={member.employee.full_name} />
                                                    ) : (
                                                        <div className="avatar-placeholder">
                                                            {member.employee.full_name?.charAt(0) || '?'}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="employee-info">
                                                    <div className="employee-name">{member.employee.full_name}</div>
                                                    <div className="employee-code">{member.employee.employee_code}</div>
                                                </div>
                                            </td>
                                            <td>{member.employee.department_id || '—'}</td>
                                            <td>
                                                <div className="rate-cell">
                                                    <div className="rate-bar-container">
                                                        <div className="rate-bar" style={{ width: `${member.monthlyStats.attendanceRate}%`, background: rateColor }} />
                                                    </div>
                                                    <span className="rate-value" style={{ color: rateColor }}>
                                                        {member.monthlyStats.attendanceRate}%
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="present-cell">{member.monthlyStats.presentDays}</td>
                                            <td className="absent-cell">{member.monthlyStats.absentDays}</td>
                                            <td className="late-cell">{member.monthlyStats.lateDays}</td>
                                            <td className="remote-cell">{member.monthlyStats.remoteDays}</td>
                                            <td className="leave-cell">{member.monthlyStats.leaveDays}</td>
                                            <td className="hours-cell">{member.monthlyStats.totalHours.toFixed(1)}h</td>
                                            <td className="overtime-cell">{member.monthlyStats.overtimeHours.toFixed(1)}h</td>
                                            <td>
                                                <button
                                                    className="view-btn"
                                                    onClick={() => {
                                                        setSelectedMember(member);
                                                        setShowMemberModal(true);
                                                    }}
                                                    title="Xem chi tiết"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                            </td>
                                        </tr>
                                        {isExpanded && (
                                            <tr className="expanded-row">
                                                <td colSpan={12}>
                                                    <div className="expanded-content">
                                                        <div className="daily-summary">
                                                            <h4>Chi tiết theo ngày - Tháng {month}/{year}</h4>
                                                            <div className="daily-table-wrapper">
                                                                <table className="daily-table">
                                                                    <thead>
                                                                        <tr>
                                                                            <th>Ngày</th>
                                                                            <th>Thứ</th>
                                                                            <th>Trạng thái</th>
                                                                            <th>Check-in</th>
                                                                            <th>Check-out</th>
                                                                            <th>Tổng giờ</th>
                                                                            <th>Tăng ca</th>
                                                                        </tr>
                                                                    </thead>
                                                                    <tbody>
                                                                        {member.dailyRecords.slice(0, 10).map((record, idx) => {
                                                                            const date = new Date(record.work_date);
                                                                            const statusConfig = STATUS_CONFIG[record.status as AttendanceStatus];
                                                                            return (
                                                                                <tr key={idx}>
                                                                                    <td>{record.work_date}</td>
                                                                                    <td>{WEEKDAYS[date.getDay()]}</td>
                                                                                    <td>
                                                                                        {statusConfig ? (
                                                                                            <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                                                                                                {statusConfig.icon}
                                                                                                {statusConfig.label}
                                                                                            </span>
                                                                                        ) : '—'}
                                                                                    </td>
                                                                                    <td>{record.check_in || '—'}</td>
                                                                                    <td>{record.check_out || '—'}</td>
                                                                                    <td>{record.total_hours?.toFixed(1) || 0}h</td>
                                                                                    <td>{record.overtime_hours?.toFixed(1) || 0}h</td>
                                                                                </tr>
                                                                            );
                                                                        })}
                                                                        {member.dailyRecords.length > 10 && (
                                                                            <tr>
                                                                                <td colSpan={7} className="more-records">
                                                                                    <button onClick={() => {
                                                                                        setSelectedMember(member);
                                                                                        setShowMemberModal(true);
                                                                                    }}>
                                                                                        Xem thêm {member.dailyRecords.length - 10} ngày...
                                                                                    </button>
                                                                                </td>
                                                                            </tr>
                                                                        )}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Member Detail Modal */}
            <MemberDetailModal
                isOpen={showMemberModal}
                member={selectedMember}
                onClose={() => {
                    setShowMemberModal(false);
                    setSelectedMember(null);
                }}
                year={year}
                month={month}
            />

            <style>{`
                .team-attendance-page {
                    padding: 24px 32px;
                    max-width: 1400px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .page-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .header-left h1 {
                    font-size: 24px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 6px;
                }

                .header-left p {
                    color: #64748b;
                    font-size: 13px;
                }

                .refresh-btn, .export-btn {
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
                }

                /* Month Selector */
                .month-selector {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .nav-btn {
                    width: 36px;
                    height: 36px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    cursor: pointer;
                }

                .month-title {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    min-width: 160px;
                    text-align: center;
                }

                .today-btn {
                    padding: 6px 16px;
                    background: #f1f5f9;
                    border: none;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                }

                /* Filter Bar */
                .filter-bar {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 16px;
                    align-items: center;
                    flex-wrap: wrap;
                }

                .search-wrapper {
                    position: relative;
                    flex: 1;
                    min-width: 240px;
                }

                .search-icon {
                    position: absolute;
                    left: 10px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .search-input {
                    width: 100%;
                    padding: 8px 12px 8px 34px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                }

                .filter-toggle {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .clear-filter {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #dc2626;
                    cursor: pointer;
                }

                /* Advanced Filters */
                .advanced-filters {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 20px;
                    padding: 16px;
                    background: white;
                    border-radius: 12px;
                    flex-wrap: wrap;
                }

                .filter-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    min-width: 180px;
                }

                .filter-group label {
                    font-size: 11px;
                    font-weight: 500;
                    color: #64748b;
                }

                .filter-select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 13px;
                    background: white;
                }

                /* Result Count */
                .result-count {
                    margin-bottom: 16px;
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                }

                /* Table */
                .table-wrapper {
                    background: white;
                    border-radius: 16px;
                    overflow-x: auto;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .team-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 1100px;
                }

                .team-table th {
                    text-align: left;
                    padding: 14px 12px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .team-table td {
                    padding: 12px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .sortable {
                    cursor: pointer;
                    user-select: none;
                }

                .sortable:hover {
                    background: #f1f5f9;
                }

                .expand-row-btn {
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .expand-row-btn:hover {
                    background: #f1f5f9;
                }

                /* Employee Cell */
                .employee-cell {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .employee-avatar {
                    width: 36px;
                    height: 36px;
                    border-radius: 18px;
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
                    font-size: 14px;
                    font-weight: 600;
                }

                .employee-name {
                    font-weight: 600;
                    color: #1e293b;
                }

                .employee-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                /* Rate Cell */
                .rate-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-width: 100px;
                }

                .rate-bar-container {
                    flex: 1;
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .rate-bar {
                    height: 100%;
                    border-radius: 4px;
                    transition: width 0.3s;
                }

                .rate-value {
                    font-size: 12px;
                    font-weight: 600;
                    min-width: 40px;
                }

                /* Status Colors */
                .present-cell { color: #10b981; font-weight: 500; }
                .absent-cell { color: #ef4444; }
                .late-cell { color: #f59e0b; }
                .remote-cell { color: #3b82f6; }
                .leave-cell { color: #64748b; }
                .hours-cell { font-weight: 500; }
                .overtime-cell { color: #f59e0b; }

                .view-btn {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    color: #8b5cf6;
                }

                .view-btn:hover {
                    background: #f5f3ff;
                }

                /* Expanded Row */
                .expanded-row {
                    background: #f8fafc;
                }

                .expanded-content {
                    padding: 20px;
                }

                .daily-summary h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 12px;
                }

                .daily-table-wrapper {
                    overflow-x: auto;
                }

                .daily-table {
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 12px;
                }

                .daily-table th {
                    padding: 8px 10px;
                    background: #f1f5f9;
                    font-weight: 600;
                    color: #475569;
                }

                .daily-table td {
                    padding: 8px 10px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .status-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 2px 8px;
                    border-radius: 16px;
                    font-size: 10px;
                    font-weight: 500;
                }

                .more-records {
                    text-align: center;
                    padding: 12px;
                }

                .more-records button {
                    background: none;
                    border: none;
                    color: #3b82f6;
                    cursor: pointer;
                    font-size: 12px;
                }

                /* Empty State */
                .empty-state {
                    text-align: center;
                    padding: 60px 20px;
                }

                .empty-state svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .empty-row td {
                    padding: 0;
                }

                /* Loading */
                .team-attendance-loading {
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

                .member-modal {
                    width: 800px;
                }

                @keyframes modalSlideIn {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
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
                }

                .modal-body {
                    padding: 24px;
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
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    border: none;
                }

                .modal-btn.cancel {
                    background: #f1f5f9;
                    color: #475569;
                }

                .member-info-summary {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 20px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                    margin-bottom: 20px;
                }

                .info-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 13px;
                    color: #475569;
                }

                .modal-stats {
                    display: grid;
                    grid-template-columns: repeat(5, 1fr);
                    gap: 12px;
                    margin-bottom: 24px;
                }

                .modal-stats .stat {
                    text-align: center;
                    padding: 12px;
                    background: #f8fafc;
                    border-radius: 10px;
                }

                .modal-stats .stat-label {
                    font-size: 11px;
                    color: #64748b;
                    display: block;
                    margin-bottom: 4px;
                }

                .modal-stats .stat-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .daily-records h4 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 16px;
                }

                .detail-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .detail-table th {
                    padding: 10px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    border-bottom: 1px solid #e2e8f0;
                }

                .detail-table td {
                    padding: 8px 10px;
                    font-size: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .team-attendance-page {
                        padding: 16px;
                    }

                    .modal-stats {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-group {
                        width: 100%;
                    }

                    .member-modal {
                        width: 95%;
                    }
                }
            `}</style>
        </div>
    );
}