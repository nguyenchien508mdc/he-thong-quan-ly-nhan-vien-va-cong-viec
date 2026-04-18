// frontend/src/pages/performance/PendingReviews.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole, useAuth } from '@/hooks/useAuth';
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
    User,
    Calendar,
    Star,
    Award,
    TrendingUp,
    AlertCircle,
    MessageCircle,
    FileText,
    Download,
} from 'lucide-react';

// APIs
import * as PerformanceReviewAPI from '@/api/performanceReview.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { PerformanceReview, Employee } from '@/types';

// ============================
// TYPES
// ============================
type ReviewStatus = 'submitted' | 'approved' | 'completed';

interface ReviewFilters {
    search: string;
    status: ReviewStatus | 'all';
    departmentId: string;
}

interface ReviewWithDetails extends PerformanceReview {
    employeeName?: string;
    employeeCode?: string;
    employeeAvatar?: string;
    departmentName?: string;
    reviewerName?: string;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<ReviewStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    submitted: {
        label: 'Chờ duyệt',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <Clock size={12} />
    },
    approved: {
        label: 'Đã duyệt',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <CheckCircle size={12} />
    },
    completed: {
        label: 'Hoàn thành',
        color: '#10b981',
        bg: '#ecfdf5',
        icon: <Award size={12} />
    }
};

const SCORE_COLORS = {
    excellent: { bg: '#ecfdf5', color: '#10b981', label: 'Xuất sắc' },
    good: { bg: '#eff6ff', color: '#3b82f6', label: 'Tốt' },
    average: { bg: '#fffbeb', color: '#f59e0b', label: 'Trung bình' },
    poor: { bg: '#fef2f2', color: '#ef4444', label: 'Cần cải thiện' }
};

const getScoreConfig = (score: number) => {
    if (score >= 85) return SCORE_COLORS.excellent;
    if (score >= 70) return SCORE_COLORS.good;
    if (score >= 50) return SCORE_COLORS.average;
    return SCORE_COLORS.poor;
};

// ============================
// APPROVE/REJECT MODAL
// ============================
interface ApproveRejectModalProps {
    isOpen: boolean;
    review: ReviewWithDetails | null;
    action: 'approve' | 'reject';
    onClose: () => void;
    onConfirm: (notes?: string) => void;
    loading: boolean;
}

const ApproveRejectModal = ({ isOpen, review, action, onClose, onConfirm, loading }: ApproveRejectModalProps) => {
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (!isOpen) {
            setNotes('');
        }
    }, [isOpen]);

    if (!isOpen || !review) return null;

    const isApprove = action === 'approve';
    const title = isApprove ? 'Duyệt đánh giá' : 'Từ chối đánh giá';
    const icon = isApprove ? <CheckCircle size={48} /> : <XCircle size={48} />;
    const iconColor = isApprove ? '#10b981' : '#ef4444';
    const buttonClass = isApprove ? 'approve' : 'reject';
    const buttonText = isApprove ? 'Duyệt đánh giá' : 'Từ chối';
    const placeholder = isApprove ? 'Nhập ghi chú duyệt (tùy chọn)...' : 'Nhập lý do từ chối...';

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

                    <div className="review-info-preview">
                        <div className="employee-info">
                            <div className="employee-avatar">
                                {review.employeeAvatar ? (
                                    <img src={review.employeeAvatar} alt={review.employeeName} />
                                ) : (
                                    <div className="avatar-placeholder">
                                        {review.employeeName?.charAt(0) || '?'}
                                    </div>
                                )}
                            </div>
                            <div className="employee-details">
                                <div className="employee-name">{review.employeeName}</div>
                                <div className="employee-code">{review.employeeCode}</div>
                                <div className="employee-dept">{review.departmentName || '—'}</div>
                            </div>
                        </div>

                        <div className="review-details">
                            <div className="detail-row">
                                <span className="detail-label">Ngày đánh giá:</span>
                                <span className="detail-value">{new Date(review.review_date).toLocaleDateString('vi-VN')}</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Điểm tổng:</span>
                                <span className="detail-value highlight">{review.overall_score}/100</span>
                            </div>
                            <div className="detail-row">
                                <span className="detail-label">Các tiêu chí:</span>
                                <div className="criteria-preview">
                                    <div>Chất lượng: {review.work_quality}/10</div>
                                    <div>Năng suất: {review.productivity}/10</div>
                                    <div>Làm việc nhóm: {review.teamwork}/10</div>
                                    <div>Giao tiếp: {review.communication}/10</div>
                                    <div>Đúng giờ: {review.punctuality}/10</div>
                                </div>
                            </div>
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
// REVIEW DETAIL MODAL
// ============================
interface ReviewDetailModalProps {
    isOpen: boolean;
    review: ReviewWithDetails | null;
    onClose: () => void;
}

const ReviewDetailModal = ({ isOpen, review, onClose }: ReviewDetailModalProps) => {
    if (!isOpen || !review) return null;

    const scoreConfig = getScoreConfig(review.overall_score || 0);

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container detail-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Chi tiết đánh giá</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="employee-header">
                        <div className="employee-avatar large">
                            {review.employeeAvatar ? (
                                <img src={review.employeeAvatar} alt={review.employeeName} />
                            ) : (
                                <div className="avatar-placeholder">
                                    {review.employeeName?.charAt(0) || '?'}
                                </div>
                            )}
                        </div>
                        <div className="employee-header-info">
                            <h4>{review.employeeName}</h4>
                            <p>{review.employeeCode}</p>
                            <p className="dept">{review.departmentName || '—'}</p>
                        </div>
                    </div>

                    <div className="review-meta">
                        <div className="meta-row">
                            <Calendar size={14} />
                            <span>Ngày đánh giá: {new Date(review.review_date).toLocaleDateString('vi-VN')}</span>
                        </div>
                        <div className="meta-row">
                            <User size={14} />
                            <span>Người đánh giá: {review.reviewerName || '—'}</span>
                        </div>
                    </div>

                    <div className="overall-score">
                        <div className="score-circle" style={{ background: scoreConfig.bg }}>
                            <span className="score-value" style={{ color: scoreConfig.color }}>{review.overall_score || 0}</span>
                            <span className="score-label">Điểm tổng</span>
                        </div>
                        <div className="score-rating" style={{ color: scoreConfig.color }}>
                            {scoreConfig.label}
                        </div>
                    </div>

                    <div className="criteria-list">
                        <h4>Tiêu chí đánh giá</h4>
                        <div className="criteria-item">
                            <span>Chất lượng công việc</span>
                            <div className="criteria-bar">
                                <div className="criteria-fill" style={{ width: `${(review.work_quality || 0) * 10}%`, background: getScoreConfig((review.work_quality || 0) * 10).color }} />
                            </div>
                            <span className="criteria-score">{review.work_quality}/10</span>
                        </div>
                        <div className="criteria-item">
                            <span>Năng suất</span>
                            <div className="criteria-bar">
                                <div className="criteria-fill" style={{ width: `${(review.productivity || 0) * 10}%`, background: getScoreConfig((review.productivity || 0) * 10).color }} />
                            </div>
                            <span className="criteria-score">{review.productivity}/10</span>
                        </div>
                        <div className="criteria-item">
                            <span>Làm việc nhóm</span>
                            <div className="criteria-bar">
                                <div className="criteria-fill" style={{ width: `${(review.teamwork || 0) * 10}%`, background: getScoreConfig((review.teamwork || 0) * 10).color }} />
                            </div>
                            <span className="criteria-score">{review.teamwork}/10</span>
                        </div>
                        <div className="criteria-item">
                            <span>Giao tiếp</span>
                            <div className="criteria-bar">
                                <div className="criteria-fill" style={{ width: `${(review.communication || 0) * 10}%`, background: getScoreConfig((review.communication || 0) * 10).color }} />
                            </div>
                            <span className="criteria-score">{review.communication}/10</span>
                        </div>
                        <div className="criteria-item">
                            <span>Đúng giờ</span>
                            <div className="criteria-bar">
                                <div className="criteria-fill" style={{ width: `${(review.punctuality || 0) * 10}%`, background: getScoreConfig((review.punctuality || 0) * 10).color }} />
                            </div>
                            <span className="criteria-score">{review.punctuality}/10</span>
                        </div>
                    </div>

                    {review.strengths && (
                        <div className="review-section">
                            <h4>Điểm mạnh</h4>
                            <div dangerouslySetInnerHTML={{ __html: review.strengths }} />
                        </div>
                    )}

                    {review.weaknesses && (
                        <div className="review-section">
                            <h4>Điểm cần cải thiện</h4>
                            <div dangerouslySetInnerHTML={{ __html: review.weaknesses }} />
                        </div>
                    )}

                    {review.goals && (
                        <div className="review-section">
                            <h4>Mục tiêu phát triển</h4>
                            <div dangerouslySetInnerHTML={{ __html: review.goals }} />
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
// PENDING REVIEW CARD
// ============================
interface PendingReviewCardProps {
    review: ReviewWithDetails;
    onView: () => void;
    onApprove: () => void;
    onReject: () => void;
}

const PendingReviewCard = ({ review, onView, onApprove, onReject }: PendingReviewCardProps) => {
    const scoreConfig = getScoreConfig(review.overall_score || 0);

    return (
        <div className="pending-card">
            <div className="card-header">
                <div className="employee-info">
                    <div className="employee-avatar">
                        {review.employeeAvatar ? (
                            <img src={review.employeeAvatar} alt={review.employeeName} />
                        ) : (
                            <div className="avatar-placeholder">
                                {review.employeeName?.charAt(0) || '?'}
                            </div>
                        )}
                    </div>
                    <div>
                        <div className="employee-name">{review.employeeName}</div>
                        <div className="employee-code">{review.employeeCode}</div>
                        <div className="employee-dept">{review.departmentName || '—'}</div>
                    </div>
                </div>
                <div className="review-date">
                    <Calendar size={12} />
                    {new Date(review.review_date).toLocaleDateString('vi-VN')}
                </div>
            </div>

            <div className="card-body">
                <div className="score-summary">
                    <div className="score-circle small" style={{ background: scoreConfig.bg }}>
                        <span className="score-value" style={{ color: scoreConfig.color }}>{review.overall_score || 0}</span>
                    </div>
                    <div className="score-details">
                        <span className="score-label">Điểm tổng hợp</span>
                        <span className="score-rating" style={{ color: scoreConfig.color }}>{scoreConfig.label}</span>
                    </div>
                </div>

                <div className="criteria-summary">
                    <div className="criteria-row">
                        <span>Chất lượng</span>
                        <div className="criteria-bar">
                            <div className="criteria-fill" style={{ width: `${(review.work_quality || 0) * 10}%`, background: scoreConfig.color }} />
                        </div>
                        <span>{review.work_quality}/10</span>
                    </div>
                    <div className="criteria-row">
                        <span>Năng suất</span>
                        <div className="criteria-bar">
                            <div className="criteria-fill" style={{ width: `${(review.productivity || 0) * 10}%`, background: scoreConfig.color }} />
                        </div>
                        <span>{review.productivity}/10</span>
                    </div>
                    <div className="criteria-row">
                        <span>Làm việc nhóm</span>
                        <div className="criteria-bar">
                            <div className="criteria-fill" style={{ width: `${(review.teamwork || 0) * 10}%`, background: scoreConfig.color }} />
                        </div>
                        <span>{review.teamwork}/10</span>
                    </div>
                </div>
            </div>

            <div className="card-actions">
                <button className="action-btn view" onClick={onView}>
                    <Eye size={14} />
                    Xem chi tiết
                </button>
                <button className="action-btn approve" onClick={onApprove}>
                    <CheckCircle size={14} />
                    Duyệt
                </button>
                <button className="action-btn reject" onClick={onReject}>
                    <XCircle size={14} />
                    Từ chối
                </button>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function PendingReviews() {
    const navigate = useNavigate();
    // const { user, employee } = useAuth();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [pendingReviews, setPendingReviews] = useState<ReviewWithDetails[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [departments, setDepartments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<ReviewFilters>({
        search: '',
        status: 'submitted',
        departmentId: 'all'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(6);

    // Modal states
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [selectedReview, setSelectedReview] = useState<ReviewWithDetails | null>(null);
    const [approveAction, setApproveAction] = useState<'approve' | 'reject'>('approve');
    const [processing, setProcessing] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [viewingReview, setViewingReview] = useState<ReviewWithDetails | null>(null);

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR && !isManager) {
            navigate('/performance');
        }
    }, [isAdmin, isHR, isManager, navigate]);

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            // Get all reviews with status 'submitted' (pending approval)
            const allReviews: any = await PerformanceReviewAPI.getAllReviews();
            const pending = allReviews.data.filter((r: any) => r.status === 'submitted');

            // Get employees data for names
            const employeesData: any = await EmployeeAPI.getAllEmployees();
            setEmployees(employeesData.data);

            // Create employee map
            const employeeMap = new Map<number, Employee>();
            employeesData.data.forEach((emp: any) => {
                employeeMap.set(emp.id, emp);
            });

            // Get departments (for filtering)
            const depts = await import('@/api/department.api').then(api => api.getAllDepartments());
            setDepartments(depts);

            // Enrich reviews with employee details
            const enrichedReviews = pending.map((review: any) => ({
                ...review,
                employeeName: review.employee_id ? employeeMap.get(review.employee_id)?.full_name : undefined,
                employeeCode: review.employee_id ? employeeMap.get(review.employee_id)?.employee_code : undefined,
                employeeAvatar: review.employee_id ? employeeMap.get(review.employee_id)?.avatar_url : undefined,
                departmentName: review.employee_id ? String(employeeMap.get(review.employee_id)?.department_id) : undefined,
                reviewerName: review.reviewer_id ? employeeMap.get(review.reviewer_id)?.full_name : undefined
            }));

            // Sort by review date (oldest first)
            enrichedReviews.sort((a: any, b: any) => new Date(a.review_date).getTime() - new Date(b.review_date).getTime());

            setPendingReviews(enrichedReviews);
        } catch (error) {
            console.error('Failed to fetch pending reviews:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter reviews
    const filteredReviews = pendingReviews.filter(review => {
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            if (!review.employeeName?.toLowerCase().includes(searchLower) &&
                !review.employeeCode?.toLowerCase().includes(searchLower)) {
                return false;
            }
        }
        if (filters.departmentId !== 'all' && review.departmentName !== filters.departmentId) {
            // This needs to be compared with department name or ID
            const dept = departments.find(d => d.id === parseInt(filters.departmentId));
            if (dept && review.departmentName !== dept.name) return false;
        }
        return true;
    });

    // Pagination
    const totalPages = Math.ceil(filteredReviews.length / pageSize);
    const paginatedReviews = filteredReviews.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    const handleApproveReject = async (notes?: string) => {
        if (!selectedReview) return;
        setProcessing(true);
        try {
            if (approveAction === 'approve') {
                await PerformanceReviewAPI.approveReview(String(selectedReview.id));
            } else {
                // await PerformanceReviewAPI.rejectReview(String(selectedReview.id));
            }
            await fetchData();
            setShowApproveModal(false);
            setSelectedReview(null);
        } catch (error) {
            console.error('Failed to process review:', error);
            alert('Có lỗi xảy ra, vui lòng thử lại');
        } finally {
            setProcessing(false);
        }
    };

    // Statistics
    const stats = {
        total: pendingReviews.length,
        avgScore: pendingReviews.length > 0
            ? Math.round(pendingReviews.reduce((sum, r) => sum + (r.overall_score || 0), 0) / pendingReviews.length)
            : 0,
        byDepartment: pendingReviews.reduce((acc, review) => {
            const dept = review.departmentName || 'Khác';
            acc[dept] = (acc[dept] || 0) + 1;
            return acc;
        }, {} as Record<string, number>)
    };

    if (loading) {
        return (
            <div className="pending-reviews-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách đánh giá chờ duyệt...</p>
            </div>
        );
    }

    return (
        <div className="pending-reviews-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Đánh giá chờ duyệt</h1>
                    <p>Xem xét và phê duyệt đánh giá hiệu suất từ nhân viên</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Stats Summary */}
            {pendingReviews.length > 0 && (
                <div className="stats-summary">
                    <div className="stat-card">
                        <div className="stat-icon orange">
                            <Clock size={18} />
                        </div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.total}</span>
                            <span className="stat-label">Chờ duyệt</span>
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-icon purple">
                            <Star size={18} />
                        </div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.avgScore}</span>
                            <span className="stat-label">Điểm TB</span>
                        </div>
                    </div>
                    {Object.entries(stats.byDepartment).slice(0, 3).map(([dept, count]) => (
                        <div key={dept} className="stat-card">
                            <div className="stat-icon blue">
                                <User size={18} />
                            </div>
                            <div className="stat-info">
                                <span className="stat-value">{count}</span>
                                <span className="stat-label">{dept}</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Alert if no pending reviews */}
            {pendingReviews.length === 0 && (
                <div className="info-alert">
                    <AlertCircle size={18} />
                    <span>Không có đánh giá nào đang chờ duyệt</span>
                </div>
            )}

            {/* Filter Bar */}
            {pendingReviews.length > 0 && (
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

                        {(filters.departmentId !== 'all' || filters.search) && (
                            <button
                                className="clear-filter"
                                onClick={() => setFilters({ search: '', status: 'submitted', departmentId: 'all' })}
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
                        </div>
                    )}

                    {/* Result Count */}
                    <div className="result-count">
                        Tìm thấy <strong>{filteredReviews.length}</strong> đánh giá chờ duyệt
                    </div>
                </>
            )}

            {/* Pending Reviews Cards */}
            <div className="cards-container">
                {paginatedReviews.map(review => (
                    <PendingReviewCard
                        key={review.id}
                        review={review}
                        onView={() => {
                            setViewingReview(review);
                            setShowDetailModal(true);
                        }}
                        onApprove={() => {
                            setSelectedReview(review);
                            setApproveAction('approve');
                            setShowApproveModal(true);
                        }}
                        onReject={() => {
                            setSelectedReview(review);
                            setApproveAction('reject');
                            setShowApproveModal(true);
                        }}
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
                review={selectedReview}
                action={approveAction}
                onClose={() => {
                    setShowApproveModal(false);
                    setSelectedReview(null);
                }}
                onConfirm={handleApproveReject}
                loading={processing}
            />

            <ReviewDetailModal
                isOpen={showDetailModal}
                review={viewingReview}
                onClose={() => {
                    setShowDetailModal(false);
                    setViewingReview(null);
                }}
            />

            <style>{`
                .pending-reviews-page {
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
                    cursor: pointer;
                }

                /* Stats Summary */
                .stats-summary {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                }

                .stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 12px 20px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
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

                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }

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
                    grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
                    gap: 20px;
                    margin-bottom: 24px;
                }

                .pending-card {
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: all 0.3s;
                }

                .pending-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(0,0,0,0.1);
                }

                .card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    padding: 16px 20px;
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
                    font-size: 10px;
                    color: #3b82f6;
                    margin-top: 2px;
                }

                .review-date {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 11px;
                    color: #94a3b8;
                }

                .card-body {
                    padding: 16px 20px;
                }

                .score-summary {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-bottom: 16px;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .score-circle {
                    width: 60px;
                    height: 60px;
                    border-radius: 30px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                }

                .score-circle.small {
                    width: 50px;
                    height: 50px;
                    border-radius: 25px;
                }

                .score-circle .score-value {
                    font-size: 18px;
                    font-weight: 700;
                }

                .score-details {
                    flex: 1;
                }

                .score-label {
                    font-size: 11px;
                    color: #64748b;
                    display: block;
                }

                .score-rating {
                    font-size: 13px;
                    font-weight: 600;
                }

                .criteria-summary {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                .criteria-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    font-size: 11px;
                    color: #64748b;
                }

                .criteria-row span:first-child {
                    width: 90px;
                }

                .criteria-bar {
                    flex: 1;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .criteria-fill {
                    height: 100%;
                    border-radius: 4px;
                }

                .criteria-row span:last-child {
                    width: 30px;
                    text-align: right;
                    font-weight: 500;
                    color: #1e293b;
                }

                .card-actions {
                    display: flex;
                    gap: 10px;
                    padding: 12px 20px;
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
                .pending-reviews-loading {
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

                .review-info-preview {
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

                .review-meta {
                    display: flex;
                    gap: 20px;
                    margin-bottom: 20px;
                }

                .meta-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .review-details {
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
                    width: 100px;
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

                .criteria-preview {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 8px;
                    font-size: 12px;
                    color: #475569;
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

                .criteria-list {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                    margin: 20px 0;
                }

                .criteria-list h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 12px 0;
                }

                .criteria-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 10px;
                }

                .criteria-item span:first-child {
                    width: 110px;
                    font-size: 12px;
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

                .criteria-score {
                    width: 35px;
                    font-size: 12px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .review-section {
                    margin: 16px 0;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .review-section:last-child {
                    border-bottom: none;
                }

                .review-section h4 {
                    font-size: 12px;
                    font-weight: 600;
                    color: #64748b;
                    margin: 0 0 8px 0;
                }

                .review-section div {
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.5;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .pending-reviews-page {
                        padding: 16px;
                    }

                    .cards-container {
                        grid-template-columns: 1fr;
                    }

                    .stats-summary {
                        flex-direction: column;
                    }

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-group {
                        width: 100%;
                    }

                    .approve-modal, .detail-modal {
                        width: 95%;
                    }

                    .criteria-preview {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
}