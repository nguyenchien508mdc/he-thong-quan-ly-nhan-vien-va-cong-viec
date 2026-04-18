import { BaseRepository } from './base.repository';
import { Attendance } from '../types';

export class AttendanceRepository extends BaseRepository<Attendance> {
    constructor() {
        super('attendances');
    }

    async findByEmployee(employeeId: number, month?: string, year?: string) {
        let query = 'SELECT * FROM attendances WHERE employee_id = ?';
        const params: any[] = [employeeId];

        if (month && year) {
            query += ` AND strftime('%m', work_date) = ? AND strftime('%Y', work_date) = ?`;
            params.push(month.padStart(2, '0'), year);
        }

        query += ' ORDER BY work_date DESC';
        return this.query(query, params);
    }

    async checkIn(employeeId: number) {
        const today = new Date().toISOString().split('T')[0];
        const now = new Date().toISOString();

        const existing = await this.findOneByCondition(
            'employee_id = ? AND work_date = ?',
            [employeeId, today]
        );

        if (existing) {
            throw new Error('Already checked in today');
        }

        return this.create({
            employee_id: employeeId,
            check_in: now,
            work_date: today,
            status: 'present'
        });
    }

    async checkOut(employeeId: number) {
        const today = new Date().toISOString().split('T')[0];
        const now = new Date().toISOString();

        const record = await this.findOneByCondition(
            'employee_id = ? AND work_date = ?',
            [employeeId, today]
        );

        if (!record) {
            throw new Error('No check-in record found');
        }

        if (!record.check_in) {
            throw new Error('Check-in time not recorded');
        }

        if (record.check_out) {
            throw new Error('Already checked out');
        }

        // Tính total_hours
        const checkInTime = new Date(record.check_in);
        const checkOutTime = new Date(now);
        const totalHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);

        return this.update(record.id, {
            check_out: now,
            total_hours: Math.round(totalHours * 100) / 100
        });
    }

    async getMonthlyReport(employeeId: number, month: string, year: string) {
        const query = `
            SELECT 
                COUNT(*) as total_days,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present_days,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent_days,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late_days,
                SUM(total_hours) as total_hours,
                SUM(overtime_hours) as total_overtime
            FROM attendances
            WHERE employee_id = ?
            AND strftime('%m', work_date) = ?
            AND strftime('%Y', work_date) = ?
        `;
        const result = await this.query(query, [employeeId, month.padStart(2, '0'), year]);
        return result[0];
    }
}