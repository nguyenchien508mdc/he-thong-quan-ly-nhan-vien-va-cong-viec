import { BaseRepository } from './base.repository';
import { Leave } from '../types';

export class LeaveRepository extends BaseRepository<Leave> {
    constructor() {
        super('leaves');
    }

    async findByEmployee(employeeId: number) {
        return this.findByCondition('employee_id = ?', [employeeId]);
    }

    async findByStatus(status: string) {
        return this.findByCondition('status = ?', [status]);
    }

    async findPendingLeaves() {
        return this.findByCondition("status = 'pending'");
    }

    async findLeavesByDateRange(employeeId?: number, startDate?: string, endDate?: string): Promise<Leave[]> {
        let query = '1=1';
        const params: any[] = [];

        if (employeeId !== undefined) {
            query += ' AND employee_id = ?';
            params.push(employeeId);
        }
        if (startDate && endDate) {
            query += ' AND (start_date BETWEEN ? AND ? OR end_date BETWEEN ? AND ?)';
            params.push(startDate, endDate, startDate, endDate);
        }

        return this.findByCondition(query, params);
    }

    async approveLeave(id: number, approvedBy: number) {
        return this.update(id, {
            status: 'approved',
            approved_by: approvedBy,
            approved_date: new Date().toISOString()
        });
    }

    async rejectLeave(id: number, approvedBy: number, reason: string) {
        return this.update(id, {
            status: 'rejected',
            approved_by: approvedBy,
            approved_date: new Date().toISOString(),
            notes: reason
        });
    }

    async getAnnualLeaveBalance(employeeId: number, year: number) {
        // Tính số ngày phép còn lại trong năm
        const query = `
            SELECT 
                12 - COALESCE(SUM(total_days), 0) as remaining_days
            FROM leaves
            WHERE employee_id = ?
            AND leave_type = 'annual'
            AND status = 'approved'
            AND strftime('%Y', start_date) = ?
        `;
        const result = await this.query(query, [employeeId, year]);
        return result[0]?.remaining_days || 12;
    }

    async checkOverlapLeave(employeeId: number, startDate: string, endDate: string) {
        const query = `
            SELECT * FROM leaves
            WHERE employee_id = ?
            AND status IN ('pending', 'approved')
            AND (
                (start_date BETWEEN ? AND ?)
                OR (end_date BETWEEN ? AND ?)
                OR (? BETWEEN start_date AND end_date)
            )
        `;
        return this.query(query, [employeeId, startDate, endDate, startDate, endDate, startDate]);
    }
}