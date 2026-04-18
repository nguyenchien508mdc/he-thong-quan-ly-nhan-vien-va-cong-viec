// backend/src/services/attendance.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { AttendanceRepository } from '../repositories/attendance.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { LeaveRepository } from '../repositories/leave.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { Attendance, AttendanceStatus } from '../types';

export interface CheckInData {
    employeeId: number;
    checkInTime?: Date;
    ipAddress?: string;
    location?: string;
    note?: string;
}

export interface CheckOutData {
    employeeId: number;
    checkOutTime?: Date;
    note?: string;
}

interface DailyRecord {
    date: string;
    check_in: string;
    check_out: string;
    total_hours: number;
    overtime: number;
    status: AttendanceStatus;
    note: string;
}

export interface AttendanceStats {
    total_days: number;
    present_days: number;
    absent_days: number;
    late_days: number;
    early_leave_days: number;
    remote_days: number;
    holiday_days: number;
    leave_days: number;
    total_hours: number;
    total_overtime: number;
    average_hours_per_day: number;
    attendance_rate: number;
}

export interface MonthlyReport {
    year: number;
    month: number;
    employee_id: number;
    employee_name: string;
    department_name: string;
    stats: AttendanceStats;
    daily_records: Array<{
        date: string;
        check_in: string;
        check_out: string;
        total_hours: number;
        overtime: number;
        status: string;
        note: string;
    }>;
}

export class AttendanceService extends BaseService<Attendance> {
    constructor(
        private attendanceRepository: AttendanceRepository,
        private employeeRepository?: EmployeeRepository,
        private leaveRepository?: LeaveRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(attendanceRepository);
    }

    // ==================== CHECK-IN / CHECK-OUT ====================

    /**
     * Check-in
     */
    async checkIn(data: CheckInData): Promise<Attendance> {
        const today = new Date().toISOString().split('T')[0];
        const checkInTime = data.checkInTime || new Date();

        // Kiểm tra đã check-in chưa
        const existing = await this.attendanceRepository.findOneByCondition(
            'employee_id = ? AND work_date = ?',
            [data.employeeId, today]
        );

        if (existing) {
            throw new Error('Employee already checked in today');
        }

        // Kiểm tra employee có tồn tại không
        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(data.employeeId);
            if (!employee) {
                throw new Error('Employee not found');
            }
        }

        // Kiểm tra xem có đang trong danh sách nghỉ phép không
        const isOnLeave = await this.isEmployeeOnLeave(data.employeeId, today);
        if (isOnLeave) {
            throw new Error('Cannot check in because employee is on leave today');
        }

        // Xác định trạng thái check-in
        const checkInHour = checkInTime.getHours();
        const checkInMinute = checkInTime.getMinutes();
        const officeStartHour = 9; // 9:00 AM
        const graceMinutes = 15; // 15 phút grace period

        let status = 'present';
        let note = data.note || '';

        if (checkInHour > officeStartHour ||
            (checkInHour === officeStartHour && checkInMinute > graceMinutes)) {
            status = 'late';
            const lateMinutes = (checkInHour - officeStartHour) * 60 + checkInMinute;
            note = `${note} Late by ${lateMinutes} minutes`.trim();
        }

        // Check-in
        const attendanceId = await this.attendanceRepository.create({
            employee_id: data.employeeId,
            check_in: checkInTime.toISOString(),
            work_date: today,
            status: status as AttendanceStatus,
            note: note || undefined,
            created_at: new Date().toISOString()
        });

        const attendance = await this.attendanceRepository.findById(attendanceId);

        // Log activity
        if (this.activityLogService) {
            await this.activityLogService.log({
                user_id: data.employeeId,
                action: 'CHECK_IN',
                entity_type: 'attendance',
                entity_id: attendanceId,
                new_values: JSON.stringify({ check_in: checkInTime, status, note }),
                ip_address: data.ipAddress
            });
        }

        // Send notification if late
        if (status === 'late' && this.notificationService) {
            await this.notificationService.sendToUser({
                userId: data.employeeId,
                title: 'Late Check-in',
                content: `You checked in late today at ${checkInTime.toLocaleTimeString()}`,
                type: 'warning' // hợp lệ
                // link có thể bỏ trống nếu không cần
            });
        }

        return attendance!;
    }

    /**
     * Check-out
     */
    async checkOut(data: CheckOutData): Promise<Attendance> {
        const today = new Date().toISOString().split('T')[0];
        const checkOutTime = data.checkOutTime || new Date();

        // Tìm record check-in
        const record = await this.attendanceRepository.findOneByCondition(
            'employee_id = ? AND work_date = ?',
            [data.employeeId, today]
        );

        if (!record) {
            throw new Error('No check-in record found for today');
        }

        if (!record.check_in) {
            throw new Error('Check-in time is missing for today');
        }

        if (record.check_out) {
            throw new Error('Already checked out today');
        }

        // Tính toán giờ làm
        const checkInTime = new Date(record.check_in);
        const totalHours = (checkOutTime.getTime() - checkInTime.getTime()) / (1000 * 60 * 60);
        const standardHours = 8;
        const overtimeHours = Math.max(0, totalHours - standardHours);

        // Kiểm tra về sớm
        const officeEndHour = 18; // 6:00 PM
        const checkOutHour = checkOutTime.getHours();
        let status = record.status;
        let note = data.note || record.note || '';

        if (checkOutHour < officeEndHour && totalHours < standardHours - 1) {
            status = 'early_leave';
            const earlyMinutes = (officeEndHour - checkOutHour) * 60 - checkOutTime.getMinutes();
            note = `${note} Left early by ${earlyMinutes} minutes`.trim();
        }

        // Cập nhật record
        await this.attendanceRepository.update(record.id, {
            check_out: checkOutTime.toISOString(),
            total_hours: Math.round(totalHours * 100) / 100,
            overtime_hours: Math.round(overtimeHours * 100) / 100,
            status: status,
            note: note || undefined,
            updated_at: new Date().toISOString()
        });

        const updatedRecord = await this.attendanceRepository.findById(record.id);

        // Log activity
        if (this.activityLogService) {
            await this.activityLogService.log({
                user_id: data.employeeId,
                action: 'CHECK_OUT',
                entity_type: 'attendance',
                entity_id: record.id,
                new_values: JSON.stringify({
                    check_out: checkOutTime,
                    total_hours: totalHours,
                    overtime_hours: overtimeHours
                })
            });
        }

        // Send notification for overtime
        if (overtimeHours > 2 && this.notificationService) {
            await this.notificationService.sendToUser({
                userId: data.employeeId,
                title: 'Overtime Alert',
                content: `You worked ${overtimeHours.toFixed(1)} hours overtime today. Make sure to rest!`,
                type: 'info' // hợp lệ
                // link có thể bỏ trống nếu không cần
            });
        }

        return updatedRecord!;
    }

    /**
     * Manual attendance record (for admin)
     */
    async manualRecord(data: {
        employeeId: number;
        workDate: string;
        checkIn?: string;
        checkOut?: string;
        status?: string;
        note?: string;
        createdBy?: number;
    }): Promise<Attendance> {
        const existing = await this.attendanceRepository.findOneByCondition(
            'employee_id = ? AND work_date = ?',
            [data.employeeId, data.workDate]
        );

        if (existing) {
            // Update existing
            await this.attendanceRepository.update(existing.id, {
                check_in: data.checkIn,
                check_out: data.checkOut,
                status: data.status as AttendanceStatus,
                note: data.note,
                updated_at: new Date().toISOString()
            });

            const updated = await this.attendanceRepository.findById(existing.id);

            // Log activity
            if (this.activityLogService && data.createdBy) {
                await this.activityLogService.log({
                    user_id: data.createdBy,
                    action: 'MANUAL_UPDATE_ATTENDANCE',
                    entity_type: 'attendance',
                    entity_id: existing.id,
                    new_values: JSON.stringify(data)
                });
            }

            return updated!;
        } else {
            // Create new
            const attendanceId = await this.attendanceRepository.create({
                employee_id: data.employeeId,
                check_in: data.checkIn,
                check_out: data.checkOut,
                work_date: data.workDate,
                status: (data.status || 'present') as AttendanceStatus,
                note: data.note,
                created_at: new Date().toISOString()
            });

            const newRecord = await this.attendanceRepository.findById(attendanceId);

            // Log activity
            if (this.activityLogService && data.createdBy) {
                await this.activityLogService.log({
                    user_id: data.createdBy,
                    action: 'MANUAL_CREATE_ATTENDANCE',
                    entity_type: 'attendance',
                    entity_id: attendanceId,
                    new_values: JSON.stringify(data)
                });
            }

            return newRecord!;
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Get attendance by employee
     */
    async getAttendanceByEmployee(
        employeeId: number,
        month?: number,
        year?: number
    ): Promise<Attendance[]> {
        return this.attendanceRepository.findByEmployee(
            employeeId,
            month?.toString(),
            year?.toString()
        );
    }

    /**
     * Get attendance by date range
     */
    async getAttendanceByDateRange(
        employeeId: number,
        startDate: string,
        endDate: string
    ): Promise<Attendance[]> {
        return this.findByCondition(
            'employee_id = ? AND work_date BETWEEN ? AND ?',
            [employeeId, startDate, endDate],
            'work_date ASC'
        );
    }

    /**
     * Get attendance by department
     */
    async getAttendanceByDepartment(
        departmentId: number,
        date: string
    ): Promise<Attendance[]> {
        const query = `
            SELECT a.*, e.full_name, e.employee_code
            FROM attendances a
            JOIN employees e ON a.employee_id = e.id
            WHERE e.department_id = ? AND a.work_date = ?
            ORDER BY e.full_name
        `;
        return this.attendanceRepository.query(query, [departmentId, date]);
    }

    /**
     * Get today's attendance summary
     */
    async getTodaySummary(): Promise<{
        total_employees: number;
        checked_in: number;
        checked_out: number;
        on_time: number;
        late: number;
        remote: number;
        on_leave: number;
        absent: number;
    }> {
        const today = new Date().toISOString().split('T')[0];

        if (!this.employeeRepository) {
            throw new Error('EmployeeRepository not initialized');
        }

        const totalEmployees = await this.employeeRepository.count("status = 'active'");

        const stats = await this.attendanceRepository.query(`
            SELECT 
                COUNT(*) as checked_in,
                SUM(CASE WHEN check_out IS NOT NULL THEN 1 ELSE 0 END) as checked_out,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as on_time,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late,
                SUM(CASE WHEN status = 'remote' THEN 1 ELSE 0 END) as remote
            FROM attendances
            WHERE work_date = ?
        `, [today]);

        // Get employees on leave
        const onLeave = await this.getEmployeesOnLeave(today);

        const checkedIn = stats[0]?.checked_in || 0;

        return {
            total_employees: totalEmployees,
            checked_in: checkedIn,
            checked_out: stats[0]?.checked_out || 0,
            on_time: stats[0]?.on_time || 0,
            late: stats[0]?.late || 0,
            remote: stats[0]?.remote || 0,
            on_leave: onLeave.length,
            absent: totalEmployees - checkedIn - onLeave.length
        };
    }

    /**
     * Get monthly report
     */
    async getMonthlyReport(
        employeeId: number,
        month: number,
        year: number
    ): Promise<MonthlyReport> {
        const attendances = await this.getAttendanceByEmployee(employeeId, month, year);

        // Get employee info
        let employeeName = '';
        let departmentName = '';

        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(employeeId);
            if (employee) {
                employeeName = employee.full_name;
                departmentName = employee.department_id ? `Department ${employee.department_id}` : 'N/A';
            }
        }

        // Calculate stats
        const stats: AttendanceStats = {
            total_days: 0,
            present_days: 0,
            absent_days: 0,
            late_days: 0,
            early_leave_days: 0,
            remote_days: 0,
            holiday_days: 0,
            leave_days: 0,
            total_hours: 0,
            total_overtime: 0,
            average_hours_per_day: 0,
            attendance_rate: 0
        };

        const dailyRecords: DailyRecord[] = [];

        // Get number of days in month
        const daysInMonth = new Date(year, month, 0).getDate();

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const attendance = attendances.find(a => a.work_date === dateStr);

            if (attendance) {
                stats.total_days++;

                switch (attendance.status) {
                    case 'present':
                        stats.present_days++;
                        break;
                    case 'late':
                        stats.late_days++;
                        stats.present_days++;
                        break;
                    case 'early_leave':
                        stats.early_leave_days++;
                        stats.present_days++;
                        break;
                    case 'remote':
                        stats.remote_days++;
                        stats.present_days++;
                        break;
                    case 'holiday':
                        stats.holiday_days++;
                        break;
                    case 'leave':
                        stats.leave_days++;
                        break;
                    case 'absent':
                        stats.absent_days++;
                        break;
                }

                if (attendance.total_hours) {
                    stats.total_hours += attendance.total_hours;
                }
                if (attendance.overtime_hours) {
                    stats.total_overtime += attendance.overtime_hours;
                }

                dailyRecords.push({
                    date: dateStr,
                    check_in: attendance.check_in ? new Date(attendance.check_in).toLocaleTimeString() : '',
                    check_out: attendance.check_out ? new Date(attendance.check_out).toLocaleTimeString() : '',
                    total_hours: attendance.total_hours || 0,
                    overtime: attendance.overtime_hours || 0,
                    status: attendance.status || 'absent',
                    note: attendance.note || ''
                });
            } else {
                // Check if it's a weekend or holiday
                const date = new Date(year, month - 1, day);
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;

                if (!isWeekend) {
                    stats.absent_days++;
                    stats.total_days++;
                }

                dailyRecords.push({
                    date: dateStr,
                    check_in: '',
                    check_out: '',
                    total_hours: 0,
                    overtime: 0,
                    status: (isWeekend ? 'weekend' : 'absent') as AttendanceStatus,
                    note: isWeekend ? 'Weekend' : 'No record'
                });
            }
        }

        stats.average_hours_per_day = stats.total_days > 0
            ? stats.total_hours / stats.total_days
            : 0;
        stats.attendance_rate = stats.total_days > 0
            ? (stats.present_days / stats.total_days) * 100
            : 0;

        return {
            year,
            month,
            employee_id: employeeId,
            employee_name: employeeName,
            department_name: departmentName,
            stats,
            daily_records: dailyRecords
        };
    }

    /**
     * Get department monthly report
     */
    async getDepartmentMonthlyReport(
        departmentId: number,
        month: number,
        year: number
    ): Promise<any> {
        if (!this.employeeRepository) {
            throw new Error('EmployeeRepository not initialized');
        }

        const employees = await this.employeeRepository.findByCondition(
            'department_id = ? AND status = ?',
            [departmentId, 'active']
        );

        const reports: MonthlyReport[] = [];

        for (const employee of employees) {
            const report = await this.getMonthlyReport(employee.id, month, year);
            reports.push(report);
        }

        // Aggregate stats
        const aggregated = {
            department_id: departmentId,
            month,
            year,
            total_employees: employees.length,
            total_present_days: 0,
            total_late_days: 0,
            total_absent_days: 0,
            total_hours: 0,
            total_overtime: 0,
            average_attendance_rate: 0,
            employee_reports: reports
        };

        for (const report of reports) {
            aggregated.total_present_days += report.stats.present_days;
            aggregated.total_late_days += report.stats.late_days;
            aggregated.total_absent_days += report.stats.absent_days;
            aggregated.total_hours += report.stats.total_hours;
            aggregated.total_overtime += report.stats.total_overtime;
        }

        aggregated.average_attendance_rate = employees.length > 0
            ? (aggregated.total_present_days / (employees.length * 22)) * 100
            : 0;

        return aggregated;
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Get employee statistics
     */
    async getEmployeeStats(
        employeeId: number,
        startDate: string,
        endDate: string
    ): Promise<AttendanceStats> {
        const attendances = await this.getAttendanceByDateRange(employeeId, startDate, endDate);

        const stats: AttendanceStats = {
            total_days: attendances.length,
            present_days: 0,
            absent_days: 0,
            late_days: 0,
            early_leave_days: 0,
            remote_days: 0,
            holiday_days: 0,
            leave_days: 0,
            total_hours: 0,
            total_overtime: 0,
            average_hours_per_day: 0,
            attendance_rate: 0
        };

        for (const attendance of attendances) {
            switch (attendance.status) {
                case 'present':
                    stats.present_days++;
                    break;
                case 'late':
                    stats.late_days++;
                    stats.present_days++;
                    break;
                case 'early_leave':
                    stats.early_leave_days++;
                    stats.present_days++;
                    break;
                case 'remote':
                    stats.remote_days++;
                    stats.present_days++;
                    break;
                case 'holiday':
                    stats.holiday_days++;
                    break;
                case 'leave':
                    stats.leave_days++;
                    break;
                case 'absent':
                    stats.absent_days++;
                    break;
            }

            stats.total_hours += attendance.total_hours || 0;
            stats.total_overtime += attendance.overtime_hours || 0;
        }

        stats.average_hours_per_day = stats.total_days > 0
            ? stats.total_hours / stats.total_days
            : 0;
        stats.attendance_rate = stats.total_days > 0
            ? (stats.present_days / stats.total_days) * 100
            : 0;

        return stats;
    }

    /**
     * Get company-wide statistics
     */
    async getCompanyStats(startDate: string, endDate: string): Promise<any> {
        const query = `
            SELECT 
                COUNT(DISTINCT employee_id) as total_employees,
                COUNT(*) as total_records,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent,
                SUM(CASE WHEN status = 'remote' THEN 1 ELSE 0 END) as remote,
                SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END) as leave,
                SUM(total_hours) as total_hours,
                SUM(overtime_hours) as total_overtime,
                AVG(total_hours) as avg_hours_per_day
            FROM attendances
            WHERE work_date BETWEEN ? AND ?
        `;

        const result = await this.attendanceRepository.query(query, [startDate, endDate]);

        const stats = result[0];
        stats.attendance_rate = stats.total_records > 0
            ? ((stats.present + stats.remote) / stats.total_records) * 100
            : 0;

        return stats;
    }

    /**
     * Get top performers (least absences, most overtime)
     */
    async getTopPerformers(
        startDate: string,
        endDate: string,
        limit: number = 10
    ): Promise<any[]> {
        const query = `
            SELECT 
                e.id,
                e.full_name,
                e.employee_code,
                d.name as department_name,
                COUNT(a.id) as total_days,
                SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_days,
                SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) as late_days,
                SUM(a.total_hours) as total_hours,
                SUM(a.overtime_hours) as total_overtime,
                ROUND(AVG(a.total_hours), 2) as avg_hours_per_day
            FROM employees e
            JOIN attendances a ON e.id = a.employee_id
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE a.work_date BETWEEN ? AND ?
            GROUP BY e.id, e.full_name, e.employee_code, d.name
            ORDER BY absent_days ASC, total_overtime DESC
            LIMIT ?
        `;

        return this.attendanceRepository.query(query, [startDate, endDate, limit]);
    }

    // ==================== LEAVE INTEGRATION ====================

    /**
     * Check if employee is on leave
     */
    private async isEmployeeOnLeave(employeeId: number, date: string): Promise<boolean> {
        if (!this.leaveRepository) return false;

        const leaves = await this.leaveRepository.findByCondition(
            'employee_id = ? AND status = ? AND start_date <= ? AND end_date >= ?',
            [employeeId, 'approved', date, date]
        );

        return leaves.length > 0;
    }

    /**
     * Get employees on leave today
     */
    async getEmployeesOnLeave(date?: string): Promise<any[]> {
        const targetDate = date || new Date().toISOString().split('T')[0];

        if (!this.leaveRepository) return [];

        const query = `
            SELECT 
                e.id,
                e.full_name,
                e.employee_code,
                d.name as department_name,
                l.leave_type,
                l.reason
            FROM leaves l
            JOIN employees e ON l.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE l.status = 'approved'
            AND l.start_date <= ? AND l.end_date >= ?
        `;

        return this.attendanceRepository.query(query, [targetDate, targetDate]);
    }

    /**
     * Auto mark absent for employees who didn't check in
     */
    async autoMarkAbsent(date?: string): Promise<number> {
        const targetDate = date || new Date().toISOString().split('T')[0];
        const currentHour = new Date().getHours();

        // Only run after 10 AM
        if (currentHour < 10 && !date) {
            return 0;
        }

        if (!this.employeeRepository) return 0;

        const employees = await this.employeeRepository.findByCondition("status = 'active'");
        let markedCount = 0;

        for (const employee of employees) {
            const existing = await this.attendanceRepository.findOneByCondition(
                'employee_id = ? AND work_date = ?',
                [employee.id, targetDate]
            );

            if (!existing) {
                const isOnLeave = await this.isEmployeeOnLeave(employee.id, targetDate);

                if (!isOnLeave) {
                    await this.attendanceRepository.create({
                        employee_id: employee.id,
                        work_date: targetDate,
                        status: 'absent',
                        note: 'Auto-marked absent',
                        created_at: new Date().toISOString()
                    });
                    markedCount++;
                }
            }
        }

        return markedCount;
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export attendance data to CSV
     */
    async exportToCsv(
        employeeId: number,
        startDate: string,
        endDate: string
    ): Promise<string> {
        const attendances = await this.getAttendanceByDateRange(employeeId, startDate, endDate);

        if (attendances.length === 0) return '';

        const headers = ['Date', 'Check In', 'Check Out', 'Total Hours', 'Overtime', 'Status', 'Note'];
        const rows = attendances.map(a => [
            a.work_date,
            a.check_in ? new Date(a.check_in).toLocaleTimeString() : '',
            a.check_out ? new Date(a.check_out).toLocaleTimeString() : '',
            a.total_hours?.toString() || '0',
            a.overtime_hours?.toString() || '0',
            a.status || '',
            a.note || ''
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${cell}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Generate payroll data
     */
    async generatePayrollData(
        employeeId: number,
        month: number,
        year: number
    ): Promise<{
        employee_id: number;
        month: number;
        year: number;
        total_work_days: number;
        total_hours: number;
        total_overtime: number;
        absent_days: number;
        late_days: number;
        deduction_amount: number;
        overtime_amount: number;
    }> {
        const report = await this.getMonthlyReport(employeeId, month, year);

        const hourlyRate = 50000; // 50,000 VND per hour (example)
        const overtimeRate = hourlyRate * 1.5;
        const deductionPerAbsentDay = hourlyRate * 8;

        const overtimeAmount = report.stats.total_overtime * overtimeRate;
        const deductionAmount = (report.stats.absent_days * deductionPerAbsentDay) +
            (report.stats.late_days * (deductionPerAbsentDay / 4)); // 25% deduction for late

        return {
            employee_id: employeeId,
            month,
            year,
            total_work_days: report.stats.present_days,
            total_hours: report.stats.total_hours,
            total_overtime: report.stats.total_overtime,
            absent_days: report.stats.absent_days,
            late_days: report.stats.late_days,
            deduction_amount: Math.round(deductionAmount),
            overtime_amount: Math.round(overtimeAmount)
        };
    }
}

export default AttendanceService;