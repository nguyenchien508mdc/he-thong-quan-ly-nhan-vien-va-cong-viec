// frontend/src/pages/performance/Index.tsx
import { useState, useEffect, useCallback, useMemo, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole, useAuth } from '@/hooks/useAuth';
import {
    Star,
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
    User,
    Calendar,
    Award,
    TrendingUp,
    FileText,
    Download,
    MoreVertical
} from 'lucide-react';

// APIs
import * as PerformanceReviewAPI from '@/api/performanceReview.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { PerformanceReview, Employee } from '@/types';

// ============================
// TYPES
// ============================
type ReviewStatus = 'draft' | 'submitted' | 'approved' | 'completed';

interface ReviewFilters {
    search: string;
    status: ReviewStatus | 'all';
    employeeId: string;
    year: string;
}

interface ReviewWithDetails extends PerformanceReview {
    employeeName?: string;
    employeeCode?: string;
    reviewerName?: string;
    departmentName?: string;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<ReviewStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    draft: {
        label: 'Bản nháp',
        color: '#64748b',
        bg: '#f1f5f9',
        icon: <FileText size={12} />
    },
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

const YEARS = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    reviewInfo: string;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, reviewInfo, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container delete-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Xác nhận xóa</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="delete-warning">
                        <AlertCircle size={48} />
                        <p>Bạn có chắc chắn muốn xóa đánh giá <strong>{reviewInfo}</strong>?</p>
                        <p className="warning-text">Hành động này không thể hoàn tác!</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn delete" onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xóa...' : 'Xóa đánh giá'}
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

    const statusConfig = STATUS_CONFIG[review.status as ReviewStatus] || STATUS_CONFIG.draft;
    const scoreConfig = getScoreConfig(review.overall_score || 0);
    const avgScore = ((review.work_quality || 0) + (review.productivity || 0) +
        (review.teamwork || 0) + (review.communication || 0) +
        (review.punctuality || 0)) / 5;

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
                    <div className="detail-header">
                        <div className="employee-info">
                            <div className="employee-name">{review.employeeName}</div>
                            <div className="employee-code">{review.employeeCode}</div>
                        </div>
                        <div className="detail-status" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                            {statusConfig.icon}
                            {statusConfig.label}
                        </div>
                    </div>

                    <div className="review-date">
                        <Calendar size={14} />
                        Ngày đánh giá: {new Date(review.review_date).toLocaleDateString('vi-VN')}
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
                            <p>{review.strengths}</p>
                        </div>
                    )}

                    {review.weaknesses && (
                        <div className="review-section">
                            <h4>Điểm cần cải thiện</h4>
                            <p>{review.weaknesses}</p>
                        </div>
                    )}

                    {review.goals && (
                        <div className="review-section">
                            <h4>Mục tiêu phát triển</h4>
                            <p>{review.goals}</p>
                        </div>
                    )}

                    <div className="review-footer">
                        <span>Người đánh giá: {review.reviewerName || '—'}</span>
                        {review.review_period_end && (
                            <span>Kỳ đánh giá: {new Date(review.review_period_start || '').toLocaleDateString('vi-VN')} → {new Date(String(review.review_period_end)).toLocaleDateString('vi-VN')}</span>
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
export default function PerformanceIndex() {
    const navigate = useNavigate();
    const { user, employee } = useAuth();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<ReviewFilters>({
        search: '',
        status: 'all',
        employeeId: 'all',
        year: String(new Date().getFullYear())
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);

    // Modal states
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteReview, setDeleteReview] = useState<ReviewWithDetails | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedReview, setSelectedReview] = useState<ReviewWithDetails | null>(null);

    // Check if user can manage reviews
    const canManageReviews = isAdmin || isHR || isManager;

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            let reviewsData: any = [];

            // Fetch reviews based on role
            if (canManageReviews) {
                reviewsData = await PerformanceReviewAPI.getAllReviews();
            } else if (employee?.id) {
                reviewsData = await PerformanceReviewAPI.getMyReviews();
            } else {
                reviewsData = [];
            }
            reviewsData = reviewsData.data;

            const employeesData: any = await EmployeeAPI.getAllEmployees();
            setEmployees(employeesData.data);

            // Create maps for names
            const employeeMap = new Map<number, Employee>();
            employeesData.data.forEach((emp: any) => {
                employeeMap.set(emp.id, emp);
            });

            // Enrich reviews with names
            const enrichedReviews = reviewsData.map((review: any) => ({
                ...review,
                employeeName: review.employee_id ? employeeMap.get(review.employee_id)?.full_name : undefined,
                employeeCode: review.employee_id ? employeeMap.get(review.employee_id)?.employee_code : undefined,
                reviewerName: review.reviewer_id ? employeeMap.get(review.reviewer_id)?.full_name : undefined,
                departmentName: review.employee_id ? String(employeeMap.get(review.employee_id)?.department_id) : undefined
            }));

            // Sort by review date desc
            enrichedReviews.sort((a: any, b: any) => new Date(b.review_date).getTime() - new Date(a.review_date).getTime());

            setReviews(enrichedReviews);
        } catch (error) {
            console.error('Failed to fetch reviews:', error);
        } finally {
            setLoading(false);
        }
    }, [canManageReviews, employee?.id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter reviews
    const filteredReviews = useMemo(() => {
        let result = [...reviews];

        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            result = result.filter(r =>
                r.employeeName?.toLowerCase().includes(searchLower) ||
                r.employeeCode?.toLowerCase().includes(searchLower)
            );
        }

        // Status filter
        if (filters.status !== 'all') {
            result = result.filter(r => r.status === filters.status);
        }

        // Employee filter
        if (filters.employeeId !== 'all') {
            result = result.filter(r => r.employee_id === parseInt(filters.employeeId));
        }

        // Year filter
        if (filters.year) {
            result = result.filter(r => new Date(r.review_date).getFullYear() === parseInt(filters.year));
        }

        return result;
    }, [reviews, filters]);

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

    const handleDelete = async () => {
        if (!deleteReview) return;
        setDeleting(true);
        try {
            await PerformanceReviewAPI.deleteReview(String(deleteReview.id));
            await fetchData();
            setShowDeleteModal(false);
            setDeleteReview(null);
        } catch (error) {
            console.error('Failed to delete review:', error);
            alert('Không thể xóa đánh giá này');
        } finally {
            setDeleting(false);
        }
    };

    const getStatusBadge = (status: string) => {
        const config = STATUS_CONFIG[status as ReviewStatus] || STATUS_CONFIG.draft;
        return (
            <span className="status-badge" style={{ background: config.bg, color: config.color }}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    const getScoreBadge = (score: number) => {
        const config = getScoreConfig(score);
        return (
            <span className="score-badge" style={{ background: config.bg, color: config.color }}>
                <Star size={10} />
                {score}
            </span>
        );
    };

    // Statistics
    const stats = {
        total: reviews.length,
        draft: reviews.filter(r => r.status === 'draft').length,
        submitted: reviews.filter(r => r.status === 'submitted').length,
        approved: reviews.filter(r => r.status === 'approved').length,
        completed: reviews.filter(r => r.status === 'completed').length,
        avgScore: reviews.length > 0
            ? Math.round(reviews.reduce((sum, r) => sum + (r.overall_score || 0), 0) / reviews.length)
            : 0,
        topScore: reviews.length > 0
            ? Math.max(...reviews.map(r => r.overall_score || 0))
            : 0
    };

    if (loading) {
        return (
            <div className="performance-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách đánh giá...</p>
            </div>
        );
    }

    return (
        <div className="performance-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Đánh giá hiệu suất</h1>
                    <p>Quản lý đánh giá hiệu suất làm việc của nhân viên</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    {(isAdmin || isHR || isManager) && (
                        <button className="add-btn" onClick={() => navigate('/performance/create')}>
                            <Plus size={18} />
                            Tạo đánh giá
                        </button>
                    )}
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
                        <span className="stat-label">Tổng đánh giá</span>
                    </div>
                </div>
                <div className="stat-card draft">
                    <div className="stat-icon gray">
                        <FileText size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.draft}</span>
                        <span className="stat-label">Bản nháp</span>
                    </div>
                </div>
                <div className="stat-card submitted">
                    <div className="stat-icon orange">
                        <Clock size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.submitted}</span>
                        <span className="stat-label">Chờ duyệt</span>
                    </div>
                </div>
                <div className="stat-card approved">
                    <div className="stat-icon blue">
                        <CheckCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.approved}</span>
                        <span className="stat-label">Đã duyệt</span>
                    </div>
                </div>
                <div className="stat-card completed">
                    <div className="stat-icon green">
                        <Award size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.completed}</span>
                        <span className="stat-label">Hoàn thành</span>
                    </div>
                </div>
                <div className="stat-card score">
                    <div className="stat-icon teal">
                        <Star size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.avgScore}</span>
                        <span className="stat-label">Điểm TB</span>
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
                </button>

                {(filters.status !== 'all' || filters.employeeId !== 'all' || filters.year !== String(new Date().getFullYear()) || filters.search) && (
                    <button
                        className="clear-filter"
                        onClick={() => setFilters({ search: '', status: 'all', employeeId: 'all', year: String(new Date().getFullYear()) })}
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
                            onChange={(e) => setFilters({ ...filters, status: e.target.value as ReviewStatus | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="draft">Bản nháp</option>
                            <option value="submitted">Chờ duyệt</option>
                            <option value="approved">Đã duyệt</option>
                            <option value="completed">Hoàn thành</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Nhân viên</label>
                        <select
                            value={filters.employeeId}
                            onChange={(e) => setFilters({ ...filters, employeeId: e.target.value })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả nhân viên</option>
                            {employees.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                    {emp.full_name} - {emp.employee_code}
                                </option>
                            ))}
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
                Tìm thấy <strong>{filteredReviews.length}</strong> đánh giá
            </div>

            {/* Reviews Table */}
            <div className="table-wrapper">
                <table className="reviews-table">
                    <thead>
                        <tr>
                            <th>Nhân viên</th>
                            <th>Người đánh giá</th>
                            <th>Ngày đánh giá</th>
                            <th>Điểm số</th>
                            <th>Trạng thái</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedReviews.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="empty-row">
                                    <div className="empty-state">
                                        <Star size={48} />
                                        <p>Không tìm thấy đánh giá nào</p>
                                        {(isAdmin || isHR || isManager) && (
                                            <button className="empty-btn" onClick={() => navigate('/performance/create')}>
                                                Tạo đánh giá mới
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedReviews.map(review => (
                                <tr key={review.id} className="table-row">
                                    <td className="employee-cell">
                                        <div className="employee-info">
                                            <span className="employee-name">{review.employeeName}</span>
                                            <span className="employee-code">{review.employeeCode}</span>
                                        </div>
                                    </td>
                                    <td>{review.reviewerName || '—'}</td>
                                    <td className="date-cell">{new Date(review.review_date).toLocaleDateString('vi-VN')}</td>
                                    <td>{getScoreBadge(review.overall_score || 0)}</td>
                                    <td>{getStatusBadge(review.status || 'draft')}</td>
                                    <td className="actions-cell">
                                        <button
                                            className="action-btn view"
                                            onClick={() => {
                                                setSelectedReview(review);
                                                setShowDetailModal(true);
                                            }}
                                            title="Xem chi tiết"
                                        >
                                            <Eye size={16} />
                                        </button>

                                        {(isAdmin || isHR || isManager) && review.status === 'draft' && (
                                            <>
                                                <button
                                                    className="action-btn edit"
                                                    onClick={() => navigate(`/performance/${review.id}/edit`)}
                                                    title="Chỉnh sửa"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    className="action-btn delete"
                                                    onClick={() => {
                                                        setDeleteReview(review);
                                                        setShowDeleteModal(true);
                                                    }}
                                                    title="Xóa"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </>
                                        )}

                                        {(isAdmin || isHR) && review.status === 'submitted' && (
                                            <button
                                                className="action-btn approve"
                                                onClick={async () => {
                                                    if (confirm('Duyệt đánh giá này?')) {
                                                        await PerformanceReviewAPI.approveReview(String(review.id));
                                                        fetchData();
                                                    }
                                                }}
                                                title="Duyệt"
                                            >
                                                <CheckCircle size={16} />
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
                reviewInfo={`${deleteReview?.employeeName} - ${new Date(deleteReview?.review_date || '').toLocaleDateString('vi-VN')}`}
                onClose={() => {
                    setShowDeleteModal(false);
                    setDeleteReview(null);
                }}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <ReviewDetailModal
                isOpen={showDetailModal}
                review={selectedReview}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedReview(null);
                }}
            />

            <style>{`
                .performance-page {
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
                    grid-template-columns: repeat(6, 1fr);
                    gap: 12px;
                    margin-bottom: 24px;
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

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.gray { background: #f1f5f9; color: #64748b; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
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

                .reviews-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 700px;
                }

                .reviews-table th {
                    text-align: left;
                    padding: 14px 12px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .reviews-table td {
                    padding: 12px;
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

                .date-cell {
                    font-size: 12px;
                }

                .status-badge, .score-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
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
                .action-btn.edit { color: #f59e0b; }
                .action-btn.edit:hover { background: #fffbeb; }
                .action-btn.delete { color: #ef4444; }
                .action-btn.delete:hover { background: #fef2f2; }
                .action-btn.approve { color: #10b981; }
                .action-btn.approve:hover { background: #ecfdf5; }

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

                .empty-row td {
                    padding: 0;
                }

                /* Loading */
                .performance-loading {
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

                .delete-modal {
                    width: 450px;
                }

                .detail-modal {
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
                    margin-bottom: 16px;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .employee-name {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .employee-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .detail-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 12px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .review-date {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                    margin-bottom: 20px;
                }

                .overall-score {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    margin-bottom: 24px;
                }

                .score-circle {
                    width: 100px;
                    height: 100px;
                    border-radius: 50%;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    margin-bottom: 8px;
                }

                .score-value {
                    font-size: 32px;
                    font-weight: 700;
                }

                .score-label {
                    font-size: 11px;
                    color: #64748b;
                }

                .score-rating {
                    font-size: 14px;
                    font-weight: 600;
                }

                .criteria-list {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 20px;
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
                    margin-bottom: 16px;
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
                    margin: 0 0 6px 0;
                }

                .review-section p {
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.5;
                    margin: 0;
                }

                .review-footer {
                    margin-top: 16px;
                    padding-top: 12px;
                    border-top: 1px solid #f1f5f9;
                    display: flex;
                    justify-content: space-between;
                    font-size: 11px;
                    color: #94a3b8;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-summary {
                        grid-template-columns: repeat(3, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .performance-page {
                        padding: 16px;
                    }

                    .stats-summary {
                        grid-template-columns: repeat(2, 1fr);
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

                    .detail-modal {
                        width: 95%;
                    }
                }
            `}</style>
        </div>
    );
}