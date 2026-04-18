// backend/src/services/assignment.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { AssignmentRepository } from '../repositories/assignment.repository';
import { TaskRepository } from '../repositories/task.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { Assignment, AssignmentRole } from '../types';

export interface CreateAssignmentData {
    taskId: number;
    employeeId: number;
    role?: 'leader' | 'member' | 'reviewer' | 'supporter' | 'observer';
    assignedBy?: number;
    startDate?: string;
    endDate?: string;
    plannedHours?: number;
    notes?: string;
}

interface EmployeePerformance {
    assignment: {
        employee_id: number;
        [key: string]: any;
    };
    stats: {
        updates_count: number;
        total_hours: number;
        latest_progress: number;
    };
}

export interface AssignmentStats {
    total_assignments: number;
    active_assignments: number;
    completed_assignments: number;
    cancelled_assignments: number;
    by_role: Array<{ role: string; count: number }>;
    by_task: Array<{ task_id: number; task_title: string; count: number }>;
    by_employee: Array<{ employee_id: number; employee_name: string; count: number }>;
}

export class AssignmentService extends BaseService<Assignment> {
    constructor(
        private assignmentRepository: AssignmentRepository,
        private taskRepository?: TaskRepository,
        private employeeRepository?: EmployeeRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(assignmentRepository);
    }

    // ==================== ASSIGNMENT MANAGEMENT ====================

    /**
     * Tạo phân công mới
     */
    async createAssignment(data: CreateAssignmentData): Promise<Assignment> {
        // Validate task exists
        if (this.taskRepository) {
            const task = await this.taskRepository.findById(data.taskId);
            if (!task) {
                throw new Error(`Task with id ${data.taskId} not found`);
            }
        }

        // Validate employee exists
        if (this.employeeRepository) {
            const employee = await this.employeeRepository.findById(data.employeeId);
            if (!employee) {
                throw new Error(`Employee with id ${data.employeeId} not found`);
            }
        }

        // Check for duplicate assignment (same task, employee, role)
        const existing = await this.assignmentRepository.findOneByCondition(
            'task_id = ? AND employee_id = ? AND role = ?',
            [data.taskId, data.employeeId, data.role || 'member']
        );

        if (existing) {
            throw new Error('Assignment already exists for this task, employee, and role');
        }

        // Create assignment
        const assignmentId = await this.assignmentRepository.create({
            task_id: data.taskId,
            employee_id: data.employeeId,
            role: data.role || 'member',
            assigned_by: data.assignedBy,
            start_date: data.startDate || new Date().toISOString(),
            end_date: data.endDate,
            planned_hours: data.plannedHours,
            notes: data.notes,
            status: 'active',
            assigned_date: new Date().toISOString()
        });

        const newAssignment = await this.assignmentRepository.findById(assignmentId);

        // Send notification to employee
        if (this.notificationService && newAssignment) {
            await this.notificationService.sendToUser({
                userId: data.employeeId,
                title: 'New Assignment',
                content: `You have been assigned as ${data.role || 'member'} to task #${data.taskId}`,
                type: 'task', // hợp lệ
                link: `/tasks/${data.taskId}`
            });
        }

        // Log activity
        if (this.activityLogService && data.assignedBy) {
            await this.activityLogService.log({
                user_id: data.assignedBy,
                action: 'CREATE_ASSIGNMENT',
                entity_type: 'assignment',
                entity_id: assignmentId,
                new_values: JSON.stringify(data)
            });
        }

        return newAssignment!;
    }

    /**
     * Tạo nhiều phân công cùng lúc
     */
    async createBulkAssignments(assignments: CreateAssignmentData[]): Promise<{
        success: Assignment[];
        failed: { data: CreateAssignmentData; error: string }[];
    }> {
        const success: Assignment[] = [];
        const failed: { data: CreateAssignmentData; error: string }[] = [];

        for (const assignment of assignments) {
            try {
                const created = await this.createAssignment(assignment);
                success.push(created);
            } catch (error: any) {
                failed.push({
                    data: assignment,
                    error: error.message
                });
            }
        }

        return { success, failed };
    }

    /**
     * Cập nhật phân công
     */
    async updateAssignment(
        id: number,
        data: Partial<Assignment>,
        updatedBy?: number
    ): Promise<Assignment | null> {
        const oldAssignment = await this.assignmentRepository.findById(id);
        if (!oldAssignment) {
            throw new Error('Assignment not found');
        }

        // Validate status transition
        if (data.status && !this.isValidStatusTransition(oldAssignment.status, data.status)) {
            throw new Error(`Invalid status transition from ${oldAssignment.status} to ${data.status}`);
        }

        const updated = await this.assignmentRepository.update(id, {
            ...data,
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to update assignment');
        }

        const updatedAssignment = await this.assignmentRepository.findById(id);

        // Send notification for status change
        if (this.notificationService && data.status && data.status !== oldAssignment.status) {
            await this.notifyStatusChange(oldAssignment, updatedAssignment!, updatedBy);
        }

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_ASSIGNMENT',
                'assignment',
                id,
                oldAssignment,
                { ...oldAssignment, ...data }
            );
        }

        return updatedAssignment;
    }

    /**
     * Xóa phân công
     */
    async deleteAssignment(id: number, deletedBy?: number): Promise<boolean> {
        const assignment = await this.assignmentRepository.findById(id);
        if (!assignment) {
            throw new Error('Assignment not found');
        }

        const deleted = await this.assignmentRepository.delete(id);

        // Send notification
        if (this.notificationService && deleted) {
            await this.notificationService.sendToUser({
                userId: assignment.employee_id,
                title: 'Assignment Removed',
                content: `You have been removed from task #${assignment.task_id}`,
                type: 'warning', // hợp lệ
                link: `/tasks/${assignment.task_id}`
            });
        }

        // Log activity
        if (this.activityLogService && deletedBy && deleted) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_ASSIGNMENT',
                entity_type: 'assignment',
                entity_id: id,
                old_values: JSON.stringify(assignment)
            });
        }

        return deleted;
    }

    // ==================== STATUS MANAGEMENT ====================

    /**
     * Complete assignment
     */
    async completeAssignment(id: number, completedBy?: number): Promise<Assignment | null> {
        return this.updateAssignment(id, {
            status: 'completed',
            end_date: new Date().toISOString()
        }, completedBy);
    }

    /**
     * Cancel assignment
     */
    async cancelAssignment(id: number, reason?: string, cancelledBy?: number): Promise<Assignment | null> {
        const assignment = await this.assignmentRepository.findById(id);
        if (!assignment) {
            throw new Error('Assignment not found');
        }

        return this.updateAssignment(id, {
            status: 'cancelled',
            notes: reason ? `${assignment.notes || ''}\nCancelled: ${reason}` : assignment.notes
        }, cancelledBy);
    }

    /**
     * Reactivate assignment
     */
    async reactivateAssignment(id: number, reactivatedBy?: number): Promise<Assignment | null> {
        const assignment = await this.assignmentRepository.findById(id);
        if (!assignment) {
            throw new Error('Assignment not found');
        }

        if (assignment.status !== 'cancelled') {
            throw new Error('Only cancelled assignments can be reactivated');
        }

        return this.updateAssignment(id, {
            status: 'active',
            updated_at: new Date().toISOString()
        }, reactivatedBy);
    }

    // ==================== ROLE MANAGEMENT ====================

    /**
     * Change role of assignment
     */
    async changeRole(id: number, newRole: string, changedBy?: number): Promise<Assignment | null> {
        const assignment = await this.assignmentRepository.findById(id);
        if (!assignment) {
            throw new Error('Assignment not found');
        }

        const oldRole = assignment.role;

        // Validate role
        const validRoles: AssignmentRole[] = ["leader", "member", "reviewer", "supporter", "observer"];
        if (!validRoles.includes(newRole as AssignmentRole)) {
            throw new Error(`Invalid role: ${newRole}`);
        }

        // Update assignment
        const updated = await this.updateAssignment(id, { role: newRole as AssignmentRole }, changedBy);

        // Send notification
        if (this.notificationService && updated) {
            await this.notificationService.sendToUser({
                userId: assignment.employee_id,
                title: 'Role Changed',
                content: `Your role for task #${assignment.task_id} has been changed from ${oldRole} to ${newRole}`,
                type: 'info',
                link: `/tasks/${assignment.task_id}`
            });
        }

        return updated;
    }

    /**
     * Set employee as task leader
     */
    async setTaskLeader(taskId: number, employeeId: number, assignedBy?: number): Promise<Assignment | null> {
        // Check if already assigned as leader
        const existingLeader = await this.assignmentRepository.findOneByCondition(
            'task_id = ? AND role = ?',
            [taskId, 'leader']
        );

        if (existingLeader) {
            // Remove old leader
            await this.updateAssignment(existingLeader.id, { role: 'member' }, assignedBy);
        }

        // Check if assignment exists
        let assignment = await this.assignmentRepository.findOneByCondition(
            'task_id = ? AND employee_id = ?',
            [taskId, employeeId]
        );

        if (assignment) {
            // Update existing assignment
            return this.updateAssignment(assignment.id, { role: 'leader' }, assignedBy);
        } else {
            // Create new assignment as leader
            return this.createAssignment({
                taskId,
                employeeId,
                role: 'leader',
                assignedBy
            });
        }
    }

    // ==================== QUERY METHODS ====================

    /**
     * Get assignments by task
     */
    async getAssignmentsByTask(taskId: number): Promise<Assignment[]> {
        return this.assignmentRepository.findByTask(taskId);
    }

    /**
     * Get assignments by employee
     */
    async getAssignmentsByEmployee(employeeId: number, status?: string): Promise<Assignment[]> {
        if (status) {
            return this.assignmentRepository.findByCondition(
                'employee_id = ? AND status = ?',
                [employeeId, status]
            );
        }
        return this.assignmentRepository.findByEmployee(employeeId);
    }

    /**
     * Get active assignments by employee
     */
    async getActiveAssignmentsByEmployee(employeeId: number): Promise<Assignment[]> {
        return this.assignmentRepository.findByCondition(
            'employee_id = ? AND status = ?',
            [employeeId, 'active']
        );
    }

    /**
     * Get task leader
     */
    async getTaskLeader(taskId: number): Promise<Assignment | null> {
        return this.assignmentRepository.getTaskLeader(taskId);
    }

    /**
     * Get team members for task
     */
    async getTaskTeam(taskId: number, excludeLeader: boolean = false): Promise<Assignment[]> {
        const condition = excludeLeader
            ? 'task_id = ? AND role != ?'
            : 'task_id = ?';

        const params = excludeLeader ? [taskId, 'leader'] : [taskId];

        return this.assignmentRepository.findByCondition(condition, params);
    }

    /**
     * Get assignments by role
     */
    async getAssignmentsByRole(role: string): Promise<Assignment[]> {
        return this.assignmentRepository.findByCondition('role = ?', [role]);
    }

    /**
     * Get assignments with details (join with employee and task)
     */
    async getAssignmentsWithDetails(assignmentId?: number): Promise<any[]> {
        let query = `
            SELECT 
                a.*,
                e.full_name as employee_name,
                e.email as employee_email,
                e.avatar_url,
                t.title as task_title,
                t.task_code,
                t.status as task_status,
                t.priority as task_priority,
                p.name as project_name,
                assigner.full_name as assigned_by_name
            FROM assignments a
            LEFT JOIN employees e ON a.employee_id = e.id
            LEFT JOIN tasks t ON a.task_id = t.id
            LEFT JOIN projects p ON t.project_id = p.id
            LEFT JOIN employees assigner ON a.assigned_by = assigner.id
        `;

        if (assignmentId) {
            query += ` WHERE a.id = ?`;
            const result = await this.assignmentRepository.query(query, [assignmentId]);
            return result[0];
        }

        query += ` ORDER BY a.assigned_date DESC`;
        return this.assignmentRepository.getAll(query);
    }

    /**
     * Get employee workload
     */
    async getEmployeeWorkload(employeeId: number): Promise<{
        total_assignments: number;
        active_assignments: number;
        total_planned_hours: number;
        assignments_by_role: any[];
        upcoming_deadlines: any[];
    }> {
        const assignments = await this.getActiveAssignmentsByEmployee(employeeId);

        const totalPlannedHours = assignments.reduce((sum, a) => sum + (a.planned_hours || 0), 0);

        const byRole = assignments.reduce((acc: any, a) => {
            const role = a.role || 'member';
            acc[role] = (acc[role] || 0) + 1;
            return acc;
        }, {});

        // Get upcoming deadlines
        const deadlinesQuery = `
            SELECT 
                a.id,
                a.task_id,
                t.title as task_title,
                t.due_date,
                a.role,
                DATEDIFF(t.due_date, date('now')) as days_left
            FROM assignments a
            JOIN tasks t ON a.task_id = t.id
            WHERE a.employee_id = ?
            AND a.status = 'active'
            AND t.status != 'completed'
            AND t.due_date IS NOT NULL
            AND t.due_date >= date('now')
            ORDER BY t.due_date ASC
            LIMIT 10
        `;

        const upcomingDeadlines = await this.assignmentRepository.query(deadlinesQuery, [employeeId]);

        return {
            total_assignments: assignments.length,
            active_assignments: assignments.filter(a => a.status === 'active').length,
            total_planned_hours: totalPlannedHours,
            assignments_by_role: Object.entries(byRole).map(([role, count]) => ({ role, count })),
            upcoming_deadlines: upcomingDeadlines
        };
    }

    /**
     * Search assignments
     */
    async searchAssignments(filters: {
        taskId?: number;
        employeeId?: number;
        role?: string;
        status?: string;
        assignedBy?: number;
        fromDate?: string;
        toDate?: string;
    }): Promise<Assignment[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.taskId) {
            conditions.push('task_id = ?');
            params.push(filters.taskId);
        }

        if (filters.employeeId) {
            conditions.push('employee_id = ?');
            params.push(filters.employeeId);
        }

        if (filters.role) {
            conditions.push('role = ?');
            params.push(filters.role);
        }

        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.assignedBy) {
            conditions.push('assigned_by = ?');
            params.push(filters.assignedBy);
        }

        if (filters.fromDate) {
            conditions.push('assigned_date >= ?');
            params.push(filters.fromDate);
        }

        if (filters.toDate) {
            conditions.push('assigned_date <= ?');
            params.push(filters.toDate);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.assignmentRepository.findByCondition(conditionString, params);
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Get assignment statistics
     */
    async getAssignmentStats(startDate?: string, endDate?: string): Promise<AssignmentStats> {
        let dateCondition = '';
        const params: any[] = [];

        if (startDate && endDate) {
            dateCondition = 'AND assigned_date BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }

        // Total counts
        const totalQuery = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
            FROM assignments
            WHERE 1=1 ${dateCondition}
        `;

        const counts = await this.assignmentRepository.query(totalQuery, params);

        // By role
        const byRoleQuery = `
            SELECT role, COUNT(*) as count
            FROM assignments
            WHERE 1=1 ${dateCondition}
            GROUP BY role
        `;
        const byRole = await this.assignmentRepository.query(byRoleQuery, params);

        // By task
        const byTaskQuery = `
            SELECT 
                a.task_id,
                t.title as task_title,
                COUNT(*) as count
            FROM assignments a
            JOIN tasks t ON a.task_id = t.id
            WHERE 1=1 ${dateCondition}
            GROUP BY a.task_id, t.title
            ORDER BY count DESC
            LIMIT 10
        `;
        const byTask = await this.assignmentRepository.query(byTaskQuery, params);

        // By employee
        const byEmployeeQuery = `
            SELECT 
                a.employee_id,
                e.full_name as employee_name,
                COUNT(*) as count
            FROM assignments a
            JOIN employees e ON a.employee_id = e.id
            WHERE 1=1 ${dateCondition}
            GROUP BY a.employee_id, e.full_name
            ORDER BY count DESC
            LIMIT 10
        `;
        const byEmployee = await this.assignmentRepository.query(byEmployeeQuery, params);

        return {
            total_assignments: counts[0]?.total || 0,
            active_assignments: counts[0]?.active || 0,
            completed_assignments: counts[0]?.completed || 0,
            cancelled_assignments: counts[0]?.cancelled || 0,
            by_role: byRole,
            by_task: byTask,
            by_employee: byEmployee
        };
    }

    /**
     * Get team performance
     */
    async getTeamPerformance(taskId: number): Promise<EmployeePerformance[]> {
        const assignments = await this.getAssignmentsByTask(taskId);
        const employeeIds = assignments.map(a => a.employee_id);

        if (employeeIds.length === 0) return [];

        const query = `
        SELECT 
            employee_id,
            COUNT(*) AS updates_count,
            SUM(hours_spent) AS total_hours,
            MAX(progress_percent) AS latest_progress
        FROM task_progress
        WHERE task_id = ? AND employee_id IN (?)
        GROUP BY employee_id
    `;

        const stats = await this.assignmentRepository.query(query, [taskId, employeeIds]);

        // Map stats theo employee
        const statsMap = new Map<number, { updates_count: number; total_hours: number; latest_progress: number }>();
        for (const stat of stats) {
            statsMap.set(stat.employee_id, {
                updates_count: Number(stat.updates_count) || 0,
                total_hours: Number(stat.total_hours) || 0,
                latest_progress: Number(stat.latest_progress) || 0
            });
        }

        return assignments.map(assignment => ({
            assignment,
            stats: statsMap.get(assignment.employee_id) || { updates_count: 0, total_hours: 0, latest_progress: 0 }
        }));
    }

    // ==================== BATCH OPERATIONS ====================

    /**
     * Reassign all assignments from one employee to another
     */
    async reassignAll(fromEmployeeId: number, toEmployeeId: number, reassignedBy?: number): Promise<number> {
        const assignments = await this.getActiveAssignmentsByEmployee(fromEmployeeId);
        let reassignedCount = 0;

        for (const assignment of assignments) {
            try {
                // Check if assignment already exists for target employee
                const existing = await this.assignmentRepository.findOneByCondition(
                    'task_id = ? AND employee_id = ? AND role = ?',
                    [assignment.task_id, toEmployeeId, assignment.role]
                );

                if (existing) {
                    // If exists, cancel current and keep existing
                    await this.cancelAssignment(assignment.id, 'Reassigned to another employee', reassignedBy);
                } else {
                    // Create new assignment and cancel old
                    await this.createAssignment({
                        taskId: assignment.task_id,
                        employeeId: toEmployeeId,
                        role: assignment.role,
                        assignedBy: reassignedBy,
                        plannedHours: assignment.planned_hours
                    });
                    await this.cancelAssignment(assignment.id, 'Reassigned to another employee', reassignedBy);
                }

                reassignedCount++;
            } catch (error) {
                console.error(`Failed to reassign assignment ${assignment.id}:`, error);
            }
        }

        return reassignedCount;
    }

    /**
     * Clean up stale assignments (past end_date and not completed)
     */
    async cleanupStaleAssignments(): Promise<number> {
        const query = `
            UPDATE assignments 
            SET status = 'cancelled', 
                notes = COALESCE(notes || ' ', '') || 'Auto-cancelled: Past end date',
                updated_at = CURRENT_TIMESTAMP
            WHERE status = 'active'
            AND end_date IS NOT NULL
            AND end_date < date('now')
        `;

        const result = await this.assignmentRepository.run(query);
        return result.changes || 0;
    }

    // ==================== HELPER METHODS ====================

    /**
     * Validate status transition
     */
    private isValidStatusTransition(currentStatus: string, newStatus: string): boolean {
        const validTransitions: Record<string, string[]> = {
            'active': ['completed', 'cancelled'],
            'completed': ['active'], // Can reopen
            'cancelled': ['active'], // Can reactivate
            'pending': ['active', 'cancelled']
        };

        return validTransitions[currentStatus]?.includes(newStatus) || false;
    }

    /**
     * Send notification for status change
     */
    private async notifyStatusChange(
        oldAssignment: Assignment,
        newAssignment: Assignment,
        changedBy?: number
    ): Promise<void> {
        if (!this.notificationService) return;

        let title = '';
        let content = '';
        let type: 'info' | 'success' | 'warning' = 'info';

        switch (newAssignment.status) {
            case 'completed':
                title = 'Assignment Completed';
                content = `You have completed your assignment for task #${newAssignment.task_id}`;
                type = 'success';
                break;
            case 'cancelled':
                title = 'Assignment Cancelled';
                content = `Your assignment for task #${newAssignment.task_id} has been cancelled`;
                type = 'warning';
                break;
            case 'active':
                if (oldAssignment.status === 'cancelled') {
                    title = 'Assignment Reactivated';
                    content = `Your assignment for task #${newAssignment.task_id} has been reactivated`;
                    type = 'info';
                }
                break;
        }

        if (title && this.notificationService) {
            await this.notificationService.sendToUser({
                userId: newAssignment.employee_id,
                title: title,
                content: content,
                type: type, // phải là type hợp lệ
                link: `/tasks/${newAssignment.task_id}`
            });
        }
    }
}

export default AssignmentService;