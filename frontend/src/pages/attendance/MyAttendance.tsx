// frontend/src/pages/attendance/MyAttendance.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
    Calendar,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    TrendingUp,
    Download,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    FileText,
    Eye,
    BarChart3,
    Zap,
    Award,
    Briefcase,
    Wifi
} from 'lucide-react';

// APIs
import * as AttendanceAPI from '@/api/attendance.api';

// Types
import type { Attendance } from '@/types';

// ============================
// TYPES
// ============================
type AttendanceStatus = 'present' | 'absent' | 'late' | 'early_leave' | 'remote' | 'holiday' | 'leave';

interface MonthlyAttendance {
    year: number;
    month: number;
    records: Attendance[];
    summary: {
        totalWorkDays: number;
        presentDays: number;
        absentDays: number;
        lateDays: number;
        earlyLeaveDays: number;
        remoteDays: number;
        holidayDays: number;
        leaveDays: number;
        totalHours: number;
        overtimeHours: number;
        averageHoursPerDay: number;
        attendanceRate: number;
    };
    dailyStats: {
        date: string;
        dayOfWeek: string;
        status: AttendanceStatus;
        checkIn: string;
        checkOut: string;
        totalHours: number;
        overtime: number;
        note: string;
    }[];
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<AttendanceStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    present: {
        label: 'Đi làm',
        color: '#10b981',
        bg: '#ecfdf5',
        icon: <CheckCircle size={14} />
    },
    absent: {
        label: 'Vắng',
        color: '#ef4444',
        bg: '#fef2f2',
        icon: <XCircle size={14} />
    },
    late: {
        label: 'Đi muộn',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <AlertCircle size={14} />
    },
    early_leave: {
        label: 'Về sớm',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <AlertCircle size={14} />
    },
    remote: {
        label: 'Làm từ xa',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <Wifi size={14} />
    },
    holiday: {
        label: 'Nghỉ lễ',
        color: '#8b5cf6',
        bg: '#f5f3ff',
        icon: <Calendar size={14} />
    },
    leave: {
        label: 'Nghỉ phép',
        color: '#64748b',
        bg: '#f1f5f9',
        icon: <Briefcase size={14} />
    }
};

const WEEKDAYS = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];

// ============================
// MONTH SELECTOR COMPONENT
// ============================
interface MonthSelectorProps {
    year: number;
    month: number;
    onPrevious: () => void;
    onNext: () => void;
    onToday: () => void;
}

const MonthSelector = ({ year, month, onPrevious, onNext, onToday }: MonthSelectorProps) => {
    const monthNames = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
        'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];

    return (
        <div className="month-selector">
            <button className="nav-btn" onClick={onPrevious}>
                <ChevronLeft size={18} />
            </button>
            <div className="month-title">
                {monthNames[month - 1]} {year}
            </div>
            <button className="nav-btn" onClick={onNext}>
                <ChevronRight size={18} />
            </button>
            <button className="today-btn" onClick={onToday}>
                Hôm nay
            </button>
        </div>
    );
};

// ============================
// SUMMARY CARD COMPONENT
// ============================
interface SummaryCardProps {
    summary: MonthlyAttendance['summary'];
}

const SummaryCard = ({ summary }: SummaryCardProps) => {
    const stats = [
        { label: 'Ngày công', value: summary.presentDays, icon: <CheckCircle size={18} />, color: '#10b981', bg: '#ecfdf5' },
        { label: 'Đi muộn', value: summary.lateDays, icon: <AlertCircle size={18} />, color: '#f59e0b', bg: '#fffbeb' },
        { label: 'Vắng', value: summary.absentDays, icon: <XCircle size={18} />, color: '#ef4444', bg: '#fef2f2' },
        { label: 'Làm từ xa', value: summary.remoteDays, icon: <Wifi size={18} />, color: '#3b82f6', bg: '#eff6ff' },
        { label: 'Nghỉ lễ', value: summary.holidayDays, icon: <Calendar size={18} />, color: '#8b5cf6', bg: '#f5f3ff' },
        { label: 'Nghỉ phép', value: summary.leaveDays, icon: <Briefcase size={18} />, color: '#64748b', bg: '#f1f5f9' },
    ];

    return (
        <div className="summary-section">
            <div className="summary-header">
                <h3>Tổng quan tháng</h3>
                <div className="attendance-rate">
                    <span className="rate-label">Tỷ lệ chấm công</span>
                    <span className="rate-value">{summary.attendanceRate}%</span>
                </div>
            </div>

            <div className="stats-grid">
                {stats.map((stat, idx) => (
                    <div key={idx} className="stat-card">
                        <div className="stat-icon" style={{ background: stat.bg, color: stat.color }}>
                            {stat.icon}
                        </div>
                        <div className="stat-info">
                            <span className="stat-value">{stat.value}</span>
                            <span className="stat-label">{stat.label}</span>
                        </div>
                    </div>
                ))}
            </div>

            <div className="hours-summary">
                <div className="hours-card">
                    <div className="hours-icon purple">
                        <Clock size={20} />
                    </div>
                    <div className="hours-info">
                        <span className="hours-label">Tổng giờ làm</span>
                        <span className="hours-value">{summary.totalHours.toFixed(1)}h</span>
                    </div>
                </div>
                <div className="hours-card">
                    <div className="hours-icon orange">
                        <Zap size={20} />
                    </div>
                    <div className="hours-info">
                        <span className="hours-label">Tăng ca</span>
                        <span className="hours-value">{summary.overtimeHours.toFixed(1)}h</span>
                    </div>
                </div>
                <div className="hours-card">
                    <div className="hours-icon blue">
                        <TrendingUp size={20} />
                    </div>
                    <div className="hours-info">
                        <span className="hours-label">TB giờ/ngày</span>
                        <span className="hours-value">{summary.averageHoursPerDay.toFixed(1)}h</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ============================
// ATTENDANCE TABLE COMPONENT
// ============================
interface AttendanceTableProps {
    records: MonthlyAttendance['dailyStats'];
}

const AttendanceTable = ({ records }: AttendanceTableProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const pageSize = 15;

    const filteredRecords = records.filter(record => {
        if (searchTerm && !record.date.includes(searchTerm)) return false;
        if (statusFilter !== 'all' && record.status !== statusFilter) return false;
        return true;
    });

    const totalPages = Math.ceil(filteredRecords.length / pageSize);
    const paginatedRecords = filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const getStatusBadge = (status: AttendanceStatus) => {
        const config = STATUS_CONFIG[status];
        return (
            <span className="status-badge" style={{ background: config.bg, color: config.color }}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    const statusOptions = [
        { value: 'all', label: 'Tất cả' },
        { value: 'present', label: 'Đi làm' },
        { value: 'late', label: 'Đi muộn' },
        { value: 'absent', label: 'Vắng' },
        { value: 'remote', label: 'Làm từ xa' },
        { value: 'leave', label: 'Nghỉ phép' },
        { value: 'holiday', label: 'Nghỉ lễ' }
    ];

    return (
        <div className="table-section">
            <div className="table-toolbar">
                <div className="search-wrapper">
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo ngày..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                </div>
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="filter-select"
                >
                    {statusOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                </select>
                <button className="export-btn" onClick={() => { }}>
                    <Download size={14} />
                    Xuất Excel
                </button>
            </div>

            <div className="table-wrapper">
                <table className="attendance-table">
                    <thead>
                        <tr>
                            <th>Ngày</th>
                            <th>Thứ</th>
                            <th>Trạng thái</th>
                            <th>Check-in</th>
                            <th>Check-out</th>
                            <th>Tổng giờ</th>
                            <th>Tăng ca</th>
                            <th>Ghi chú</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedRecords.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="empty-row">
                                    <div className="empty-state">
                                        <FileText size={48} />
                                        <p>Không có dữ liệu chấm công</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedRecords.map((record, idx) => (
                                <tr key={idx} className="table-row">
                                    <td className="date-cell">{record.date}</td>
                                    <td className="weekday-cell">{record.dayOfWeek}</td>
                                    <td>{getStatusBadge(record.status)}</td>
                                    <td className="time-cell">{record.checkIn || '—'}</td>
                                    <td className="time-cell">{record.checkOut || '—'}</td>
                                    <td className="hours-cell">{record.totalHours > 0 ? `${record.totalHours.toFixed(1)}h` : '—'}</td>
                                    <td className="hours-cell overtime">{record.overtime > 0 ? `${record.overtime.toFixed(1)}h` : '—'}</td>
                                    <td className="note-cell">{record.note || '—'}</td>
                                </tr>
                            ))
                        )}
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
                        <ChevronLeft size={16} />
                        Trước
                    </button>
                    <div className="pagination-pages">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                            let pageNum;
                            if (totalPages <= 5) {
                                pageNum = i + 1;
                            } else if (currentPage <= 3) {
                                pageNum = i + 1;
                            } else if (currentPage >= totalPages - 2) {
                                pageNum = totalPages - 4 + i;
                            } else {
                                pageNum = currentPage - 2 + i;
                            }
                            return (
                                <button
                                    key={pageNum}
                                    className={`pagination-page ${currentPage === pageNum ? 'active' : ''}`}
                                    onClick={() => setCurrentPage(pageNum)}
                                >
                                    {pageNum}
                                </button>
                            );
                        })}
                    </div>
                    <button
                        className="pagination-btn"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(p => p + 1)}
                    >
                        Sau
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function MyAttendance() {
    const { employee } = useAuth();

    const [currentDate, setCurrentDate] = useState(new Date());
    const [attendanceData, setAttendanceData] = useState<MonthlyAttendance | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedView, setSelectedView] = useState<'summary' | 'details'>('summary');

    const fetchAttendanceData = useCallback(async () => {
        if (!employee?.id) return;
        setLoading(true);

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;

        try {
            // Get attendance records for the month
            const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
            const lastDay = new Date(year, month, 0).getDate();
            const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

            const records: any = await AttendanceAPI.getAttendanceByDateRange({
                employeeId: Number(employee.id),
                startDate,
                endDate
            });

            // Get employee stats
            const stats = await AttendanceAPI.getEmployeeStats(String(employee.id), { startDate, endDate });

            // Build daily stats
            const dailyStats = [];
            let presentDays = 0;
            let absentDays = 0;
            let lateDays = 0;
            let earlyLeaveDays = 0;
            let remoteDays = 0;
            let holidayDays = 0;
            let leaveDays = 0;
            let totalHours = 0;
            let overtimeHours = 0;

            for (let day = 1; day <= lastDay; day++) {
                const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const record = records.data.find((r: Attendance) => r.work_date === dateStr);
                const date = new Date(year, month - 1, day);
                const dayOfWeek = WEEKDAYS[date.getDay()];

                let status: AttendanceStatus = 'absent';
                if (record) {
                    status = record.status as AttendanceStatus;
                    if (status === 'present') presentDays++;
                    else if (status === 'absent') absentDays++;
                    else if (status === 'late') lateDays++;
                    else if (status === 'early_leave') earlyLeaveDays++;
                    else if (status === 'remote') remoteDays++;
                    else if (status === 'holiday') holidayDays++;
                    else if (status === 'leave') leaveDays++;

                    totalHours += record.totalHours || 0;
                    overtimeHours += record.overtimeHours || 0;
                } else {
                    // Check if it's a weekend or holiday
                    const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                    if (!isWeekend) {
                        absentDays++;
                    }
                }

                dailyStats.push({
                    date: dateStr,
                    dayOfWeek,
                    status,
                    checkIn: record?.checkIn || '',
                    checkOut: record?.checkOut || '',
                    totalHours: record?.totalHours || 0,
                    overtime: record?.overtimeHours || 0,
                    note: record?.note || ''
                });
            }

            const totalWorkDays = lastDay;
            const attendanceRate = totalWorkDays > 0 ? Math.round((presentDays / totalWorkDays) * 100) : 0;
            const averageHoursPerDay = presentDays > 0 ? totalHours / presentDays : 0;

            setAttendanceData({
                year,
                month,
                records,
                summary: {
                    totalWorkDays,
                    presentDays,
                    absentDays,
                    lateDays,
                    earlyLeaveDays,
                    remoteDays,
                    holidayDays,
                    leaveDays,
                    totalHours,
                    overtimeHours,
                    averageHoursPerDay,
                    attendanceRate
                },
                dailyStats
            });
        } catch (error) {
            console.error('Failed to fetch attendance:', error);
        } finally {
            setLoading(false);
        }
    }, [currentDate, employee?.id]);

    useEffect(() => {
        fetchAttendanceData();
    }, [fetchAttendanceData]);

    const changeMonth = (delta: number) => {
        const newDate = new Date(currentDate);
        newDate.setMonth(currentDate.getMonth() + delta);
        setCurrentDate(newDate);
    };

    const goToToday = () => {
        setCurrentDate(new Date());
    };

    if (loading) {
        return (
            <div className="my-attendance-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải dữ liệu chấm công...</p>
            </div>
        );
    }

    return (
        <div className="my-attendance-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Bảng chấm công của tôi</h1>
                    <p>Theo dõi thời gian làm việc và chấm công hàng tháng</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchAttendanceData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* View Toggle */}
            <div className="view-toggle">
                <button
                    className={`toggle-btn ${selectedView === 'summary' ? 'active' : ''}`}
                    onClick={() => setSelectedView('summary')}
                >
                    <BarChart3 size={16} />
                    Tổng quan
                </button>
                <button
                    className={`toggle-btn ${selectedView === 'details' ? 'active' : ''}`}
                    onClick={() => setSelectedView('details')}
                >
                    <FileText size={16} />
                    Chi tiết
                </button>
            </div>

            {/* Month Selector */}
            <MonthSelector
                year={currentDate.getFullYear()}
                month={currentDate.getMonth() + 1}
                onPrevious={() => changeMonth(-1)}
                onNext={() => changeMonth(1)}
                onToday={goToToday}
            />

            {/* Content */}
            {attendanceData && (
                <>
                    {selectedView === 'summary' ? (
                        <SummaryCard summary={attendanceData.summary} />
                    ) : (
                        <AttendanceTable records={attendanceData.dailyStats} />
                    )}
                </>
            )}

            <style>{`
                .my-attendance-page {
                    padding: 24px 32px;
                    max-width: 1200px;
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

                .refresh-btn {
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

                /* View Toggle */
                .view-toggle {
                    display: flex;
                    gap: 8px;
                    background: #f1f5f9;
                    padding: 4px;
                    border-radius: 12px;
                    width: fit-content;
                    margin-bottom: 24px;
                }

                .toggle-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 20px;
                    background: transparent;
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    color: #64748b;
                    transition: all 0.2s;
                }

                .toggle-btn.active {
                    background: white;
                    color: #3b82f6;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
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

                /* Summary Section */
                .summary-section {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .summary-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .summary-header h3 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .attendance-rate {
                    display: flex;
                    align-items: baseline;
                    gap: 8px;
                }

                .rate-label {
                    font-size: 12px;
                    color: #64748b;
                }

                .rate-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #3b82f6;
                }

                /* Stats Grid */
                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(6, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .stat-card {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px;
                    background: #f8fafc;
                    border-radius: 14px;
                }

                .stat-icon {
                    width: 44px;
                    height: 44px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 11px;
                    color: #64748b;
                }

                /* Hours Summary */
                .hours-summary {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                }

                .hours-card {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 14px;
                }

                .hours-icon {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .hours-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .hours-icon.orange { background: #fffbeb; color: #f59e0b; }
                .hours-icon.blue { background: #eff6ff; color: #3b82f6; }

                .hours-label {
                    font-size: 11px;
                    color: #64748b;
                    display: block;
                }

                .hours-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                }

                /* Table Section */
                .table-section {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .table-toolbar {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 20px;
                    flex-wrap: wrap;
                }

                .search-wrapper {
                    flex: 1;
                    min-width: 200px;
                }

                .search-input {
                    width: 100%;
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                }

                .filter-select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                }

                .export-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .table-wrapper {
                    overflow-x: auto;
                }

                .attendance-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 800px;
                }

                .attendance-table th {
                    text-align: left;
                    padding: 12px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .attendance-table td {
                    padding: 10px 12px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .date-cell {
                    font-weight: 500;
                    color: #1e293b;
                }

                .weekday-cell {
                    color: #64748b;
                }

                .time-cell {
                    font-family: monospace;
                }

                .hours-cell {
                    font-weight: 500;
                }

                .hours-cell.overtime {
                    color: #f59e0b;
                }

                .note-cell {
                    max-width: 150px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .status-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                /* Pagination */
                .pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    margin-top: 20px;
                }

                .pagination-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                }

                .pagination-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .pagination-pages {
                    display: flex;
                    gap: 4px;
                }

                .pagination-page {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .pagination-page.active {
                    background: #3b82f6;
                    border-color: #3b82f6;
                    color: white;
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
                .my-attendance-loading {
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

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-grid {
                        grid-template-columns: repeat(3, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .my-attendance-page {
                        padding: 16px;
                    }

                    .stats-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .hours-summary {
                        grid-template-columns: 1fr;
                    }

                    .summary-header {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 8px;
                    }

                    .table-toolbar {
                        flex-direction: column;
                    }

                    .search-wrapper {
                        width: 100%;
                    }

                    .filter-select {
                        width: 100%;
                    }

                    .export-btn {
                        justify-content: center;
                    }
                }
            `}</style>
        </div>
    );
}