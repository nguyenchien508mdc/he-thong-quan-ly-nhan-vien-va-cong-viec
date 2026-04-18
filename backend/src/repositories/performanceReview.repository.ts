import { BaseRepository } from './base.repository';
import { PerformanceReview } from '../types';

export class PerformanceReviewRepository extends BaseRepository<PerformanceReview> {
    constructor() {
        super('performance_reviews');
    }

    async findByEmployee(employeeId: number) {
        return this.findByCondition('employee_id = ?', [employeeId], 'review_date DESC');
    }

    async findByReviewer(reviewerId: number) {
        return this.findByCondition('reviewer_id = ?', [reviewerId], 'review_date DESC');
    }

    async getLatestReview(employeeId: number) {
        return this.findOneByCondition('employee_id = ?', [employeeId], 'review_date DESC');
    }

    async submitReview(reviewId: number) {
        return this.update(reviewId, { status: 'submitted' });
    }

    async approveReview(reviewId: number) {
        return this.update(reviewId, { status: 'approved' });
    }

    async getAverageScoreByDepartment(departmentId: number, year: number) {
        const query = `
            SELECT 
                AVG(overall_score) as avg_score,
                COUNT(*) as total_reviews
            FROM performance_reviews pr
            JOIN employees e ON pr.employee_id = e.id
            WHERE e.department_id = ?
            AND strftime('%Y', pr.review_date) = ?
            AND pr.status = 'approved'
        `;
        const result = await this.query(query, [departmentId, year]);
        return result[0];
    }
}