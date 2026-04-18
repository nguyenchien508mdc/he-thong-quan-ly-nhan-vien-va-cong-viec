// backend/src/services/leave.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { LeaveRepository } from '../repositories/leave.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { Leave } from '../types';

export interface CreateLeaveData {
    employeeId: number;
    leaveType: 'annual' | 'sick' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'other';
    startDate: string;
    endDate: string;
    reason?: string;
    attachments?: string;
    createdBy?: number;
}

export interface UpdateLeaveData extends Partial<CreateLeaveData> {
    status?: 'pending' | 'approved' | 'rejected' | 'cancelled';
    approvedBy?: number;
    approvedDate?: string;
    notes?: string;
}

export interface LeaveBalance {
    employee_id: number;
    employee_name: string;
    year: number;
    annual: {
        total: number;
        used: number;
        remaining: number;
    };
    sick: {
        total: number;
        used: number;
        remaining: number;
    };
    unpaid: {
        total: number;
        used: number;
        remaining: number;
    };
    maternity: {
        total: number;
        used: number;
        remaining: number;
    };
    paternity: {
        total: number;
        used: number;
        remaining: number;
    };
    bereavement: {
        total: number;
        used: number;
        remaining: number;
    };
}

export interface LeaveStats {
    total_requests: number;
    pending: number;
    approved: number;
    rejected: number;
    cancelled: number;
    by_type: Array<{ type: string; count: number }>;
    by_month: Array<{ month: number; year: number; count: number }>;
    total_days: number;
    average_days_per_request: number;
}

export class LeaveService extends BaseService<Leave> {
    constructor(
        private leaveRepository: LeaveRepository,
        private employeeRepository?: EmployeeRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(leaveRepository);
    }

    // ==================== LEAVE REQUEST MANAGEMENT ====================

    /**
     * Tạo đơn xin nghỉ phép mới
     */
    async createLeaveRequest(data: CreateLeaveData): Promise<Leave> {
        // Kiểm tra employee tồn tại
        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(data.employeeId);
            if (!employee) {
                throw new Error(`Employee with id ${data.employeeId} not found`);
            }
        }

        // Validate dates
        const startDate = new Date(data.startDate);
        const endDate = new Date(data.endDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (startDate < today) {
            throw new Error('Start date cannot be in the past');
        }

        if (endDate < startDate) {
            throw new Error('End date must be after start date');
        }

        // Calculate total days
        const totalDays = this.calculateTotalDays(data.startDate, data.endDate);

        if (totalDays <= 0) {
            throw new Error('Invalid date range');
        }

        // Check for overlapping leave requests
        const overlapping = await this.leaveRepository.checkOverlapLeave(
            data.employeeId,
            data.startDate,
            data.endDate
        );

        if (overlapping.length > 0) {
            throw new Error('Leave request overlaps with existing leave request');
        }

        // Check leave balance for annual leave
        if (data.leaveType === 'annual') {
            const balance = await this.getLeaveBalance(data.employeeId, new Date().getFullYear());
            if (totalDays > balance.annual.remaining) {
                throw new Error(`Insufficient annual leave balance. Only ${balance.annual.remaining} days remaining`);
            }
        }

        // Create leave request
        const leaveId = await this.leaveRepository.create({
            employee_id: data.employeeId,
            leave_type: data.leaveType,
            start_date: data.startDate,
            end_date: data.endDate,
            total_days: totalDays,
            reason: data.reason,
            attachments: data.attachments,
            status: 'pending',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });

        const newLeave = await this.leaveRepository.findById(leaveId);

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'CREATE_LEAVE_REQUEST',
                entity_type: 'leave',
                entity_id: leaveId,
                new_values: JSON.stringify(data)
            });
        }

        // Send notification to manager
        await this.notifyManagerAboutLeave(newLeave!);

        return newLeave!;
    }

    /**
     * Cập nhật đơn xin nghỉ phép
     */
    async updateLeaveRequest(id: number, data: UpdateLeaveData, updatedBy?: number): Promise<Leave | null> {
        const oldLeave = await this.leaveRepository.findById(id);
        if (!oldLeave) {
            throw new Error('Leave request not found');
        }

        // Can only update pending requests
        if (oldLeave.status !== 'pending' && data.status !== 'cancelled') {
            throw new Error('Only pending leave requests can be updated');
        }

        // Validate dates if changed
        let totalDays = oldLeave.total_days;
        if (data.startDate || data.endDate) {
            const startDate = data.startDate || oldLeave.start_date;
            const endDate = data.endDate || oldLeave.end_date;

            if (new Date(startDate) > new Date(endDate)) {
                throw new Error('End date must be after start date');
            }

            totalDays = this.calculateTotalDays(startDate, endDate);
        }

        // Check balance if changing to annual leave
        const leaveType = data.leaveType || oldLeave.leave_type;
        if (leaveType === 'annual' && data.startDate && data.endDate) {
            const balance = await this.getLeaveBalance(oldLeave.employee_id, new Date().getFullYear());
            if (totalDays > balance.annual.remaining) {
                throw new Error(`Insufficient annual leave balance`);
            }
        }

        // Prepare update data
        const updateData: any = {
            updated_at: new Date().toISOString()
        };

        if (data.leaveType !== undefined) updateData.leave_type = data.leaveType;
        if (data.startDate !== undefined) updateData.start_date = data.startDate;
        if (data.endDate !== undefined) updateData.end_date = data.endDate;
        if (data.reason !== undefined) updateData.reason = data.reason;
        if (data.attachments !== undefined) updateData.attachments = data.attachments;
        if (data.status !== undefined) updateData.status = data.status;
        if (data.approvedBy !== undefined) updateData.approved_by = data.approvedBy;
        if (data.approvedDate !== undefined) updateData.approved_date = data.approvedDate;
        if (data.notes !== undefined) updateData.notes = data.notes;

        if (totalDays !== oldLeave.total_days) {
            updateData.total_days = totalDays;
        }

        const updated = await this.leaveRepository.update(id, updateData);

        if (!updated) {
            throw new Error('Failed to update leave request');
        }

        const updatedLeave = await this.leaveRepository.findById(id);

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_LEAVE_REQUEST',
                'leave',
                id,
                oldLeave,
                { ...oldLeave, ...updateData }
            );
        }

        return updatedLeave;
    }

    /**
     * Hủy đơn xin nghỉ phép
     */
    async cancelLeaveRequest(id: number, reason?: string, cancelledBy?: number): Promise<Leave | null> {
        const leave = await this.leaveRepository.findById(id);
        if (!leave) {
            throw new Error('Leave request not found');
        }

        if (leave.status === 'approved') {
            throw new Error('Cannot cancel an approved leave request');
        }

        if (leave.status === 'cancelled') {
            throw new Error('Leave request is already cancelled');
        }

        const updated = await this.leaveRepository.update(id, {
            status: 'cancelled',
            notes: reason ? `Cancelled: ${reason}` : leave.notes,
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to cancel leave request');
        }

        const cancelledLeave = await this.leaveRepository.findById(id);

        // Send notification
        if (this.notificationService) {
            await this.notificationService.sendToUser({
                userId: leave.employee_id,
                title: 'Leave Request Cancelled',
                content: `Your leave request from ${leave.start_date} to ${leave.end_date} has been cancelled. Reason: ${reason || 'Not specified'}`,
                type: 'warning'
            });
        }

        // Log activity
        if (this.activityLogService && cancelledBy) {
            await this.activityLogService.log({
                user_id: cancelledBy,
                action: 'CANCEL_LEAVE_REQUEST',
                entity_type: 'leave',
                entity_id: id,
                old_values: JSON.stringify({ status: leave.status }),
                new_values: JSON.stringify({ status: 'cancelled', reason })
            });
        }

        return cancelledLeave;
    }

    // ==================== APPROVAL WORKFLOW ====================

    /**
     * Duyệt đơn xin nghỉ phép
     */
    async approveLeaveRequest(id: number, approverId: number, comments?: string): Promise<Leave | null> {
        const leave = await this.leaveRepository.findById(id);
        if (!leave) {
            throw new Error('Leave request not found');
        }

        if (leave.status !== 'pending') {
            throw new Error(`Cannot approve leave request with status: ${leave.status}`);
        }

        // Check balance again for annual leave
        if (leave.leave_type === 'annual') {
            const balance = await this.getLeaveBalance(leave.employee_id, new Date().getFullYear());
            if (leave.total_days > balance.annual.remaining) {
                throw new Error(`Insufficient annual leave balance. Only ${balance.annual.remaining} days remaining`);
            }
        }

        const updated = await this.leaveRepository.approveLeave(id, approverId);

        if (!updated) {
            throw new Error('Failed to approve leave request');
        }

        const approvedLeave = await this.leaveRepository.findById(id);

        // Send notification to employee
        if (this.notificationService) {
            await this.notificationService.notifyLeaveApproved(
                leave.employee_id,
                id,
                leave.start_date,
                leave.end_date
            );
        }

        // Log activity
        if (this.activityLogService) {
            await this.activityLogService.log({
                user_id: approverId,
                action: 'APPROVE_LEAVE_REQUEST',
                entity_type: 'leave',
                entity_id: id,
                old_values: JSON.stringify({ status: leave.status }),
                new_values: JSON.stringify({ status: 'approved', comments })
            });
        }

        return approvedLeave;
    }

    /**
     * Từ chối đơn xin nghỉ phép
     */
    async rejectLeaveRequest(id: number, approverId: number, reason: string): Promise<Leave | null> {
        const leave = await this.leaveRepository.findById(id);
        if (!leave) {
            throw new Error('Leave request not found');
        }

        if (leave.status !== 'pending') {
            throw new Error(`Cannot reject leave request with status: ${leave.status}`);
        }

        const updated = await this.leaveRepository.rejectLeave(id, approverId, reason);

        if (!updated) {
            throw new Error('Failed to reject leave request');
        }

        const rejectedLeave = await this.leaveRepository.findById(id);

        // Send notification to employee
        if (this.notificationService) {
            await this.notificationService.notifyLeaveRejected(
                leave.employee_id,
                id,
                leave.start_date,
                leave.end_date,
                reason
            );
        }

        // Log activity
        if (this.activityLogService) {
            await this.activityLogService.log({
                user_id: approverId,
                action: 'REJECT_LEAVE_REQUEST',
                entity_type: 'leave',
                entity_id: id,
                old_values: JSON.stringify({ status: leave.status }),
                new_values: JSON.stringify({ status: 'rejected', reason })
            });
        }

        return rejectedLeave;
    }

    /**
     * Duyệt hàng loạt đơn xin nghỉ phép
     */
    async bulkApprove(ids: number[], approverId: number): Promise<{ success: number; failed: number }> {
        let success = 0;
        let failed = 0;

        for (const id of ids) {
            try {
                await this.approveLeaveRequest(id, approverId);
                success++;
            } catch (error) {
                failed++;
            }
        }

        return { success, failed };
    }

    /**
     * Từ chối hàng loạt đơn xin nghỉ phép
     */
    async bulkReject(ids: number[], approverId: number, reason: string): Promise<{ success: number; failed: number }> {
        let success = 0;
        let failed = 0;

        for (const id of ids) {
            try {
                await this.rejectLeaveRequest(id, approverId, reason);
                success++;
            } catch (error) {
                failed++;
            }
        }

        return { success, failed };
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy danh sách đơn nghỉ phép của nhân viên
     */
    async getLeavesByEmployee(employeeId: number, year?: number): Promise<Leave[]> {
        if (year) {
            const startDate = `${year}-01-01`;
            const endDate = `${year}-12-31`;
            return this.leaveRepository.findLeavesByDateRange(employeeId, startDate, endDate);
        }
        return this.leaveRepository.findByEmployee(employeeId);
    }

    /**
     * Lấy danh sách đơn nghỉ phép theo trạng thái
     */
    async getLeavesByStatus(status: string): Promise<Leave[]> {
        return this.leaveRepository.findByStatus(status);
    }

    /**
     * Lấy danh sách đơn nghỉ phép đang chờ duyệt
     */
    async getPendingLeaves(): Promise<Leave[]> {
        return this.leaveRepository.findPendingLeaves();
    }

    /**
     * Lấy danh sách đơn nghỉ phép trong khoảng thời gian
     */
    async getLeavesByDateRange(startDate: string, endDate: string): Promise<Leave[]> {
        return this.leaveRepository.findLeavesByDateRange(undefined, startDate, endDate);
    }

    /**
     * Lấy danh sách nhân viên đang nghỉ phép hôm nay
     */
    async getEmployeesOnLeaveToday(): Promise<any[]> {
        const today = new Date().toISOString().split('T')[0];
        const leaves = await this.leaveRepository.findByCondition(
            `status IN ('pending', 'approved') AND start_date <= ? AND end_date >= ?`,
            [today, today]
        );

        const employees: any[] = [];
        for (const leave of leaves) {
            if (this.employeeRepository) {
                const employee = await this.employeeRepository.findById(leave.employee_id);
                if (employee) {
                    employees.push({
                        ...employee,
                        leave_type: leave.leave_type,
                        leave_reason: leave.reason,
                        start_date: leave.start_date,
                        end_date: leave.end_date
                    });
                }
            }
        }

        return employees;
    }

    /**
     * Lấy danh sách đơn nghỉ phép chi tiết (kèm thông tin nhân viên)
     */
    async getLeavesWithDetails(filters?: {
        status?: string;
        departmentId?: number;
        fromDate?: string;
        toDate?: string;
    }): Promise<any[]> {
        let query = `
            SELECT 
                l.*,
                e.full_name as employee_name,
                e.employee_code,
                e.email as employee_email,
                e.department_id,
                d.name as department_name,
                app.full_name as approved_by_name,
                creator.full_name as created_by_name
            FROM leaves l
            LEFT JOIN employees e ON l.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN employees app ON l.approved_by = app.id
            LEFT JOIN employees creator ON l.created_by = creator.id
            WHERE 1=1
        `;

        const params: any[] = [];

        if (filters?.status) {
            query += ` AND l.status = ?`;
            params.push(filters.status);
        }

        if (filters?.departmentId) {
            query += ` AND e.department_id = ?`;
            params.push(filters.departmentId);
        }

        if (filters?.fromDate) {
            query += ` AND l.start_date >= ?`;
            params.push(filters.fromDate);
        }

        if (filters?.toDate) {
            query += ` AND l.end_date <= ?`;
            params.push(filters.toDate);
        }

        query += ` ORDER BY l.created_at DESC`;

        return this.leaveRepository.query(query, params);
    }

    /**
     * Tìm kiếm đơn nghỉ phép nâng cao
     */
    async searchLeaves(filters: {
        employeeId?: number;
        leaveType?: string;
        status?: string;
        fromDate?: string;
        toDate?: string;
        keyword?: string;
    }): Promise<Leave[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.employeeId) {
            conditions.push('employee_id = ?');
            params.push(filters.employeeId);
        }

        if (filters.leaveType) {
            conditions.push('leave_type = ?');
            params.push(filters.leaveType);
        }

        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.fromDate) {
            conditions.push('start_date >= ?');
            params.push(filters.fromDate);
        }

        if (filters.toDate) {
            conditions.push('end_date <= ?');
            params.push(filters.toDate);
        }

        if (filters.keyword) {
            conditions.push('(reason LIKE ? OR notes LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.leaveRepository.findByCondition(conditionString, params, 'created_at DESC');
    }

    // ==================== LEAVE BALANCE ====================

    /**
     * Lấy số ngày nghỉ phép còn lại của nhân viên
     */
    async getLeaveBalance(employeeId: number, year: number): Promise<LeaveBalance> {
        // Get employee info
        let employeeName = '';
        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(employeeId);
            if (employee) {
                employeeName = employee.full_name;
            }
        }

        // Get all approved leaves in the year
        const startDate = `${year}-01-01`;
        const endDate = `${year}-12-31`;
        const approvedLeaves = await this.leaveRepository.findLeavesByDateRange(employeeId, startDate, endDate);
        const approvedLeavesApproved = approvedLeaves.filter(l => l.status === 'approved');

        // Calculate used days by type
        const used = {
            annual: 0,
            sick: 0,
            unpaid: 0,
            maternity: 0,
            paternity: 0,
            bereavement: 0
        };

        for (const leave of approvedLeavesApproved) {
            switch (leave.leave_type) {
                case 'annual':
                    used.annual += leave.total_days;
                    break;
                case 'sick':
                    used.sick += leave.total_days;
                    break;
                case 'unpaid':
                    used.unpaid += leave.total_days;
                    break;
                case 'maternity':
                    used.maternity += leave.total_days;
                    break;
                case 'paternity':
                    used.paternity += leave.total_days;
                    break;
                case 'bereavement':
                    used.bereavement += leave.total_days;
                    break;
            }
        }

        // Define entitlements (có thể lấy từ config hoặc database)
        const entitlements = {
            annual: this.getAnnualLeaveEntitlement(employeeId, year),
            sick: 30, // 30 days per year
            unpaid: 0, // No limit, but needs approval
            maternity: 180, // 6 months
            paternity: 5, // 5 days
            bereavement: 3 // 3 days
        };

        return {
            employee_id: employeeId,
            employee_name: employeeName,
            year: year,
            annual: {
                total: entitlements.annual,
                used: used.annual,
                remaining: Math.max(0, entitlements.annual - used.annual)
            },
            sick: {
                total: entitlements.sick,
                used: used.sick,
                remaining: Math.max(0, entitlements.sick - used.sick)
            },
            unpaid: {
                total: entitlements.unpaid,
                used: used.unpaid,
                remaining: 0
            },
            maternity: {
                total: entitlements.maternity,
                used: used.maternity,
                remaining: Math.max(0, entitlements.maternity - used.maternity)
            },
            paternity: {
                total: entitlements.paternity,
                used: used.paternity,
                remaining: Math.max(0, entitlements.paternity - used.paternity)
            },
            bereavement: {
                total: entitlements.bereavement,
                used: used.bereavement,
                remaining: Math.max(0, entitlements.bereavement - used.bereavement)
            }
        };
    }

    /**
     * Tính số ngày nghỉ phép năm được hưởng
     */
    private getAnnualLeaveEntitlement(employeeId: number, year: number): number {
        // TODO: Implement logic based on:
        // - Years of service
        // - Contract type
        // - Company policy
        // Default: 12 days per year
        return 12;
    }

    /**
     * Tính số ngày nghỉ (trừ thứ 7, CN nếu cấu hình)
     */
    private calculateTotalDays(startDate: string, endDate: string, excludeWeekends: boolean = true): number {
        const start = new Date(startDate);
        const end = new Date(endDate);
        let days = 0;

        const current = new Date(start);
        while (current <= end) {
            const dayOfWeek = current.getDay();
            if (!excludeWeekends || (dayOfWeek !== 0 && dayOfWeek !== 6)) {
                days++;
            }
            current.setDate(current.getDate() + 1);
        }

        return days;
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê nghỉ phép tổng quan
     */
    async getLeaveStats(year?: number): Promise<LeaveStats> {
        const targetYear = year || new Date().getFullYear();
        const startDate = `${targetYear}-01-01`;
        const endDate = `${targetYear}-12-31`;

        const leaves = await this.leaveRepository.findLeavesByDateRange(undefined, startDate, endDate);

        const stats: LeaveStats = {
            total_requests: leaves.length,
            pending: leaves.filter(l => l.status === 'pending').length,
            approved: leaves.filter(l => l.status === 'approved').length,
            rejected: leaves.filter(l => l.status === 'rejected').length,
            cancelled: leaves.filter(l => l.status === 'cancelled').length,
            by_type: [],
            by_month: [],
            total_days: 0,
            average_days_per_request: 0
        };

        // By type
        const typeMap = new Map<string, number>();
        let totalDays = 0;

        for (const leave of leaves) {
            typeMap.set(leave.leave_type, (typeMap.get(leave.leave_type) || 0) + 1);
            if (leave.status === 'approved') {
                totalDays += leave.total_days;
            }
        }

        stats.by_type = Array.from(typeMap.entries()).map(([type, count]) => ({ type, count }));
        stats.total_days = totalDays;
        stats.average_days_per_request = stats.approved > 0 ? totalDays / stats.approved : 0;

        // By month
        const monthMap = new Map<string, { month: number; year: number; count: number }>();
        for (const leave of leaves) {
            const date = new Date(leave.start_date);
            const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
            const existing = monthMap.get(key);
            if (existing) {
                existing.count++;
            } else {
                monthMap.set(key, {
                    month: date.getMonth() + 1,
                    year: date.getFullYear(),
                    count: 1
                });
            }
        }

        stats.by_month = Array.from(monthMap.values()).sort((a, b) => {
            if (a.year !== b.year) return a.year - b.year;
            return a.month - b.month;
        });

        return stats;
    }

    /**
     * Lấy thống kê nghỉ phép theo phòng ban
     */
    async getLeaveStatsByDepartment(departmentId: number, year?: number): Promise<any> {
        const targetYear = year || new Date().getFullYear();
        const startDate = `${targetYear}-01-01`;
        const endDate = `${targetYear}-12-31`;

        const query = `
            SELECT 
                e.department_id,
                d.name as department_name,
                COUNT(l.id) as total_requests,
                SUM(CASE WHEN l.status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN l.status = 'approved' THEN 1 ELSE 0 END) as approved,
                SUM(CASE WHEN l.status = 'rejected' THEN 1 ELSE 0 END) as rejected,
                SUM(CASE WHEN l.status = 'approved' THEN l.total_days ELSE 0 END) as total_days_used
            FROM leaves l
            JOIN employees e ON l.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            WHERE l.start_date >= ? AND l.end_date <= ?
            AND e.department_id = ?
            GROUP BY e.department_id, d.name
        `;

        const result = await this.leaveRepository.query(query, [startDate, endDate, departmentId]);
        return result[0] || null;
    }

    /**
     * Lấy danh sách nhân viên sắp hết ngày nghỉ phép
     */
    async getEmployeesLowOnLeave(threshold: number = 5, year?: number): Promise<any[]> {
        const targetYear = year || new Date().getFullYear();
        const employees = await this.employeeRepository?.findAll() || [];
        const result: any[] = [];

        for (const employee of employees) {
            const balance = await this.getLeaveBalance(employee.id, targetYear);
            if (balance.annual.remaining <= threshold) {
                result.push({
                    employee_id: employee.id,
                    employee_name: employee.full_name,
                    employee_code: employee.employee_code,
                    remaining_days: balance.annual.remaining,
                    total_days: balance.annual.total,
                    used_days: balance.annual.used
                });
            }
        }

        return result.sort((a, b) => a.remaining_days - b.remaining_days);
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export danh sách nghỉ phép ra CSV
     */
    async exportToCsv(year?: number): Promise<string> {
        const targetYear = year || new Date().getFullYear();
        const leaves = await this.getLeavesWithDetails({
            fromDate: `${targetYear}-01-01`,
            toDate: `${targetYear}-12-31`
        });

        if (leaves.length === 0) return '';

        const headers = [
            'ID', 'Employee Name', 'Employee Code', 'Department', 'Leave Type',
            'Start Date', 'End Date', 'Total Days', 'Reason', 'Status',
            'Approved By', 'Approved Date', 'Created At'
        ];

        const rows = leaves.map(leave => [
            leave.id,
            leave.employee_name,
            leave.employee_code,
            leave.department_name || '',
            leave.leave_type,
            leave.start_date,
            leave.end_date,
            leave.total_days,
            leave.reason || '',
            leave.status,
            leave.approved_by_name || '',
            leave.approved_date || '',
            leave.created_at
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Lấy danh sách đơn nghỉ phép có phân trang
     */
    async getPaginatedLeaves(
        page: number = 1,
        limit: number = 20,
        filters?: any
    ): Promise<PaginateResult<Leave>> {
        let condition = '1';
        const params: any[] = [];

        if (filters?.employeeId) {
            condition += ' AND employee_id = ?';
            params.push(filters.employeeId);
        }

        if (filters?.status) {
            condition += ' AND status = ?';
            params.push(filters.status);
        }

        if (filters?.leaveType) {
            condition += ' AND leave_type = ?';
            params.push(filters.leaveType);
        }

        if (filters?.fromDate) {
            condition += ' AND start_date >= ?';
            params.push(filters.fromDate);
        }

        if (filters?.toDate) {
            condition += ' AND end_date <= ?';
            params.push(filters.toDate);
        }

        return this.paginate({
            page,
            limit,
            condition,
            params,
            orderBy: 'created_at DESC'
        });
    }

    // ==================== HELPER METHODS ====================

    /**
     * Gửi thông báo cho manager về đơn nghỉ phép mới
     */
    private async notifyManagerAboutLeave(leave: Leave): Promise<void> {
        if (!this.notificationService || !this.employeeRepository) return;

        // Get employee info
        const employee = await this.employeeRepository.findById(leave.employee_id);
        if (!employee) return;

        // Get manager
        const managerId = employee.manager_id;
        if (!managerId) return;

        await this.notificationService.notifyNewLeaveRequest(
            managerId,
            employee.full_name,
            leave.id,
            leave.start_date,
            leave.end_date
        );
    }

    /**
     * Kiểm tra xem nhân viên có đang trong thời gian nghỉ phép không
     */
    async isEmployeeOnLeave(employeeId: number, date: string): Promise<boolean> {
        const leaves = await this.leaveRepository.checkOverlapLeave(employeeId, date, date);
        const approvedLeaves = leaves.filter(l => l.status === 'approved');
        return approvedLeaves.length > 0;
    }

    /**
     * Lấy lịch nghỉ phép của phòng ban trong tháng
     */
    async getDepartmentLeaveCalendar(departmentId: number, month: number, year: number): Promise<any[]> {
        const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
        const lastDay = new Date(year, month, 0).getDate();
        const endDate = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

        const query = `
            SELECT 
                l.*,
                e.full_name as employee_name,
                e.employee_code
            FROM leaves l
            JOIN employees e ON l.employee_id = e.id
            WHERE e.department_id = ?
            AND l.status = 'approved'
            AND l.start_date <= ? AND l.end_date >= ?
            ORDER BY l.start_date
        `;

        return this.leaveRepository.query(query, [departmentId, endDate, startDate]);
    }
}

export default LeaveService;