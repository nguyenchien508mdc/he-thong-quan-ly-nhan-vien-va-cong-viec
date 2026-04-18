import { BaseRepository } from './base.repository';
import { Assignment } from '../types';

export class AssignmentRepository extends BaseRepository<Assignment> {
    constructor() {
        super('assignments');
    }

    async findByTask(taskId: number) {
        return this.findByCondition('task_id = ?', [taskId]);
    }

    async findByEmployee(employeeId: number) {
        return this.findByCondition('employee_id = ?', [employeeId]);
    }

    async findActiveAssignments() {
        return this.findByCondition("status = 'active'");
    }

    async getTaskLeader(taskId: number) {
        return this.findOneByCondition('task_id = ? AND role = ?', [taskId, 'leader']);
    }

    async completeAssignment(assignmentId: number) {
        return this.update(assignmentId, {
            status: 'completed',
            updated_at: new Date().toISOString()
        });
    }
}