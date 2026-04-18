// frontend/src/pages/performance/MyReviews.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
    Star,
    Eye,
    Search,
    X,
    ChevronLeft,
    ChevronRight,
    Filter,
    RefreshCw,
    Calendar,
    User,
    Award,
    TrendingUp,
    FileText,
    Download,
    Clock,
    CheckCircle,
    AlertCircle
} from 'lucide-react';

// APIs
import * as PerformanceReviewAPI from '@/api/performanceReview.api';

// Types
import type { PerformanceReview } from '@/types';

// ============================
// TYPES
// ============================
type ReviewStatus = 'draft' | 'submitted' | 'approved' | 'completed';

interface ReviewFilters {
    search: string;
    status: ReviewStatus | 'all';
    year: string;
}

interface ReviewWithDetails extends PerformanceReview {
    reviewerName?: string;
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
                        <div className="reviewer-info">
                            <User size={14} />
                            <span>Người đánh giá: {review.reviewerName || '—'}</span>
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

                    {review.review_period_start && review.review_period_end && (
                        <div className="review-period">
                            <Calendar size={14} />
                            Kỳ đánh giá: {new Date(review.review_period_start).toLocaleDateString('vi-VN')} → {new Date(review.review_period_end).toLocaleDateString('vi-VN')}
                        </div>
                    )}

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

                    {review.recommendations && (
                        <div className="review-section">
                            <h4>Khuyến nghị</h4>
                            <div dangerouslySetInnerHTML={{ __html: review.recommendations }} />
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
// REVIEW CARD COMPONENT
// ============================
interface ReviewCardProps {
    review: ReviewWithDetails;
    onView: () => void;
}

const ReviewCard = ({ review, onView }: ReviewCardProps) => {
    const statusConfig = STATUS_CONFIG[review.status as ReviewStatus] || STATUS_CONFIG.draft;
    const scoreConfig = getScoreConfig(review.overall_score || 0);

    return (
        <div className="review-card" onClick={onView}>
            <div className="review-card-header">
                <div className="review-date">
                    <Calendar size={14} />
                    {new Date(review.review_date).toLocaleDateString('vi-VN')}
                </div>
                <div className="review-status" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                    {statusConfig.icon}
                    {statusConfig.label}
                </div>
            </div>

            <div className="review-card-body">
                <div className="reviewer">
                    <User size={14} />
                    <span>{review.reviewerName || '—'}</span>
                </div>
                <div className="score-section">
                    <div className="score-circle small" style={{ background: scoreConfig.bg }}>
                        <span className="score-value" style={{ color: scoreConfig.color }}>{review.overall_score || 0}</span>
                    </div>
                    <div className="score-info">
                        <span className="score-label">Điểm tổng hợp</span>
                        <span className="score-rating" style={{ color: scoreConfig.color }}>{scoreConfig.label}</span>
                    </div>
                </div>
            </div>

            <div className="review-card-footer">
                <button className="view-btn" onClick={(e) => { e.stopPropagation(); onView(); }}>
                    <Eye size={14} />
                    Xem chi tiết
                </button>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function MyReviews() {
    const navigate = useNavigate();
    const { employee } = useAuth();

    const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<ReviewFilters>({
        search: '',
        status: 'all',
        year: String(new Date().getFullYear())
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(6);

    // Modal states
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedReview, setSelectedReview] = useState<ReviewWithDetails | null>(null);

    // Fetch data
    const fetchData = useCallback(async () => {
        if (!employee?.id) return;
        setLoading(true);
        try {
            const data: any = await PerformanceReviewAPI.getMyReviews();

            // Get reviewer names (simplified - in real app, you'd fetch from employee API)
            const enrichedReviews = data.data.map((review: any) => ({
                ...review,
                reviewerName: `Reviewer ${review.reviewer_id}` // Replace with actual name from API
            }));

            // Sort by review date desc
            enrichedReviews.sort((a: any, b: any) => new Date(b.review_date).getTime() - new Date(a.review_date).getTime());

            setReviews(enrichedReviews);
        } catch (error) {
            console.error('Failed to fetch reviews:', error);
        } finally {
            setLoading(false);
        }
    }, [employee?.id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter reviews
    const filteredReviews = reviews.filter(review => {
        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            if (!review.reviewerName?.toLowerCase().includes(searchLower)) {
                return false;
            }
        }

        // Status filter
        if (filters.status !== 'all' && review.status !== filters.status) {
            return false;
        }

        // Year filter
        if (filters.year && new Date(review.review_date).getFullYear() !== parseInt(filters.year)) {
            return false;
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

    // Statistics
    const stats = {
        total: reviews.length,
        completed: reviews.filter(r => r.status === 'completed').length,
        approved: reviews.filter(r => r.status === 'approved').length,
        submitted: reviews.filter(r => r.status === 'submitted').length,
        avgScore: reviews.length > 0
            ? Math.round(reviews.reduce((sum, r) => sum + (r.overall_score || 0), 0) / reviews.length)
            : 0,
        bestScore: reviews.length > 0
            ? Math.max(...reviews.map(r => r.overall_score || 0))
            : 0
    };

    if (loading) {
        return (
            <div className="my-reviews-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải lịch sử đánh giá...</p>
            </div>
        );
    }

    return (
        <div className="my-reviews-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Đánh giá của tôi</h1>
                    <p>Lịch sử đánh giá hiệu suất làm việc của bạn</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Stats Summary */}
            {reviews.length > 0 && (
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
                    <div className="stat-card completed">
                        <div className="stat-icon green">
                            <Award size={18} />
                        </div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.completed}</span>
                            <span className="stat-label">Hoàn thành</span>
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
                    <div className="stat-card submitted">
                        <div className="stat-icon orange">
                            <Clock size={18} />
                        </div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.submitted}</span>
                            <span className="stat-label">Chờ duyệt</span>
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
                    <div className="stat-card best">
                        <div className="stat-icon yellow">
                            <TrendingUp size={18} />
                        </div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.bestScore}</span>
                            <span className="stat-label">Cao nhất</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Filter Bar */}
            {reviews.length > 0 && (
                <>
                    <div className="filter-bar">
                        <div className="search-wrapper">
                            <Search size={16} className="search-icon" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm theo người đánh giá..."
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                className="search-input"
                            />
                        </div>

                        <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
                            <Filter size={16} />
                            Bộ lọc
                        </button>

                        {(filters.status !== 'all' || filters.year !== String(new Date().getFullYear()) || filters.search) && (
                            <button
                                className="clear-filter"
                                onClick={() => setFilters({ search: '', status: 'all', year: String(new Date().getFullYear()) })}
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
                                    <option value="submitted">Chờ duyệt</option>
                                    <option value="approved">Đã duyệt</option>
                                    <option value="completed">Hoàn thành</option>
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
                </>
            )}

            {/* Reviews Grid */}
            {reviews.length === 0 ? (
                <div className="empty-state">
                    <Star size={64} />
                    <h3>Chưa có đánh giá nào</h3>
                    <p>Bạn chưa có đánh giá hiệu suất nào.</p>
                    <p className="empty-hint">Đánh giá sẽ được thực hiện định kỳ bởi quản lý.</p>
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="empty-state">
                    <Search size={48} />
                    <h3>Không tìm thấy đánh giá</h3>
                    <p>Không có đánh giá nào phù hợp với bộ lọc.</p>
                    <button className="clear-search-btn" onClick={() => setFilters({ search: '', status: 'all', year: String(new Date().getFullYear()) })}>
                        Xóa bộ lọc
                    </button>
                </div>
            ) : (
                <>
                    <div className="reviews-grid">
                        {paginatedReviews.map(review => (
                            <ReviewCard
                                key={review.id}
                                review={review}
                                onView={() => {
                                    setSelectedReview(review);
                                    setShowDetailModal(true);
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
                </>
            )}

            {/* Info Note */}
            <div className="info-note">
                <AlertCircle size={16} />
                <div className="info-content">
                    <strong>Lưu ý:</strong>
                    <ul>
                        <li>Đánh giá hiệu suất được thực hiện định kỳ hàng quý/năm</li>
                        <li>Kết quả đánh giá được sử dụng để xét thưởng và thăng tiến</li>
                        <li>Bạn có thể trao đổi với người đánh giá nếu có thắc mắc</li>
                    </ul>
                </div>
            </div>

            {/* Detail Modal */}
            <ReviewDetailModal
                isOpen={showDetailModal}
                review={selectedReview}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedReview(null);
                }}
            />

            <style>{`
                .my-reviews-page {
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
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.teal { background: #f0fdfa; color: #14b8a6; }
                .stat-icon.yellow { background: #fef3c7; color: #d97706; }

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
                    margin-bottom: 20px;
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                }

                /* Reviews Grid */
                .reviews-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
                    gap: 20px;
                    margin-bottom: 24px;
                }

                .review-card {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: all 0.3s ease;
                    cursor: pointer;
                }

                .review-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(0,0,0,0.1);
                }

                .review-card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .review-date {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 12px;
                    color: #64748b;
                }

                .review-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 10px;
                    font-weight: 500;
                }

                .review-card-body {
                    margin-bottom: 16px;
                }

                .reviewer {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 13px;
                    color: #64748b;
                    margin-bottom: 16px;
                }

                .score-section {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                }

                .score-circle {
                    width: 70px;
                    height: 70px;
                    border-radius: 35px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                }

                .score-circle.small {
                    width: 60px;
                    height: 60px;
                    border-radius: 30px;
                }

                .score-circle .score-value {
                    font-size: 22px;
                    font-weight: 700;
                }

                .score-circle .score-label {
                    font-size: 9px;
                }

                .score-info {
                    flex: 1;
                }

                .score-label {
                    font-size: 11px;
                    color: #64748b;
                    display: block;
                }

                .score-rating {
                    font-size: 14px;
                    font-weight: 600;
                }

                .review-card-footer {
                    display: flex;
                    justify-content: flex-end;
                }

                .view-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 12px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .view-btn:hover {
                    background: #f1f5f9;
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

                .empty-hint {
                    font-size: 12px;
                    margin-top: 8px;
                }

                .clear-search-btn {
                    margin-top: 16px;
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    cursor: pointer;
                }

                /* Info Note */
                .info-note {
                    display: flex;
                    gap: 12px;
                    padding: 16px 20px;
                    background: #f0fdf4;
                    border-radius: 12px;
                    margin-top: 24px;
                    border: 1px solid #dcfce7;
                }

                .info-content {
                    flex: 1;
                }

                .info-content strong {
                    font-size: 12px;
                    color: #166534;
                    display: block;
                    margin-bottom: 8px;
                }

                .info-content ul {
                    margin: 0;
                    padding-left: 20px;
                }

                .info-content li {
                    font-size: 11px;
                    color: #166534;
                    margin-bottom: 4px;
                }

                /* Loading */
                .my-reviews-loading {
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

                .detail-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .reviewer-info {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 13px;
                    color: #64748b;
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

                .review-date, .review-period {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                    margin-bottom: 12px;
                }

                .overall-score {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    margin: 20px 0;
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
                @media (max-width: 1024px) {
                    .stats-summary {
                        grid-template-columns: repeat(3, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .my-reviews-page {
                        padding: 16px;
                    }

                    .stats-summary {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .reviews-grid {
                        grid-template-columns: 1fr;
                    }

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-group {
                        width: 100%;
                    }

                    .detail-modal {
                        width: 95%;
                    }
                }
            `}</style>
        </div>
    );
}