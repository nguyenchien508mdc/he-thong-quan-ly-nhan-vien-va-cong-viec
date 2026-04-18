// frontend/src/pages/leaves/MyRequests.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
    Calendar,
    Plus,
    Eye,
    Trash2,
    Search,
    X,
    ChevronLeft,
    ChevronRight,
    Filter,
    RefreshCw,
    CheckCircle,
    XCircle,
    Clock,
    AlertCircle,
    FileText,
    CalendarDays,
    Download,
    Info
} from 'lucide-react';

// APIs
import * as LeaveAPI from '@/api/leave.api';

// Types
import type { Leave } from '@/types';

// ============================
// TYPES
// ============================
type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
type LeaveType = 'annual' | 'sick' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'other';

interface LeaveFilters {
    search: string;
    status: LeaveStatus | 'all';
    leaveType: LeaveType | 'all';
    year: string;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<LeaveStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    pending: { label: 'Chờ duyệt', color: '#f59e0b', bg: '#fffbeb', icon: <Clock size={12} /> },
    approved: { label: 'Đã duyệt', color: '#10b981', bg: '#ecfdf5', icon: <CheckCircle size={12} /> },
    rejected: { label: 'Từ chối', color: '#ef4444', bg: '#fef2f2', icon: <XCircle size={12} /> },
    cancelled: { label: 'Đã hủy', color: '#64748b', bg: '#f1f5f9', icon: <AlertCircle size={12} /> }
};

const LEAVE_TYPE_CONFIG: Record<LeaveType, { label: string; color: string; bg: string; icon: string }> = {
    annual: { label: 'Nghỉ phép năm', color: '#3b82f6', bg: '#eff6ff', icon: '🏖️' },
    sick: { label: 'Nghỉ ốm', color: '#8b5cf6', bg: '#f5f3ff', icon: '🤒' },
    unpaid: { label: 'Nghỉ không lương', color: '#f59e0b', bg: '#fffbeb', icon: '💰' },
    maternity: { label: 'Nghỉ thai sản', color: '#ec4899', bg: '#fdf2f8', icon: '👶' },
    paternity: { label: 'Nghỉ thai sản (nam)', color: '#06b6d4', bg: '#ecfeff', icon: '👶' },
    bereavement: { label: 'Nghỉ tang lễ', color: '#64748b', bg: '#f1f5f9', icon: '🕊️' },
    other: { label: 'Nghỉ khác', color: '#6b7280', bg: '#f3f4f6', icon: '📝' }
};

const YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

// ============================
// LEAVE DETAIL MODAL
// ============================
interface LeaveDetailModalProps {
    isOpen: boolean;
    leave: Leave | null;
    onClose: () => void;
}

const LeaveDetailModal = ({ isOpen, leave, onClose }: LeaveDetailModalProps) => {
    if (!isOpen || !leave) return null;

    const statusConfig = STATUS_CONFIG[leave.status as LeaveStatus] || STATUS_CONFIG.pending;
    const typeConfig = LEAVE_TYPE_CONFIG[leave.leave_type as LeaveType] || LEAVE_TYPE_CONFIG.other;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container detail-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Chi tiết đơn nghỉ phép</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="detail-header">
                        <div className="detail-type">
                            <span className="type-icon">{typeConfig.icon}</span>
                            <span className="type-label">{typeConfig.label}</span>
                        </div>
                        <div className="detail-status" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                            {statusConfig.icon}
                            {statusConfig.label}
                        </div>
                    </div>

                    <div className="detail-info">
                        <div className="info-row">
                            <Calendar size={14} />
                            <span>Thời gian:</span>
                            <strong>{new Date(leave.start_date).toLocaleDateString('vi-VN')} → {new Date(leave.end_date).toLocaleDateString('vi-VN')}</strong>
                        </div>
                        <div className="info-row">
                            <CalendarDays size={14} />
                            <span>Số ngày:</span>
                            <strong>{leave.total_days} ngày</strong>
                        </div>
                        <div className="info-row">
                            <FileText size={14} />
                            <span>Ngày tạo:</span>
                            <strong>{new Date(String(leave.created_at)).toLocaleString('vi-VN')}</strong>
                        </div>
                        {leave.reason && (
                            <div className="info-row reason-row">
                                <FileText size={14} />
                                <span>Lý do:</span>
                                <div className="reason-content" dangerouslySetInnerHTML={{ __html: leave.reason }} />
                            </div>
                        )}
                    </div>

                    {leave.approved_by && (
                        <div className="approval-info">
                            <h4>Thông tin duyệt</h4>
                            <div className="info-row">
                                <span>Người duyệt:</span>
                                <strong>{leave.approved_by || '—'}</strong>
                            </div>
                            <div className="info-row">
                                <span>Ngày duyệt:</span>
                                <strong>{leave.approved_date ? new Date(leave.approved_date).toLocaleString('vi-VN') : '—'}</strong>
                            </div>
                            {leave.notes && (
                                <div className="info-row">
                                    <span>Ghi chú:</span>
                                    <p>{leave.notes}</p>
                                </div>
                            )}
                        </div>
                    )}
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
// CANCEL CONFIRM MODAL
// ============================
interface CancelConfirmModalProps {
    isOpen: boolean;
    leaveInfo: string;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const CancelConfirmModal = ({ isOpen, leaveInfo, onClose, onConfirm, loading }: CancelConfirmModalProps) => {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container delete-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Xác nhận hủy đơn</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="delete-warning">
                        <AlertCircle size={48} />
                        <p>Bạn có chắc chắn muốn hủy đơn nghỉ phép <strong>{leaveInfo}</strong>?</p>
                        <p className="warning-text">Hành động này không thể hoàn tác!</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Quay lại
                    </button>
                    <button className="modal-btn delete" onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xử lý...' : 'Xác nhận hủy'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function MyRequests() {
    const navigate = useNavigate();
    const { employee } = useAuth();

    const [leaves, setLeaves] = useState<Leave[]>([]);
    const [loading, setLoading] = useState(true);
    const [leaveBalance, setLeaveBalance] = useState<number>(0);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<LeaveFilters>({
        search: '',
        status: 'all',
        leaveType: 'all',
        year: '2024'
        // year: String(new Date().getFullYear())
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);

    // Modal states
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedLeave, setSelectedLeave] = useState<Leave | null>(null);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelLeave, setCancelLeave] = useState<Leave | null>(null);
    const [cancelling, setCancelling] = useState(false);

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [leavesData, balanceData]: any[] = await Promise.all([
                LeaveAPI.getMyLeaves(2024),
                LeaveAPI.getMyLeaveBalance(2026)
            ]);

            setLeaves(leavesData.data);
            setLeaveBalance(balanceData.data.annual.remaining);
        } catch (error) {
            console.error('Failed to fetch leaves:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter leaves
    const filteredLeaves = leaves.filter(leave => {
        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            const leaveTypeLabel = LEAVE_TYPE_CONFIG[leave.leave_type as LeaveType]?.label.toLowerCase() || '';
            if (!leaveTypeLabel.includes(searchLower) &&
                !leave.status?.toLowerCase().includes(searchLower)) {
                return false;
            }
        }

        // Status filter
        if (filters.status !== 'all' && leave.status !== filters.status) {
            return false;
        }

        // Leave type filter
        if (filters.leaveType !== 'all' && leave.leave_type !== filters.leaveType) {
            return false;
        }

        // Year filter
        if (filters.year && new Date(leave.start_date).getFullYear() !== parseInt(filters.year)) {
            return false;
        }

        return true;
    });

    // Sort by created date desc
    const sortedLeaves = [...filteredLeaves].sort((a, b) =>
        new Date(String(b.start_date)).getTime() - new Date(String(a.start_date)).getTime()
    );

    // Pagination
    const totalPages = Math.ceil(sortedLeaves.length / pageSize);
    const paginatedLeaves = sortedLeaves.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    const handleCancel = async () => {
        if (!cancelLeave) return;
        setCancelling(true);
        try {
            await LeaveAPI.cancelLeave(String(cancelLeave.id));
            await fetchData();
            setShowCancelModal(false);
            setCancelLeave(null);
        } catch (error) {
            console.error('Failed to cancel leave:', error);
            alert('Không thể hủy đơn nghỉ phép này');
        } finally {
            setCancelling(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const config = STATUS_CONFIG[status as LeaveStatus] || STATUS_CONFIG.pending;
        return (
            <span className="status-badge" style={{ background: config.bg, color: config.color }}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    const getLeaveTypeBadge = (type: string) => {
        const config = LEAVE_TYPE_CONFIG[type as LeaveType] || LEAVE_TYPE_CONFIG.other;
        return (
            <span className="type-badge" style={{ background: config.bg, color: config.color }}>
                <span className="type-icon">{config.icon}</span>
                {config.label}
            </span>
        );
    };

    // Statistics
    const stats = {
        total: leaves.length,
        pending: leaves.filter(l => l.status === 'pending').length,
        approved: leaves.filter(l => l.status === 'approved').length,
        rejected: leaves.filter(l => l.status === 'rejected').length,
        totalDays: leaves.reduce((sum, l) => sum + (l.total_days || 0), 0),
        usedDays: leaves.filter(l => l.status === 'approved').reduce((sum, l) => sum + (l.total_days || 0), 0)
    };

    if (loading) {
        return (
            <div className="my-requests-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải lịch sử nghỉ phép...</p>
            </div>
        );
    }

    return (
        <div className="my-requests-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Lịch sử nghỉ phép</h1>
                    <p>Quản lý các đơn xin nghỉ phép của bạn</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    <button className="add-btn" onClick={() => navigate('/leaves/create')}>
                        <Plus size={18} />
                        Tạo đơn mới
                    </button>
                </div>
            </div>

            {/* Stats Summary */}
            <div className="stats-summary">
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <FileText size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng đơn</span>
                    </div>
                </div>
                <div className="stat-card pending">
                    <div className="stat-icon orange">
                        <Clock size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.pending}</span>
                        <span className="stat-label">Chờ duyệt</span>
                    </div>
                </div>
                <div className="stat-card approved">
                    <div className="stat-icon green">
                        <CheckCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.approved}</span>
                        <span className="stat-label">Đã duyệt</span>
                    </div>
                </div>
                <div className="stat-card rejected">
                    <div className="stat-icon red">
                        <XCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.rejected}</span>
                        <span className="stat-label">Từ chối</span>
                    </div>
                </div>
                <div className="stat-card balance">
                    <div className="stat-icon teal">
                        <CalendarDays size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{leaveBalance}</span>
                        <span className="stat-label">Ngày còn lại</span>
                    </div>
                </div>
            </div>

            {/* Usage Progress */}
            <div className="usage-section">
                <div className="usage-header">
                    <span>Đã sử dụng {stats.usedDays}/{stats.usedDays + leaveBalance} ngày phép năm</span>
                    <span className="usage-percent">{Math.round((stats.usedDays / (stats.usedDays + leaveBalance)) * 100)}%</span>
                </div>
                <div className="usage-bar">
                    <div className="usage-fill" style={{ width: `${Math.min(100, (stats.usedDays / (stats.usedDays + leaveBalance)) * 100)}%` }} />
                </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo loại nghỉ, trạng thái..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>

                <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
                    <Filter size={16} />
                    Bộ lọc
                </button>

                {(filters.status !== 'all' || filters.leaveType !== 'all' || filters.year !== String(new Date().getFullYear()) || filters.search) && (
                    <button
                        className="clear-filter"
                        onClick={() => setFilters({ search: '', status: 'all', leaveType: 'all', year: String(new Date().getFullYear()) })}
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
                        <label>Trạng thái</label>
                        <select
                            value={filters.status}
                            onChange={(e) => setFilters({ ...filters, status: e.target.value as LeaveStatus | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="pending">Chờ duyệt</option>
                            <option value="approved">Đã duyệt</option>
                            <option value="rejected">Từ chối</option>
                            <option value="cancelled">Đã hủy</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Loại nghỉ</label>
                        <select
                            value={filters.leaveType}
                            onChange={(e) => setFilters({ ...filters, leaveType: e.target.value as LeaveType | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="annual">Nghỉ phép năm</option>
                            <option value="sick">Nghỉ ốm</option>
                            <option value="unpaid">Nghỉ không lương</option>
                            <option value="maternity">Nghỉ thai sản</option>
                            <option value="paternity">Nghỉ thai sản (nam)</option>
                            <option value="bereavement">Nghỉ tang lễ</option>
                            <option value="other">Nghỉ khác</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Năm</label>
                        <select
                            value={filters.year}
                            onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                            className="filter-select"
                        >
                            {YEARS.map(year => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {/* Result Count */}
            <div className="result-count">
                Tìm thấy <strong>{filteredLeaves.length}</strong> đơn nghỉ phép
            </div>

            {/* Leaves Table */}
            <div className="table-wrapper">
                <table className="leaves-table">
                    <thead>
                        <tr>
                            <th>Loại nghỉ</th>
                            <th>Thời gian</th>
                            <th>Số ngày</th>
                            <th>Trạng thái</th>
                            <th>Ngày tạo</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedLeaves.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="empty-row">
                                    <div className="empty-state">
                                        <Calendar size={48} />
                                        <p>Chưa có đơn nghỉ phép nào</p>
                                        <button className="empty-btn" onClick={() => navigate('/leaves/create')}>
                                            Tạo đơn xin nghỉ
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedLeaves.map(leave => (
                                <tr key={leave.id} className="table-row">
                                    <td>{getLeaveTypeBadge(leave.leave_type)}</td>
                                    <td className="date-range-cell">
                                        {new Date(leave.start_date).toLocaleDateString('vi-VN')} → {new Date(leave.end_date).toLocaleDateString('vi-VN')}
                                    </td>
                                    <td className="days-cell">{leave.total_days} ngày</td>
                                    <td>{getStatusBadge(leave.status)}</td>
                                    <td className="date-cell">{new Date(String(leave.created_at)).toLocaleDateString('vi-VN')}</td>
                                    <td className="actions-cell">
                                        <button
                                            className="action-btn view"
                                            onClick={() => {
                                                setSelectedLeave(leave);
                                                setShowDetailModal(true);
                                            }}
                                            title="Xem chi tiết"
                                        >
                                            <Eye size={16} />
                                        </button>

                                        {leave.status === 'pending' && (
                                            <button
                                                className="action-btn delete"
                                                onClick={() => {
                                                    setCancelLeave(leave);
                                                    setShowCancelModal(true);
                                                }}
                                                title="Hủy đơn"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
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

            {/* Modals */}
            <LeaveDetailModal
                isOpen={showDetailModal}
                leave={selectedLeave}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedLeave(null);
                }}
            />

            <CancelConfirmModal
                isOpen={showCancelModal}
                leaveInfo={`${cancelLeave ? LEAVE_TYPE_CONFIG[cancelLeave.leave_type as LeaveType]?.label : ''} - ${cancelLeave?.total_days} ngày`}
                onClose={() => {
                    setShowCancelModal(false);
                    setCancelLeave(null);
                }}
                onConfirm={handleCancel}
                loading={cancelling}
            />

            <style>{`
                .my-requests-page {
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

                .header-right {
                    display: flex;
                    gap: 12px;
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

                .add-btn {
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
                }

                /* Stats Summary */
                .stats-summary {
                    display: grid;
                    grid-template-columns: repeat(5, 1fr);
                    gap: 16px;
                    margin-bottom: 20px;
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
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.red { background: #fef2f2; color: #ef4444; }
                .stat-icon.teal { background: #f0fdfa; color: #14b8a6; }

                .stat-value {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 12px;
                    color: #64748b;
                }

                /* Usage Section */
                .usage-section {
                    background: white;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 20px;
                }

                .usage-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 10px;
                    font-size: 13px;
                    color: #64748b;
                }

                .usage-percent {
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
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 6px;
                    transition: width 0.5s;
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
                    color: #475569;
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
                    min-width: 160px;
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

                .leaves-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 700px;
                }

                .leaves-table th {
                    text-align: left;
                    padding: 14px 16px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .leaves-table td {
                    padding: 12px 16px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .status-badge, .type-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .type-icon {
                    font-size: 12px;
                }

                .date-range-cell {
                    font-size: 12px;
                }

                .days-cell {
                    font-weight: 500;
                    color: #1e293b;
                }

                .date-cell {
                    font-size: 12px;
                    color: #94a3b8;
                }

                .actions-cell {
                    display: flex;
                    gap: 6px;
                }

                .action-btn {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .action-btn.view { color: #8b5cf6; }
                .action-btn.view:hover { background: #f5f3ff; }
                .action-btn.delete { color: #dc2626; }
                .action-btn.delete:hover { background: #fef2f2; }

                /* Pagination */
                .pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    margin-top: 24px;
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
                    color: #475569;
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

                .empty-state p {
                    color: #94a3b8;
                    margin-bottom: 16px;
                }

                .empty-btn {
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    cursor: pointer;
                }

                /* Loading */
                .my-requests-loading {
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

                /* Modal Styles */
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

                .delete-modal, .detail-modal {
                    width: 500px;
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

                .modal-btn.delete {
                    background: #dc2626;
                    color: white;
                }

                .delete-warning {
                    text-align: center;
                    padding: 20px;
                }

                .delete-warning svg {
                    color: #dc2626;
                    margin-bottom: 16px;
                }

                .warning-text {
                    font-size: 12px;
                    color: #94a3b8;
                    margin-top: 8px;
                }

                /* Detail Modal */
                .detail-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                }

                .detail-type {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 6px 14px;
                    background: #f1f5f9;
                    border-radius: 20px;
                    font-size: 13px;
                    font-weight: 500;
                }

                .detail-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 14px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                .detail-info {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 20px;
                }

                .info-row {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                    padding: 10px 0;
                    border-bottom: 1px solid #e2e8f0;
                }

                .info-row:last-child {
                    border-bottom: none;
                }

                .info-row svg {
                    flex-shrink: 0;
                    color: #94a3b8;
                    margin-top: 2px;
                }

                .info-row span {
                    width: 80px;
                    color: #64748b;
                    font-size: 13px;
                }

                .info-row strong {
                    flex: 1;
                    color: #1e293b;
                    font-size: 13px;
                }

                .reason-row {
                    flex-wrap: wrap;
                }

                .reason-content {
                    flex: 1;
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.5;
                }

                .approval-info {
                    background: #f0fdf4;
                    border-radius: 12px;
                    padding: 16px;
                    border: 1px solid #dcfce7;
                }

                .approval-info h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #166534;
                    margin: 0 0 12px 0;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-summary {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .my-requests-page {
                        padding: 16px;
                    }

                    .page-header {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .header-right {
                        justify-content: space-between;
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

                    .table-wrapper {
                        overflow-x: auto;
                    }
                }
            `}</style>
        </div>
    );
}