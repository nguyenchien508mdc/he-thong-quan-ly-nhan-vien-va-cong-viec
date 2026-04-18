// backend/src/services/department.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { DepartmentRepository } from '../repositories/department.repository';
import { EmployeeRepository } from '../repositories/employee.repository';
import { ProjectRepository } from '../repositories/project.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { Department } from '../types';

export interface CreateDepartmentData {
    code: string;
    name: string;
    description?: string;
    managerId?: number;
    parentDepartmentId?: number;
    budget?: number;
    location?: string;
    phone?: string;
    email?: string;
    createdBy?: number;
}

export interface UpdateDepartmentData extends Partial<CreateDepartmentData> {
    status?: 'active' | 'inactive';
}

export interface DepartmentStats {
    total: number;
    active: number;
    inactive: number;
    total_employees: number;
    total_budget: number;
    avg_budget: number;
    avg_employees: number;
    by_status: Array<{ status: string; count: number }>;
}

export interface DepartmentDetails extends Department {
    manager_name?: string;
    manager_email?: string;
    parent_department_name?: string;
    child_departments?: Department[];
    employee_count?: number;
    active_employee_count?: number;
    project_count?: number;
    active_project_count?: number;
    total_budget_allocated?: number;
    total_actual_cost?: number;
    budget_usage_percent?: number;
}

export class DepartmentService extends BaseService<Department> {
    constructor(
        private departmentRepository: DepartmentRepository,
        private employeeRepository?: EmployeeRepository,
        private projectRepository?: ProjectRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(departmentRepository);
    }

    // ==================== CREATE / UPDATE / DELETE ====================

    /**
     * Tạo phòng ban mới
     */
    async createDepartment(data: CreateDepartmentData): Promise<Department> {
        // Kiểm tra mã phòng ban đã tồn tại
        const existingByCode = await this.departmentRepository.findByCode(data.code);
        if (existingByCode) {
            throw new Error(`Department with code ${data.code} already exists`);
        }

        // Kiểm tra tên phòng ban đã tồn tại
        const existingByName = await this.departmentRepository.findByName(data.name);
        if (existingByName.length > 0) {
            throw new Error(`Department with name ${data.name} already exists`);
        }

        // Kiểm tra manager tồn tại
        if (data.managerId && this.employeeRepository) {
            const manager = await this.employeeRepository.findById(data.managerId);
            if (!manager) {
                throw new Error(`Manager with id ${data.managerId} not found`);
            }
        }

        // Kiểm tra parent department tồn tại
        if (data.parentDepartmentId) {
            const parentDept = await this.departmentRepository.findById(data.parentDepartmentId);
            if (!parentDept) {
                throw new Error(`Parent department with id ${data.parentDepartmentId} not found`);
            }

            // Prevent circular reference
            if (parentDept.parent_department_id === data.parentDepartmentId) {
                throw new Error('Circular department reference detected');
            }
        }

        // Tạo phòng ban
        const departmentId = await this.departmentRepository.create({
            code: data.code,
            name: data.name,
            description: data.description,
            manager_id: data.managerId,
            parent_department_id: data.parentDepartmentId,
            budget: data.budget || 0,
            location: data.location,
            phone: data.phone,
            email: data.email,
            status: 'active',
            created_by: data.createdBy,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });

        const newDepartment = await this.departmentRepository.findById(departmentId);

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'CREATE_DEPARTMENT',
                entity_type: 'department',
                entity_id: departmentId,
                new_values: JSON.stringify(data)
            });
        }

        // Send notification to HR managers
        if (this.notificationService) {
            await this.notificationService.sendToRole(
                'hr_manager',
                'New Department Created',
                `New department "${data.name}" (${data.code}) has been created`,
                'info',
                `/departments/${departmentId}`
            );
        }

        return newDepartment!;
    }

    /**
     * Cập nhật phòng ban
     */
    async updateDepartment(id: number, data: UpdateDepartmentData, updatedBy?: number): Promise<Department | null> {
        const oldDepartment = await this.departmentRepository.findById(id);
        if (!oldDepartment) {
            throw new Error('Department not found');
        }

        // Kiểm tra mã phòng ban unique (nếu thay đổi)
        if (data.code && data.code !== oldDepartment.code) {
            const existing = await this.departmentRepository.findByCode(data.code);
            if (existing) {
                throw new Error(`Department with code ${data.code} already exists`);
            }
        }

        // Kiểm tra tên phòng ban unique (nếu thay đổi)
        if (data.name && data.name !== oldDepartment.name) {
            const existing = await this.departmentRepository.findByName(data.name);
            if (existing.length > 0 && existing[0].id !== id) {
                throw new Error(`Department with name ${data.name} already exists`);
            }
        }

        // Kiểm tra manager tồn tại
        if (data.managerId && this.employeeRepository) {
            const manager = await this.employeeRepository.findById(data.managerId);
            if (!manager) {
                throw new Error(`Manager with id ${data.managerId} not found`);
            }
        }

        // Kiểm tra parent department (tránh circular reference)
        if (data.parentDepartmentId) {
            if (data.parentDepartmentId === id) {
                throw new Error('Department cannot be parent of itself');
            }

            const parentDept = await this.departmentRepository.findById(data.parentDepartmentId);
            if (!parentDept) {
                throw new Error(`Parent department with id ${data.parentDepartmentId} not found`);
            }
        }

        // Prepare update data
        const updateData: any = {
            updated_at: new Date().toISOString()
        };

        if (data.code !== undefined) updateData.code = data.code;
        if (data.name !== undefined) updateData.name = data.name;
        if (data.description !== undefined) updateData.description = data.description;
        if (data.managerId !== undefined) updateData.manager_id = data.managerId;
        if (data.parentDepartmentId !== undefined) updateData.parent_department_id = data.parentDepartmentId;
        if (data.budget !== undefined) updateData.budget = data.budget;
        if (data.location !== undefined) updateData.location = data.location;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.status !== undefined) updateData.status = data.status;

        const updated = await this.departmentRepository.update(id, updateData);

        if (!updated) {
            throw new Error('Failed to update department');
        }

        const updatedDepartment = await this.departmentRepository.findById(id);

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_DEPARTMENT',
                'department',
                id,
                oldDepartment,
                { ...oldDepartment, ...updateData }
            );
        }

        // Send notification on status change
        if (data.status && data.status !== oldDepartment.status && this.notificationService) {
            await this.notificationService.sendToDepartment(
                id,
                'Department Status Changed',
                `Department "${oldDepartment.name}" status has been changed from ${oldDepartment.status} to ${data.status}`,
                'warning',
                `/departments/${id}`
            );
        }

        return updatedDepartment;
    }

    /**
     * Xóa phòng ban (chỉ xóa được nếu không có nhân viên và dự án)
     */
    async deleteDepartment(id: number, force?: boolean, deletedBy?: number): Promise<boolean> {
        const department = await this.departmentRepository.findById(id);
        if (!department) {
            throw new Error('Department not found');
        }

        // Check if department has employees
        if (this.employeeRepository) {
            const employees = await this.employeeRepository.findByDepartment(id);
            if (employees.length > 0 && !force) {
                throw new Error(`Cannot delete department with ${employees.length} employees. Use force delete to reassign employees.`);
            }
        }

        // Check if department has projects
        if (this.projectRepository) {
            const projects = await this.projectRepository.findByDepartmentId(id);
            if (projects.length > 0 && !force) {
                throw new Error(`Cannot delete department with ${projects.length} projects. Use force delete to reassign projects.`);
            }
        }

        // Force delete: reassign employees and projects to parent department or null
        if (force) {
            const parentId = department.parent_department_id;
            if (parentId !== undefined) {
                // Reassign employees to parent department
                if (this.employeeRepository) {
                    await this.employeeRepository.transferEmployeesToDepartment(
                        id,       // current department
                        parentId  // parent department (hoặc null nếu muốn)
                    );
                }

                // Reassign projects to parent department
                if (this.projectRepository) {
                    await this.projectRepository.transferProjectsToDepartment(
                        id,
                        parentId
                    );
                }
            }
        }

        const deleted = await this.departmentRepository.delete(id);

        // Log activity
        if (this.activityLogService && deletedBy && deleted) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_DEPARTMENT',
                entity_type: 'department',
                entity_id: id,
                old_values: JSON.stringify(department),
                new_values: JSON.stringify({ deleted: true, force })
            });
        }

        return deleted;
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy chi tiết phòng ban kèm thông tin liên quan
     */
    async getDepartmentDetails(id: number): Promise<DepartmentDetails | null> {
        const department = await this.departmentRepository.findById(id);
        if (!department) return null;

        const details: DepartmentDetails = { ...department };

        // Get manager info
        if (department.manager_id && this.employeeRepository) {
            const manager = await this.employeeRepository.findById(department.manager_id);
            if (manager) {
                details.manager_name = manager.full_name;
                details.manager_email = manager.email;
            }
        }

        // Get parent department name
        if (department.parent_department_id) {
            const parent = await this.departmentRepository.findById(department.parent_department_id);
            if (parent) {
                details.parent_department_name = parent.name;
            }
        }

        // Get child departments
        const children = await this.departmentRepository.findByParentDepartment(id);
        if (children.length > 0) {
            details.child_departments = children;
        }

        // Get employee stats
        if (this.employeeRepository) {
            const employees = await this.employeeRepository.findByDepartment(id);
            details.employee_count = employees.length;
            details.active_employee_count = employees.filter(e => e.status === 'active').length;
        }

        // Get project stats
        if (this.projectRepository) {
            const projects = await this.projectRepository.findByDepartmentId(id);
            details.project_count = projects.length;
            details.active_project_count = projects.filter(p => p.status === 'active').length;

            // Budget stats
            details.total_budget_allocated = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
            details.total_actual_cost = projects.reduce((sum, p) => sum + (p.actual_cost || 0), 0);

            if (details.total_budget_allocated && details.total_budget_allocated > 0) {
                details.budget_usage_percent = ((details.total_actual_cost || 0) / details.total_budget_allocated) * 100;
            }
        }

        return details;
    }

    /**
     * Lấy cây phòng ban (hierarchical tree)
     */
    async getDepartmentTree(): Promise<Department[]> {
        const allDepartments = await this.departmentRepository.findAll();
        const departmentMap = new Map<number, Department & { children?: Department[] }>();

        // Create map
        for (const dept of allDepartments) {
            departmentMap.set(dept.id, { ...dept, children: [] });
        }

        // Build tree
        const roots: Department[] = [];
        for (const dept of allDepartments) {
            if (dept.parent_department_id) {
                const parent = departmentMap.get(dept.parent_department_id);
                if (parent) {
                    if (!parent.children) parent.children = [];
                    parent.children.push(departmentMap.get(dept.id)!);
                }
            } else {
                roots.push(departmentMap.get(dept.id)!);
            }
        }

        return roots;
    }

    /**
     * Lấy tất cả phòng ban kèm thống kê chi tiết
     */
    async getAllDepartmentsWithStats(): Promise<any[]> {
        return this.departmentRepository.getAllDepartmentsWithDetailedStats();
    }

    /**
     * Lấy phòng ban theo manager
     */
    async getDepartmentsByManager(managerId: number): Promise<Department[]> {
        return this.departmentRepository.findByManager(managerId);
    }

    /**
     * Lấy phòng ban theo trạng thái
     */
    async getDepartmentsByStatus(status: string): Promise<Department[]> {
        return this.departmentRepository.findByStatus(status);
    }

    /**
     * Lấy danh sách nhân viên trong phòng ban
     */
    async getDepartmentEmployees(departmentId: number): Promise<any[]> {
        return this.departmentRepository.getEmployeesByDepartment(departmentId);
    }

    /**
     * Lấy danh sách dự án của phòng ban
     */
    async getDepartmentProjects(departmentId: number): Promise<any[]> {
        return this.departmentRepository.getProjectsByDepartment(departmentId);
    }

    /**
     * Tìm kiếm phòng ban nâng cao
     */
    async searchDepartments(filters: {
        keyword?: string;
        code?: string;
        name?: string;
        status?: string;
        managerId?: number;
        minBudget?: number;
        maxBudget?: number;
        hasParent?: boolean;
        hasChildren?: boolean;
    }): Promise<Department[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.keyword) {
            conditions.push('(name LIKE ? OR code LIKE ? OR description LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword);
        }

        if (filters.code) {
            conditions.push('code LIKE ?');
            params.push(`%${filters.code}%`);
        }

        if (filters.name) {
            conditions.push('name LIKE ?');
            params.push(`%${filters.name}%`);
        }

        if (filters.status) {
            conditions.push('status = ?');
            params.push(filters.status);
        }

        if (filters.managerId) {
            conditions.push('manager_id = ?');
            params.push(filters.managerId);
        }

        if (filters.minBudget !== undefined) {
            conditions.push('budget >= ?');
            params.push(filters.minBudget);
        }

        if (filters.maxBudget !== undefined) {
            conditions.push('budget <= ?');
            params.push(filters.maxBudget);
        }

        if (filters.hasParent !== undefined) {
            if (filters.hasParent) {
                conditions.push('parent_department_id IS NOT NULL');
            } else {
                conditions.push('parent_department_id IS NULL');
            }
        }

        if (filters.hasChildren !== undefined) {
            const subquery = filters.hasChildren
                ? 'EXISTS (SELECT 1 FROM departments d2 WHERE d2.parent_department_id = departments.id)'
                : 'NOT EXISTS (SELECT 1 FROM departments d2 WHERE d2.parent_department_id = departments.id)';
            conditions.push(subquery);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.departmentRepository.findByCondition(conditionString, params);
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê phòng ban tổng quan
     */
    async getDepartmentStats(): Promise<DepartmentStats> {
        const departments = await this.departmentRepository.findAll();

        let totalEmployees = 0;
        let totalBudget = 0;

        for (const dept of departments) {
            if (this.employeeRepository) {
                const employees = await this.employeeRepository.findByDepartment(dept.id);
                totalEmployees += employees.length;
            }
            totalBudget += dept.budget || 0;
        }

        const stats: DepartmentStats = {
            total: departments.length,
            active: departments.filter(d => d.status === 'active').length,
            inactive: departments.filter(d => d.status === 'inactive').length,
            total_employees: totalEmployees,
            total_budget: totalBudget,
            avg_budget: departments.length > 0 ? totalBudget / departments.length : 0,
            avg_employees: departments.length > 0 ? totalEmployees / departments.length : 0,
            by_status: [
                { status: 'active', count: departments.filter(d => d.status === 'active').length },
                { status: 'inactive', count: departments.filter(d => d.status === 'inactive').length }
            ]
        };

        return stats;
    }

    /**
     * Lấy thống kê ngân sách theo phòng ban
     */
    async getBudgetStats(departmentId?: number): Promise<any[]> {
        return this.departmentRepository.getBudgetStats(departmentId);
    }

    /**
     * Lấy thống kê hiệu suất phòng ban
     */
    async getDepartmentPerformance(startDate: string, endDate: string): Promise<any[]> {
        return this.departmentRepository.getDepartmentPerformance(startDate, endDate);
    }

    /**
     * Lấy top phòng ban có nhiều nhân viên nhất
     */
    async getLargestDepartments(limit: number = 5): Promise<any[]> {
        return this.departmentRepository.getLargestDepartments(limit);
    }

    /**
     * Lấy thống kê chi phí lương theo phòng ban
     */
    async getSalaryCostStats(year: number, month?: number): Promise<any[]> {
        return this.departmentRepository.getSalaryCostStats(year, month);
    }

    // ==================== BUSINESS OPERATIONS ====================

    /**
     * Cập nhật ngân sách phòng ban
     */
    async updateBudget(departmentId: number, newBudget: number, updatedBy?: number): Promise<Department | null> {
        const department = await this.departmentRepository.findById(departmentId);
        if (!department) {
            throw new Error('Department not found');
        }

        const oldBudget = department.budget;

        const updated = await this.departmentRepository.updateBudget(departmentId, newBudget);

        if (!updated) {
            throw new Error('Failed to update budget');
        }

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.log({
                user_id: updatedBy,
                action: 'UPDATE_DEPARTMENT_BUDGET',
                entity_type: 'department',
                entity_id: departmentId,
                old_values: JSON.stringify({ budget: oldBudget }),
                new_values: JSON.stringify({ budget: newBudget })
            });
        }

        // Send notification if budget change is significant
        if (this.notificationService && Math.abs(newBudget - (oldBudget || 0)) > 10000000) {
            await this.notificationService.sendToRole(
                'hr_manager',
                'Department Budget Updated',
                `Budget for department "${department.name}" has been changed from ${(oldBudget || 0).toLocaleString()} to ${newBudget.toLocaleString()} VND`,
                'info',
                `/departments/${departmentId}`
            );
        }

        return this.departmentRepository.findById(departmentId);
    }

    /**
     * Thay đổi trưởng phòng
     */
    async changeManager(departmentId: number, newManagerId: number | null, changedBy?: number): Promise<Department | null> {
        const department = await this.departmentRepository.findById(departmentId);
        if (!department) {
            throw new Error('Department not found');
        }

        const oldManagerId = department.manager_id;

        // Check if new manager exists
        if (newManagerId && this.employeeRepository) {
            const manager = await this.employeeRepository.findById(newManagerId);
            if (!manager) {
                throw new Error(`Employee with id ${newManagerId} not found`);
            }
        }

        const updated = await this.departmentRepository.update(departmentId, {
            manager_id: newManagerId ?? undefined,
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to change manager');
        }

        // Log activity
        if (this.activityLogService && changedBy) {
            await this.activityLogService.log({
                user_id: changedBy,
                action: 'CHANGE_DEPARTMENT_MANAGER',
                entity_type: 'department',
                entity_id: departmentId,
                old_values: JSON.stringify({ manager_id: oldManagerId }),
                new_values: JSON.stringify({ manager_id: newManagerId })
            });
        }

        // Send notifications
        if (this.notificationService) {
            // Notify old manager
            if (oldManagerId) {
                await this.notificationService.sendToUser({
                    userId: oldManagerId,
                    title: 'Department Manager Change',
                    content: `You are no longer the manager of department "${department.name}"`,
                    type: 'warning'
                });
            }

            // Notify new manager
            if (newManagerId) {
                await this.notificationService.sendToUser({
                    userId: newManagerId,
                    title: 'Appointed as Department Manager',
                    content: `You have been appointed as the manager of department "${department.name}"`,
                    type: 'success',
                    link: `/departments/${departmentId}`
                });
            }

            // Notify department employees
            await this.notificationService.sendToDepartment(
                departmentId,
                'Department Manager Changed',
                `Department "${department.name}" has a new manager`,
                'info'
            );
        }

        return this.departmentRepository.findById(departmentId);
    }

    /**
     * Gộp phòng ban
     */
    async mergeDepartments(sourceDeptId: number, targetDeptId: number, mergedBy?: number): Promise<{ source: Department; target: Department }> {
        const sourceDept = await this.departmentRepository.findById(sourceDeptId);
        if (!sourceDept) {
            throw new Error('Source department not found');
        }

        const targetDept = await this.departmentRepository.findById(targetDeptId);
        if (!targetDept) {
            throw new Error('Target department not found');
        }

        // Move all employees from source to target
        if (this.employeeRepository) {
            await this.departmentRepository.transferEmployeesToDepartment(
                sourceDeptId,
                targetDeptId
            );
        }

        // Move all projects from source to target
        if (this.projectRepository) {
            await this.projectRepository.transferProjectsToDepartment(
                sourceDeptId,
                targetDeptId
            );
        }

        // Move child departments to target
        const childDepartments = await this.departmentRepository.findByParentDepartment(sourceDeptId);
        for (const child of childDepartments) {
            await this.departmentRepository.update(child.id, {
                parent_department_id: targetDeptId,
                updated_at: new Date().toISOString()
            });
        }

        // Update target budget
        const newBudget = (targetDept.budget || 0) + (sourceDept.budget || 0);
        await this.updateBudget(targetDeptId, newBudget, mergedBy);

        // Delete source department
        await this.departmentRepository.delete(sourceDeptId);

        // Log activity
        if (this.activityLogService && mergedBy) {
            await this.activityLogService.log({
                user_id: mergedBy,
                action: 'MERGE_DEPARTMENTS',
                entity_type: 'department',
                entity_id: targetDeptId,
                old_values: JSON.stringify({ source: sourceDeptId, target: targetDeptId }),
                new_values: JSON.stringify({ merged: true })
            });
        }

        // Send notifications
        if (this.notificationService) {
            await this.notificationService.sendToDepartment(
                targetDeptId,
                'Departments Merged',
                `Department "${sourceDept.name}" has been merged into "${targetDept.name}"`,
                'info'
            );
        }

        return { source: sourceDept, target: targetDept };
    }

    /**
     * Kích hoạt phòng ban
     */
    async activateDepartment(departmentId: number, activatedBy?: number): Promise<Department | null> {
        const department = await this.departmentRepository.findById(departmentId);
        if (!department) {
            throw new Error('Department not found');
        }

        if (department.status === 'active') {
            throw new Error('Department is already active');
        }

        const updated = await this.departmentRepository.update(departmentId, {
            status: 'active',
            updated_at: new Date().toISOString()
        });

        if (!updated) {
            throw new Error('Failed to activate department');
        }

        // Log activity
        if (this.activityLogService && activatedBy) {
            await this.activityLogService.log({
                user_id: activatedBy,
                action: 'ACTIVATE_DEPARTMENT',
                entity_type: 'department',
                entity_id: departmentId,
                old_values: JSON.stringify({ status: department.status }),
                new_values: JSON.stringify({ status: 'active' })
            });
        }

        // Send notification
        if (this.notificationService) {
            await this.notificationService.sendToDepartment(
                departmentId,
                'Department Activated',
                `Department "${department.name}" has been activated`,
                'success',
                `/departments/${departmentId}`
            );
        }

        return this.departmentRepository.findById(departmentId);
    }

    /**
     * Vô hiệu hóa phòng ban
     */
    async deactivateDepartment(departmentId: number, reason?: string, deactivatedBy?: number): Promise<Department | null> {
        const department = await this.departmentRepository.findById(departmentId);
        if (!department) {
            throw new Error('Department not found');
        }

        if (department.status === 'inactive') {
            throw new Error('Department is already inactive');
        }

        // Check if department has active employees
        if (this.employeeRepository) {
            const employees = await this.employeeRepository.findByDepartment(departmentId);
            const activeEmployees = employees.filter(e => e.status === 'active');
            if (activeEmployees.length > 0) {
                throw new Error(`Cannot deactivate department with ${activeEmployees.length} active employees`);
            }
        }

        // Check if department has active projects
        if (this.projectRepository) {
            const projects = await this.projectRepository.findByDepartmentId(departmentId);
            const activeProjects = projects.filter(p => p.status === 'active');
            if (activeProjects.length > 0) {
                throw new Error(`Cannot deactivate department with ${activeProjects.length} active projects`);
            }
        }

        const updated = await this.departmentRepository.update(departmentId, {
            status: 'inactive',
            updated_at: new Date().toISOString(),
            description: reason ? `Deactivated: ${reason}` : department.description
        });

        if (!updated) {
            throw new Error('Failed to deactivate department');
        }

        // Log activity
        if (this.activityLogService && deactivatedBy) {
            await this.activityLogService.log({
                user_id: deactivatedBy,
                action: 'DEACTIVATE_DEPARTMENT',
                entity_type: 'department',
                entity_id: departmentId,
                old_values: JSON.stringify({ status: department.status }),
                new_values: JSON.stringify({ status: 'inactive', reason })
            });
        }

        // Send notification
        if (this.notificationService) {
            await this.notificationService.sendToDepartment(
                departmentId,
                'Department Deactivated',
                `Department "${department.name}" has been deactivated. Reason: ${reason || 'Not specified'}`,
                'warning',
                `/departments/${departmentId}`
            );
        }

        return this.departmentRepository.findById(departmentId);
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export danh sách phòng ban ra CSV
     */
    async exportToCsv(filters?: any): Promise<string> {
        let departments: Department[];

        if (filters) {
            departments = await this.searchDepartments(filters);
        } else {
            departments = await this.departmentRepository.findAll();
        }

        if (departments.length === 0) return '';

        const headers = [
            'ID', 'Code', 'Name', 'Description', 'Manager ID', 'Manager Name',
            'Parent Department', 'Budget', 'Location', 'Phone', 'Email',
            'Status', 'Employee Count', 'Created At'
        ];

        const rows: (string | number | null)[][] = [];
        for (const dept of departments) {
            let managerName = '';
            if (dept.manager_id && this.employeeRepository) {
                const manager = await this.employeeRepository.findById(dept.manager_id);
                if (manager) managerName = manager.full_name;
            }

            let parentName = '';
            if (dept.parent_department_id) {
                const parent = await this.departmentRepository.findById(dept.parent_department_id);
                if (parent) parentName = parent.name;
            }

            let employeeCount = 0;
            if (this.employeeRepository) {
                const employees = await this.employeeRepository.findByDepartment(dept.id);
                employeeCount = employees.length;
            }

            rows.push([
                dept.id,
                dept.code,
                dept.name,
                dept.description || '',
                dept.manager_id || '',
                managerName,
                parentName,
                dept.budget || 0,
                dept.location || '',
                dept.phone || '',
                dept.email || '',
                dept.status || '',
                employeeCount,
                dept.created_at || ''
            ]);
        }

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Lấy danh sách phòng ban có phân trang
     */
    async getPaginatedDepartments(
        page: number = 1,
        limit: number = 20,
        filters?: any
    ): Promise<PaginateResult<Department>> {
        let condition = '1';
        const params: any[] = [];

        if (filters?.status) {
            condition += ' AND status = ?';
            params.push(filters.status);
        }

        if (filters?.keyword) {
            condition += ' AND (name LIKE ? OR code LIKE ?)';
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword);
        }

        if (filters?.parentDepartmentId !== undefined) {
            if (filters.parentDepartmentId === null) {
                condition += ' AND parent_department_id IS NULL';
            } else {
                condition += ' AND parent_department_id = ?';
                params.push(filters.parentDepartmentId);
            }
        }

        return this.paginate({
            page,
            limit,
            condition,
            params,
            orderBy: 'name ASC'
        });
    }
}

export default DepartmentService;