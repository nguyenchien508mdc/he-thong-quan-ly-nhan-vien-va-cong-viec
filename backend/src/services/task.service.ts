// backend/src/services/task.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { TaskRepository } from '../repositories/task.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { AssignmentService } from './assignment.service';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { Task, TaskStatus } from '../types';

export interface CreateTaskData {
    taskCode: string;
    title: string;
    description?: string;
    projectId?: number;
    parentTaskId?: number;
    assigneeId?: number;
    reviewerId?: number;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    taskType?: 'task' | 'bug' | 'feature' | 'improvement' | 'meeting' | 'training';
    estimatedHours?: number;
    startDate?: string;
    dueDate?: string;
    tags?: string[];
    attachments?: string;
    createdBy?: number;
}

export interface UpdateTaskData extends Partial<CreateTaskData> {
    status?: 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled' | 'reopened';
    completionPercent?: number;
    actualHours?: number;
    completedDate?: string;
}

export interface TaskStats {
    total: number;
    by_status: Array<{ status: string; count: number }>;
    by_priority: Array<{ priority: string; count: number }>;
    by_type: Array<{ task_type: string; count: number }>;
    by_assignee: Array<{ assignee_id: number; assignee_name: string; count: number }>;
    completion_rate: number;
    average_completion_time: number;
    overdue_count: number;
    total_estimated_hours: number;
    total_actual_hours: number;
    efficiency: number;
}

export interface TaskDetails extends Task {
    project_name?: string;
    project_code?: string;
    assignee_name?: string;
    assignee_email?: string;
    reviewer_name?: string;
    parent_task_title?: string;
    subtasks?: Task[];
    created_by_name?: string;
    time_tracking?: {
        estimated_hours: number;
        actual_hours: number;
        remaining_hours: number;
        variance: number;
        variance_percent: number;
    };
    progress_history?: Array<{
        date: string;
        percent: number;
        comment: string;
    }>;
}

export class TaskService extends BaseService<Task> {
    constructor(
        private taskRepository: TaskRepository,
        private projectRepository?: ProjectRepository,
        private employeeRepository?: EmployeeRepository,
        private assignmentService?: AssignmentService,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(taskRepository);
    }

    // ==================== CREATE / UPDATE / DELETE ====================

    /**
     * Tạo task mới
     */
    async createTask(data: CreateTaskData): Promise<Task> {
        // Kiểm tra mã task đã tồn tại
        const existingByCode = await this.taskRepository.findOneByCondition('task_code = ?', [data.taskCode]);
        if (existingByCode) {
            throw new Error(`Task with code ${data.taskCode} already exists`);
        }

        // Kiểm tra project tồn tại
        if (data.projectId && this.projectRepository) {
            const project = await this.projectRepository.findById(data.projectId);
            if (!project) {
                throw new Error(`Project with id ${data.projectId} not found`);
            }
        }

        // Kiểm tra parent task tồn tại
        if (data.parentTaskId) {
            const parentTask = await this.taskRepository.findById(data.parentTaskId);
            if (!parentTask) {
                throw new Error(`Parent task with id ${data.parentTaskId} not found`);
            }

            // Prevent circular reference
            if (parentTask.parent_task_id === data.parentTaskId) {
                throw new Error('Circular task reference detected');
            }
        }

        // Kiểm tra assignee tồn tại
        if (data.assigneeId && this.employeeRepository) {
            const assignee = await this.employeeRepository.findById(data.assigneeId);
            if (!assignee) {
                throw new Error(`Assignee with id ${data.assigneeId} not found`);
            }
        }

        // Kiểm tra reviewer tồn tại
        if (data.reviewerId && this.employeeRepository) {
            const reviewer = await this.employeeRepository.findById(data.reviewerId);
            if (!reviewer) {
                throw new Error(`Reviewer with id ${data.reviewerId} not found`);
            }
        }

        // Validate dates
        if (data.startDate && data.dueDate && new Date(data.startDate) > new Date(data.dueDate)) {
            throw new Error('Start date must be before due date');
        }

        // Xác định status ban đầu
        let initialStatus: string = 'pending';
        if (data.assigneeId) {
            initialStatus = 'assigned';
        }

        // Tạo task
        const taskId = await this.taskRepository.create({
            task_code: data.taskCode,
            title: data.title,
            description: data.description,
            project_id: data.projectId,
            parent_task_id: data.parentTaskId,
            assignee_id: data.assigneeId,
            reviewer_id: data.reviewerId,
            priority: data.priority || 'medium',
            task_type: data.taskType || 'task',
            estimated_hours: data.estimatedHours,
            start_date: data.startDate,
            due_date: data.dueDate,
            status: initialStatus as TaskStatus,
            completion_percent: 0,
            tags: data.tags ? JSON.stringify(data.tags) : undefined,
            attachments: data.attachments,
            created_by: data.createdBy,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });

        const newTask = await this.taskRepository.findById(taskId);

        // Tạo assignment record nếu có assignee
        if (data.assigneeId && this.assignmentService) {
            await this.assignmentService.createAssignment({
                taskId: taskId,
                employeeId: data.assigneeId,
                role: 'member',
                assignedBy: data.createdBy,
                plannedHours: data.estimatedHours
            });
        }

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'CREATE_TASK',
                entity_type: 'task',
                entity_id: taskId,
                new_values: JSON.stringify(data)
            });
        }

        // Send notification to assignee
        if (this.notificationService && data.assigneeId) {
            let assigneeName = '';
            if (this.employeeRepository) {
                const assignee = await this.employeeRepository.findById(data.assigneeId);
                if (assignee) assigneeName = assignee.full_name;
            }

            await this.notificationService.notifyTaskAssigned(
                data.assigneeId,
                taskId,
                data.title,
                assigneeName || 'Someone'
            );
        }

        // Update project progress
        if (data.projectId) {
            await this.updateProjectProgress(data.projectId);
        }

        return newTask!;
    }

    /**
     * Cập nhật task
     */
    async updateTask(id: number, data: UpdateTaskData, updatedBy?: number): Promise<Task | null> {
        const oldTask = await this.taskRepository.findById(id);
        if (!oldTask) {
            throw new Error('Task not found');
        }

        // Cannot update completed or cancelled tasks (except for reopening)
        if ((oldTask.status === 'completed' || oldTask.status === 'cancelled') &&
            data.status !== 'reopened') {
            throw new Error(`Cannot update ${oldTask.status} task`);
        }

        // Kiểm tra mã task unique (nếu thay đổi)
        if (data.taskCode && data.taskCode !== oldTask.task_code) {
            const existing = await this.taskRepository.findOneByCondition('task_code = ?', [data.taskCode]);
            if (existing) {
                throw new Error(`Task with code ${data.taskCode} already exists`);
            }
        }

        // Kiểm tra project
        if (data.projectId && this.projectRepository) {
            const project = await this.projectRepository.findById(data.projectId);
            if (!project) {
                throw new Error(`Project with id ${data.projectId} not found`);
            }
        }

        // Kiểm tra parent task
        if (data.parentTaskId) {
            if (data.parentTaskId === id) {
                throw new Error('Task cannot be parent of itself');
            }
            const parentTask = await this.taskRepository.findById(data.parentTaskId);
            if (!parentTask) {
                throw new Error(`Parent task with id ${data.parentTaskId} not found`);
            }
        }

        // Kiểm tra assignee
        if (data.assigneeId && this.employeeRepository) {
            const assignee = await this.employeeRepository.findById(data.assigneeId);
            if (!assignee) {
                throw new Error(`Assignee with id ${data.assigneeId} not found`);
            }
        }

        // Validate dates
        const startDate = data.startDate || oldTask.start_date;
        const dueDate = data.dueDate || oldTask.due_date;
        if (startDate && dueDate && new Date(startDate) > new Date(dueDate)) {
            throw new Error('Start date must be before due date');
        }

        // Auto-update status based on completion percent
        let newStatus = data.status;
        if (data.completionPercent !== undefined && !data.status) {
            if (data.completionPercent === 100) {
                newStatus = 'completed';
            } else if (data.completionPercent > 0 && oldTask.status === 'pending') {
                newStatus = 'in_progress';
            } else if (data.completionPercent === 0 && oldTask.status === 'in_progress') {
                newStatus = 'pending';
            }
        }

        // If task is completed, set completed date
        let completedDate = data.completedDate;
        if (newStatus === 'completed' && oldTask.status !== 'completed') {
            completedDate = completedDate || new Date().toISOString();
        }

        // Prepare update data
        const updateData: any = {
            updated_at: new Date().toISOString()
        };

        if (data.taskCode !== undefined) updateData.task_code = data.taskCode;
        if (data.title !== undefined) updateData.title = data.title;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.projectId !== undefined) updateData.project_id = data.projectId;
        if (data.parentTaskId !== undefined) updateData.parent_task_id = data.parentTaskId;
        if (data.assigneeId !== undefined) updateData.assignee_id = data.assigneeId;
        if (data.reviewerId !== undefined) updateData.reviewer_id = data.reviewerId;
        if (data.priority !== undefined) updateData.priority = data.priority;
        if (data.taskType !== undefined) updateData.task_type = data.taskType;
        if (data.estimatedHours !== undefined) updateData.estimated_hours = data.estimatedHours;
        if (data.actualHours !== undefined) updateData.actual_hours = data.actualHours;
        if (data.startDate !== undefined) updateData.start_date = data.startDate;
        if (data.dueDate !== undefined) updateData.due_date = data.dueDate;
        if (completedDate !== undefined) updateData.completed_date = completedDate;
        if (data.completionPercent !== undefined) updateData.completion_percent = data.completionPercent;
        if (newStatus !== undefined) updateData.status = newStatus;
        if (data.tags !== undefined) updateData.tags = JSON.stringify(data.tags);
        if (data.attachments !== undefined) updateData.attachments = data.attachments;

        const updated = await this.taskRepository.update(id, updateData);

        if (!updated) {
            throw new Error('Failed to update task');
        }

        const updatedTask = await this.taskRepository.findById(id);

        // Update assignment if assignee changed
        if (data.assigneeId && data.assigneeId !== oldTask.assignee_id && this.assignmentService) {
            await this.assignmentService.createAssignment({
                taskId: id,
                employeeId: data.assigneeId,
                role: 'member',
                assignedBy: updatedBy,
                plannedHours: data.estimatedHours || oldTask.estimated_hours
            });
        }

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_TASK',
                'task',
                id,
                oldTask,
                { ...oldTask, ...updateData }
            );
        }

        // Send notifications on status change
        if (newStatus && newStatus !== oldTask.status && this.notificationService) {
            await this.notifyStatusChange(updatedTask!, oldTask.status ?? 'unknown', newStatus, updatedBy);
        }

        // Send deadline reminder if due date approaching
        if (data.dueDate && oldTask.due_date !== data.dueDate && this.notificationService && updatedTask?.assignee_id) {
            const daysLeft = this.getDaysLeft(data.dueDate);
            if (daysLeft <= 3 && daysLeft > 0) {
                await this.notificationService.notifyTaskDeadline(
                    updatedTask.assignee_id,
                    id,
                    updatedTask.title,
                    data.dueDate
                );
            }
        }

        // Update project progress
        const projectId = data.projectId || oldTask.project_id;
        if (projectId) {
            await this.updateProjectProgress(projectId);
        }

        return updatedTask;
    }

    /**
     * Xóa task
     */
    async deleteTask(id: number, force?: boolean, deletedBy?: number): Promise<boolean> {
        const task = await this.taskRepository.findById(id);
        if (!task) {
            throw new Error('Task not found');
        }

        // Check for subtasks
        const subtasks = await this.taskRepository.findByParentTask(id);
        if (subtasks.length > 0 && !force) {
            throw new Error(`Cannot delete task with ${subtasks.length} subtasks. Use force delete.`);
        }

        if (force && subtasks.length > 0) {
            // Delete all subtasks
            for (const subtask of subtasks) {
                await this.taskRepository.delete(subtask.id);
            }
        }

        const deleted = await this.taskRepository.delete(id);

        // Log activity
        if (this.activityLogService && deletedBy && deleted) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_TASK',
                entity_type: 'task',
                entity_id: id,
                old_values: JSON.stringify(task),
                new_values: JSON.stringify({ deleted: true, force })
            });
        }

        // Update project progress
        if (task.project_id) {
            await this.updateProjectProgress(task.project_id);
        }

        return deleted;
    }

    // ==================== STATUS MANAGEMENT ====================

    /**
     * Gán task cho nhân viên
     */
    async assignTask(taskId: number, assigneeId: number, assignedBy?: number): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status === 'completed') {
            throw new Error('Cannot assign a completed task');
        }

        // Kiểm tra assignee tồn tại
        if (this.employeeRepository) {
            const assignee = await this.employeeRepository.findById(assigneeId);
            if (!assignee) {
                throw new Error(`Employee with id ${assigneeId} not found`);
            }
        }

        const updated = await this.taskRepository.assignTask(taskId, assigneeId);

        if (!updated) {
            throw new Error('Failed to assign task');
        }

        const updatedTask = await this.taskRepository.findById(taskId);

        // Create assignment record
        if (this.assignmentService) {
            await this.assignmentService.createAssignment({
                taskId: taskId,
                employeeId: assigneeId,
                role: 'member',
                assignedBy: assignedBy,
                plannedHours: task.estimated_hours
            });
        }

        // Send notification
        if (this.notificationService && assignedBy) {
            let assignerName = '';
            if (this.employeeRepository && assignedBy) {
                const assigner = await this.employeeRepository.findById(assignedBy);
                if (assigner) assignerName = assigner.full_name;
            }

            await this.notificationService.notifyTaskAssigned(
                assigneeId,
                taskId,
                task.title,
                assignerName || 'Someone'
            );
        }

        // Log activity
        if (this.activityLogService && assignedBy) {
            await this.activityLogService.log({
                user_id: assignedBy,
                action: 'ASSIGN_TASK',
                entity_type: 'task',
                entity_id: taskId,
                old_values: JSON.stringify({ assignee_id: task.assignee_id }),
                new_values: JSON.stringify({ assignee_id: assigneeId })
            });
        }

        return updatedTask;
    }

    /**
     * Bắt đầu task
     */
    async startTask(taskId: number, startedBy?: number): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status !== 'assigned' && task.status !== 'pending') {
            throw new Error(`Cannot start task with status: ${task.status}`);
        }

        return this.updateTask(taskId, {
            status: 'in_progress' as TaskStatus,
            startDate: task.start_date ?? new Date().toISOString().split('T')[0]
        }, startedBy);
    }

    /**
     * Đánh dấu task đang review
     */
    async submitForReview(taskId: number, submittedBy?: number): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status !== 'in_progress') {
            throw new Error(`Cannot submit for review. Task status: ${task.status}`);
        }

        if (!task.reviewer_id) {
            throw new Error('No reviewer assigned to this task');
        }

        const updated = await this.updateTask(taskId, { status: 'reviewing' }, submittedBy);

        // Send notification to reviewer
        if (this.notificationService && task.reviewer_id && updated) {
            await this.notificationService.sendToUser({
                userId: task.reviewer_id,
                title: 'Task Ready for Review',
                content: `Task "${task.title}" has been submitted for your review`,
                type: 'task',
                link: `/tasks/${taskId}`
            });
        }

        return updated;
    }

    /**
     * Approve task (reviewer approves)
     */
    async approveTask(taskId: number, reviewerId: number, comments?: string): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status !== 'reviewing') {
            throw new Error(`Cannot approve task with status: ${task.status}`);
        }

        if (task.reviewer_id !== reviewerId) {
            throw new Error('You are not the assigned reviewer for this task');
        }

        return this.markCompleted(taskId, reviewerId);
    }

    /**
     * Reject task (reviewer requests changes)
     */
    async rejectTask(taskId: number, reviewerId: number, reason: string): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status !== 'reviewing') {
            throw new Error(`Cannot reject task with status: ${task.status}`);
        }

        if (task.reviewer_id !== reviewerId) {
            throw new Error('You are not the assigned reviewer for this task');
        }

        const updated = await this.updateTask(taskId, {
            status: 'in_progress',
            description: task.description ? `${task.description}\n\nRejected: ${reason}` : `Rejected: ${reason}`
        }, reviewerId);

        // Send notification to assignee
        if (this.notificationService && task.assignee_id) {
            await this.notificationService.sendToUser({
                userId: task.assignee_id,
                title: 'Task Reopened',
                content: `Task "${task.title}" has been reopened. Reason: ${reason || 'Not specified'}`,
                type: 'warning',
                link: `/tasks/${taskId}`
            });
        }

        return updated;
    }

    /**
     * Đánh dấu task hoàn thành
     */
    async markCompleted(taskId: number, completedBy?: number): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        // Check if all subtasks are completed
        const subtasks = await this.taskRepository.findByParentTask(taskId);
        const incompleteSubtasks = subtasks.filter(st => st.status !== 'completed');

        if (incompleteSubtasks.length > 0) {
            throw new Error(`Cannot complete task. ${incompleteSubtasks.length} subtasks are not completed`);
        }

        const updated = await this.taskRepository.markCompleted(taskId);

        if (!updated) {
            throw new Error('Failed to mark task as completed');
        }

        const updatedTask = await this.taskRepository.findById(taskId);

        // Update assignment
        if (this.assignmentService && task.assignee_id) {
            const assignments = await this.assignmentService.getAssignmentsByEmployee(task.assignee_id);
            const assignment = assignments.find(a => a.task_id === taskId);
            if (assignment) {
                await this.assignmentService.completeAssignment(assignment.id, completedBy);
            }
        }

        // Send notification
        if (this.notificationService && task.assignee_id && completedBy) {
            let completerName = '';
            if (this.employeeRepository) {
                const completer = await this.employeeRepository.findById(completedBy);
                if (completer) completerName = completer.full_name;
            }

            await this.notificationService.notifyTaskCompleted(
                task.assignee_id,
                taskId,
                task.title,
                completerName || 'Someone'
            );
        }

        // Update project progress
        if (task.project_id) {
            await this.updateProjectProgress(task.project_id);
        }

        return updatedTask;
    }

    /**
     * Reopen task
     */
    async reopenTask(taskId: number, reason?: string, reopenedBy?: number): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status !== 'completed') {
            throw new Error(`Cannot reopen task with status: ${task.status}`);
        }

        const updated = await this.taskRepository.update(taskId, {
            status: 'reopened',
            completion_percent: task.completion_percent || 0,
            completed_date: null,
            updated_at: new Date().toISOString(),
            description: task.description ? `${task.description}\n\nReopened: ${reason || 'No reason provided'}` : `Reopened: ${reason || 'No reason provided'}`
        });

        if (!updated) {
            throw new Error('Failed to reopen task');
        }

        const reopenedTask = await this.taskRepository.findById(taskId);

        // Update assignment
        if (this.assignmentService && task.assignee_id) {
            const assignments = await this.assignmentService.getAssignmentsByEmployee(task.assignee_id);
            const assignment = assignments.find(a => a.task_id === taskId);
            if (assignment && assignment.status === 'completed') {
                await this.assignmentService.reactivateAssignment(assignment.id, reopenedBy);
            }
        }

        // Send notification
        if (this.notificationService && task.assignee_id) {
            await this.notificationService.sendToUser({
                userId: task.assignee_id,
                title: 'Task Reopened',
                content: `Task "${task.title}" has been reopened. Reason: ${reason || 'Not specified'}`,
                type: 'warning',
                link: `/tasks/${taskId}`
            });
        }

        // Update project progress
        if (task.project_id) {
            await this.updateProjectProgress(task.project_id);
        }

        return reopenedTask;
    }

    /**
     * Cancel task
     */
    async cancelTask(taskId: number, reason?: string, cancelledBy?: number): Promise<Task | null> {
        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status === 'completed') {
            throw new Error('Cannot cancel a completed task');
        }

        const updated = await this.taskRepository.update(taskId, {
            status: 'cancelled',
            updated_at: new Date().toISOString(),
            description: task.description ? `${task.description}\n\nCancelled: ${reason || 'No reason provided'}` : `Cancelled: ${reason || 'No reason provided'}`
        });

        if (!updated) {
            throw new Error('Failed to cancel task');
        }

        const cancelledTask = await this.taskRepository.findById(taskId);

        // Update assignment
        if (this.assignmentService && task.assignee_id) {
            const assignments = await this.assignmentService.getAssignmentsByEmployee(task.assignee_id);
            const assignment = assignments.find(a => a.task_id === taskId);
            if (assignment && assignment.status === 'active') {
                await this.assignmentService.cancelAssignment(assignment.id, reason, cancelledBy);
            }
        }

        // Send notification
        if (this.notificationService && task.assignee_id) {
            await this.notificationService.sendToUser({
                userId: task.assignee_id,
                title: 'Task Cancelled',
                content: `Task "${task.title}" has been cancelled. Reason: ${reason || 'Not specified'}`,
                type: 'error',
                link: `/tasks/${taskId}`
            });
        }

        // Update project progress
        if (task.project_id) {
            await this.updateProjectProgress(task.project_id);
        }

        return cancelledTask;
    }

    /**
     * Cập nhật tiến độ task
     */
    async updateProgress(taskId: number, percent: number, comment?: string, updatedBy?: number): Promise<Task | null> {
        if (percent < 0 || percent > 100) {
            throw new Error('Progress percent must be between 0 and 100');
        }

        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        if (task.status === 'completed') {
            throw new Error('Cannot update progress of completed task');
        }

        let newStatus = task.status;
        if (percent === 100) {
            return this.markCompleted(taskId, updatedBy);
        } else if (percent > 0 && (task.status === 'pending' || task.status === 'assigned')) {
            newStatus = 'in_progress';
        }

        const updated = await this.taskRepository.updateProgress(taskId, percent);

        if (!updated) {
            throw new Error('Failed to update progress');
        }

        if (newStatus !== task.status) {
            await this.updateTask(taskId, { status: newStatus }, updatedBy);
        }

        const updatedTask = await this.taskRepository.findById(taskId);

        // Log progress in task_progress table (if needed)
        if (this.activityLogService && updatedBy && percent !== task.completion_percent) {
            await this.activityLogService.log({
                user_id: updatedBy,
                action: 'UPDATE_TASK_PROGRESS',
                entity_type: 'task',
                entity_id: taskId,
                old_values: JSON.stringify({ completion_percent: task.completion_percent }),
                new_values: JSON.stringify({ completion_percent: percent, comment })
            });
        }

        // Update project progress
        if (task.project_id) {
            await this.updateProjectProgress(task.project_id);
        }

        return updatedTask;
    }

    /**
     * Cập nhật giờ làm thực tế
     */
    async updateActualHours(taskId: number, hours: number, updatedBy?: number): Promise<Task | null> {
        if (hours < 0) {
            throw new Error('Hours cannot be negative');
        }

        const task = await this.taskRepository.findById(taskId);
        if (!task) {
            throw new Error('Task not found');
        }

        const newActualHours = (task.actual_hours || 0) + hours;

        const updated = await this.taskRepository.update(taskId, {
            actual_hours: newActualHours,
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to update actual hours');
        }

        // Check if over estimated hours
        if (task.estimated_hours && newActualHours > task.estimated_hours && this.notificationService && task.assignee_id) {
            const overPercent = ((newActualHours - task.estimated_hours) / task.estimated_hours) * 100;
            if (overPercent > 20) {
                await this.notificationService.sendToUser({
                    userId: task.assignee_id,
                    title: 'Task Time Alert',
                    content: `Task "${task.title}" has exceeded estimated hours by ${overPercent.toFixed(1)}%`,
                    type: 'warning',
                    link: `/tasks/${taskId}`
                });
            }
        }

        return this.taskRepository.findById(taskId);
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy chi tiết task
     */
    async getTaskDetails(id: number): Promise<TaskDetails | null> {
        const task = await this.taskRepository.findById(id);
        if (!task) return null;

        const details: TaskDetails = { ...task };

        // Get project info
        if (task.project_id && this.projectRepository) {
            const project = await this.projectRepository.findById(task.project_id);
            if (project) {
                details.project_name = project.name;
                details.project_code = project.project_code;
            }
        }

        // Get assignee info
        if (task.assignee_id && this.employeeRepository) {
            const assignee = await this.employeeRepository.findById(task.assignee_id);
            if (assignee) {
                details.assignee_name = assignee.full_name;
                details.assignee_email = assignee.email;
            }
        }

        // Get reviewer info
        if (task.reviewer_id && this.employeeRepository) {
            const reviewer = await this.employeeRepository.findById(task.reviewer_id);
            if (reviewer) {
                details.reviewer_name = reviewer.full_name;
            }
        }

        // Get parent task info
        if (task.parent_task_id) {
            const parentTask = await this.taskRepository.findById(task.parent_task_id);
            if (parentTask) {
                details.parent_task_title = parentTask.title;
            }
        }

        // Get subtasks
        const subtasks = await this.taskRepository.findByParentTask(id);
        if (subtasks.length > 0) {
            details.subtasks = subtasks;
        }

        // Get created by info
        if (task.created_by && this.employeeRepository) {
            const creator = await this.employeeRepository.findById(task.created_by);
            if (creator) {
                details.created_by_name = creator.full_name;
            }
        }

        // Time tracking
        if (task.estimated_hours) {
            const actualHours = task.actual_hours || 0;
            const variance = actualHours - task.estimated_hours;
            details.time_tracking = {
                estimated_hours: task.estimated_hours,
                actual_hours: actualHours,
                remaining_hours: Math.max(0, task.estimated_hours - actualHours),
                variance: variance,
                variance_percent: (variance / task.estimated_hours) * 100
            };
        }

        return details;
    }

    /**
     * Lấy task theo project
     */
    async getTasksByProject(projectId: number): Promise<Task[]> {
        return this.taskRepository.findByProjectId(projectId);
    }

    /**
     * Lấy task theo assignee
     */
    async getTasksByAssignee(assigneeId: number): Promise<Task[]> {
        return this.taskRepository.findByAssigneeId(assigneeId);
    }

    /**
     * Lấy task theo reviewer
     */
    async getTasksByReviewer(reviewerId: number): Promise<Task[]> {
        return this.taskRepository.findByReviewerId(reviewerId);
    }

    /**
     * Lấy task pending (chưa hoàn thành)
     */
    async getPendingTasks(): Promise<Task[]> {
        return this.taskRepository.findPendingTasks();
    }

    /**
     * Lấy task quá hạn
     */
    async getOverdueTasks(): Promise<Task[]> {
        return this.taskRepository.findOverdueTasks();
    }

    /**
     * Lấy task sắp đến hạn
     */
    async getUpcomingTasks(days: number = 7): Promise<Task[]> {
        return this.taskRepository.findUpcomingTasks(days);
    }

    /**
     * Lấy task cần review
     */
    async getTasksNeedingReview(): Promise<Task[]> {
        return this.taskRepository.findTasksNeedingReview();
    }

    /**
     * Lấy task theo priority
     */
    async getTasksByPriority(priority: string): Promise<Task[]> {
        return this.taskRepository.findByCondition('priority = ?', [priority]);
    }

    /**
     * Lấy task theo type
     */
    async getTasksByType(taskType: string): Promise<Task[]> {
        return this.taskRepository.findByTaskType(taskType);
    }

    /**
     * Lấy task theo tag
     */
    async getTasksByTag(tag: string): Promise<Task[]> {
        return this.taskRepository.findByTag(tag);
    }

    /**
     * Lấy task tree (hierarchical)
     */
    async getTaskTree(taskId: number): Promise<TaskDetails | null> {
        const task = await this.getTaskDetails(taskId);
        if (!task) return null;

        const subtasks = await this.taskRepository.findByParentTask(taskId);
        if (subtasks.length > 0) {
            task.subtasks = [];
            for (const subtask of subtasks) {
                const subtaskDetails = await this.getTaskTree(subtask.id);
                if (subtaskDetails) {
                    task.subtasks.push(subtaskDetails);
                }
            }
        }

        return task;
    }

    /**
     * Lấy thống kê task của nhân viên
     */
    async getEmployeeTaskStats(employeeId: number): Promise<any> {
        return this.taskRepository.getDetailedEmployeeTaskStats(employeeId);
    }

    /**
     * Tìm kiếm task nâng cao
     */
    async searchTasks(filters: {
        keyword?: string;
        projectId?: number;
        assigneeId?: number;
        reviewerId?: number;
        status?: string;
        priority?: string;
        taskType?: string;
        fromDate?: string;
        toDate?: string;
        dueBefore?: string;
        dueAfter?: string;
        tags?: string[];
        minProgress?: number;
        maxProgress?: number;
    }): Promise<Task[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.keyword) {
            conditions.push('(title LIKE ? OR description LIKE ? OR task_code LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword);
        }

        if (filters.projectId) {
            conditions.push('project_id = ?');
            params.push(filters.projectId);
        }

        if (filters.assigneeId) {
            conditions.push('assignee_id = ?');
            params.push(filters.assigneeId);
        }

        if (filters.reviewerId) {
            conditions.push('reviewer_id = ?');
            params.push(filters.reviewerId);
        }

        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.priority) {
            conditions.push('priority = ?');
            params.push(filters.priority);
        }

        if (filters.taskType) {
            conditions.push('task_type = ?');
            params.push(filters.taskType);
        }

        if (filters.fromDate) {
            conditions.push('created_at >= ?');
            params.push(filters.fromDate);
        }

        if (filters.toDate) {
            conditions.push('created_at <= ?');
            params.push(filters.toDate);
        }

        if (filters.dueBefore) {
            conditions.push('due_date <= ?');
            params.push(filters.dueBefore);
        }

        if (filters.dueAfter) {
            conditions.push('due_date >= ?');
            params.push(filters.dueAfter);
        }

        if (filters.minProgress !== undefined) {
            conditions.push('completion_percent >= ?');
            params.push(filters.minProgress);
        }

        if (filters.maxProgress !== undefined) {
            conditions.push('completion_percent <= ?');
            params.push(filters.maxProgress);
        }

        if (filters.tags && filters.tags.length > 0) {
            const tagConditions = filters.tags.map(() => 'tags LIKE ?');
            conditions.push(`(${tagConditions.join(' OR ')})`);
            filters.tags.forEach(tag => params.push(`%${tag}%`));
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.taskRepository.findByCondition(conditionString, params);
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê task tổng quan
     */
    async getTaskStats(projectId?: number): Promise<TaskStats> {
        let tasks: Task[];
        if (projectId) {
            tasks = await this.taskRepository.findByProjectId(projectId);
        } else {
            tasks = await this.taskRepository.findAll();
        }

        const stats: TaskStats = {
            total: tasks.length,
            by_status: [],
            by_priority: [],
            by_type: [],
            by_assignee: [],
            completion_rate: 0,
            average_completion_time: 0,
            overdue_count: 0,
            total_estimated_hours: 0,
            total_actual_hours: 0,
            efficiency: 0
        };

        const statusMap = new Map<string, number>();
        const priorityMap = new Map<string, number>();
        const typeMap = new Map<string, number>();
        const assigneeMap = new Map<number, { assignee_id: number; assignee_name: string; count: number }>();

        let completedTasks = 0;
        let totalCompletionTime = 0;
        let completionTimeCount = 0;
        const today = new Date().toISOString().split('T')[0];

        for (const task of tasks) {
            // Status
            statusMap.set(task.status ?? 'unknown', (statusMap.get(task.status ?? 'unknown') || 0) + 1);
            if (task.status === 'completed') completedTasks++;

            // Priority
            if (task.priority) {
                priorityMap.set(task.priority, (priorityMap.get(task.priority) || 0) + 1);
            }

            // Type
            if (task.task_type) {
                typeMap.set(task.task_type, (typeMap.get(task.task_type) || 0) + 1);
            }

            // Assignee
            if (task.assignee_id) {
                if (!assigneeMap.has(task.assignee_id)) {
                    let assigneeName = '';
                    if (this.employeeRepository) {
                        const assignee = await this.employeeRepository.findById(task.assignee_id);
                        if (assignee) assigneeName = assignee.full_name;
                    }
                    assigneeMap.set(task.assignee_id, {
                        assignee_id: task.assignee_id,
                        assignee_name: assigneeName,
                        count: 0
                    });
                }
                assigneeMap.get(task.assignee_id)!.count++;
            }

            // Overdue
            if (task.status !== 'completed' && task.due_date && task.due_date < today) {
                stats.overdue_count++;
            }

            // Hours
            if (task.estimated_hours) {
                stats.total_estimated_hours += task.estimated_hours;
            }
            if (task.actual_hours) {
                stats.total_actual_hours += task.actual_hours;
            }

            // Completion time
            if (task.status === 'completed' && task.created_at && task.completed_date) {
                const created = new Date(task.created_at);
                const completed = new Date(task.completed_date);
                const days = (completed.getTime() - created.getTime()) / (1000 * 60 * 60 * 24);
                totalCompletionTime += days;
                completionTimeCount++;
            }
        }

        stats.by_status = Array.from(statusMap.entries()).map(([status, count]) => ({ status, count }));
        stats.by_priority = Array.from(priorityMap.entries()).map(([priority, count]) => ({ priority, count }));
        stats.by_type = Array.from(typeMap.entries()).map(([task_type, count]) => ({ task_type, count }));
        stats.by_assignee = Array.from(assigneeMap.values());
        stats.completion_rate = stats.total > 0 ? (completedTasks / stats.total) * 100 : 0;
        stats.average_completion_time = completionTimeCount > 0 ? totalCompletionTime / completionTimeCount : 0;
        stats.efficiency = stats.total_estimated_hours > 0
            ? (stats.total_estimated_hours / stats.total_actual_hours) * 100
            : 0;

        return stats;
    }

    /**
     * Lấy thống kê task theo project
     */
    async getProjectTaskStats(projectId: number): Promise<TaskStats> {
        return this.getTaskStats(projectId);
    }

    /**
     * Lấy task summary view
     */
    async getTaskSummaryByEmployee(): Promise<any[]> {
        return this.taskRepository.getTaskSummaryByEmployee();
    }

    /**
     * Lấy thống kê task theo tháng
     */
    async getMonthlyTaskStats(year: number, month: number): Promise<any[]> {
        return this.taskRepository.getMonthlyTaskStats(year, month);
    }

    // ==================== HELPER METHODS ====================

    /**
     * Cập nhật tiến độ project
     */
    private async updateProjectProgress(projectId: number): Promise<void> {
        if (!this.projectRepository) return;

        const tasks = await this.taskRepository.findByProjectId(projectId);
        if (tasks.length === 0) return;

        const totalProgress = tasks.reduce((sum, task) => sum + (task.completion_percent || 0), 0);
        const avgProgress = totalProgress / tasks.length;

        await this.projectRepository.updateProgress(projectId, Math.round(avgProgress));
    }

    /**
     * Gửi thông báo khi thay đổi trạng thái
     */
    private async notifyStatusChange(task: Task, oldStatus: string, newStatus: string, changedBy?: number): Promise<void> {
        if (!this.notificationService || !task.assignee_id) return;

        let title = '';
        let content = '';
        let type: 'info' | 'success' | 'warning' | 'error' = 'info';

        switch (newStatus) {
            case 'in_progress':
                title = 'Task Started';
                content = `Task "${task.title}" is now in progress`;
                type = 'info';
                break;
            case 'reviewing':
                title = 'Task Ready for Review';
                content = `Task "${task.title}" has been submitted for review`;
                type = 'info';
                break;
            case 'completed':
                title = 'Task Completed';
                content = `Task "${task.title}" has been completed`;
                type = 'success';
                break;
            case 'cancelled':
                title = 'Task Cancelled';
                content = `Task "${task.title}" has been cancelled`;
                type = 'error';
                break;
            case 'reopened':
                title = 'Task Reopened';
                content = `Task "${task.title}" has been reopened`;
                type = 'warning';
                break;
        }

        if (title) {
            await this.notificationService.sendToUser({
                userId: task.assignee_id,
                title,
                content,
                type, // optional
                link: `/tasks/${task.id}` // optional
            });
        }
    }

    /**
     * Tính số ngày còn lại
     */
    private getDaysLeft(dueDate: string): number {
        const due = new Date(dueDate);
        const today = new Date();
        const diffTime = due.getTime() - today.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    /**
     * Export tasks ra CSV
     */
    async exportToCsv(projectId?: number): Promise<string> {
        let tasks: Task[];
        if (projectId) {
            tasks = await this.taskRepository.findByProjectId(projectId);
        } else {
            tasks = await this.taskRepository.findAll();
        }

        if (tasks.length === 0) return '';

        const headers = [
            'ID', 'Code', 'Title', 'Project ID', 'Assignee', 'Reviewer', 'Status',
            'Priority', 'Type', 'Estimated Hours', 'Actual Hours', 'Progress %',
            'Start Date', 'Due Date', 'Completed Date', 'Created At'
        ];

        const rows: any[] = [];
        for (const task of tasks) {
            let assigneeName = '';
            if (task.assignee_id && this.employeeRepository) {
                const assignee = await this.employeeRepository.findById(task.assignee_id);
                if (assignee) assigneeName = assignee.full_name;
            }

            let reviewerName = '';
            if (task.reviewer_id && this.employeeRepository) {
                const reviewer = await this.employeeRepository.findById(task.reviewer_id);
                if (reviewer) reviewerName = reviewer.full_name;
            }

            rows.push([
                task.id,
                task.task_code,
                task.title,
                task.project_id || '',
                assigneeName,
                reviewerName,
                task.status,
                task.priority,
                task.task_type,
                task.estimated_hours || 0,
                task.actual_hours || 0,
                task.completion_percent || 0,
                task.start_date || '',
                task.due_date || '',
                task.completed_date || '',
                task.created_at || ''
            ]);
        }

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Lấy danh sách task có phân trang
     */
    async getPaginatedTasks(
        page: number = 1,
        limit: number = 20,
        filters?: any
    ): Promise<PaginateResult<Task>> {
        let condition = '1';
        const params: any[] = [];

        if (filters?.projectId) {
            condition += ' AND project_id = ?';
            params.push(filters.projectId);
        }

        if (filters?.assigneeId) {
            condition += ' AND assignee_id = ?';
            params.push(filters.assigneeId);
        }

        if (filters?.status) {
            condition += ' AND status = ?';
            params.push(filters.status);
        }

        if (filters?.priority) {
            condition += ' AND priority = ?';
            params.push(filters.priority);
        }

        if (filters?.keyword) {
            condition += ' AND (title LIKE ? OR task_code LIKE ?)';
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword);
        }

        return this.paginate({
            page,
            limit,
            condition,
            params,
            orderBy: 'created_at DESC'
        });
    }
}

export default TaskService;