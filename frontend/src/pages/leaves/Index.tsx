// frontend/src/pages/leaves/Index.tsx
import { useState, useEffect, useCallback, useMemo, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole, useAuth } from '@/hooks/useAuth';
import {
    Calendar,
    Plus,
    Eye,
    Edit2,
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
    User,
    CalendarDays,
    Download,
    MoreVertical
} from 'lucide-react';

// APIs
import * as LeaveAPI from '@/api/leave.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Leave, Employee } from '@/types';

// ============================
// TYPES
// ============================
type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
type LeaveType = 'annual' | 'sick' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'other';

interface LeaveFilters {
    search: string;
    status: LeaveStatus | 'all';
    leaveType: LeaveType | 'all';
    dateRange: {
        start: string;
        end: string;
    };
}

interface LeaveWithDetails extends Leave {
    employeeName?: string;
    employeeCode?: string;
    departmentName?: string;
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

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    leaveInfo: string;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, leaveInfo, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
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
// APPROVE/REJECT MODAL
// ============================
interface ApproveRejectModalProps {
    isOpen: boolean;
    leave: LeaveWithDetails | null;
    action: 'approve' | 'reject';
    onClose: () => void;
    onConfirm: (notes?: string) => void;
    loading: boolean;
}

const ApproveRejectModal = ({ isOpen, leave, action, onClose, onConfirm, loading }: ApproveRejectModalProps) => {
    const [notes, setNotes] = useState('');

    if (!isOpen || !leave) return null;

    const isApprove = action === 'approve';
    const title = isApprove ? 'Duyệt đơn nghỉ phép' : 'Từ chối đơn nghỉ phép';
    const message = isApprove
        ? `Xác nhận duyệt đơn nghỉ phép của ${leave.employeeName}?`
        : `Xác nhận từ chối đơn nghỉ phép của ${leave.employeeName}?`;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container approve-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{title}</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="leave-info-preview">
                        <div className="preview-row">
                            <span>Nhân viên:</span>
                            <strong>{leave.employeeName}</strong>
                        </div>
                        <div className="preview-row">
                            <span>Loại nghỉ:</span>
                            <strong>{LEAVE_TYPE_CONFIG[leave.leave_type as LeaveType]?.label || leave.leave_type}</strong>
                        </div>
                        <div className="preview-row">
                            <span>Thời gian:</span>
                            <strong>{new Date(leave.start_date).toLocaleDateString('vi-VN')} → {new Date(leave.end_date).toLocaleDateString('vi-VN')}</strong>
                        </div>
                        <div className="preview-row">
                            <span>Số ngày:</span>
                            <strong>{leave.total_days} ngày</strong>
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Ghi chú (tùy chọn)</label>
                        <textarea
                            rows={3}
                            placeholder={isApprove ? "Nhập ghi chú duyệt..." : "Nhập lý do từ chối..."}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="form-textarea"
                        />
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button
                        className={`modal-btn ${isApprove ? 'approve' : 'reject'}`}
                        onClick={() => onConfirm(notes)}
                        disabled={loading}
                    >
                        {loading ? 'Đang xử lý...' : (isApprove ? 'Duyệt đơn' : 'Từ chối')}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// LEAVE DETAIL MODAL
// ============================
interface LeaveDetailModalProps {
    isOpen: boolean;
    leave: LeaveWithDetails | null;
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
                            <User size={14} />
                            <span>Nhân viên:</span>
                            <strong>{leave.employeeName}</strong>
                        </div>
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
                        {leave.reason && (
                            <div className="info-row">
                                <FileText size={14} />
                                <span>Lý do:</span>
                                <p>{leave.reason}</p>
                            </div>
                        )}
                        {leave.attachments && (
                            <div className="info-row">
                                <Download size={14} />
                                <span>Chứng từ:</span>
                                <a href="#" className="attachment-link">Tải xuống</a>
                            </div>
                        )}
                    </div>

                    {leave.approved_by && (
                        <div className="approval-info">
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
// MAIN COMPONENT
// ============================
export default function LeaveIndex() {
    const navigate = useNavigate();
    const { user, employee } = useAuth();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [leaves, setLeaves] = useState<LeaveWithDetails[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<LeaveFilters>({
        search: '',
        status: 'all',
        leaveType: 'all',
        dateRange: { start: '', end: '' }
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);

    // Modal states
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteLeave, setDeleteLeave] = useState<LeaveWithDetails | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [approveRejectLeave, setApproveRejectLeave] = useState<LeaveWithDetails | null>(null);
    const [approveAction, setApproveAction] = useState<'approve' | 'reject'>('approve');
    const [processing, setProcessing] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedLeave, setSelectedLeave] = useState<LeaveWithDetails | null>(null);

    // Check if user can manage leaves (approve/reject)
    const canManageLeaves = isAdmin || isHR || isManager;

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            let leavesData: any = [];

            // Fetch leaves based on role
            if (canManageLeaves) {
                leavesData = await LeaveAPI.getAllLeaves();
            } else if (employee?.id) {
                leavesData = await LeaveAPI.getMyLeaves(2026);
            } else {
                leavesData = [];
            }
            leavesData = leavesData.data;

            const employeesData: any = await EmployeeAPI.getAllEmployees();
            setEmployees(employeesData.data);

            // Enrich leaves with employee names
            const employeeMap = new Map<number, Employee>();
            employeesData.data.forEach((emp: any) => {
                employeeMap.set(emp.id, emp);
            });

            const enrichedLeaves = leavesData.map((leave: any) => ({
                ...leave,
                employeeName: leave.employee_id ? String(employeeMap.get(leave.employee_id)?.full_name) : undefined,
                employeeCode: leave.employee_id ? employeeMap.get(leave.employee_id)?.employee_code : undefined,
                departmentName: leave.employee_id ? Number(employeeMap.get(leave.employee_id)?.department_id) : undefined
            }));

            setLeaves(enrichedLeaves);
        } catch (error) {
            console.error('Failed to fetch leaves:', error);
        } finally {
            setLoading(false);
        }
    }, [canManageLeaves, employee?.id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter leaves
    const filteredLeaves = useMemo(() => {
        let result = [...leaves];

        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            result = result.filter(l =>
                l.employeeName?.toLowerCase().includes(searchLower) ||
                l.employeeCode?.toLowerCase().includes(searchLower)
            );
        }

        // Status filter
        if (filters.status !== 'all') {
            result = result.filter(l => l.status === filters.status);
        }

        // Leave type filter
        if (filters.leaveType !== 'all') {
            result = result.filter(l => l.leave_type === filters.leaveType);
        }

        // Date range filter
        if (filters.dateRange.start) {
            result = result.filter(l => new Date(l.end_date) >= new Date(filters.dateRange.start));
        }
        if (filters.dateRange.end) {
            result = result.filter(l => new Date(l.start_date) <= new Date(filters.dateRange.end));
        }

        // Sort by created date desc
        result.sort((a, b) => new Date(String(b.created_at)).getTime() - new Date(String(a.created_at)).getTime());

        return result;
    }, [leaves, filters]);

    // Pagination
    const totalPages = Math.ceil(filteredLeaves.length / pageSize);
    const paginatedLeaves = filteredLeaves.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    const handleDelete = async () => {
        if (!deleteLeave) return;
        setDeleting(true);
        try {
            await LeaveAPI.cancelLeave(String(deleteLeave.id));
            await fetchData();
            setShowDeleteModal(false);
            setDeleteLeave(null);
        } catch (error) {
            console.error('Failed to cancel leave:', error);
            alert('Không thể hủy đơn nghỉ phép này');
        } finally {
            setDeleting(false);
        }
    };

    const handleApproveReject = async (notes?: string) => {
        if (!approveRejectLeave) return;
        setProcessing(true);
        try {
            if (approveAction === 'approve') {
                await LeaveAPI.approveLeave(String(approveRejectLeave.id));
            } else {
                await LeaveAPI.rejectLeave(String(approveRejectLeave.id), "");
            }
            await fetchData();
            setShowApproveModal(false);
            setApproveRejectLeave(null);
        } catch (error) {
            console.error('Failed to process leave:', error);
            alert('Có lỗi xảy ra, vui lòng thử lại');
        } finally {
            setProcessing(false);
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
        totalDays: leaves.reduce((sum, l) => sum + (l.total_days || 0), 0)
    };

    if (loading) {
        return (
            <div className="leaves-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách đơn nghỉ phép...</p>
            </div>
        );
    }

    return (
        <div className="leaves-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Quản lý nghỉ phép</h1>
                    <p>Quản lý đơn xin nghỉ phép của nhân viên</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    <button className="add-btn" onClick={() => navigate('/leaves/create')}>
                        <Plus size={18} />
                        Tạo đơn xin nghỉ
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
                <div className="stat-card total-days">
                    <div className="stat-icon teal">
                        <CalendarDays size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.totalDays}</span>
                        <span className="stat-label">Tổng ngày</span>
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên, mã nhân viên..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>

                <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
                    <Filter size={16} />
                    Bộ lọc
                    {showFilters ? <ChevronRight size={14} /> : <ChevronRight size={14} />}
                </button>

                {(filters.status !== 'all' || filters.leaveType !== 'all' || filters.dateRange.start || filters.dateRange.end || filters.search) && (
                    <button
                        className="clear-filter"
                        onClick={() => setFilters({ search: '', status: 'all', leaveType: 'all', dateRange: { start: '', end: '' } })}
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

                    <div className="filter-group date-range">
                        <label>Từ ngày</label>
                        <input
                            type="date"
                            value={filters.dateRange.start}
                            onChange={(e) => setFilters({ ...filters, dateRange: { ...filters.dateRange, start: e.target.value } })}
                            className="date-input"
                        />
                    </div>

                    <div className="filter-group date-range">
                        <label>Đến ngày</label>
                        <input
                            type="date"
                            value={filters.dateRange.end}
                            onChange={(e) => setFilters({ ...filters, dateRange: { ...filters.dateRange, end: e.target.value } })}
                            className="date-input"
                        />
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
                            <th>Nhân viên</th>
                            <th>Loại nghỉ</th>
                            <th>Ngày bắt đầu</th>
                            <th>Ngày kết thúc</th>
                            <th>Số ngày</th>
                            <th>Trạng thái</th>
                            <th>Ngày tạo</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedLeaves.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="empty-row">
                                    <div className="empty-state">
                                        <Calendar size={48} />
                                        <p>Không tìm thấy đơn nghỉ phép nào</p>
                                        <button className="empty-btn" onClick={() => navigate('/leaves/create')}>
                                            Tạo đơn xin nghỉ
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedLeaves.map(leave => (
                                <tr key={leave.id} className="table-row">
                                    <td className="employee-cell">
                                        <div className="employee-info">
                                            <span className="employee-name">{leave.employeeName}</span>
                                            <span className="employee-code">{leave.employeeCode}</span>
                                        </div>
                                    </td>
                                    <td>{getLeaveTypeBadge(leave.leave_type)}</td>
                                    <td>{new Date(leave.start_date).toLocaleDateString('vi-VN')}</td>
                                    <td>{new Date(leave.end_date).toLocaleDateString('vi-VN')}</td>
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

                                        {/* Approve/Reject for pending leaves (HR/Manager only) */}
                                        {canManageLeaves && leave.status === 'pending' && (
                                            <>
                                                <button
                                                    className="action-btn approve"
                                                    onClick={() => {
                                                        setApproveRejectLeave(leave);
                                                        setApproveAction('approve');
                                                        setShowApproveModal(true);
                                                    }}
                                                    title="Duyệt đơn"
                                                >
                                                    <CheckCircle size={16} />
                                                </button>
                                                <button
                                                    className="action-btn reject"
                                                    onClick={() => {
                                                        setApproveRejectLeave(leave);
                                                        setApproveAction('reject');
                                                        setShowApproveModal(true);
                                                    }}
                                                    title="Từ chối"
                                                >
                                                    <XCircle size={16} />
                                                </button>
                                            </>
                                        )}

                                        {/* Cancel for pending leaves (owner only) */}
                                        {!canManageLeaves && leave.status === 'pending' && leave.employee_id === employee?.id && (
                                            <button
                                                className="action-btn delete"
                                                onClick={() => {
                                                    setDeleteLeave(leave);
                                                    setShowDeleteModal(true);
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
            <DeleteConfirmModal
                isOpen={showDeleteModal}
                leaveInfo={`${deleteLeave?.employeeName} - ${deleteLeave?.leave_type}`}
                onClose={() => {
                    setShowDeleteModal(false);
                    setDeleteLeave(null);
                }}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <ApproveRejectModal
                isOpen={showApproveModal}
                leave={approveRejectLeave}
                action={approveAction}
                onClose={() => {
                    setShowApproveModal(false);
                    setApproveRejectLeave(null);
                }}
                onConfirm={handleApproveReject}
                loading={processing}
            />

            <LeaveDetailModal
                isOpen={showDetailModal}
                leave={selectedLeave}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedLeave(null);
                }}
            />

            <style>{`
                .leaves-page {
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

                .filter-select, .date-input {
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
                    min-width: 900px;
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

                .employee-cell .employee-name {
                    font-weight: 500;
                    color: #1e293b;
                }

                .employee-cell .employee-code {
                    font-size: 11px;
                    color: #94a3b8;
                    display: block;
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
                .action-btn.approve { color: #10b981; }
                .action-btn.approve:hover { background: #ecfdf5; }
                .action-btn.reject { color: #ef4444; }
                .action-btn.reject:hover { background: #fef2f2; }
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
                .leaves-loading {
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

                .delete-modal, .approve-modal, .detail-modal {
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

                .modal-btn.approve {
                    background: #10b981;
                    color: white;
                }

                .modal-btn.reject {
                    background: #ef4444;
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

                .leave-info-preview {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 20px;
                }

                .preview-row {
                    display: flex;
                    justify-content: space-between;
                    padding: 8px 0;
                    border-bottom: 1px solid #e2e8f0;
                }

                .preview-row:last-child {
                    border-bottom: none;
                }

                .form-group {
                    margin-bottom: 16px;
                }

                .form-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                    margin-bottom: 8px;
                }

                .form-textarea {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    resize: vertical;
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
                    width: 100px;
                    color: #64748b;
                    font-size: 13px;
                }

                .info-row strong, .info-row p {
                    flex: 1;
                    color: #1e293b;
                    font-size: 13px;
                }

                .attachment-link {
                    color: #3b82f6;
                    text-decoration: none;
                }

                .approval-info {
                    background: #f0fdf4;
                    border-radius: 12px;
                    padding: 16px;
                    border: 1px solid #dcfce7;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-summary {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .leaves-page {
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