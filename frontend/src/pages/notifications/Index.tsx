// frontend/src/pages/notifications/Index.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
    Bell,
    CheckCircle,
    AlertCircle,
    Info,
    XCircle,
    CheckCheck,
    Eye,
    Trash2,
    Filter,
    X,
    RefreshCw,
    Calendar,
    User,
    FolderKanban,
    CheckSquare,
    Briefcase,
    Clock,
    Settings,
    Download
} from 'lucide-react';

// APIs
import * as NotificationAPI from '@/api/notification.api';

// Types
import type { Notification } from '@/types';

// ============================
// TYPES
// ============================
type NotificationType = 'info' | 'success' | 'warning' | 'error' | 'task' | 'leave' | 'meeting';

interface NotificationFilters {
    type: NotificationType | 'all';
    isRead: 'all' | 'read' | 'unread';
    search: string;
}

// ============================
// CONFIGURATION
// ============================
const TYPE_CONFIG: Record<NotificationType, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    info: {
        label: 'Thông tin',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <Info size={14} />
    },
    success: {
        label: 'Thành công',
        color: '#10b981',
        bg: '#ecfdf5',
        icon: <CheckCircle size={14} />
    },
    warning: {
        label: 'Cảnh báo',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <AlertCircle size={14} />
    },
    error: {
        label: 'Lỗi',
        color: '#ef4444',
        bg: '#fef2f2',
        icon: <XCircle size={14} />
    },
    task: {
        label: 'Công việc',
        color: '#8b5cf6',
        bg: '#f5f3ff',
        icon: <CheckSquare size={14} />
    },
    leave: {
        label: 'Nghỉ phép',
        color: '#ec4899',
        bg: '#fdf2f8',
        icon: <Briefcase size={14} />
    },
    meeting: {
        label: 'Cuộc họp',
        color: '#06b6d4',
        bg: '#ecfeff',
        icon: <Calendar size={14} />
    }
};

// ============================
// NOTIFICATION ITEM COMPONENT
// ============================
interface NotificationItemProps {
    notification: Notification;
    onMarkAsRead: (id: number) => void;
    onClick: () => void;
}

const NotificationItem = ({ notification, onMarkAsRead, onClick }: NotificationItemProps) => {
    const typeConfig = TYPE_CONFIG[notification.type as NotificationType] || TYPE_CONFIG.info;
    const isUnread = !notification.is_read;
    const timeAgo = getTimeAgo(String(notification.created_at));

    const handleMarkAsRead = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isUnread) {
            onMarkAsRead(notification.id);
        }
    };

    return (
        <div
            className={`notification-item ${isUnread ? 'unread' : ''}`}
            onClick={onClick}
        >
            <div className="notification-icon" style={{ background: typeConfig.bg, color: typeConfig.color }}>
                {typeConfig.icon}
            </div>
            <div className="notification-content">
                <div className="notification-header">
                    <span className="notification-title">{notification.title}</span>
                    <span className="notification-time">{timeAgo}</span>
                </div>
                <p className="notification-message">{notification.content}</p>
                <div className="notification-footer">
                    <span className="notification-type" style={{ color: typeConfig.color }}>
                        {typeConfig.label}
                    </span>
                    {isUnread && (
                        <button className="mark-read-btn" onClick={handleMarkAsRead}>
                            <Eye size={12} />
                            Đánh dấu đã đọc
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

// ============================
// HELPER FUNCTIONS
// ============================
const getTimeAgo = (date: string): string => {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Vừa xong';
    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    if (diffDays < 7) return `${diffDays} ngày trước`;
    return past.toLocaleDateString('vi-VN');
};

// ============================
// MAIN COMPONENT
// ============================
export default function NotificationIndex() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<NotificationFilters>({
        type: 'all',
        isRead: 'all',
        search: ''
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(15);
    const [stats, setStats] = useState({ total: 0, unread: 0, read: 0 });

    const fetchNotifications = useCallback(async () => {
        setLoading(true);
        try {
            const [notificationsData, statsData]: any[] = await Promise.all([
                NotificationAPI.getMyNotifications(),
                NotificationAPI.getMyNotificationStats()
            ]);
            setNotifications(notificationsData.data);
            setStats({
                total: statsData.data.total || notificationsData.data.length,
                unread: statsData.data.unread || notificationsData.data.filter((n: any) => !n.isRead).length,
                read: statsData.data.read || notificationsData.data.filter((n: any) => n.isRead).length
            });
        } catch (error) {
            console.error('Failed to fetch notifications:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    // Filter notifications
    const filteredNotifications = notifications.filter(notif => {
        if (filters.type !== 'all' && notif.type !== filters.type) return false;
        if (filters.isRead === 'read' && !notif.is_read) return false;
        if (filters.isRead === 'unread' && notif.is_read) return false;
        if (filters.search && !notif.title.toLowerCase().includes(filters.search.toLowerCase()) &&
            !(notif.content ?? "").toLowerCase().includes(filters.search.toLowerCase())) {
            return false;
        }
        return true;
    });

    // Pagination
    const totalPages = Math.ceil(filteredNotifications.length / pageSize);
    const paginatedNotifications = filteredNotifications.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    const handleMarkAsRead = async (id: number) => {
        try {
            await NotificationAPI.markAsRead(String(id));
            setNotifications(prev => prev.map(n =>
                n.id === id ? { ...n, isRead: true } : n
            ));
            setStats(prev => ({ ...prev, unread: prev.unread - 1, read: prev.read + 1 }));
        } catch (error) {
            console.error('Failed to mark as read:', error);
        }
    };

    const handleMarkAllAsRead = async () => {
        try {
            await NotificationAPI.markAllAsRead();
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            setStats(prev => ({ ...prev, unread: 0, read: prev.total }));
        } catch (error) {
            console.error('Failed to mark all as read:', error);
        }
    };

    const handleDeleteAll = async () => {
        if (confirm('Xóa tất cả thông báo? Hành động này không thể hoàn tác.')) {
            try {
                await NotificationAPI.deleteAllMyNotifications();
                await fetchNotifications();
            } catch (error) {
                console.error('Failed to delete all notifications:', error);
            }
        }
    };

    const handleNotificationClick = (notification: Notification) => {
        if (!notification.is_read) {
            handleMarkAsRead(notification.id);
        }
        if (notification.link) {
            navigate(notification.link);
        }
    };

    if (loading) {
        return (
            <div className="notifications-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải thông báo...</p>
            </div>
        );
    }

    return (
        <div className="notifications-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Thông báo</h1>
                    <p>Cập nhật hoạt động và sự kiện quan trọng</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchNotifications}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    {stats.unread > 0 && (
                        <button className="mark-all-btn" onClick={handleMarkAllAsRead}>
                            <CheckCheck size={16} />
                            Đánh dấu đã đọc
                        </button>
                    )}
                    {notifications.length > 0 && (
                        <button className="delete-all-btn" onClick={handleDeleteAll}>
                            <Trash2 size={16} />
                            Xóa tất cả
                        </button>
                    )}
                </div>
            </div>

            {/* Stats Cards */}
            <div className="stats-summary">
                <div className="stat-card total">
                    <div className="stat-icon purple">
                        <Bell size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng số</span>
                    </div>
                </div>
                <div className="stat-card unread">
                    <div className="stat-icon blue">
                        <Bell size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.unread}</span>
                        <span className="stat-label">Chưa đọc</span>
                    </div>
                </div>
                <div className="stat-card read">
                    <div className="stat-icon green">
                        <CheckCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.read}</span>
                        <span className="stat-label">Đã đọc</span>
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <input
                        type="text"
                        placeholder="Tìm kiếm thông báo..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>

                <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
                    <Filter size={16} />
                    Bộ lọc
                </button>

                {(filters.type !== 'all' || filters.isRead !== 'all' || filters.search) && (
                    <button
                        className="clear-filter"
                        onClick={() => setFilters({ type: 'all', isRead: 'all', search: '' })}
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
                        <label>Loại thông báo</label>
                        <select
                            value={filters.type}
                            onChange={(e) => setFilters({ ...filters, type: e.target.value as NotificationType | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="info">Thông tin</option>
                            <option value="success">Thành công</option>
                            <option value="warning">Cảnh báo</option>
                            <option value="error">Lỗi</option>
                            <option value="task">Công việc</option>
                            <option value="leave">Nghỉ phép</option>
                            <option value="meeting">Cuộc họp</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Trạng thái</label>
                        <select
                            value={filters.isRead}
                            onChange={(e) => setFilters({ ...filters, isRead: e.target.value as 'all' | 'read' | 'unread' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="unread">Chưa đọc</option>
                            <option value="read">Đã đọc</option>
                        </select>
                    </div>
                </div>
            )}

            {/* Result Count */}
            <div className="result-count">
                Hiển thị <strong>{paginatedNotifications.length}</strong> / <strong>{filteredNotifications.length}</strong> thông báo
            </div>

            {/* Notifications Timeline */}
            {filteredNotifications.length === 0 ? (
                <div className="empty-state">
                    <Bell size={64} />
                    <h3>Không có thông báo</h3>
                    <p>Bạn chưa có thông báo nào hoặc không có thông báo phù hợp với bộ lọc.</p>
                </div>
            ) : (
                <>
                    <div className="timeline">
                        {paginatedNotifications.map((notification, index) => (
                            <NotificationItem
                                key={notification.id}
                                notification={notification}
                                onMarkAsRead={handleMarkAsRead}
                                onClick={() => handleNotificationClick(notification)}
                            />
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="pagination">
                            <button
                                className="pagination-btn"
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(p => p - 1)}
                            >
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
                            </button>
                        </div>
                    )}
                </>
            )}

            <style>{`
                .notifications-page {
                    padding: 24px 32px;
                    max-width: 900px;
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

                .header-right {
                    display: flex;
                    gap: 12px;
                }

                .refresh-btn, .mark-all-btn, .delete-all-btn {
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

                .mark-all-btn {
                    color: #3b82f6;
                }

                .delete-all-btn {
                    color: #dc2626;
                }

                /* Stats Summary */
                .stats-summary {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 16px;
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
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
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }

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

                /* Filter Bar */
                .filter-bar {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 16px;
                    align-items: center;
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

                /* Timeline */
                .timeline {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-bottom: 24px;
                }

                .notification-item {
                    display: flex;
                    gap: 16px;
                    padding: 16px 20px;
                    background: white;
                    border-radius: 16px;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: 1px solid #f1f5f9;
                }

                .notification-item:hover {
                    transform: translateX(4px);
                    box-shadow: 0 4px 12px rgba(0,0,0,0.08);
                }

                .notification-item.unread {
                    background: linear-gradient(90deg, #eff6ff 0%, white 100%);
                    border-left: 3px solid #3b82f6;
                }

                .notification-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                }

                .notification-content {
                    flex: 1;
                }

                .notification-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 6px;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .notification-title {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .notification-time {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .notification-message {
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.5;
                    margin-bottom: 8px;
                }

                .notification-footer {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                }

                .notification-type {
                    font-size: 11px;
                    font-weight: 500;
                }

                .mark-read-btn {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 8px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 6px;
                    font-size: 10px;
                    color: #64748b;
                    cursor: pointer;
                }

                .mark-read-btn:hover {
                    background: #f1f5f9;
                }

                /* Pagination */
                .pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                }

                .pagination-btn {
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
                    padding: 80px 20px;
                    background: white;
                    border-radius: 20px;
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

                /* Loading */
                .notifications-loading {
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
                @media (max-width: 768px) {
                    .notifications-page {
                        padding: 16px;
                    }

                    .stats-summary {
                        grid-template-columns: 1fr;
                    }

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-group {
                        width: 100%;
                    }

                    .notification-item {
                        flex-direction: column;
                    }

                    .notification-header {
                        flex-direction: column;
                        align-items: flex-start;
                    }
                }
            `}</style>
        </div>
    );
}