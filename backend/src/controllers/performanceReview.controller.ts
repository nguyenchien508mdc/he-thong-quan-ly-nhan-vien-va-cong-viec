// backend/src/controllers/performanceReview.controller.ts
import { Request, Response, NextFunction } from 'express';
import { BaseController } from './base.controller';
import { PerformanceReviewService } from '../services/performanceReview.service';
import { PerformanceReview } from '../types';

export class PerformanceReviewController extends BaseController<PerformanceReview> {
    private performanceReviewService: PerformanceReviewService;

    constructor(performanceReviewService: PerformanceReviewService) {
        super(performanceReviewService);
        this.performanceReviewService = performanceReviewService;
    }

    // ==================== REVIEW MANAGEMENT ====================

    /**
     * Tạo đánh giá hiệu suất mới
     * POST /api/performance-reviews
     */
    async createReview(req: Request, res: Response, next: NextFunction) {
        try {
            const review = await this.performanceReviewService.createReview({
                ...req.body,
                createdBy: req.user?.id
            });
            res.status(201).json({
                success: true,
                data: review,
                message: 'Performance review created successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Cập nhật đánh giá hiệu suất
     * PUT /api/performance-reviews/:id
     */
    async updateReview(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const review = await this.performanceReviewService.updateReview(
                id,
                req.body,
                req.user?.id
            );

            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Performance review not found'
                });
            }

            res.json({
                success: true,
                data: review,
                message: 'Performance review updated successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Xóa đánh giá hiệu suất
     * DELETE /api/performance-reviews/:id
     */
    async deleteReview(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const deleted = await this.performanceReviewService.deleteReview(id, req.user?.id);

            if (!deleted) {
                return res.status(404).json({
                    success: false,
                    message: 'Performance review not found or cannot be deleted'
                });
            }

            res.json({
                success: true,
                message: 'Performance review deleted successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy chi tiết đánh giá
     * GET /api/performance-reviews/:id
     */
    async getReviewById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const review = await this.performanceReviewService.findById(id);

            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Performance review not found'
                });
            }

            res.json({
                success: true,
                data: review
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả đánh giá
     * GET /api/performance-reviews
     */
    async getAllReviews(req: Request, res: Response, next: NextFunction) {
        try {
            const reviews = await this.performanceReviewService.findAll();
            res.json({
                success: true,
                data: reviews,
                count: reviews.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== WORKFLOW METHODS ====================

    /**
     * Gửi đánh giá để duyệt
     * POST /api/performance-reviews/:id/submit
     */
    async submitReview(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const review = await this.performanceReviewService.submitReview(id, req.user?.id);

            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Performance review not found'
                });
            }

            res.json({
                success: true,
                data: review,
                message: 'Performance review submitted for approval'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Duyệt đánh giá
     * POST /api/performance-reviews/:id/approve
     */
    async approveReview(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const review = await this.performanceReviewService.approveReview(id, req.user?.id);

            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Performance review not found'
                });
            }

            res.json({
                success: true,
                data: review,
                message: 'Performance review approved successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Hoàn thành đánh giá
     * POST /api/performance-reviews/:id/complete
     */
    async completeReview(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const { employeeAcknowledged } = req.body;

            const review = await this.performanceReviewService.completeReview(
                id,
                employeeAcknowledged,
                req.user?.id
            );

            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Performance review not found'
                });
            }

            res.json({
                success: true,
                data: review,
                message: 'Performance review completed successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy đánh giá theo nhân viên
     * GET /api/performance-reviews/employee/:employeeId
     */
    async getReviewsByEmployee(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const year = req.query.year ? Number(req.query.year) : undefined;

            const reviews = await this.performanceReviewService.getReviewsByEmployee(employeeId, year);

            res.json({
                success: true,
                data: reviews,
                count: reviews.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy đánh giá của chính mình
     * GET /api/performance-reviews/my-reviews
     */
    async getMyReviews(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const year = req.query.year ? Number(req.query.year) : undefined;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const reviews = await this.performanceReviewService.getReviewsByEmployee(employeeId, year);

            res.json({
                success: true,
                data: reviews,
                count: reviews.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy đánh giá theo người đánh giá
     * GET /api/performance-reviews/reviewer/:reviewerId
     */
    async getReviewsByReviewer(req: Request, res: Response, next: NextFunction) {
        try {
            const reviewerId = Number(req.params.reviewerId);
            const reviews = await this.performanceReviewService.getReviewsByReviewer(reviewerId);

            res.json({
                success: true,
                data: reviews,
                count: reviews.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy đánh giá theo trạng thái
     * GET /api/performance-reviews/status/:status
     */

    async getReviewsByStatus(req: Request<{ status: string }>, res: Response, next: NextFunction) {
        try {
            const { status } = req.params;
            const reviews = await this.performanceReviewService.getReviewsByStatus(status);

            res.json({
                success: true,
                data: reviews,
                count: reviews.length
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy đánh giá gần đây nhất của nhân viên
     * GET /api/performance-reviews/employee/:employeeId/latest
     */
    async getLatestReview(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const review = await this.performanceReviewService.getLatestReview(employeeId);

            res.json({
                success: true,
                data: review
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy đánh giá gần đây nhất của tôi
     * GET /api/performance-reviews/my-latest
     */
    async getMyLatestReview(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const review = await this.performanceReviewService.getLatestReview(employeeId);

            res.json({
                success: true,
                data: review
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy đánh giá chi tiết kèm thông tin nhân viên
     * GET /api/performance-reviews/:id/details
     */
    async getReviewWithDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const id = Number(req.params.id);
            const review = await this.performanceReviewService.getReviewWithDetails(id);

            if (!review) {
                return res.status(404).json({
                    success: false,
                    message: 'Performance review not found'
                });
            }

            res.json({
                success: true,
                data: review
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy tất cả đánh giá kèm thông tin chi tiết
     * GET /api/performance-reviews/with-details
     */
    async getAllReviewsWithDetails(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                departmentId: req.query.departmentId ? Number(req.query.departmentId) : undefined,
                status: req.query.status as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const reviews = await this.performanceReviewService.getAllReviewsWithDetails(filters);

            res.json({
                success: true,
                data: reviews,
                count: reviews.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Tìm kiếm đánh giá nâng cao
     * GET /api/performance-reviews/search
     */
    async searchReviews(req: Request, res: Response, next: NextFunction) {
        try {
            const filters = {
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                reviewerId: req.query.reviewerId ? Number(req.query.reviewerId) : undefined,
                status: req.query.status as string,
                minScore: req.query.minScore ? Number(req.query.minScore) : undefined,
                maxScore: req.query.maxScore ? Number(req.query.maxScore) : undefined,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string,
                keyword: req.query.keyword as string
            };

            const reviews = await this.performanceReviewService.searchReviews(filters);

            res.json({
                success: true,
                data: reviews,
                count: reviews.length,
                filters
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê đánh giá
     * GET /api/performance-reviews/stats
     */
    async getReviewStats(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : undefined;
            const stats = await this.performanceReviewService.getReviewStats(year);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy thống kê đánh giá theo phòng ban
     * GET /api/performance-reviews/stats/department/:departmentId
     */
    async getDepartmentReviewStats(req: Request, res: Response, next: NextFunction) {
        try {
            const departmentId = Number(req.params.departmentId);
            const year = req.query.year ? Number(req.query.year) : undefined;

            const stats = await this.performanceReviewService.getDepartmentReviewStats(departmentId, year);

            res.json({
                success: true,
                data: stats
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy top nhân viên có hiệu suất cao nhất
     * GET /api/performance-reviews/top-performers
     */
    async getTopPerformers(req: Request, res: Response, next: NextFunction) {
        try {
            const limit = req.query.limit ? Number(req.query.limit) : 10;
            const year = req.query.year ? Number(req.query.year) : undefined;

            const performers = await this.performanceReviewService.getTopPerformers(limit, year);

            res.json({
                success: true,
                data: performers,
                limit
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy nhân viên cần cải thiện
     * GET /api/performance-reviews/underperformers
     */
    async getUnderperformers(req: Request, res: Response, next: NextFunction) {
        try {
            const threshold = req.query.threshold ? Number(req.query.threshold) : 2.5;
            const year = req.query.year ? Number(req.query.year) : undefined;

            const underperformers = await this.performanceReviewService.getUnderperformers(threshold, year);

            res.json({
                success: true,
                data: underperformers,
                threshold
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy xu hướng điểm đánh giá theo thời gian
     * GET /api/performance-reviews/trend/employee/:employeeId
     */
    async getScoreTrend(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = Number(req.params.employeeId);
            const trend = await this.performanceReviewService.getScoreTrend(employeeId);

            res.json({
                success: true,
                data: trend
            });
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Lấy xu hướng điểm của tôi
     * GET /api/performance-reviews/my-trend
     */
    async getMyScoreTrend(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const trend = await this.performanceReviewService.getScoreTrend(employeeId);

            res.json({
                success: true,
                data: trend
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== SCHEDULED ACTIONS ====================

    /**
     * Gửi nhắc nhở đánh giá (admin only)
     * POST /api/performance-reviews/send-reminders
     */
    async sendReviewReminders(req: Request, res: Response, next: NextFunction) {
        try {
            await this.performanceReviewService.sendReviewReminders();

            res.json({
                success: true,
                message: 'Review reminders sent successfully'
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== EXPORT ====================

    /**
     * Export đánh giá ra CSV
     * GET /api/performance-reviews/export/csv
     */
    async exportToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const year = req.query.year ? Number(req.query.year) : undefined;
            const csv = await this.performanceReviewService.exportToCsv(year);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=performance_reviews_${year || 'all'}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    /**
     * Export đánh giá của tôi ra CSV
     * GET /api/performance-reviews/my-export/csv
     */
    async exportMyReviewsToCsv(req: Request, res: Response, next: NextFunction) {
        try {
            const employeeId = req.user?.employeeId;
            const year = req.query.year ? Number(req.query.year) : undefined;

            if (!employeeId) {
                return res.status(401).json({
                    success: false,
                    message: 'Employee not found'
                });
            }

            const reviews = await this.performanceReviewService.getReviewsByEmployee(employeeId, year);

            // Convert to CSV
            const headers = ['ID', 'Review Date', 'Reviewer', 'Work Quality', 'Productivity', 'Teamwork', 'Communication', 'Punctuality', 'Overall Score', 'Rating', 'Status', 'Review Period'];
            const rows = reviews.map(review => [
                review.id,
                review.review_date,
                review.reviewer_id,
                review.work_quality || 0,
                review.productivity || 0,
                review.teamwork || 0,
                review.communication || 0,
                review.punctuality || 0,
                review.overall_score || 0,
                this.getRatingLabel(review.overall_score || 0),
                review.status,
                review.review_period_start && review.review_period_end ? `${review.review_period_start} to ${review.review_period_end}` : ''
            ]);

            const csv = [headers, ...rows]
                .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
                .join('\n');

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=my_performance_reviews_${year || 'all'}.csv`);
            res.send(csv);
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== PAGINATION ====================

    /**
     * Lấy danh sách đánh giá có phân trang
     * GET /api/performance-reviews/paginated
     */
    async getPaginatedReviews(req: Request, res: Response, next: NextFunction) {
        try {
            const page = req.query.page ? Number(req.query.page) : 1;
            const limit = req.query.limit ? Number(req.query.limit) : 20;
            const filters = {
                employeeId: req.query.employeeId ? Number(req.query.employeeId) : undefined,
                reviewerId: req.query.reviewerId ? Number(req.query.reviewerId) : undefined,
                status: req.query.status as string,
                fromDate: req.query.fromDate as string,
                toDate: req.query.toDate as string
            };

            const result = await this.performanceReviewService.getPaginatedReviews(page, limit, filters);

            res.json({
                success: true,
                data: result
            });
        } catch (err: any) {
            next(err);
        }
    }

    // ==================== HELPER METHODS ====================

    private getRatingLabel(score: number): string {
        if (score >= 4.5) return 'Xuất sắc';
        if (score >= 3.5) return 'Tốt';
        if (score >= 2.5) return 'Đạt yêu cầu';
        if (score >= 1.5) return 'Cần cải thiện';
        return 'Kém';
    }
}

export default PerformanceReviewController;