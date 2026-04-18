// frontend/src/pages/leaves/PendingApproval.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    Clock,
    CheckCircle,
    XCircle,
    Eye,
    Search,
    Filter,
    X,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Calendar,
    User,
    FileText,
    CalendarDays,
    AlertCircle,
    Info,
    Download,
    MessageCircle
} from 'lucide-react';

// APIs
import * as LeaveAPI from '@/api/leave.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Leave, Employee } from '@/types';

// ============================
// TYPES
// ============================
type LeaveType = 'annual' | 'sick' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'other';

interface LeaveWithDetails extends Leave {
    employeeName?: string;
    employeeCode?: string;
    departmentName?: string;
    avatarUrl?: string;
}

interface LeaveFilters {
    search: string;
    leaveType: LeaveType | 'all';
    dateRange: {
        start: string;
        end: string;
    };
}

// ============================
// CONFIGURATION
// ============================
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

    useEffect(() => {
        if (!isOpen) {
            setNotes('');
        }
    }, [isOpen]);

    if (!isOpen || !leave) return null;

    const isApprove = action === 'approve';
    const title = isApprove ? 'Duyệt đơn nghỉ phép' : 'Từ chối đơn nghỉ phép';
    const icon = isApprove ? <CheckCircle size={48} /> : <XCircle size={48} />;
    const iconColor = isApprove ? '#10b981' : '#ef4444';
    const buttonClass = isApprove ? 'approve' : 'reject';
    const buttonText = isApprove ? 'Duyệt đơn' : 'Từ chối';
    const placeholder = isApprove ? 'Nhập ghi chú duyệt (tùy chọn)...' : 'Nhập lý do từ chối...';

    const typeConfig = LEAVE_TYPE_CONFIG[leave.leave_type as LeaveType] || LEAVE_TYPE_CONFIG.other;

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
                    <div className="modal-icon" style={{ color: iconColor }}>
                        {icon}
                    </div>

                    <div className="leave-info-preview">
                        <div className="employee-info">
                            <div className="employee-avatar">
                                {leave.avatarUrl ? (
                                    <img src={leave.avatarUrl} alt={leave.employeeName} />
                                ) : (
                                    <div className="avatar-placeholder">
                                        {leave.employeeName?.charAt(0) || '?'}
                                    </div>
                                )}
                            </div>
                            <div className="employee-details">
                                <div className="employee-name">{leave.employeeName}</div>
                                <div className="employee-code">{leave.employeeCode}</div>
                                {leave.departmentName && (
                                    <div className="employee-dept">{leave.departmentName}</div>
                                )}
                            </div>
                        </div>

                        <div className="leave-details">
                            <div className="detail-row">
                                <span className="detail-label">Loại nghỉ:</span>
                                <span className="detail-value" style={{ color: typeConfig.color }}>
                                    {typeConfig.icon} {typeConfig.label}
                                </span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Thời gian:</span>
                                <span className="detail-value">
                                    {new Date(leave.start_date).toLocaleDateString('vi-VN')} → {new Date(leave.end_date).toLocaleDateString('vi-VN')}
                                </span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Số ngày:</span>
                                <span className="detail-value highlight">{leave.total_days} ngày</span>
                            </div>
                            {leave.reason && (
                                <div className="detail-row reason-row">
                                    <span className="detail-label">Lý do:</span>
                                    <div className="detail-value reason" dangerouslySetInnerHTML={{ __html: leave.reason }} />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>
                            <MessageCircle size={14} />
                            {isApprove ? 'Ghi chú duyệt (tùy chọn)' : 'Lý do từ chối'}
                        </label>
                        <textarea
                            rows={3}
                            placeholder={placeholder}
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
                    <button className={`modal-btn ${buttonClass}`} onClick={() => onConfirm(notes)} disabled={loading}>
                        {loading ? 'Đang xử lý...' : buttonText}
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
                    <div className="employee-header">
                        <div className="employee-avatar large">
                            {leave.avatarUrl ? (
                                <img src={leave.avatarUrl} alt={leave.employeeName} />
                            ) : (
                                <div className="avatar-placeholder">
                                    {leave.employeeName?.charAt(0) || '?'}
                                </div>
                            )}
                        </div>
                        <div className="employee-header-info">
                            <h4>{leave.employeeName}</h4>
                            <p>{leave.employeeCode}</p>
                            {leave.departmentName && <p className="dept">{leave.departmentName}</p>}
                        </div>
                    </div>

                    <div className="detail-info">
                        <div className="info-row">
                            <Calendar size={14} />
                            <span>Loại nghỉ:</span>
                            <strong style={{ color: typeConfig.color }}>
                                {typeConfig.icon} {typeConfig.label}
                            </strong>
                        </div>
                        <div className="info-row">
                            <CalendarDays size={14} />
                            <span>Thời gian:</span>
                            <strong>{new Date(leave.start_date).toLocaleDateString('vi-VN')} → {new Date(leave.end_date).toLocaleDateString('vi-VN')}</strong>
                        </div>
                        <div className="info-row">
                            <Clock size={14} />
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
                        {leave.attachments && (
                            <div className="info-row">
                                <Download size={14} />
                                <span>Chứng từ:</span>
                                <a href="#" className="attachment-link">Tải xuống</a>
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
export default function PendingApproval() {
    const navigate = useNavigate();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [pendingLeaves, setPendingLeaves] = useState<LeaveWithDetails[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<LeaveFilters>({
        search: '',
        leaveType: 'all',
        dateRange: { start: '', end: '' }
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);

    // Modal states
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [selectedLeave, setSelectedLeave] = useState<LeaveWithDetails | null>(null);
    const [approveAction, setApproveAction] = useState<'approve' | 'reject'>('approve');
    const [processing, setProcessing] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [viewingLeave, setViewingLeave] = useState<LeaveWithDetails | null>(null);

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR && !isManager) {
            navigate('/leaves');
        }
    }, [isAdmin, isHR, isManager, navigate]);

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [pendingData, employeesData]: any[] = await Promise.all([
                LeaveAPI.getPendingLeaves(),
                EmployeeAPI.getAllEmployees()
            ]);

            // Create employee map
            const employeeMap = new Map<number, Employee>();
            employeesData.data.forEach((emp: any) => {
                employeeMap.set(emp.id, emp);
            });

            // Enrich leaves with employee details
            const enrichedLeaves = pendingData.data.map((leave: Leave) => ({
                ...leave,
                employeeName: leave.employee_id ? employeeMap.get(leave.employee_id)?.full_name : undefined,
                employeeCode: leave.employee_id ? employeeMap.get(leave.employee_id)?.employee_code : undefined,
                departmentName: leave.employee_id ? employeeMap.get(leave.employee_id)?.department_id : undefined,
                avatarUrl: leave.employee_id ? employeeMap.get(leave.employee_id)?.avatar_url : undefined
            }));

            // Sort by created date (oldest first for pending approvals)
            enrichedLeaves.sort((a: any, b: any) => new Date(String(a.created_at)).getTime() - new Date(String(b.created_at)).getTime());

            setPendingLeaves(enrichedLeaves);
            setEmployees(employeesData.data);
        } catch (error) {
            console.error('Failed to fetch pending leaves:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter leaves
    const filteredLeaves = pendingLeaves.filter(leave => {
        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            if (!leave.employeeName?.toLowerCase().includes(searchLower) &&
                !leave.employeeCode?.toLowerCase().includes(searchLower)) {
                return false;
            }
        }

        // Leave type filter
        if (filters.leaveType !== 'all' && leave.leave_type !== filters.leaveType) {
            return false;
        }

        // Date range filter
        if (filters.dateRange.start && new Date(String(leave.created_at)) < new Date(filters.dateRange.start)) {
            return false;
        }
        if (filters.dateRange.end && new Date(String(leave.created_at)) > new Date(filters.dateRange.end)) {
            return false;
        }

        return true;
    });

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

    const handleApproveReject = async (notes?: string) => {
        if (!selectedLeave) return;
        setProcessing(true);
        try {
            if (approveAction === 'approve') {
                await LeaveAPI.approveLeave(String(selectedLeave.id));
            } else {
                await LeaveAPI.rejectLeave(String(selectedLeave.id), "");
            }
            await fetchData();
            setShowApproveModal(false);
            setSelectedLeave(null);
        } catch (error) {
            console.error('Failed to process leave:', error);
            alert('Có lỗi xảy ra, vui lòng thử lại');
        } finally {
            setProcessing(false);
        }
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
        total: pendingLeaves.length,
        byType: {
            annual: pendingLeaves.filter(l => l.leave_type === 'annual').length,
            sick: pendingLeaves.filter(l => l.leave_type === 'sick').length,
            unpaid: pendingLeaves.filter(l => l.leave_type === 'unpaid').length,
            other: pendingLeaves.filter(l => !['annual', 'sick', 'unpaid'].includes(l.leave_type)).length
        },
        totalDays: pendingLeaves.reduce((sum, l) => sum + (l.total_days || 0), 0)
    };

    if (loading) {
        return (
            <div className="pending-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách đơn chờ duyệt...</p>
            </div>
        );
    }

    return (
        <div className="pending-approval-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Đơn nghỉ phép chờ duyệt</h1>
                    <p>Xem xét và phê duyệt đơn xin nghỉ phép của nhân viên</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Stats Summary */}
            <div className="stats-summary">
                <div className="stat-card total">
                    <div className="stat-icon purple">
                        <Clock size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng đơn chờ</span>
                    </div>
                </div>
                <div className="stat-card annual">
                    <div className="stat-icon blue">
                        <span>🏖️</span>
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.byType.annual}</span>
                        <span className="stat-label">Nghỉ phép năm</span>
                    </div>
                </div>
                <div className="stat-card sick">
                    <div className="stat-icon purple">
                        <span>🤒</span>
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.byType.sick}</span>
                        <span className="stat-label">Nghỉ ốm</span>
                    </div>
                </div>
                <div className="stat-card unpaid">
                    <div className="stat-icon orange">
                        <span>💰</span>
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.byType.unpaid}</span>
                        <span className="stat-label">Không lương</span>
                    </div>
                </div>
                <div className="stat-card days">
                    <div className="stat-icon teal">
                        <CalendarDays size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.totalDays}</span>
                        <span className="stat-label">Tổng ngày</span>
                    </div>
                </div>
            </div>

            {/* Alert if no pending leaves */}
            {pendingLeaves.length === 0 && (
                <div className="info-alert">
                    <Info size={18} />
                    <span>Không có đơn nghỉ phép nào đang chờ duyệt</span>
                </div>
            )}

            {/* Filter Bar */}
            {pendingLeaves.length > 0 && (
                <>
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
                        </button>

                        {(filters.leaveType !== 'all' || filters.dateRange.start || filters.dateRange.end || filters.search) && (
                            <button
                                className="clear-filter"
                                onClick={() => setFilters({ search: '', leaveType: 'all', dateRange: { start: '', end: '' } })}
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
                                <label>Ngày tạo từ</label>
                                <input
                                    type="date"
                                    value={filters.dateRange.start}
                                    onChange={(e) => setFilters({ ...filters, dateRange: { ...filters.dateRange, start: e.target.value } })}
                                    className="date-input"
                                />
                            </div>

                            <div className="filter-group">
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
                        Tìm thấy <strong>{filteredLeaves.length}</strong> đơn chờ duyệt
                    </div>
                </>
            )}

            {/* Pending Leaves Cards */}
            <div className="cards-container">
                {paginatedLeaves.length === 0 && pendingLeaves.length > 0 ? (
                    <div className="empty-filter">
                        <Search size={48} />
                        <p>Không tìm thấy đơn nào phù hợp với bộ lọc</p>
                    </div>
                ) : (
                    paginatedLeaves.map(leave => {
                        const typeConfig = LEAVE_TYPE_CONFIG[leave.leave_type as LeaveType] || LEAVE_TYPE_CONFIG.other;
                        return (
                            <div key={leave.id} className="leave-card">
                                <div className="card-header">
                                    <div className="employee-info">
                                        <div className="employee-avatar">
                                            {leave.avatarUrl ? (
                                                <img src={leave.avatarUrl} alt={leave.employeeName} />
                                            ) : (
                                                <div className="avatar-placeholder">
                                                    {leave.employeeName?.charAt(0) || '?'}
                                                </div>
                                            )}
                                        </div>
                                        <div className="employee-details">
                                            <div className="employee-name">{leave.employeeName}</div>
                                            <div className="employee-code">{leave.employeeCode}</div>
                                            {leave.departmentName && (
                                                <div className="employee-dept">{leave.departmentName}</div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="leave-type" style={{ background: typeConfig.bg, color: typeConfig.color }}>
                                        {typeConfig.icon} {typeConfig.label}
                                    </div>
                                </div>

                                <div className="card-body">
                                    <div className="date-range">
                                        <Calendar size={14} />
                                        <span>{new Date(leave.start_date).toLocaleDateString('vi-VN')} → {new Date(leave.end_date).toLocaleDateString('vi-VN')}</span>
                                    </div>
                                    <div className="days-count">
                                        <CalendarDays size={14} />
                                        <span><strong>{leave.total_days}</strong> ngày</span>
                                    </div>
                                    <div className="created-date">
                                        <Clock size={14} />
                                        <span>Gửi lúc: {new Date(String(leave.created_at)).toLocaleString('vi-VN')}</span>
                                    </div>
                                    {leave.reason && (
                                        <div className="reason-preview">
                                            <FileText size={14} />
                                            <span dangerouslySetInnerHTML={{ __html: leave.reason.substring(0, 100) + (leave.reason.length > 100 ? '...' : '') }} />
                                        </div>
                                    )}
                                </div>

                                <div className="card-actions">
                                    <button
                                        className="action-btn view"
                                        onClick={() => {
                                            setViewingLeave(leave);
                                            setShowDetailModal(true);
                                        }}
                                    >
                                        <Eye size={16} />
                                        Xem chi tiết
                                    </button>
                                    <button
                                        className="action-btn approve"
                                        onClick={() => {
                                            setSelectedLeave(leave);
                                            setApproveAction('approve');
                                            setShowApproveModal(true);
                                        }}
                                    >
                                        <CheckCircle size={16} />
                                        Duyệt
                                    </button>
                                    <button
                                        className="action-btn reject"
                                        onClick={() => {
                                            setSelectedLeave(leave);
                                            setApproveAction('reject');
                                            setShowApproveModal(true);
                                        }}
                                    >
                                        <XCircle size={16} />
                                        Từ chối
                                    </button>
                                </div>
                            </div>
                        );
                    })
                )}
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
            <ApproveRejectModal
                isOpen={showApproveModal}
                leave={selectedLeave}
                action={approveAction}
                onClose={() => {
                    setShowApproveModal(false);
                    setSelectedLeave(null);
                }}
                onConfirm={handleApproveReject}
                loading={processing}
            />

            <LeaveDetailModal
                isOpen={showDetailModal}
                leave={viewingLeave}
                onClose={() => {
                    setShowDetailModal(false);
                    setViewingLeave(null);
                }}
            />

            <style>{`
                .pending-approval-page {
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
                    font-size: 24px;
                }

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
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

                /* Info Alert */
                .info-alert {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 16px 20px;
                    background: #eff6ff;
                    border-radius: 12px;
                    color: #1e40af;
                    margin-bottom: 24px;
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
                    margin-bottom: 20px;
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                }

                /* Cards Container */
                .cards-container {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
                    gap: 20px;
                    margin-bottom: 24px;
                }

                .leave-card {
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: all 0.3s;
                }

                .leave-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(0,0,0,0.1);
                }

                .card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    padding: 20px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }

                .employee-info {
                    display: flex;
                    gap: 12px;
                }

                .employee-avatar {
                    width: 48px;
                    height: 48px;
                    border-radius: 24px;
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
                    font-size: 18px;
                    font-weight: 600;
                }

                .employee-name {
                    font-size: 15px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .employee-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .employee-dept {
                    font-size: 11px;
                    color: #3b82f6;
                    margin-top: 2px;
                }

                .leave-type {
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .card-body {
                    padding: 16px 20px;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                .date-range, .days-count, .created-date, .reason-preview {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .days-count strong {
                    color: #1e293b;
                }

                .reason-preview {
                    align-items: flex-start;
                }

                .reason-preview span {
                    flex: 1;
                    line-height: 1.4;
                }

                .card-actions {
                    display: flex;
                    gap: 10px;
                    padding: 16px 20px;
                    border-top: 1px solid #f1f5f9;
                }

                .action-btn {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    padding: 8px;
                    border-radius: 10px;
                    font-size: 12px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .action-btn.view {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    color: #475569;
                }

                .action-btn.approve {
                    background: #ecfdf5;
                    border: 1px solid #d1fae5;
                    color: #059669;
                }

                .action-btn.approve:hover {
                    background: #d1fae5;
                }

                .action-btn.reject {
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                    color: #dc2626;
                }

                .action-btn.reject:hover {
                    background: #fee2e2;
                }

                /* Empty Filter */
                .empty-filter {
                    text-align: center;
                    padding: 60px 20px;
                    background: white;
                    border-radius: 16px;
                }

                .empty-filter svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .empty-filter p {
                    color: #94a3b8;
                }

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

                /* Loading */
                .pending-loading {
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

                .approve-modal, .detail-modal {
                    width: 550px;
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

                .modal-btn.approve {
                    background: #10b981;
                    color: white;
                }

                .modal-btn.reject {
                    background: #ef4444;
                    color: white;
                }

                .modal-icon {
                    text-align: center;
                    margin-bottom: 20px;
                }

                .leave-info-preview {
                    background: #f8fafc;
                    border-radius: 16px;
                    padding: 20px;
                    margin-bottom: 20px;
                }

                .employee-info {
                    display: flex;
                    gap: 16px;
                    padding-bottom: 16px;
                    margin-bottom: 16px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .employee-avatar.large {
                    width: 56px;
                    height: 56px;
                    border-radius: 28px;
                }

                .employee-header {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 20px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .employee-header-info h4 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 4px 0;
                }

                .employee-header-info p {
                    font-size: 12px;
                    color: #64748b;
                    margin: 0;
                }

                .employee-header-info .dept {
                    color: #3b82f6;
                    margin-top: 4px;
                }

                .leave-details {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .detail-row {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                }

                .detail-label {
                    width: 80px;
                    font-size: 12px;
                    color: #64748b;
                }

                .detail-value {
                    flex: 1;
                    font-size: 13px;
                    color: #1e293b;
                }

                .detail-value.highlight {
                    font-weight: 600;
                    color: #3b82f6;
                }

                .detail-value.reason {
                    line-height: 1.5;
                }

                .reason-row {
                    flex-wrap: wrap;
                }

                .form-group {
                    margin-top: 20px;
                }

                .form-group label {
                    display: flex;
                    align-items: center;
                    gap: 6px;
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

                .detail-info {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                }

                .info-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 10px 0;
                    border-bottom: 1px solid #e2e8f0;
                }

                .info-row:last-child {
                    border-bottom: none;
                }

                .info-row svg {
                    color: #94a3b8;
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

                .reason-content {
                    flex: 1;
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.5;
                }

                .attachment-link {
                    color: #3b82f6;
                    text-decoration: none;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-summary {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .pending-approval-page {
                        padding: 16px;
                    }

                    .stats-summary {
                        grid-template-columns: 1fr;
                    }

                    .cards-container {
                        grid-template-columns: 1fr;
                    }

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-group {
                        width: 100%;
                    }

                    .card-header {
                        flex-direction: column;
                        gap: 12px;
                    }

                    .approve-modal, .detail-modal {
                        width: 95%;
                    }
                }
            `}</style>
        </div>
    );
}