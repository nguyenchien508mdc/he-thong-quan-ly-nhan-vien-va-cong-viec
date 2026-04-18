// backend/src/services/performanceReview.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { PerformanceReviewRepository } from '../repositories/performanceReview.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { PerformanceReview } from '../types';

export interface CreateReviewData {
    employeeId: number;
    reviewerId: number;
    reviewDate: string;
    reviewPeriodStart?: string;
    reviewPeriodEnd?: string;
    workQuality?: number;
    productivity?: number;
    teamwork?: number;
    communication?: number;
    punctuality?: number;
    strengths?: string;
    weaknesses?: string;
    goals?: string;
    recommendations?: string;
    createdBy?: number;
}

export interface UpdateReviewData extends Partial<CreateReviewData> {
    status?: 'draft' | 'submitted' | 'approved' | 'completed';
}

export interface ReviewScore {
    work_quality: number;
    productivity: number;
    teamwork: number;
    communication: number;
    punctuality: number;
    overall: number;
}

export interface ReviewStats {
    total_reviews: number;
    draft: number;
    submitted: number;
    approved: number;
    completed: number;
    average_score: number;
    by_department: Array<{
        department_id: number;
        department_name: string;
        count: number;
        avg_score: number;
    }>;
    by_rating: Array<{
        rating: string;
        count: number;
        percentage: number;
    }>;
    monthly_trend: Array<{
        month: number;
        year: number;
        count: number;
        avg_score: number;
    }>;
}

export class PerformanceReviewService extends BaseService<PerformanceReview> {
    constructor(
        private performanceReviewRepository: PerformanceReviewRepository,
        private employeeRepository?: EmployeeRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(performanceReviewRepository);
    }

    // ==================== CREATE / UPDATE / DELETE ====================

    /**
     * Tạo đánh giá hiệu suất mới
     */
    async createReview(data: CreateReviewData): Promise<PerformanceReview> {
        // Validate employee exists
        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(data.employeeId);
            if (!employee) {
                throw new Error(`Employee with id ${data.employeeId} not found`);
            }
        }

        // Validate reviewer exists
        if (this.employeeRepository) {
            const reviewer = await this.employeeRepository.findById(data.reviewerId);
            if (!reviewer) {
                throw new Error(`Reviewer with id ${data.reviewerId} not found`);
            }
        }

        // Check for existing review in the same period
        if (data.reviewPeriodStart && data.reviewPeriodEnd) {
            const start = data.reviewPeriodStart;
            const end = data.reviewPeriodEnd;

            const existingReviews = await this.performanceReviewRepository.findByEmployee(data.employeeId);

            const overlapping = existingReviews.filter(review =>
                review.review_period_start &&
                review.review_period_end &&
                (
                    (review.review_period_start >= start && review.review_period_start <= end) ||
                    (review.review_period_end >= start && review.review_period_end <= end)
                )
            );

            if (overlapping.length > 0) {
                throw new Error('A review already exists for this period');
            }
        }

        // Calculate overall score
        const overallScore = this.calculateOverallScore({
            work_quality: data.workQuality || 0,
            productivity: data.productivity || 0,
            teamwork: data.teamwork || 0,
            communication: data.communication || 0,
            punctuality: data.punctuality || 0
        });

        // Create review
        const reviewId = await this.performanceReviewRepository.create({
            employee_id: data.employeeId,
            reviewer_id: data.reviewerId,
            review_date: data.reviewDate,
            review_period_start: data.reviewPeriodStart,
            review_period_end: data.reviewPeriodEnd,
            work_quality: data.workQuality,
            productivity: data.productivity,
            teamwork: data.teamwork,
            communication: data.communication,
            punctuality: data.punctuality,
            overall_score: overallScore,
            strengths: data.strengths,
            weaknesses: data.weaknesses,
            goals: data.goals,
            recommendations: data.recommendations,
            status: 'draft',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });

        const newReview = await this.performanceReviewRepository.findById(reviewId);

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'CREATE_PERFORMANCE_REVIEW',
                entity_type: 'performance_review',
                entity_id: reviewId,
                new_values: JSON.stringify(data)
            });
        }

        // Send notification to employee
        if (this.notificationService) {
            await this.notificationService.sendToUser({
                userId: data.employeeId,
                title: 'Performance Review Created',
                content: `A new performance review has been created for you. Please review it.`,
                type: 'info',
                link: `/performance-reviews/${reviewId}`
            });
        }

        return newReview!;
    }

    /**
     * Cập nhật đánh giá hiệu suất
     */
    async updateReview(id: number, data: UpdateReviewData, updatedBy?: number): Promise<PerformanceReview | null> {
        const oldReview = await this.performanceReviewRepository.findById(id);
        if (!oldReview) {
            throw new Error('Performance review not found');
        }

        // Cannot update completed reviews
        if (oldReview.status === 'completed') {
            throw new Error('Cannot update a completed review');
        }

        // Recalculate overall score if scores changed
        let overallScore = oldReview.overall_score;
        if (data.workQuality !== undefined || data.productivity !== undefined ||
            data.teamwork !== undefined || data.communication !== undefined ||
            data.punctuality !== undefined) {

            overallScore = this.calculateOverallScore({
                work_quality: data.workQuality !== undefined ? data.workQuality : oldReview.work_quality || 0,
                productivity: data.productivity !== undefined ? data.productivity : oldReview.productivity || 0,
                teamwork: data.teamwork !== undefined ? data.teamwork : oldReview.teamwork || 0,
                communication: data.communication !== undefined ? data.communication : oldReview.communication || 0,
                punctuality: data.punctuality !== undefined ? data.punctuality : oldReview.punctuality || 0
            });
        }

        // Prepare update data
        const updateData: any = {
            updated_at: new Date().toISOString()
        };

        if (data.reviewDate !== undefined) updateData.review_date = data.reviewDate;
        if (data.reviewPeriodStart !== undefined) updateData.review_period_start = data.reviewPeriodStart;
        if (data.reviewPeriodEnd !== undefined) updateData.review_period_end = data.reviewPeriodEnd;
        if (data.workQuality !== undefined) updateData.work_quality = data.workQuality;
        if (data.productivity !== undefined) updateData.productivity = data.productivity;
        if (data.teamwork !== undefined) updateData.teamwork = data.teamwork;
        if (data.communication !== undefined) updateData.communication = data.communication;
        if (data.punctuality !== undefined) updateData.punctuality = data.punctuality;
        if (overallScore !== oldReview.overall_score) updateData.overall_score = overallScore;
        if (data.strengths !== undefined) updateData.strengths = data.strengths;
        if (data.weaknesses !== undefined) updateData.weaknesses = data.weaknesses;
        if (data.goals !== undefined) updateData.goals = data.goals;
        if (data.recommendations !== undefined) updateData.recommendations = data.recommendations;
        if (data.status !== undefined) updateData.status = data.status;

        const updated = await this.performanceReviewRepository.update(id, updateData);

        if (!updated) {
            throw new Error('Failed to update performance review');
        }

        const updatedReview = await this.performanceReviewRepository.findById(id);

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_PERFORMANCE_REVIEW',
                'performance_review',
                id,
                oldReview,
                { ...oldReview, ...updateData }
            );
        }

        // Send notification on status change
        if (data.status && data.status !== oldReview.status && this.notificationService) {
            await this.notifyStatusChange(updatedReview!, oldReview.status, data.status);
        }

        return updatedReview;
    }

    /**
     * Xóa đánh giá hiệu suất
     */
    async deleteReview(id: number, deletedBy?: number): Promise<boolean> {
        const review = await this.performanceReviewRepository.findById(id);
        if (!review) {
            throw new Error('Performance review not found');
        }

        if (review.status === 'completed') {
            throw new Error('Cannot delete a completed review');
        }

        const deleted = await this.performanceReviewRepository.delete(id);

        // Log activity
        if (this.activityLogService && deletedBy && deleted) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_PERFORMANCE_REVIEW',
                entity_type: 'performance_review',
                entity_id: id,
                old_values: JSON.stringify(review)
            });
        }

        return deleted;
    }

    // ==================== WORKFLOW METHODS ====================

    /**
     * Submit review for approval
     */
    async submitReview(id: number, submittedBy?: number): Promise<PerformanceReview | null> {
        const review = await this.performanceReviewRepository.findById(id);
        if (!review) {
            throw new Error('Performance review not found');
        }

        if (review.status !== 'draft') {
            throw new Error(`Cannot submit review with status: ${review.status}`);
        }

        // Validate required fields
        if (!review.work_quality || !review.productivity || !review.teamwork ||
            !review.communication || !review.punctuality) {
            throw new Error('Please complete all评分 criteria before submitting');
        }

        const updated = await this.performanceReviewRepository.submitReview(id);

        if (!updated) {
            throw new Error('Failed to submit review');
        }

        const submittedReview = await this.performanceReviewRepository.findById(id);

        // Send notification to HR/Manager
        if (this.notificationService) {
            await this.notificationService.sendToRole(
                'hr_manager',
                'Performance Review Submitted',
                `A performance review for employee #${review.employee_id} has been submitted for approval`,
                'info',
                `/performance-reviews/${id}`
            );
        }

        // Log activity
        if (this.activityLogService && submittedBy) {
            await this.activityLogService.log({
                user_id: submittedBy,
                action: 'SUBMIT_PERFORMANCE_REVIEW',
                entity_type: 'performance_review',
                entity_id: id,
                old_values: JSON.stringify({ status: review.status }),
                new_values: JSON.stringify({ status: 'submitted' })
            });
        }

        return submittedReview;
    }

    /**
     * Approve review
     */
    async approveReview(id: number, approvedBy?: number): Promise<PerformanceReview | null> {
        const review = await this.performanceReviewRepository.findById(id);
        if (!review) {
            throw new Error('Performance review not found');
        }

        if (review.status !== 'submitted') {
            throw new Error(`Cannot approve review with status: ${review.status}`);
        }

        const updated = await this.performanceReviewRepository.approveReview(id);

        if (!updated) {
            throw new Error('Failed to approve review');
        }

        const approvedReview = await this.performanceReviewRepository.findById(id);

        // Send notification to employee
        if (this.notificationService) {
            await this.notificationService.sendToUser({
                userId: review.employee_id,
                title: 'Performance Review Approved',
                content: `Your performance review has been approved. Overall score: ${review.overall_score}/5`,
                type: 'success',
                link: `/performance-reviews/${id}`
            });
        }

        // Log activity
        if (this.activityLogService && approvedBy) {
            await this.activityLogService.log({
                user_id: approvedBy,
                action: 'APPROVE_PERFORMANCE_REVIEW',
                entity_type: 'performance_review',
                entity_id: id,
                old_values: JSON.stringify({ status: review.status }),
                new_values: JSON.stringify({ status: 'approved' })
            });
        }

        return approvedReview;
    }

    /**
     * Complete review (after employee acknowledgment)
     */
    async completeReview(id: number, employeeAcknowledged: boolean = true, completedBy?: number): Promise<PerformanceReview | null> {
        const review = await this.performanceReviewRepository.findById(id);
        if (!review) {
            throw new Error('Performance review not found');
        }

        if (review.status !== 'approved') {
            throw new Error(`Cannot complete review with status: ${review.status}`);
        }

        if (!employeeAcknowledged) {
            throw new Error('Employee acknowledgment is required to complete the review');
        }

        const updated = await this.performanceReviewRepository.update(id, {
            status: 'completed',
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to complete review');
        }

        const completedReview = await this.performanceReviewRepository.findById(id);

        // Log activity
        if (this.activityLogService && completedBy) {
            await this.activityLogService.log({
                user_id: completedBy,
                action: 'COMPLETE_PERFORMANCE_REVIEW',
                entity_type: 'performance_review',
                entity_id: id,
                old_values: JSON.stringify({ status: review.status }),
                new_values: JSON.stringify({ status: 'completed' })
            });
        }

        return completedReview;
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy đánh giá theo nhân viên
     */
    async getReviewsByEmployee(employeeId: number, year?: number): Promise<PerformanceReview[]> {
        if (year) {
            const startDate = `${year}-01-01`;
            const endDate = `${year}-12-31`;
            return this.performanceReviewRepository.findByCondition(
                'employee_id = ? AND review_date BETWEEN ? AND ?',
                [employeeId, startDate, endDate],
                'review_date DESC'
            );
        }
        return this.performanceReviewRepository.findByEmployee(employeeId);
    }

    /**
     * Lấy đánh giá theo người đánh giá
     */
    async getReviewsByReviewer(reviewerId: number): Promise<PerformanceReview[]> {
        return this.performanceReviewRepository.findByReviewer(reviewerId);
    }

    /**
     * Lấy đánh giá theo trạng thái
     */
    async getReviewsByStatus(status: string): Promise<PerformanceReview[]> {
        return this.findByCondition('status = ?', [status], 'review_date DESC');
    }

    /**
     * Lấy đánh giá gần đây nhất của nhân viên
     */
    async getLatestReview(employeeId: number): Promise<PerformanceReview | null> {
        return this.performanceReviewRepository.getLatestReview(employeeId);
    }

    /**
     * Lấy đánh giá chi tiết kèm thông tin nhân viên
     */
    async getReviewWithDetails(id: number): Promise<any> {
        const query = `
            SELECT 
                pr.*,
                e.full_name as employee_name,
                e.employee_code,
                e.email as employee_email,
                e.department_id,
                d.name as department_name,
                r.full_name as reviewer_name,
                r.email as reviewer_email,
                creator.full_name as created_by_name
            FROM performance_reviews pr
            LEFT JOIN employees e ON pr.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN employees r ON pr.reviewer_id = r.id
            LEFT JOIN employees creator ON pr.created_by = creator.id
            WHERE pr.id = ?
        `;

        const result = await this.performanceReviewRepository.query(query, [id]);
        return result[0];
    }

    /**
     * Lấy tất cả đánh giá kèm thông tin chi tiết
     */
    async getAllReviewsWithDetails(filters?: {
        departmentId?: number;
        status?: string;
        fromDate?: string;
        toDate?: string;
    }): Promise<any[]> {
        let query = `
            SELECT 
                pr.*,
                e.full_name as employee_name,
                e.employee_code,
                e.department_id,
                d.name as department_name,
                r.full_name as reviewer_name,
                CASE 
                    WHEN pr.overall_score >= 4.5 THEN 'Xuất sắc'
                    WHEN pr.overall_score >= 3.5 THEN 'Tốt'
                    WHEN pr.overall_score >= 2.5 THEN 'Đạt yêu cầu'
                    WHEN pr.overall_score >= 1.5 THEN 'Cần cải thiện'
                    ELSE 'Kém'
                END as rating
            FROM performance_reviews pr
            LEFT JOIN employees e ON pr.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN employees r ON pr.reviewer_id = r.id
            WHERE 1=1
        `;

        const params: any[] = [];

        if (filters?.departmentId) {
            query += ` AND e.department_id = ?`;
            params.push(filters.departmentId);
        }

        if (filters?.status) {
            query += ` AND pr.status = ?`;
            params.push(filters.status);
        }

        if (filters?.fromDate) {
            query += ` AND pr.review_date >= ?`;
            params.push(filters.fromDate);
        }

        if (filters?.toDate) {
            query += ` AND pr.review_date <= ?`;
            params.push(filters.toDate);
        }

        query += ` ORDER BY pr.review_date DESC`;

        return this.performanceReviewRepository.query(query, params);
    }

    /**
     * Tìm kiếm đánh giá nâng cao
     */
    async searchReviews(filters: {
        employeeId?: number;
        reviewerId?: number;
        status?: string;
        minScore?: number;
        maxScore?: number;
        fromDate?: string;
        toDate?: string;
        keyword?: string;
    }): Promise<PerformanceReview[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.employeeId) {
            conditions.push('employee_id = ?');
            params.push(filters.employeeId);
        }

        if (filters.reviewerId) {
            conditions.push('reviewer_id = ?');
            params.push(filters.reviewerId);
        }

        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.minScore !== undefined) {
            conditions.push('overall_score >= ?');
            params.push(filters.minScore);
        }

        if (filters.maxScore !== undefined) {
            conditions.push('overall_score <= ?');
            params.push(filters.maxScore);
        }

        if (filters.fromDate) {
            conditions.push('review_date >= ?');
            params.push(filters.fromDate);
        }

        if (filters.toDate) {
            conditions.push('review_date <= ?');
            params.push(filters.toDate);
        }

        if (filters.keyword) {
            conditions.push('(strengths LIKE ? OR weaknesses LIKE ? OR goals LIKE ? OR recommendations LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword, keyword);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.performanceReviewRepository.findByCondition(conditionString, params, 'review_date DESC');
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê đánh giá hiệu suất
     */
    async getReviewStats(year?: number): Promise<ReviewStats> {
        const targetYear = year || new Date().getFullYear();
        const startDate = `${targetYear}-01-01`;
        const endDate = `${targetYear}-12-31`;

        const reviews = await this.performanceReviewRepository.findByCondition(
            'review_date BETWEEN ? AND ?',
            [startDate, endDate]
        );

        const stats: ReviewStats = {
            total_reviews: reviews.length,
            draft: reviews.filter(r => r.status === 'draft').length,
            submitted: reviews.filter(r => r.status === 'submitted').length,
            approved: reviews.filter(r => r.status === 'approved').length,
            completed: reviews.filter(r => r.status === 'completed').length,
            average_score: 0,
            by_department: [],
            by_rating: [],
            monthly_trend: []
        };

        // Calculate average score
        const completedReviews = reviews.filter(r => r.status === 'completed' && r.overall_score);
        if (completedReviews.length > 0) {
            const totalScore = completedReviews.reduce((sum, r) => sum + (r.overall_score || 0), 0);
            stats.average_score = totalScore / completedReviews.length;
        }

        // By department
        const deptMap = new Map<number, { department_id: number; department_name: string; count: number; total_score: number }>();

        for (const review of completedReviews) {
            if (this.employeeRepository) {
                const employee = await this.employeeRepository.findById(review.employee_id);
                if (employee && employee.department_id) {
                    const deptId = employee.department_id;
                    if (!deptMap.has(deptId)) {
                        deptMap.set(deptId, {
                            department_id: deptId,
                            department_name: `Department ${deptId}`,
                            count: 0,
                            total_score: 0
                        });
                    }
                    const dept = deptMap.get(deptId)!;
                    dept.count++;
                    dept.total_score += review.overall_score || 0;
                }
            }
        }

        stats.by_department = Array.from(deptMap.values()).map(dept => ({
            department_id: dept.department_id,
            department_name: dept.department_name,
            count: dept.count,
            avg_score: dept.count > 0 ? dept.total_score / dept.count : 0
        }));

        // By rating
        const ratingMap = new Map<string, number>();
        for (const review of completedReviews) {
            const rating = this.getRatingLabel(review.overall_score || 0);
            ratingMap.set(rating, (ratingMap.get(rating) || 0) + 1);
        }

        stats.by_rating = Array.from(ratingMap.entries()).map(([rating, count]) => ({
            rating,
            count,
            percentage: (count / completedReviews.length) * 100
        }));

        // Monthly trend
        const monthMap = new Map<string, { month: number; year: number; count: number; total_score: number }>();
        for (const review of completedReviews) {
            const date = new Date(review.review_date);
            const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
            if (!monthMap.has(key)) {
                monthMap.set(key, {
                    month: date.getMonth() + 1,
                    year: date.getFullYear(),
                    count: 0,
                    total_score: 0
                });
            }
            const monthData = monthMap.get(key)!;
            monthData.count++;
            monthData.total_score += review.overall_score || 0;
        }

        stats.monthly_trend = Array.from(monthMap.values())
            .map(m => ({
                month: m.month,
                year: m.year,
                count: m.count,
                avg_score: m.count > 0 ? m.total_score / m.count : 0
            }))
            .sort((a, b) => {
                if (a.year !== b.year) return a.year - b.year;
                return a.month - b.month;
            });

        return stats;
    }

    /**
     * Lấy thống kê đánh giá theo phòng ban
     */
    async getDepartmentReviewStats(departmentId: number, year?: number): Promise<any> {
        const targetYear = year || new Date().getFullYear();
        const startDate = `${targetYear}-01-01`;
        const endDate = `${targetYear}-12-31`;

        const query = `
            SELECT 
                pr.*,
                e.full_name as employee_name
            FROM performance_reviews pr
            JOIN employees e ON pr.employee_id = e.id
            WHERE e.department_id = ?
            AND pr.review_date BETWEEN ? AND ?
            AND pr.status = 'completed'
        `;

        const reviews = await this.performanceReviewRepository.query(query, [departmentId, startDate, endDate]);

        const scores = reviews.map(r => r.overall_score || 0);
        const averageScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;

        const distribution = {
            excellent: reviews.filter(r => (r.overall_score || 0) >= 4.5).length,
            good: reviews.filter(r => (r.overall_score || 0) >= 3.5 && (r.overall_score || 0) < 4.5).length,
            average: reviews.filter(r => (r.overall_score || 0) >= 2.5 && (r.overall_score || 0) < 3.5).length,
            needs_improvement: reviews.filter(r => (r.overall_score || 0) >= 1.5 && (r.overall_score || 0) < 2.5).length,
            poor: reviews.filter(r => (r.overall_score || 0) < 1.5).length
        };

        return {
            department_id: departmentId,
            year: targetYear,
            total_reviews: reviews.length,
            average_score: averageScore,
            distribution,
            reviews
        };
    }

    /**
     * Lấy top nhân viên có hiệu suất cao nhất
     */
    async getTopPerformers(limit: number = 10, year?: number): Promise<any[]> {
        const targetYear = year || new Date().getFullYear();
        const startDate = `${targetYear}-01-01`;
        const endDate = `${targetYear}-12-31`;

        const query = `
            SELECT 
                e.id,
                e.full_name,
                e.employee_code,
                e.department_id,
                d.name as department_name,
                AVG(pr.overall_score) as average_score,
                COUNT(pr.id) as review_count,
                MAX(pr.review_date) as last_review_date
            FROM performance_reviews pr
            JOIN employees e ON pr.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE pr.status = 'completed'
            AND pr.review_date BETWEEN ? AND ?
            GROUP BY e.id, e.full_name, e.employee_code, e.department_id, d.name
            HAVING review_count >= 1
            ORDER BY average_score DESC
            LIMIT ?
        `;

        return this.performanceReviewRepository.query(query, [startDate, endDate, limit]);
    }

    /**
     * Lấy nhân viên cần cải thiện (điểm thấp)
     */
    async getUnderperformers(threshold: number = 2.5, year?: number): Promise<any[]> {
        const targetYear = year || new Date().getFullYear();
        const startDate = `${targetYear}-01-01`;
        const endDate = `${targetYear}-12-31`;

        const query = `
            SELECT 
                e.id,
                e.full_name,
                e.employee_code,
                e.department_id,
                d.name as department_name,
                AVG(pr.overall_score) as average_score,
                COUNT(pr.id) as review_count,
                GROUP_CONCAT(pr.weaknesses) as common_weaknesses
            FROM performance_reviews pr
            JOIN employees e ON pr.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE pr.status = 'completed'
            AND pr.review_date BETWEEN ? AND ?
            GROUP BY e.id, e.full_name, e.employee_code, e.department_id, d.name
            HAVING average_score < ?
            ORDER BY average_score ASC
        `;

        return this.performanceReviewRepository.query(query, [startDate, endDate, threshold]);
    }

    /**
     * Lấy xu hướng điểm đánh giá theo thời gian
     */
    async getScoreTrend(employeeId: number): Promise<any[]> {
        const reviews = await this.getReviewsByEmployee(employeeId);

        return reviews
            .filter(r => r.status === 'completed' && r.overall_score)
            .map(r => ({
                date: r.review_date,
                score: r.overall_score,
                work_quality: r.work_quality,
                productivity: r.productivity,
                teamwork: r.teamwork,
                communication: r.communication,
                punctuality: r.punctuality
            }))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }

    // ==================== HELPER METHODS ====================

    /**
     * Tính điểm tổng hợp
     */
    private calculateOverallScore(scores: {
        work_quality: number;
        productivity: number;
        teamwork: number;
        communication: number;
        punctuality: number;
    }): number {
        const total = scores.work_quality + scores.productivity +
            scores.teamwork + scores.communication + scores.punctuality;
        return Math.round((total / 25) * 100) / 100; // Returns score out of 5
    }

    /**
     * Lấy nhãn xếp loại dựa trên điểm
     */
    private getRatingLabel(score: number): string {
        if (score >= 4.5) return 'Xuất sắc';
        if (score >= 3.5) return 'Tốt';
        if (score >= 2.5) return 'Đạt yêu cầu';
        if (score >= 1.5) return 'Cần cải thiện';
        return 'Kém';
    }

    /**
     * Gửi thông báo khi thay đổi trạng thái
     */
    private async notifyStatusChange(review: PerformanceReview, oldStatus: string, newStatus: string): Promise<void> {
        if (!this.notificationService) return;

        let title = '';
        let content = '';
        let type: 'info' | 'success' | 'warning' = 'info';

        switch (newStatus) {
            case 'submitted':
                title = 'Performance Review Submitted';
                content = `Your performance review has been submitted for approval`;
                type = 'info';
                break;
            case 'approved':
                title = 'Performance Review Approved';
                content = `Your performance review has been approved. Score: ${review.overall_score}/5`;
                type = 'success';
                break;
            case 'completed':
                title = 'Performance Review Completed';
                content = `Your performance review has been completed. Thank you for your participation!`;
                type = 'success';
                break;
        }

        if (title) {
            await this.notificationService.sendToUser({
                userId: review.employee_id,
                title: title,
                content: content,
                type: type, // nếu type có thể undefined, có thể bỏ qua
                link: `/performance-reviews/${review.id}`
            });
        }
    }

    /**
     * Gửi nhắc nhở đánh giá hiệu suất
     */
    async sendReviewReminders(): Promise<void> {
        if (!this.notificationService || !this.employeeRepository) return;

        const currentQuarter = Math.floor((new Date().getMonth() + 3) / 3);
        const currentYear = new Date().getFullYear();

        // Get employees who haven't been reviewed this quarter
        const allEmployees = await this.employeeRepository.findAll();
        const reviewedEmployeeIds = new Set<number>();

        const reviews = await this.performanceReviewRepository.findByCondition(
            `strftime('%Y', review_date) = ? AND CAST(strftime('%m', review_date) AS INTEGER) BETWEEN ? AND ?`,
            [currentYear.toString(), ((currentQuarter - 1) * 3 + 1).toString(), (currentQuarter * 3).toString()]
        );

        reviews.forEach(r => reviewedEmployeeIds.add(r.employee_id));

        const pendingEmployees = allEmployees.filter(e => !reviewedEmployeeIds.has(e.id));

        // Send reminders to HR managers
        if (pendingEmployees.length > 0) {
            await this.notificationService.sendToRole(
                'hr_manager',
                'Pending Performance Reviews',
                `${pendingEmployees.length} employees have not been reviewed this quarter`,
                'warning'
            );
        }
    }

    /**
     * Export đánh giá ra CSV
     */
    async exportToCsv(year?: number): Promise<string> {
        const targetYear = year || new Date().getFullYear();
        const reviews = await this.getAllReviewsWithDetails({
            fromDate: `${targetYear}-01-01`,
            toDate: `${targetYear}-12-31`
        });

        if (reviews.length === 0) return '';

        const headers = [
            'ID', 'Employee Name', 'Employee Code', 'Department', 'Reviewer',
            'Review Date', 'Work Quality', 'Productivity', 'Teamwork',
            'Communication', 'Punctuality', 'Overall Score', 'Rating',
            'Strengths', 'Weaknesses', 'Goals', 'Status'
        ];

        const rows = reviews.map(review => [
            review.id,
            review.employee_name,
            review.employee_code,
            review.department_name || '',
            review.reviewer_name || '',
            review.review_date,
            review.work_quality || 0,
            review.productivity || 0,
            review.teamwork || 0,
            review.communication || 0,
            review.punctuality || 0,
            review.overall_score || 0,
            this.getRatingLabel(review.overall_score || 0),
            review.strengths || '',
            review.weaknesses || '',
            review.goals || '',
            review.status
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Lấy danh sách đánh giá có phân trang
     */
    async getPaginatedReviews(
        page: number = 1,
        limit: number = 20,
        filters?: any
    ): Promise<PaginateResult<PerformanceReview>> {
        let condition = '1';
        const params: any[] = [];

        if (filters?.employeeId) {
            condition += ' AND employee_id = ?';
            params.push(filters.employeeId);
        }

        if (filters?.reviewerId) {
            condition += ' AND reviewer_id = ?';
            params.push(filters.reviewerId);
        }

        if (filters?.status) {
            condition += ' AND status = ?';
            params.push(filters.status);
        }

        if (filters?.fromDate) {
            condition += ' AND review_date >= ?';
            params.push(filters.fromDate);
        }

        if (filters?.toDate) {
            condition += ' AND review_date <= ?';
            params.push(filters.toDate);
        }

        return this.paginate({
            page,
            limit,
            condition,
            params,
            orderBy: 'review_date DESC'
        });
    }
}

export default PerformanceReviewService;