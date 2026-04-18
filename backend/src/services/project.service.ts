// backend/src/services/project.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { ProjectRepository } from '../repositories/project.repository';
import { DepartmentRepository } from '../repositories/department.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { TaskRepository } from '../repositories/task.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { Project, NotificationType } from '../types';

export interface CreateProjectData {
    projectCode: string;
    name: string;
    description?: string;
    departmentId?: number;
    managerId?: number;
    status?: 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled' | 'archived';
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    startDate?: string;
    endDate?: string;
    budget?: number;
    customerId?: number;
    contractValue?: number;
    tags?: string[];
    createdBy?: number;
}

export interface UpdateProjectData extends Partial<CreateProjectData> {
    actualCost?: number;
    actualEndDate?: string;
    progressPercent?: number;
}

export interface ProjectStats {
    total: number;
    planning: number;
    active: number;
    on_hold: number;
    completed: number;
    cancelled: number;
    archived: number;
    by_priority: Array<{ priority: string; count: number }>;
    by_department: Array<{ department_id: number; department_name: string; count: number }>;
    total_budget: number;
    total_actual_cost: number;
    avg_progress: number;
    avg_budget_usage: number;
}

export interface ProjectDetails extends Project {
    department_name?: string;
    manager_name?: string;
    manager_email?: string;
    customer_name?: string;
    created_by_name?: string;
    task_stats?: {
        total: number;
        completed: number;
        in_progress: number;
        pending: number;
        overdue: number;
        completion_rate: number;
    };
    team_members?: Array<{
        id: number;
        name: string;
        role: string;
        task_count: number;
    }>;
    budget_usage?: {
        budget: number;
        actual_cost: number;
        remaining: number;
        usage_percent: number;
    };
}

export class ProjectService extends BaseService<Project> {
    constructor(
        private projectRepository: ProjectRepository,
        private departmentRepository?: DepartmentRepository,
        private employeeRepository?: EmployeeRepository,
        private taskRepository?: TaskRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(projectRepository);
    }

    // ==================== CREATE / UPDATE / DELETE ====================

    /**
     * Tạo dự án mới
     */
    async createProject(data: CreateProjectData): Promise<Project> {
        // Kiểm tra mã dự án đã tồn tại
        const existingByCode = await this.projectRepository.findByCode(data.projectCode);
        if (existingByCode) {
            throw new Error(`Project with code ${data.projectCode} already exists`);
        }

        // Kiểm tra phòng ban tồn tại
        if (data.departmentId && this.departmentRepository) {
            const department = await this.departmentRepository.findById(data.departmentId);
            if (!department) {
                throw new Error(`Department with id ${data.departmentId} not found`);
            }
        }

        // Kiểm tra manager tồn tại
        if (data.managerId && this.employeeRepository) {
            const manager = await this.employeeRepository.findById(data.managerId);
            if (!manager) {
                throw new Error(`Manager with id ${data.managerId} not found`);
            }
        }

        // Validate dates
        if (data.startDate && data.endDate && new Date(data.startDate) > new Date(data.endDate)) {
            throw new Error('Start date must be before end date');
        }

        // Tạo dự án
        const projectId = await this.projectRepository.create({
            project_code: data.projectCode,
            name: data.name,
            description: data.description,
            department_id: data.departmentId,
            manager_id: data.managerId,
            status: data.status || 'planning',
            priority: data.priority || 'medium',
            start_date: data.startDate,
            end_date: data.endDate,
            budget: data.budget,
            customer_id: data.customerId,
            contract_value: data.contractValue,
            tags: data.tags ? JSON.stringify(data.tags) : undefined,
            progress_percent: 0,
            created_by: data.createdBy,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });

        const newProject = await this.projectRepository.findById(projectId);

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'CREATE_PROJECT',
                entity_type: 'project',
                entity_id: projectId,
                new_values: JSON.stringify(data)
            });
        }

        // Send notification to manager
        if (this.notificationService && data.managerId && data.name && projectId) {
            await this.notificationService.sendToUser({
                userId: data.managerId,
                title: 'New Project Assigned',
                content: `You have been assigned as manager of project "${data.name}"`,
                type: 'project',
                link: `/projects/${projectId}`
            });
        }

        // Send notification to department
        if (this.notificationService && data.departmentId) {
            await this.notificationService.sendToDepartment(
                data.departmentId,
                'New Project Created',
                `A new project "${data.name}" has been created for your department`,
                'info',
                `/projects/${projectId}`
            );
        }

        return newProject!;
    }

    /**
     * Cập nhật dự án
     */
    async updateProject(id: number, data: UpdateProjectData, updatedBy?: number): Promise<Project | null> {
        const oldProject = await this.projectRepository.findById(id);
        if (!oldProject) {
            throw new Error('Project not found');
        }

        // Cannot update completed or cancelled projects (except for archiving)
        if ((oldProject.status === 'completed' || oldProject.status === 'cancelled') &&
            data.status !== 'archived') {
            throw new Error(`Cannot update ${oldProject.status} project`);
        }

        // Kiểm tra mã dự án unique (nếu thay đổi)
        if (data.projectCode && data.projectCode !== oldProject.project_code) {
            const existing = await this.projectRepository.findByCode(data.projectCode);
            if (existing) {
                throw new Error(`Project with code ${data.projectCode} already exists`);
            }
        }

        // Kiểm tra phòng ban
        if (data.departmentId && this.departmentRepository) {
            const department = await this.departmentRepository.findById(data.departmentId);
            if (!department) {
                throw new Error(`Department with id ${data.departmentId} not found`);
            }
        }

        // Kiểm tra manager
        if (data.managerId && this.employeeRepository) {
            const manager = await this.employeeRepository.findById(data.managerId);
            if (!manager) {
                throw new Error(`Manager with id ${data.managerId} not found`);
            }
        }

        // Validate dates
        const startDate = data.startDate || oldProject.start_date;
        const endDate = data.endDate || oldProject.end_date;
        if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
            throw new Error('Start date must be before end date');
        }

        // If status changed to completed, set actual end date
        let actualEndDate = data.actualEndDate;
        if (data.status === 'completed' && oldProject.status !== 'completed') {
            actualEndDate = actualEndDate || new Date().toISOString().split('T')[0];
        }

        // Prepare update data
        const updateData: any = {
            updated_at: new Date().toISOString()
        };

        if (data.projectCode !== undefined) updateData.project_code = data.projectCode;
        if (data.name !== undefined) updateData.name = data.name;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.departmentId !== undefined) updateData.department_id = data.departmentId;
        if (data.managerId !== undefined) updateData.manager_id = data.managerId;
        if (data.status !== undefined) updateData.status = data.status;
        if (data.priority !== undefined) updateData.priority = data.priority;
        if (data.startDate !== undefined) updateData.start_date = data.startDate;
        if (data.endDate !== undefined) updateData.end_date = data.endDate;
        if (actualEndDate !== undefined) updateData.actual_end_date = actualEndDate;
        if (data.budget !== undefined) updateData.budget = data.budget;
        if (data.actualCost !== undefined) updateData.actual_cost = data.actualCost;
        if (data.customerId !== undefined) updateData.customer_id = data.customerId;
        if (data.contractValue !== undefined) updateData.contract_value = data.contractValue;
        if (data.progressPercent !== undefined) updateData.progress_percent = data.progressPercent;
        if (data.tags !== undefined) updateData.tags = JSON.stringify(data.tags);

        const updated = await this.projectRepository.update(id, updateData);

        if (!updated) {
            throw new Error('Failed to update project');
        }

        const updatedProject = await this.projectRepository.findById(id);

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_PROJECT',
                'project',
                id,
                oldProject,
                { ...oldProject, ...updateData }
            );
        }

        // Send notifications on status change
        if (
            data.status !== undefined &&
            oldProject.status !== undefined &&
            data.status !== oldProject.status &&
            this.notificationService
        ) {
            await this.notifyStatusChange(updatedProject!, oldProject.status, data.status);
        }

        return updatedProject;
    }

    /**
     * Xóa dự án (soft delete - archive)
     */
    async deleteProject(id: number, force?: boolean, deletedBy?: number): Promise<boolean> {
        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        if (!force && project.status !== 'cancelled' && project.status !== 'completed') {
            throw new Error('Only cancelled or completed projects can be deleted');
        }

        // Check if project has tasks
        if (this.taskRepository) {
            const tasks = await this.taskRepository.findByProjectId(id);
            if (tasks.length > 0 && !force) {
                throw new Error(`Cannot delete project with ${tasks.length} tasks. Use force delete.`);
            }

            if (force && tasks.length > 0) {
                // Delete all tasks of the project
                for (const task of tasks) {
                    await this.taskRepository.delete(task.id);
                }
            }
        }

        let deleted: boolean;
        if (force) {
            deleted = await this.projectRepository.delete(id);
        } else {
            // Soft delete - archive
            deleted = await this.projectRepository.update(id, {
                status: 'archived',
                updated_at: new Date().toISOString()
            });
        }

        // Log activity
        if (this.activityLogService && deletedBy && deleted) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_PROJECT',
                entity_type: 'project',
                entity_id: id,
                old_values: JSON.stringify(project),
                new_values: JSON.stringify({ deleted: true, force })
            });
        }

        return deleted;
    }

    // ==================== STATUS MANAGEMENT ====================

    /**
     * Bắt đầu dự án
     */
    async startProject(id: number, startedBy?: number): Promise<Project | null> {
        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        if (project.status !== 'planning') {
            throw new Error(`Cannot start project with status: ${project.status ?? 'unknown'}`);
        }

        return this.updateProject(id, {
            status: 'active',
            startDate: project.start_date ?? new Date().toISOString().split('T')[0]
        }, startedBy);
    }

    /**
     * Tạm dừng dự án
     */
    async holdProject(id: number, reason?: string, heldBy?: number): Promise<Project | null> {
        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        if (project.status !== 'active') {
            throw new Error(`Cannot hold project with status: ${project.status}`);
        }

        const updated = await this.updateProject(id, { status: 'on_hold' }, heldBy);

        if (updated && this.notificationService) {
            await this.notificationService.sendToDepartment(
                project.department_id!,
                'Project On Hold',
                `Project "${project.name}" has been put on hold. Reason: ${reason || 'Not specified'}`,
                'warning',
                `/projects/${id}`
            );
        }

        return updated;
    }

    /**
     * Tiếp tục dự án
     */
    async resumeProject(id: number, resumedBy?: number): Promise<Project | null> {
        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        if (project.status !== 'on_hold') {
            throw new Error(`Cannot resume project with status: ${project.status}`);
        }

        return this.updateProject(id, { status: 'active' }, resumedBy);
    }

    /**
     * Hoàn thành dự án
     */
    async completeProject(id: number, completedBy?: number): Promise<Project | null> {
        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        // Check if all tasks are completed
        if (this.taskRepository) {
            const tasks = await this.taskRepository.findByProjectId(id);
            const incompleteTasks = tasks.filter(t => t.status !== 'completed');

            if (incompleteTasks.length > 0) {
                throw new Error(`Cannot complete project. ${incompleteTasks.length} tasks are not completed`);
            }
        }

        // Auto-update progress to 100%
        await this.updateProgress(id, 100);

        return this.updateProject(id, {
            status: 'completed',
            actualEndDate: new Date().toISOString().split('T')[0]
        }, completedBy);
    }

    /**
     * Hủy dự án
     */
    async cancelProject(id: number, reason?: string, cancelledBy?: number): Promise<Project | null> {
        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        if (project.status === 'completed') {
            throw new Error('Cannot cancel a completed project');
        }

        const updated = await this.updateProject(id, { status: 'cancelled' }, cancelledBy);

        if (updated && this.notificationService) {
            await this.notificationService.sendToDepartment(
                project.department_id!,
                'Project Cancelled',
                `Project "${project.name}" has been cancelled. Reason: ${reason || 'Not specified'}`,
                'error',
                `/projects/${id}`
            );
        }

        return updated;
    }

    /**
     * Archive dự án
     */
    async archiveProject(id: number, archivedBy?: number): Promise<Project | null> {
        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        if (project.status !== 'completed' && project.status !== 'cancelled') {
            throw new Error('Only completed or cancelled projects can be archived');
        }

        return this.updateProject(id, { status: 'archived' }, archivedBy);
    }

    /**
     * Cập nhật tiến độ dự án
     */
    async updateProgress(id: number, percent: number, updatedBy?: number): Promise<Project | null> {
        if (percent < 0 || percent > 100) {
            throw new Error('Progress percent must be between 0 and 100');
        }

        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        if (project.status === 'completed') {
            throw new Error('Cannot update progress of completed project');
        }

        const updated = await this.projectRepository.updateProgress(id, percent);

        if (!updated) {
            throw new Error('Failed to update progress');
        }

        // Auto-update status based on progress
        let newStatus = project.status;
        if (percent === 100 && project.status !== 'archived') {
            newStatus = 'archived';
            await this.completeProject(id, updatedBy);
        } else if (percent > 0 && project.status === 'planning') {
            newStatus = 'active';
            await this.updateProject(id, { status: 'active' }, updatedBy);
        }

        return this.projectRepository.findById(id);
    }

    /**
     * Tự động cập nhật tiến độ từ tasks
     */
    async autoUpdateProgress(id: number): Promise<Project | null> {
        if (!this.taskRepository) {
            throw new Error('TaskRepository not initialized');
        }

        const tasks = await this.taskRepository.findByProjectId(id);
        if (tasks.length === 0) return this.projectRepository.findById(id);

        const totalProgress = tasks.reduce((sum, task) => sum + (task.completion_percent || 0), 0);
        const avgProgress = totalProgress / tasks.length;

        return this.updateProgress(id, Math.round(avgProgress));
    }

    // ==================== BUDGET MANAGEMENT ====================

    /**
     * Cập nhật ngân sách
     */
    async updateBudget(id: number, budget: number, updatedBy?: number): Promise<Project | null> {
        if (budget < 0) {
            throw new Error('Budget cannot be negative');
        }

        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        const oldBudget = project.budget;
        const updated = await this.updateProject(id, { budget }, updatedBy);

        // Send notification if budget change is significant
        if (this.notificationService && Math.abs(budget - (oldBudget || 0)) > 10000000) {
            await this.notificationService.sendToDepartment(
                project.department_id!,
                'Project Budget Updated',
                `Budget for project "${project.name}" has been changed from ${(oldBudget || 0).toLocaleString()} to ${budget.toLocaleString()} VND`,
                'info',
                `/projects/${id}`
            );
        }

        return updated;
    }

    /**
     * Cập nhật chi phí thực tế
     */
    async updateActualCost(id: number, actualCost: number, updatedBy?: number): Promise<Project | null> {
        if (actualCost < 0) {
            throw new Error('Actual cost cannot be negative');
        }

        const project = await this.projectRepository.findById(id);
        if (!project) {
            throw new Error('Project not found');
        }

        // Check budget overrun
        if (project.budget && actualCost > project.budget && this.notificationService) {
            const overrunPercent = ((actualCost - project.budget) / project.budget) * 100;
            if (overrunPercent > 10) {
                await this.notificationService.sendToRole(
                    'project_manager',
                    'Budget Overrun Alert',
                    `Project "${project.name}" has exceeded budget by ${overrunPercent.toFixed(1)}%`,
                    'warning',
                    `/projects/${id}`
                );
            }
        }

        return this.updateProject(id, { actualCost }, updatedBy);
    }

    /**
     * Tự động cập nhật chi phí thực tế từ tasks
     */
    async autoUpdateActualCost(id: number): Promise<Project | null> {
        if (!this.taskRepository) {
            throw new Error('TaskRepository not initialized');
        }

        const tasks = await this.taskRepository.findByProjectId(id);
        const totalActualCost = tasks.reduce((sum, task) => sum + (task.actual_hours || 0) * 500000, 0); // 500k per hour

        return this.updateActualCost(id, totalActualCost);
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy chi tiết dự án
     */
    async getProjectDetails(id: number): Promise<ProjectDetails | null> {
        const project = await this.projectRepository.findById(id);
        if (!project) return null;

        const details: ProjectDetails = { ...project };

        // Get department info
        if (project.department_id && this.departmentRepository) {
            const department = await this.departmentRepository.findById(project.department_id);
            if (department) {
                details.department_name = department.name;
            }
        }

        // Get manager info
        if (project.manager_id && this.employeeRepository) {
            const manager = await this.employeeRepository.findById(project.manager_id);
            if (manager) {
                details.manager_name = manager.full_name;
                details.manager_email = manager.email;
            }
        }

        // Get customer info (if customer_id is employee_id)
        if (project.customer_id && this.employeeRepository) {
            const customer = await this.employeeRepository.findById(project.customer_id);
            if (customer) {
                details.customer_name = customer.full_name;
            }
        }

        // Get created by info
        if (project.created_by && this.employeeRepository) {
            const creator = await this.employeeRepository.findById(project.created_by);
            if (creator) {
                details.created_by_name = creator.full_name;
            }
        }

        // Get task statistics
        if (this.taskRepository) {
            const tasks = await this.taskRepository.findByProjectId(id);
            const today = new Date().toISOString().split('T')[0];

            details.task_stats = {
                total: tasks.length,
                completed: tasks.filter(t => t.status === 'completed').length,
                in_progress: tasks.filter(t => t.status === 'in_progress').length,
                pending: tasks.filter(t => t.status === 'pending' || t.status === 'assigned').length,
                overdue: tasks.filter(t => t.status !== 'completed' && t.due_date && t.due_date < today).length,
                completion_rate: tasks.length > 0
                    ? (tasks.filter(t => t.status === 'completed').length / tasks.length) * 100
                    : 0
            };

            // Get team members
            const assigneeIds = [...new Set(tasks.map(t => t.assignee_id).filter(id => id))];
            const teamMembers: any[] = [];
            for (const empId of assigneeIds) {
                if (empId === undefined) continue;
                if (this.employeeRepository) {
                    const employee = await this.employeeRepository.findById(empId);
                    if (employee) {
                        const employeeTasks = tasks.filter(t => t.assignee_id === empId);
                        teamMembers.push({
                            id: employee.id,
                            name: employee.full_name,
                            role: employee.position,
                            task_count: employeeTasks.length
                        });
                    }
                }
            }
            details.team_members = teamMembers;
        }

        // Budget usage
        if (project.budget) {
            const actualCost = project.actual_cost || 0;
            details.budget_usage = {
                budget: project.budget,
                actual_cost: actualCost,
                remaining: project.budget - actualCost,
                usage_percent: (actualCost / project.budget) * 100
            };
        }

        return details;
    }

    /**
     * Lấy dự án theo phòng ban
     */
    async getProjectsByDepartment(departmentId: number): Promise<Project[]> {
        return this.projectRepository.findByDepartmentId(departmentId);
    }

    /**
     * Lấy dự án theo manager
     */
    async getProjectsByManager(managerId: number): Promise<Project[]> {
        return this.projectRepository.findByManagerId(managerId);
    }

    /**
     * Lấy dự án theo trạng thái
     */
    async getProjectsByStatus(status: string): Promise<Project[]> {
        return this.projectRepository.findByStatus(status);
    }

    /**
     * Lấy dự án đang active
     */
    async getActiveProjects(): Promise<Project[]> {
        return this.projectRepository.findActiveProjects();
    }

    /**
     * Lấy dự án sắp kết thúc
     */
    async getProjectsEndingSoon(days: number = 14): Promise<Project[]> {
        return this.projectRepository.findProjectsEndingSoon(days);
    }

    /**
     * Lấy dự án quá hạn
     */
    async getOverdueProjects(): Promise<Project[]> {
        return this.projectRepository.findOverdueProjects();
    }

    /**
     * Lấy dự án theo priority
     */
    async getProjectsByPriority(priority: string): Promise<Project[]> {
        return this.projectRepository.findByPriority(priority as any);
    }

    /**
     * Lấy dự án theo tag
     */
    async getProjectsByTag(tag: string): Promise<Project[]> {
        return this.projectRepository.findByTag(tag);
    }

    /**
     * Lấy dự án quá ngân sách
     */
    async getProjectsExceedingBudget(thresholdPercent: number = 100): Promise<Project[]> {
        return this.projectRepository.findProjectsExceedingBudget(thresholdPercent);
    }

    /**
     * Tìm kiếm dự án nâng cao
     */
    async searchProjects(filters: {
        keyword?: string;
        departmentId?: number;
        managerId?: number;
        status?: string;
        priority?: string;
        startDateFrom?: string;
        startDateTo?: string;
        endDateFrom?: string;
        endDateTo?: string;
        minBudget?: number;
        maxBudget?: number;
        minProgress?: number;
        maxProgress?: number;
        tags?: string[];
    }): Promise<Project[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.keyword) {
            conditions.push('(name LIKE ? OR project_code LIKE ? OR description LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword);
        }

        if (filters.departmentId) {
            conditions.push('department_id = ?');
            params.push(filters.departmentId);
        }

        if (filters.managerId) {
            conditions.push('manager_id = ?');
            params.push(filters.managerId);
        }

        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.priority) {
            conditions.push('priority = ?');
            params.push(filters.priority);
        }

        if (filters.startDateFrom) {
            conditions.push('start_date >= ?');
            params.push(filters.startDateFrom);
        }

        if (filters.startDateTo) {
            conditions.push('start_date <= ?');
            params.push(filters.startDateTo);
        }

        if (filters.endDateFrom) {
            conditions.push('end_date >= ?');
            params.push(filters.endDateFrom);
        }

        if (filters.endDateTo) {
            conditions.push('end_date <= ?');
            params.push(filters.endDateTo);
        }

        if (filters.minBudget !== undefined) {
            conditions.push('budget >= ?');
            params.push(filters.minBudget);
        }

        if (filters.maxBudget !== undefined) {
            conditions.push('budget <= ?');
            params.push(filters.maxBudget);
        }

        if (filters.minProgress !== undefined) {
            conditions.push('progress_percent >= ?');
            params.push(filters.minProgress);
        }

        if (filters.maxProgress !== undefined) {
            conditions.push('progress_percent <= ?');
            params.push(filters.maxProgress);
        }

        if (filters.tags && filters.tags.length > 0) {
            const tagConditions = filters.tags.map(() => 'tags LIKE ?');
            conditions.push(`(${tagConditions.join(' OR ')})`);
            filters.tags.forEach(tag => params.push(`%${tag}%`));
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.projectRepository.findByCondition(conditionString, params);
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê dự án tổng quan
     */
    async getProjectStats(): Promise<ProjectStats> {
        const projects = await this.projectRepository.findAll();

        const stats: ProjectStats = {
            total: projects.length,
            planning: 0,
            active: 0,
            on_hold: 0,
            completed: 0,
            cancelled: 0,
            archived: 0,
            by_priority: [],
            by_department: [],
            total_budget: 0,
            total_actual_cost: 0,
            avg_progress: 0,
            avg_budget_usage: 0
        };

        const priorityMap = new Map<string, number>();
        const departmentMap = new Map<number, { department_id: number; department_name: string; count: number }>();

        let totalProgress = 0;
        let totalBudgetUsage = 0;
        let budgetUsageCount = 0;

        for (const project of projects) {
            // Status count
            switch (project.status) {
                case 'planning': stats.planning++; break;
                case 'active': stats.active++; break;
                case 'on_hold': stats.on_hold++; break;
                case 'completed': stats.completed++; break;
                case 'cancelled': stats.cancelled++; break;
                case 'archived': stats.archived++; break;
            }

            // Priority
            if (project.priority) {
                priorityMap.set(project.priority, (priorityMap.get(project.priority) || 0) + 1);
            }

            // Department
            if (project.department_id) {
                if (!departmentMap.has(project.department_id)) {
                    departmentMap.set(project.department_id, {
                        department_id: project.department_id,
                        department_name: `Department ${project.department_id}`,
                        count: 0
                    });
                }
                departmentMap.get(project.department_id)!.count++;
            }

            // Budget
            if (project.budget) {
                stats.total_budget += project.budget;
            }
            if (project.actual_cost) {
                stats.total_actual_cost += project.actual_cost;
            }

            // Progress
            if (project.progress_percent) {
                totalProgress += project.progress_percent;
            }

            // Budget usage
            if (project.budget && project.budget > 0 && project.actual_cost) {
                totalBudgetUsage += (project.actual_cost / project.budget) * 100;
                budgetUsageCount++;
            }
        }

        stats.by_priority = Array.from(priorityMap.entries()).map(([priority, count]) => ({ priority, count }));
        stats.by_department = Array.from(departmentMap.values());
        stats.avg_progress = projects.length > 0 ? totalProgress / projects.length : 0;
        stats.avg_budget_usage = budgetUsageCount > 0 ? totalBudgetUsage / budgetUsageCount : 0;

        return stats;
    }

    /**
     * Lấy thống kê ngân sách theo phòng ban
     */
    async getBudgetStatsByDepartment(): Promise<any[]> {
        return this.projectRepository.getBudgetStatsByDepartment();
    }

    /**
     * Lấy dashboard cho project manager
     */
    async getManagerDashboard(managerId: number): Promise<any> {
        return this.projectRepository.getManagerDashboard(managerId);
    }

    /**
     * Lấy top dự án hiệu suất cao
     */
    async getTopPerformingProjects(limit: number = 10): Promise<any[]> {
        return this.projectRepository.getTopPerformingProjects(limit);
    }

    /**
     * Lấy tiến độ dự án theo thời gian (cho biểu đồ)
     */
    async getProgressHistory(projectId: number): Promise<any[]> {
        return this.projectRepository.getProgressHistory(projectId);
    }

    // ==================== CLONE & OTHER OPERATIONS ====================

    /**
     * Clone dự án
     */
    async cloneProject(
        id: number,
        newCode: string,
        newName: string,
        cloneTasks: boolean = true,
        clonedBy?: number
    ): Promise<Project | null> {
        const original = await this.projectRepository.findById(id);
        if (!original) {
            throw new Error('Project not found');
        }

        // Create clone
        const cloned = await this.createProject({
            projectCode: newCode,
            name: newName,
            description: `Cloned from ${original.name}: ${original.description}`,
            departmentId: original.department_id,
            managerId: original.manager_id,
            priority: original.priority,
            budget: original.budget,
            customerId: original.customer_id,
            contractValue: original.contract_value,
            tags: original.tags ? JSON.parse(original.tags) : undefined,
            createdBy: clonedBy
        });

        // Clone tasks
        if (cloneTasks && this.taskRepository) {
            const tasks = await this.taskRepository.findByProjectId(id);
            for (const task of tasks) {
                await this.taskRepository.create({
                    project_id: cloned.id,
                    title: task.title,
                    description: task.description,
                    priority: task.priority,
                    task_type: task.task_type,
                    estimated_hours: task.estimated_hours,
                    due_date: task.due_date,
                    created_by: clonedBy
                });
            }
        }

        // Log activity
        if (this.activityLogService && clonedBy) {
            await this.activityLogService.log({
                user_id: clonedBy,
                action: 'CLONE_PROJECT',
                entity_type: 'project',
                entity_id: cloned.id,
                new_values: JSON.stringify({ original_id: id, clone_tasks: cloneTasks })
            });
        }

        return cloned;
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export danh sách dự án ra CSV
     */
    async exportToCsv(filters?: any): Promise<string> {
        let projects: Project[];

        if (filters) {
            projects = await this.searchProjects(filters);
        } else {
            projects = await this.projectRepository.findAll();
        }

        if (projects.length === 0) return '';

        const headers = [
            'ID', 'Code', 'Name', 'Department', 'Manager', 'Status', 'Priority',
            'Start Date', 'End Date', 'Progress %', 'Budget', 'Actual Cost',
            'Budget Usage %', 'Created At'
        ];

        const rows: any[] = [];
        for (const project of projects) {
            let departmentName = '';
            if (project.department_id && this.departmentRepository) {
                const dept = await this.departmentRepository.findById(project.department_id);
                if (dept) departmentName = dept.name;
            }

            let managerName = '';
            if (project.manager_id && this.employeeRepository) {
                const manager = await this.employeeRepository.findById(project.manager_id);
                if (manager) managerName = manager.full_name;
            }

            const budgetUsage = project.budget && project.budget > 0 && project.actual_cost
                ? ((project.actual_cost / project.budget) * 100).toFixed(1)
                : '0';

            rows.push([
                project.id,
                project.project_code,
                project.name,
                departmentName,
                managerName,
                project.status,
                project.priority,
                project.start_date || '',
                project.end_date || '',
                project.progress_percent || 0,
                project.budget || 0,
                project.actual_cost || 0,
                budgetUsage,
                project.created_at || ''
            ]);
        }

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Lấy danh sách dự án có phân trang
     */
    async getPaginatedProjects(
        page: number = 1,
        limit: number = 20,
        filters?: any
    ): Promise<PaginateResult<Project>> {
        let condition = '1';
        const params: any[] = [];

        if (filters?.departmentId) {
            condition += ' AND department_id = ?';
            params.push(filters.departmentId);
        }

        if (filters?.managerId) {
            condition += ' AND manager_id = ?';
            params.push(filters.managerId);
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
            condition += ' AND (name LIKE ? OR project_code LIKE ?)';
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

    // ==================== HELPER METHODS ====================

    /**
     * Gửi thông báo khi thay đổi trạng thái
     */
    private async notifyStatusChange(project: Project, oldStatus: string, newStatus: string): Promise<void> {
        if (!this.notificationService) return;

        let title = '';
        let content = '';
        let type: 'info' | 'success' | 'warning' | 'error' = 'info';

        switch (newStatus) {
            case 'active':
                title = 'Project Started';
                content = `Project "${project.name}" has been started`;
                type = 'success';
                break;
            case 'on_hold':
                title = 'Project On Hold';
                content = `Project "${project.name}" has been put on hold`;
                type = 'warning';
                break;
            case 'completed':
                title = 'Project Completed';
                content = `Project "${project.name}" has been completed!`;
                type = 'success';
                break;
            case 'cancelled':
                title = 'Project Cancelled';
                content = `Project "${project.name}" has been cancelled`;
                type = 'error';
                break;
        }

        if (title) {
            // Notify department
            if (project.department_id) {
                await this.notificationService.sendToDepartment(
                    project.department_id,
                    title,
                    content,
                    type,
                    `/projects/${project.id}`
                );
            }

            // Notify manager
            if (project.manager_id) {
                await this.notificationService.sendToUser({
                    userId: project.manager_id,
                    title,
                    content,
                    type, // optional
                    link: `/projects/${project.id}` // optional
                });
            }
        }
    }
}

export default ProjectService;