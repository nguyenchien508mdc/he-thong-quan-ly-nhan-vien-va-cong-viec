// frontend/src/pages/attendance/Index.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
    Calendar as CalendarIcon,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle,
    MapPin,
    RefreshCw,
    ChevronLeft,
    ChevronRight,
    Home,
    Briefcase,
    Wifi,
    Zap,
    Award,
    TrendingUp,
    Eye,
    Download
} from 'lucide-react';

// APIs
import * as AttendanceAPI from '@/api/attendance.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Attendance, Employee } from '@/types';

// ============================
// TYPES
// ============================
type AttendanceStatus = 'present' | 'absent' | 'late' | 'early_leave' | 'remote' | 'holiday' | 'leave';

interface DayInfo {
    date: Date;
    isCurrentMonth: boolean;
    isToday: boolean;
    attendance?: Attendance;
    status?: AttendanceStatus;
}

interface MonthInfo {
    year: number;
    month: number;
    days: DayInfo[];
    totalDays: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    remoteDays: number;
    totalHours: number;
    overtimeHours: number;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<AttendanceStatus, { label: string; color: string; bg: string; border: string; icon: JSX.Element }> = {
    present: {
        label: 'Đi làm',
        color: '#10b981',
        bg: '#ecfdf5',
        border: '#d1fae5',
        icon: <CheckCircle size={14} />
    },
    absent: {
        label: 'Vắng',
        color: '#ef4444',
        bg: '#fef2f2',
        border: '#fee2e2',
        icon: <XCircle size={14} />
    },
    late: {
        label: 'Đi muộn',
        color: '#f59e0b',
        bg: '#fffbeb',
        border: '#fde68a',
        icon: <AlertCircle size={14} />
    },
    early_leave: {
        label: 'Về sớm',
        color: '#f59e0b',
        bg: '#fffbeb',
        border: '#fde68a',
        icon: <AlertCircle size={14} />
    },
    remote: {
        label: 'Làm từ xa',
        color: '#3b82f6',
        bg: '#eff6ff',
        border: '#dbeafe',
        icon: <Wifi size={14} />
    },
    holiday: {
        label: 'Nghỉ lễ',
        color: '#8b5cf6',
        bg: '#f5f3ff',
        border: '#ede9fe',
        icon: <CalendarIcon size={14} />
    },
    leave: {
        label: 'Nghỉ phép',
        color: '#64748b',
        bg: '#f1f5f9',
        border: '#e2e8f0',
        icon: <Briefcase size={14} />
    }
};

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// ============================
// CHECK-IN/CHECK-OUT MODAL
// ============================
interface CheckModalProps {
    isOpen: boolean;
    type: 'checkin' | 'checkout';
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
    currentTime: Date;
    location?: { lat: number; lng: number; address: string };
}

const CheckModal = ({ isOpen, type, onClose, onConfirm, loading, currentTime, location }: CheckModalProps) => {
    if (!isOpen) return null;

    const isCheckin = type === 'checkin';
    const title = isCheckin ? 'Check-in' : 'Check-out';
    const icon = isCheckin ? <Clock size={48} /> : <Clock size={48} />;
    const timeStr = currentTime.toLocaleTimeString('vi-VN');
    const dateStr = currentTime.toLocaleDateString('vi-VN');

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container check-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{title}</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="check-icon">{icon}</div>
                    <div className="check-time">
                        <div className="time-label">Thời gian</div>
                        <div className="time-value">{timeStr}</div>
                        <div className="date-value">{dateStr}</div>
                    </div>
                    {location && (
                        <div className="check-location">
                            <MapPin size={14} />
                            <span>{location.address}</span>
                        </div>
                    )}
                    <div className="check-confirm">
                        <p>Xác nhận {isCheckin ? 'check-in' : 'check-out'}?</p>
                        {isCheckin && (
                            <p className="note">Giờ làm việc bắt đầu lúc 8:00</p>
                        )}
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className={`modal-btn ${isCheckin ? 'checkin' : 'checkout'}`} onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xử lý...' : title}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function AttendanceIndex() {
    const { employee, user } = useAuth();

    const [currentDate, setCurrentDate] = useState(new Date());
    const [monthInfo, setMonthInfo] = useState<MonthInfo | null>(null);
    const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
    const [loading, setLoading] = useState(true);
    const [checking, setChecking] = useState(false);
    const [showCheckModal, setShowCheckModal] = useState(false);
    const [checkType, setCheckType] = useState<'checkin' | 'checkout'>('checkin');
    const [stats, setStats] = useState({
        totalDays: 0,
        presentDays: 0,
        lateDays: 0,
        absentDays: 0,
        remoteDays: 0,
        totalHours: 0,
        overtimeHours: 0,
        attendanceRate: 0
    });

    // Get current time for check modal
    const [currentTime, setCurrentTime] = useState(new Date());

    // Fetch attendance data for the month
    const fetchAttendanceData = useCallback(async () => {
        if (!employee?.id) return;
        setLoading(true);

        const year = currentDate.getFullYear();
        const month = currentDate.getMonth() + 1;

        const startDate = new Date(year, month - 1, 1).toISOString().split('T')[0];
        const endDate = new Date(year, month, 0).toISOString().split('T')[0];

        try {
            const [attendanceData, todayData, employeeStats]: any[] = await Promise.all([
                AttendanceAPI.getAttendanceByDateRange({
                    employeeId: Number(employee.id),
                    startDate: startDate,
                    endDate: endDate
                }),
                AttendanceAPI.getMyAttendance({ month: month, year: year }),
                AttendanceAPI.getEmployeeStats(String(employee.id), { startDate: startDate, endDate: endDate })
            ]);

            // Get today's attendance
            const today = new Date().toISOString().split('T')[0];
            const todayRecord = attendanceData.data.find((a: Attendance) => a.work_date === today);

            setTodayAttendance(todayRecord || null);

            // Build calendar data
            const firstDayOfMonth = new Date(year, month - 1, 1);
            const lastDayOfMonth = new Date(year, month, 0);
            const startDayOfWeek = firstDayOfMonth.getDay();

            const days: DayInfo[] = [];

            // Add previous month days
            const prevMonthLastDay = new Date(year, month - 1, 0).getDate();
            for (let i = startDayOfWeek - 1; i >= 0; i--) {
                const date = new Date(year, month - 1, prevMonthLastDay - i);
                days.push({
                    date,
                    isCurrentMonth: false,
                    isToday: false
                });
            }

            // Add current month days
            for (let i = 1; i <= lastDayOfMonth.getDate(); i++) {
                const date = new Date(year, month - 1, i);
                const dateStr = date.toISOString().split('T')[0];
                const attendance = attendanceData.data.find((a: Attendance) => a.work_date === dateStr);
                const isToday = dateStr === new Date().toISOString().split('T')[0];

                days.push({
                    date,
                    isCurrentMonth: true,
                    isToday,
                    attendance,
                    status: attendance?.status as AttendanceStatus
                });
            }

            // Add next month days to complete 6 rows (42 days)
            const remainingDays = 42 - days.length;
            for (let i = 1; i <= remainingDays; i++) {
                const date = new Date(year, month, i);
                days.push({
                    date,
                    isCurrentMonth: false,
                    isToday: false
                });
            }

            // Calculate statistics
            const monthAttendance = attendanceData.data.filter((a: Attendance) =>
                new Date(a.work_date).getMonth() + 1 === month &&
                new Date(a.work_date).getFullYear() === year
            );

            const presentCount = monthAttendance.filter((a: Attendance) => a.status === 'present').length;
            const lateCount = monthAttendance.filter((a: Attendance) => a.status === 'late').length;
            const absentCount = monthAttendance.filter((a: Attendance) => a.status === 'absent').length;
            const remoteCount = monthAttendance.filter((a: Attendance) => a.status === 'remote').length;
            const totalHoursSum = monthAttendance.reduce((sum: number, a: Attendance) => sum + (a.total_hours || 0), 0);
            const overtimeSum = monthAttendance.reduce((sum: number, a: Attendance) => sum + (a.overtime_hours || 0), 0);

            const monthStats = {
                totalDays: lastDayOfMonth.getDate(),
                presentDays: presentCount,
                lateDays: lateCount,
                absentDays: absentCount,
                remoteDays: remoteCount,
                totalHours: totalHoursSum,
                overtimeHours: overtimeSum,
                attendanceRate: Math.round((presentCount / lastDayOfMonth.getDate()) * 100)
            };
            setStats(monthStats);

            setMonthInfo({
                year,
                month,
                days,
                totalDays: lastDayOfMonth.getDate(),
                presentDays: presentCount,
                lateDays: lateCount,
                absentDays: absentCount,
                remoteDays: remoteCount,
                totalHours: totalHoursSum,
                overtimeHours: overtimeSum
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

    // Update current time every second for check modal
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const changeMonth = (delta: number) => {
        const newDate = new Date(currentDate);
        newDate.setMonth(currentDate.getMonth() + delta);
        setCurrentDate(newDate);
    };

    const handleCheckIn = async () => {
        setChecking(true);
        try {
            await AttendanceAPI.checkIn({
                location: 'Office HN',
                note: 'Check-in via web'
            });
            await fetchAttendanceData();
            setShowCheckModal(false);
        } catch (error) {
            console.error('Failed to check in:', error);
            alert('Check-in thất bại, vui lòng thử lại');
        } finally {
            setChecking(false);
        }
    };

    const handleCheckOut = async () => {
        setChecking(true);
        try {
            await AttendanceAPI.checkOut({
                note: 'Về sớm do có việc cá nhân'
            });
            await fetchAttendanceData();
            setShowCheckModal(false);
        } catch (error) {
            console.error('Failed to check out:', error);
            alert('Check-out thất bại, vui lòng thử lại');
        } finally {
            setChecking(false);
        }
    };

    const openCheckModal = (type: 'checkin' | 'checkout') => {
        setCheckType(type);
        setShowCheckModal(true);
    };

    const getDayStatusClass = (day: DayInfo) => {
        if (!day.isCurrentMonth) return 'other-month';
        if (!day.status) return 'no-record';

        switch (day.status) {
            case 'present': return 'status-present';
            case 'absent': return 'status-absent';
            case 'late': return 'status-late';
            case 'remote': return 'status-remote';
            case 'holiday': return 'status-holiday';
            case 'leave': return 'status-leave';
            default: return '';
        }
    };

    const getDayStatusIcon = (status?: AttendanceStatus) => {
        if (!status) return null;
        const config = STATUS_CONFIG[status];
        return config?.icon || null;
    };

    const canCheckIn = !todayAttendance?.check_in && !todayAttendance?.check_out;
    const canCheckOut = todayAttendance?.check_in && !todayAttendance?.check_out;

    if (loading) {
        return (
            <div className="attendance-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải dữ liệu chấm công...</p>
            </div>
        );
    }

    return (
        <div className="attendance-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Chấm công</h1>
                    <p>Quản lý thời gian làm việc hàng ngày</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchAttendanceData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Today's Status Card */}
            <div className="today-card">
                <div className="today-info">
                    <div className="today-date">
                        <CalendarIcon size={20} />
                        <span>{new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                    </div>
                    <div className="today-time">
                        <Clock size={20} />
                        <span>{new Date().toLocaleTimeString('vi-VN')}</span>
                    </div>
                </div>
                <div className="today-actions">
                    {canCheckIn ? (
                        <button className="checkin-btn" onClick={() => openCheckModal('checkin')}>
                            <Clock size={18} />
                            Check-in
                        </button>
                    ) : canCheckOut ? (
                        <button className="checkout-btn" onClick={() => openCheckModal('checkout')}>
                            <Clock size={18} />
                            Check-out
                        </button>
                    ) : (
                        <div className="completed-status">
                            <CheckCircle size={18} />
                            <span>Đã hoàn thành chấm công hôm nay</span>
                        </div>
                    )}
                </div>
                {todayAttendance && (
                    <div className="today-times">
                        {todayAttendance.check_in && (
                            <div className="time-item">
                                <span className="time-label">Check-in:</span>
                                <span className="time-value">{todayAttendance.check_in}</span>
                            </div>
                        )}
                        {todayAttendance.check_out && (
                            <div className="time-item">
                                <span className="time-label">Check-out:</span>
                                <span className="time-value">{todayAttendance.check_out}</span>
                            </div>
                        )}
                        {(todayAttendance.total_hours ?? 0) > 0 && (
                            <div className="time-item">
                                <span className="time-label">Tổng giờ:</span>
                                <span className="time-value">{todayAttendance.total_hours}h</span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Monthly Stats */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon green">
                        <CheckCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.presentDays}</span>
                        <span className="stat-label">Đi làm</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange">
                        <AlertCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.lateDays}</span>
                        <span className="stat-label">Đi muộn</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red">
                        <XCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.absentDays}</span>
                        <span className="stat-label">Vắng</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue">
                        <Wifi size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.remoteDays}</span>
                        <span className="stat-label">Làm từ xa</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <Clock size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.totalHours}</span>
                        <span className="stat-label">Tổng giờ</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon teal">
                        <Zap size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.overtimeHours}</span>
                        <span className="stat-label">Tăng ca</span>
                    </div>
                </div>
            </div>

            {/* Attendance Rate */}
            <div className="rate-section">
                <div className="rate-header">
                    <span>Tỷ lệ chấm công tháng này</span>
                    <span className="rate-value">{stats.attendanceRate}%</span>
                </div>
                <div className="rate-bar">
                    <div className="rate-fill" style={{ width: `${stats.attendanceRate}%` }} />
                </div>
            </div>

            {/* Calendar Navigation */}
            <div className="calendar-nav">
                <button className="nav-btn" onClick={() => changeMonth(-1)}>
                    <ChevronLeft size={18} />
                </button>
                <div className="month-title">
                    {currentDate.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}
                </div>
                <button className="nav-btn" onClick={() => changeMonth(1)}>
                    <ChevronRight size={18} />
                </button>
                <button className="today-btn" onClick={() => setCurrentDate(new Date())}>
                    Hôm nay
                </button>
            </div>

            {/* Calendar */}
            <div className="calendar-container">
                <div className="calendar-weekdays">
                    {WEEKDAYS.map(day => (
                        <div key={day} className="weekday">{day}</div>
                    ))}
                </div>
                <div className="calendar-days">
                    {monthInfo?.days.map((day, index) => {
                        const statusClass = getDayStatusClass(day);
                        const statusIcon = getDayStatusIcon(day.status);
                        const statusConfig = day.status ? STATUS_CONFIG[day.status] : null;

                        return (
                            <div key={index} className={`calendar-day ${statusClass} ${day.isToday ? 'today' : ''}`}>
                                <div className="day-number">{day.date.getDate()}</div>
                                {statusIcon && (
                                    <div className="day-status" style={{ color: statusConfig?.color }}>
                                        {statusIcon}
                                    </div>
                                )}
                                {day.attendance?.check_in && (
                                    <div className="day-time">
                                        {day.attendance.check_in.substring(0, 5)}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Legend */}
            <div className="legend">
                <div className="legend-title">Chú thích:</div>
                <div className="legend-items">
                    {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                        <div key={key} className="legend-item">
                            <div className="legend-color" style={{ background: config.bg, borderColor: config.border }}>
                                {config.icon}
                            </div>
                            <span>{config.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Check Modal */}
            <CheckModal
                isOpen={showCheckModal}
                type={checkType}
                onClose={() => setShowCheckModal(false)}
                onConfirm={checkType === 'checkin' ? handleCheckIn : handleCheckOut}
                loading={checking}
                currentTime={currentTime}
            />

            <style>{`
                .attendance-page {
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
                    margin-bottom: 28px;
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

                /* Today Card */
                .today-card {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    margin-bottom: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .today-info {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .today-date, .today-time {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 14px;
                    color: #1e293b;
                }

                .today-actions {
                    margin-bottom: 16px;
                }

                .checkin-btn, .checkout-btn {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    width: 100%;
                    padding: 14px;
                    border: none;
                    border-radius: 12px;
                    font-size: 16px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .checkin-btn {
                    background: linear-gradient(135deg, #10b981, #059669);
                    color: white;
                }

                .checkin-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(16,185,129,0.4);
                }

                .checkout-btn {
                    background: linear-gradient(135deg, #f59e0b, #d97706);
                    color: white;
                }

                .checkout-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(245,158,11,0.4);
                }

                .completed-status {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    padding: 12px;
                    background: #ecfdf5;
                    color: #059669;
                    border-radius: 12px;
                    font-size: 14px;
                    font-weight: 500;
                }

                .today-times {
                    display: flex;
                    gap: 24px;
                    padding-top: 12px;
                    border-top: 1px solid #f1f5f9;
                }

                .time-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .time-label {
                    font-size: 12px;
                    color: #64748b;
                }

                .time-value {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                }

                /* Stats Grid */
                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(6, 1fr);
                    gap: 12px;
                    margin-bottom: 20px;
                }

                .stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 12px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .stat-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.red { background: #fef2f2; color: #ef4444; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.teal { background: #f0fdfa; color: #14b8a6; }

                .stat-value {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 10px;
                    color: #64748b;
                }

                /* Rate Section */
                .rate-section {
                    background: white;
                    border-radius: 16px;
                    padding: 16px;
                    margin-bottom: 24px;
                }

                .rate-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 10px;
                    font-size: 13px;
                    color: #64748b;
                }

                .rate-value {
                    font-weight: 600;
                    color: #3b82f6;
                }

                .rate-bar {
                    height: 8px;
                    background: #e2e8f0;
                    border-radius: 6px;
                    overflow: hidden;
                }

                .rate-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 6px;
                    transition: width 0.5s;
                }

                /* Calendar Navigation */
                .calendar-nav {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 16px;
                    margin-bottom: 20px;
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
                    min-width: 180px;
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

                /* Calendar */
                .calendar-container {
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .calendar-weekdays {
                    display: grid;
                    grid-template-columns: repeat(7, 1fr);
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }

                .weekday {
                    text-align: center;
                    padding: 14px;
                    font-size: 13px;
                    font-weight: 600;
                    color: #475569;
                }

                .calendar-days {
                    display: grid;
                    grid-template-columns: repeat(7, 1fr);
                }

                .calendar-day {
                    min-height: 100px;
                    padding: 10px;
                    border-bottom: 1px solid #f1f5f9;
                    border-right: 1px solid #f1f5f9;
                    position: relative;
                }

                .calendar-day:nth-child(7n) {
                    border-right: none;
                }

                .calendar-day.other-month {
                    background: #fafbfc;
                }

                .calendar-day.other-month .day-number {
                    color: #cbd5e1;
                }

                .calendar-day.today {
                    background: #eff6ff;
                }

                .calendar-day.today .day-number {
                    background: #3b82f6;
                    color: white;
                }

                .day-number {
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 13px;
                    font-weight: 500;
                    border-radius: 14px;
                    margin-bottom: 6px;
                }

                .day-status {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 4px;
                }

                .day-time {
                    font-size: 10px;
                    color: #94a3b8;
                    text-align: center;
                }

                /* Calendar Status Colors */
                .calendar-day.status-present {
                    background: #ecfdf5;
                }
                .calendar-day.status-absent {
                    background: #fef2f2;
                }
                .calendar-day.status-late {
                    background: #fffbeb;
                }
                .calendar-day.status-remote {
                    background: #eff6ff;
                }
                .calendar-day.status-holiday {
                    background: #f5f3ff;
                }
                .calendar-day.status-leave {
                    background: #f1f5f9;
                }
                .calendar-day.no-record {
                    background: white;
                }

                /* Legend */
                .legend {
                    display: flex;
                    align-items: center;
                    gap: 24px;
                    margin-top: 20px;
                    padding: 16px;
                    background: white;
                    border-radius: 16px;
                    flex-wrap: wrap;
                }

                .legend-title {
                    font-size: 12px;
                    font-weight: 500;
                    color: #64748b;
                }

                .legend-items {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    color: #475569;
                }

                .legend-color {
                    width: 24px;
                    height: 24px;
                    border-radius: 6px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 1px solid;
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
                    animation: modalSlideIn 0.3s ease;
                }

                .check-modal {
                    width: 400px;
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
                    text-align: center;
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

                .modal-btn.checkin {
                    background: #10b981;
                    color: white;
                }

                .modal-btn.checkout {
                    background: #f59e0b;
                    color: white;
                }

                .check-icon {
                    margin-bottom: 16px;
                    color: #667eea;
                }

                .check-time {
                    margin-bottom: 16px;
                }

                .time-label {
                    font-size: 12px;
                    color: #64748b;
                }

                .time-value {
                    font-size: 28px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .date-value {
                    font-size: 14px;
                    color: #94a3b8;
                }

                .check-location {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    font-size: 12px;
                    color: #64748b;
                    margin-bottom: 20px;
                    padding: 8px;
                    background: #f8fafc;
                    border-radius: 8px;
                }

                .check-confirm {
                    margin-top: 20px;
                }

                .check-confirm p {
                    font-size: 14px;
                    color: #475569;
                }

                .note {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 4px;
                }

                /* Loading */
                .attendance-loading {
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
                    .attendance-page {
                        padding: 16px;
                    }

                    .stats-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .today-info {
                        flex-direction: column;
                        align-items: flex-start;
                        gap: 8px;
                    }

                    .today-times {
                        flex-wrap: wrap;
                    }

                    .calendar-day {
                        min-height: 70px;
                        padding: 6px;
                    }

                    .day-number {
                        width: 24px;
                        height: 24px;
                        font-size: 11px;
                    }

                    .legend {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .legend-items {
                        gap: 10px;
                    }
                }
            `}</style>
        </div>
    );
}

// Missing X icon import
const X = (props: any) => (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M18 6L6 18M6 6l12 12" />
    </svg>
);