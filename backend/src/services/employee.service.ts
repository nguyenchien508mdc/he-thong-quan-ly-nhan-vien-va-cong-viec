// backend/src/services/employee.service.ts
import { BaseService, PaginateOptions, PaginateResult } from './base.service';
import { EmployeeRepository } from '../repositories/employee.repository';
import { DepartmentRepository } from '../repositories/department.repository';
import { UserRepository } from '../repositories/user.repository';
import { LeaveRepository } from '../repositories/leave.repository';
import { TaskRepository } from '../repositories/task.repository';
import { NotificationService } from './notification.service';
import { ActivityLogService } from './activityLog.service';
import { Employee } from '../types';

import fs from 'fs';
import path from 'path';

export interface CreateEmployeeData {
    employeeCode: string;
    fullName: string;
    email: string;
    phone?: string;
    position: string;
    departmentId?: number;
    managerId?: number;
    hireDate: string;
    salary?: number;
    gender?: 'Male' | 'Female' | 'Other';
    birthDate?: string;
    identityNumber?: string;
    address?: string;
    jobTitle?: string;
    level?: 'Intern' | 'Junior' | 'Senior' | 'Lead' | 'Manager' | 'Director';
    contractType?: 'Probation' | 'Labor Contract' | 'Indefinite' | 'Part-time';
    contractEndDate?: string;
    bankAccount?: string;
    bankName?: string;
    taxCode?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    skills?: string[];
    createdBy?: number;
}

export interface UpdateEmployeeData extends Partial<CreateEmployeeData> {
    status?: 'active' | 'probation' | 'on_leave' | 'resigned' | 'terminated';
    avatarUrl?: string;
}

export interface EmployeeStats {
    total: number;
    active: number;
    probation: number;
    on_leave: number;
    resigned: number;
    terminated: number;
    by_department: Array<{ department_id: number; department_name: string; count: number }>;
    by_position: Array<{ position: string; count: number }>;
    by_level: Array<{ level: string; count: number }>;
    by_gender: Array<{ gender: string; count: number }>;
    average_salary: number;
    total_salary: number;
}

export interface EmployeeDetails extends Employee {
    department_name?: string;
    manager_name?: string;
    user_account?: {
        username: string;
        role: string;
        last_login?: string;
    };
    stats?: {
        total_tasks: number;
        completed_tasks: number;
        pending_tasks: number;
        overdue_tasks: number;
        pending_leaves: number;
        approved_leaves: number;
    };
}

export class EmployeeService extends BaseService<Employee> {
    constructor(
        private employeeRepository: EmployeeRepository,
        private departmentRepository?: DepartmentRepository,
        private userRepository?: UserRepository,
        private leaveRepository?: LeaveRepository,
        private taskRepository?: TaskRepository,
        private notificationService?: NotificationService,
        private activityLogService?: ActivityLogService
    ) {
        super(employeeRepository);
    }

    // ==================== CREATE / UPDATE / DELETE ====================

    /**
     * Tạo nhân viên mới
     */
    async createEmployee(data: CreateEmployeeData): Promise<Employee> {
        // Kiểm tra mã nhân viên đã tồn tại
        const existingByCode = await this.employeeRepository.findByEmployeeCode(data.employeeCode);
        if (existingByCode) {
            throw new Error(`Employee with code ${data.employeeCode} already exists`);
        }

        // Kiểm tra email đã tồn tại
        const existingByEmail = await this.employeeRepository.findByEmail(data.email);
        if (existingByEmail) {
            throw new Error(`Employee with email ${data.email} already exists`);
        }

        // Kiểm tra phòng ban tồn tại
        if (data.departmentId && this.departmentRepository) {
            const department = await this.departmentRepository.findById(data.departmentId);
            if (!department) {
                throw new Error(`Department with id ${data.departmentId} not found`);
            }
        }

        // Kiểm tra manager tồn tại
        if (data.managerId) {
            const manager = await this.employeeRepository.findById(data.managerId);
            if (!manager) {
                throw new Error(`Manager with id ${data.managerId} not found`);
            }
        }

        // Tạo nhân viên
        const employeeId = await this.employeeRepository.create({
            employee_code: data.employeeCode,
            full_name: data.fullName,
            email: data.email,
            phone: data.phone,
            position: data.position,
            department_id: data.departmentId,
            manager_id: data.managerId,
            hire_date: data.hireDate,
            salary: data.salary,
            gender: data.gender,
            birth_date: data.birthDate,
            identity_number: data.identityNumber,
            address: data.address,
            job_title: data.jobTitle,
            level: data.level,
            contract_type: data.contractType,
            contract_end_date: data.contractEndDate,
            bank_account: data.bankAccount,
            bank_name: data.bankName,
            tax_code: data.taxCode,
            emergency_contact_name: data.emergencyContactName,
            emergency_contact_phone: data.emergencyContactPhone,
            skills: data.skills ? JSON.stringify(data.skills) : undefined,
            status: data.contractType === 'Probation' ? 'probation' : 'active',
            created_by: data.createdBy,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        });

        const newEmployee = await this.employeeRepository.findById(employeeId);

        // Log activity
        if (this.activityLogService && data.createdBy) {
            await this.activityLogService.log({
                user_id: data.createdBy,
                action: 'CREATE_EMPLOYEE',
                entity_type: 'employee',
                entity_id: employeeId,
                new_values: JSON.stringify(data)
            });
        }

        // Send notification
        if (this.notificationService) {
            await this.notificationService.sendToRole(
                'hr_manager',
                'New Employee Created',
                `New employee ${data.fullName} (${data.employeeCode}) has been created`,
                'info',
                `/employees/${employeeId}`
            );
        }

        return newEmployee!;
    }

    /**
     * Cập nhật nhân viên
     */
    async updateEmployee(id: number, data: UpdateEmployeeData, updatedBy?: number): Promise<Employee | null> {
        const oldEmployee = await this.employeeRepository.findById(id);
        if (!oldEmployee) {
            throw new Error('Employee not found');
        }
        // --- Xử lý avatar ---
        if (data.avatarUrl && oldEmployee.avatar_url) {
            const oldPath = path.join(process.env.UPLOAD_PATH || './uploads', path.basename(oldEmployee.avatar_url));
            fs.unlink(oldPath, err => {
                if (err) console.warn('Failed to delete old avatar:', err);
            });
        }

        // Kiểm tra email unique (nếu thay đổi)
        if (data.email && data.email !== oldEmployee.email) {
            const existing = await this.employeeRepository.findByEmail(data.email);
            if (existing && existing.id !== id) {
                throw new Error(`Email ${data.email} already exists`);
            }
        }

        // Kiểm tra mã nhân viên unique (nếu thay đổi)
        if (data.employeeCode && data.employeeCode !== oldEmployee.employee_code) {
            const existing = await this.employeeRepository.findByEmployeeCode(data.employeeCode);
            if (existing && existing.id !== id) {
                throw new Error(`Employee code ${data.employeeCode} already exists`);
            }
        }

        // Kiểm tra phòng ban
        if (data.departmentId && this.departmentRepository) {
            const department = await this.departmentRepository.findById(data.departmentId);
            if (!department) {
                throw new Error(`Department with id ${data.departmentId} not found`);
            }
        }

        // Prepare update data
        const updateData: any = {
            updated_at: new Date().toISOString(),
            ...data
        };

        if (data.avatarUrl !== undefined) updateData.avatar_url = data.avatarUrl;
        if (data.employeeCode !== undefined) updateData.employee_code = data.employeeCode;
        if (data.fullName !== undefined) updateData.full_name = data.fullName;
        if (data.email !== undefined) updateData.email = data.email;
        if (data.phone !== undefined) updateData.phone = data.phone;
        if (data.position !== undefined) updateData.position = data.position;
        if (data.departmentId !== undefined) updateData.department_id = data.departmentId;
        if (data.managerId !== undefined) updateData.manager_id = data.managerId;
        if (data.hireDate !== undefined) updateData.hire_date = data.hireDate;
        if (data.salary !== undefined) updateData.salary = data.salary;
        if (data.status !== undefined) updateData.status = data.status;
        if (data.gender !== undefined) updateData.gender = data.gender;
        if (data.birthDate !== undefined) updateData.birth_date = data.birthDate;
        if (data.identityNumber !== undefined) updateData.identity_number = data.identityNumber;
        if (data.address !== undefined) updateData.address = data.address;
        if (data.jobTitle !== undefined) updateData.job_title = data.jobTitle;
        if (data.level !== undefined) updateData.level = data.level;
        if (data.contractType !== undefined) updateData.contract_type = data.contractType;
        if (data.contractEndDate !== undefined) updateData.contract_end_date = data.contractEndDate;
        if (data.bankAccount !== undefined) updateData.bank_account = data.bankAccount;
        if (data.bankName !== undefined) updateData.bank_name = data.bankName;
        if (data.taxCode !== undefined) updateData.tax_code = data.taxCode;
        if (data.emergencyContactName !== undefined) updateData.emergency_contact_name = data.emergencyContactName;
        if (data.emergencyContactPhone !== undefined) updateData.emergency_contact_phone = data.emergencyContactPhone;
        if (data.skills !== undefined) updateData.skills = JSON.stringify(data.skills);

        const updated = await this.employeeRepository.update(id, updateData);

        if (!updated) {
            throw new Error('Failed to update employee');
        }

        const updatedEmployee = await this.employeeRepository.findById(id);

        // Log activity
        if (this.activityLogService && updatedBy) {
            await this.activityLogService.logChanges(
                updatedBy,
                'UPDATE_EMPLOYEE',
                'employee',
                id,
                oldEmployee,
                { ...oldEmployee, ...updateData }
            );
        }

        // Send notification on status change
        if (data.status && data.status !== oldEmployee.status && this.notificationService) {
            await this.notificationService.sendToUser({
                userId: id,
                title: 'Employment Status Changed',
                content: `Your employment status has been changed from ${oldEmployee.status} to ${data.status}`,
                type: 'info' // hợp lệ
                // link: '/employees/123' // tùy chọn nếu muốn dẫn đến chi tiết
            });
        }

        return updatedEmployee;
    }

    /**
     * Xóa nhân viên (soft delete - chuyển status thành terminated)
     */
    async deleteEmployee(id: number, reason?: string, deletedBy?: number): Promise<boolean> {
        const employee = await this.employeeRepository.findById(id);
        if (!employee) {
            throw new Error('Employee not found');
        }

        // Check if employee has active tasks
        if (this.taskRepository) {
            const pendingTasks = await this.taskRepository.findByCondition(
                'assignee_id = ? AND status != ?',
                [id, 'completed']
            );
            if (pendingTasks.length > 0) {
                throw new Error(`Cannot delete employee with ${pendingTasks.length} pending tasks`);
            }
        }

        // Soft delete - update status
        const updated = await this.employeeRepository.update(id, {
            status: 'terminated',
            updated_at: new Date().toISOString(),
            notes: reason ? `Terminated: ${reason}` : employee.notes
        });

        if (updated && this.notificationService) {
            await this.notificationService.sendToUser({
                userId: id,
                title: 'Employment Terminated',
                content: `Your employment has been terminated. Reason: ${reason || 'Not specified'}`,
                type: 'error' // hợp lệ
                // link: '/employees/123' // thêm nếu muốn dẫn đến chi tiết nhân viên
            });
        }

        // Log activity
        if (this.activityLogService && deletedBy) {
            await this.activityLogService.log({
                user_id: deletedBy,
                action: 'DELETE_EMPLOYEE',
                entity_type: 'employee',
                entity_id: id,
                old_values: JSON.stringify(employee),
                new_values: JSON.stringify({ status: 'terminated', reason })
            });
        }

        return updated;
    }

    // ==================== QUERY METHODS ====================

    /**
     * Lấy nhân viên theo ID kèm thông tin chi tiết
     */
    async getEmployeeDetails(id: number): Promise<EmployeeDetails | null> {
        const employee = await this.employeeRepository.findById(id);
        if (!employee) return null;

        const details: EmployeeDetails = { ...employee };

        // Get department name
        if (employee.department_id && this.departmentRepository) {
            const department = await this.departmentRepository.findById(employee.department_id);
            if (department) {
                details.department_name = department.name;
            }
        }

        // Get manager name
        if (employee.manager_id) {
            const manager = await this.employeeRepository.findById(employee.manager_id);
            if (manager) {
                details.manager_name = manager.full_name;
            }
        }

        // Get user account
        if (this.userRepository) {
            const user = await this.userRepository.findByEmployeeId(id);
            if (user) {
                details.user_account = {
                    username: user.username,
                    role: user.role,
                    last_login: user.last_login
                };
            }
        }

        // Get statistics
        details.stats = await this.getEmployeeStatsSummary(id);

        return details;
    }

    /**
     * Lấy thống kê tổng hợp của nhân viên
     */
    async getEmployeeStatsSummary(employeeId: number): Promise<{
        total_tasks: number;
        completed_tasks: number;
        pending_tasks: number;
        overdue_tasks: number;
        pending_leaves: number;
        approved_leaves: number;
    }> {
        let totalTasks = 0;
        let completedTasks = 0;
        let pendingTasks = 0;
        let overdueTasks = 0;

        if (this.taskRepository) {
            const tasks = await this.taskRepository.findByAssigneeId(employeeId);
            totalTasks = tasks.length;
            completedTasks = tasks.filter(t => t.status === 'completed').length;
            pendingTasks = tasks.filter(t => t.status !== 'completed').length;

            const today = new Date().toISOString().split('T')[0];
            overdueTasks = tasks.filter(t =>
                t.status !== 'completed' &&
                t.due_date &&
                t.due_date < today
            ).length;
        }

        let pendingLeaves = 0;
        let approvedLeaves = 0;

        if (this.leaveRepository) {
            const leaves = await this.leaveRepository.findByEmployee(employeeId);
            pendingLeaves = leaves.filter(l => l.status === 'pending').length;
            approvedLeaves = leaves.filter(l => l.status === 'approved').length;
        }

        return {
            total_tasks: totalTasks,
            completed_tasks: completedTasks,
            pending_tasks: pendingTasks,
            overdue_tasks: overdueTasks,
            pending_leaves: pendingLeaves,
            approved_leaves: approvedLeaves
        };
    }

    /**
     * Lấy danh sách nhân viên theo phòng ban
     */
    async getEmployeesByDepartment(departmentId: number): Promise<Employee[]> {
        return this.employeeRepository.findByDepartment(departmentId);
    }

    /**
     * Lấy danh sách nhân viên theo manager
     */
    async getEmployeesByManager(managerId: number): Promise<Employee[]> {
        return this.employeeRepository.findByManager(managerId);
    }

    /**
     * Lấy cấp dưới của manager (cây phân cấp)
     */
    async getSubordinates(managerId: number, recursive: boolean = true): Promise<Employee[]> {
        return this.employeeRepository.getSubordinates(managerId, recursive);
    }

    /**
     * Lấy cấp trên của nhân viên
     */
    async getManagerChain(employeeId: number): Promise<Employee[]> {
        return this.employeeRepository.getManagerChain(employeeId);
    }

    /**
     * Lấy nhân viên sắp hết hạn hợp đồng
     */
    async getContractExpiringSoon(days: number = 30): Promise<Employee[]> {
        return this.employeeRepository.findContractExpiringSoon(days);
    }

    /**
     * Lấy nhân viên đang thử việc
     */
    async getProbationEmployees(): Promise<Employee[]> {
        return this.employeeRepository.findProbationEmployees();
    }

    /**
     * Lấy nhân viên sinh nhật trong tháng
     */
    async getBirthdayThisMonth(): Promise<Employee[]> {
        return this.employeeRepository.findBirthdayThisMonth();
    }

    /**
     * Lấy nhân viên theo kỹ năng
     */
    async getEmployeesBySkill(skill: string): Promise<Employee[]> {
        return this.employeeRepository.findBySkill(skill);
    }

    /**
     * Tìm kiếm nhân viên nâng cao
     */
    async searchEmployees(filters: {
        keyword?: string;
        departmentId?: number;
        managerId?: number;
        status?: string;
        position?: string;
        level?: string;
        contractType?: string;
        fromDate?: string;
        toDate?: string;
    }): Promise<Employee[]> {
        const conditions: string[] = [];
        const params: any[] = [];

        if (filters.keyword) {
            conditions.push('(full_name LIKE ? OR employee_code LIKE ? OR email LIKE ? OR phone LIKE ?)');
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword, keyword);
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

        if (filters.position) {
            conditions.push('position = ?');
            params.push(filters.position);
        }

        if (filters.level) {
            conditions.push('level = ?');
            params.push(filters.level);
        }

        if (filters.contractType) {
            conditions.push('contract_type = ?');
            params.push(filters.contractType);
        }

        if (filters.fromDate) {
            conditions.push('hire_date >= ?');
            params.push(filters.fromDate);
        }

        if (filters.toDate) {
            conditions.push('hire_date <= ?');
            params.push(filters.toDate);
        }

        const conditionString = conditions.length ? conditions.join(' AND ') : '1';
        return this.employeeRepository.findByCondition(conditionString, params);
    }

    // ==================== STATISTICS METHODS ====================

    /**
     * Lấy thống kê nhân viên tổng quan
     */
    async getEmployeeStats(): Promise<EmployeeStats> {
        const employees = await this.employeeRepository.findAll();

        const stats: EmployeeStats = {
            total: employees.length,
            active: 0,
            probation: 0,
            on_leave: 0,
            resigned: 0,
            terminated: 0,
            by_department: [],
            by_position: [],
            by_level: [],
            by_gender: [],
            average_salary: 0,
            total_salary: 0
        };

        const departmentMap = new Map<number, { department_id: number; department_name: string; count: number }>();
        const positionMap = new Map<string, number>();
        const levelMap = new Map<string, number>();
        const genderMap = new Map<string, number>();

        let totalSalary = 0;
        let salaryCount = 0;

        for (const emp of employees) {
            // Status count
            switch (emp.status) {
                case 'active': stats.active++; break;
                case 'probation': stats.probation++; break;
                case 'on_leave': stats.on_leave++; break;
                case 'resigned': stats.resigned++; break;
                case 'terminated': stats.terminated++; break;
            }

            // Department
            if (emp.department_id) {
                if (!departmentMap.has(emp.department_id)) {
                    departmentMap.set(emp.department_id, {
                        department_id: emp.department_id,
                        department_name: `Department ${emp.department_id}`,
                        count: 0
                    });
                }
                departmentMap.get(emp.department_id)!.count++;
            }

            // Position
            if (emp.position) {
                positionMap.set(emp.position, (positionMap.get(emp.position) || 0) + 1);
            }

            // Level
            if (emp.level) {
                levelMap.set(emp.level, (levelMap.get(emp.level) || 0) + 1);
            }

            // Gender
            if (emp.gender) {
                genderMap.set(emp.gender, (genderMap.get(emp.gender) || 0) + 1);
            }

            // Salary
            if (emp.salary) {
                totalSalary += emp.salary;
                salaryCount++;
            }
        }

        stats.by_department = Array.from(departmentMap.values());
        stats.by_position = Array.from(positionMap.entries()).map(([position, count]) => ({ position, count }));
        stats.by_level = Array.from(levelMap.entries()).map(([level, count]) => ({ level, count }));
        stats.by_gender = Array.from(genderMap.entries()).map(([gender, count]) => ({ gender, count }));
        stats.average_salary = salaryCount > 0 ? totalSalary / salaryCount : 0;
        stats.total_salary = totalSalary;

        return stats;
    }

    /**
     * Lấy thống kê nhân viên theo phòng ban (sử dụng view)
     */
    async getEmployeeSummaryByDepartment(): Promise<any[]> {
        return this.employeeRepository.getEmployeeSummaryByDepartment();
    }

    /**
     * Lấy thống kê nhân viên theo độ tuổi
     */
    async getAgeStats(): Promise<any[]> {
        return this.employeeRepository.getAgeStats();
    }

    /**
     * Lấy thống kê turnover rate
     */
    async getTurnoverRate(startDate: string, endDate: string): Promise<any> {
        return this.employeeRepository.getTurnoverRate(startDate, endDate);
    }

    // ==================== BUSINESS OPERATIONS ====================

    /**
     * Chuyển phòng ban cho nhân viên
     */
    async transferDepartment(
        employeeId: number,
        newDepartmentId: number,
        reason: string,
        transferredBy?: number
    ): Promise<Employee | null> {
        const employee = await this.employeeRepository.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }

        if (this.departmentRepository) {
            const newDepartment = await this.departmentRepository.findById(newDepartmentId);
            if (!newDepartment) {
                throw new Error('New department not found');
            }
        }

        const oldDepartmentId = employee.department_id;

        const updated = await this.employeeRepository.update(employeeId, {
            department_id: newDepartmentId,
            updated_at: new Date().toISOString()
        });

        if (updated && this.notificationService) {
            await this.notificationService.sendToUser({
                userId: employeeId,
                title: 'Department Changed',
                content: `You have been transferred to a new department. Reason: ${reason}`,
                type: 'info' // hợp lệ
                // link có thể thêm nếu cần
            });
        }

        // Log activity
        if (this.activityLogService && transferredBy) {
            await this.activityLogService.log({
                user_id: transferredBy,
                action: 'TRANSFER_DEPARTMENT',
                entity_type: 'employee',
                entity_id: employeeId,
                old_values: JSON.stringify({ department_id: oldDepartmentId }),
                new_values: JSON.stringify({ department_id: newDepartmentId, reason })
            });
        }

        return this.employeeRepository.findById(employeeId);
    }

    /**
     * Thăng chức cho nhân viên
     */
    async promoteEmployee(
        employeeId: number,
        newPosition: string,
        newLevel: string,
        newSalary?: number,
        promotedBy?: number
    ): Promise<Employee | null> {
        const employee = await this.employeeRepository.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }

        const updateData: any = {
            position: newPosition,
            level: newLevel,
            updated_at: new Date().toISOString()
        };

        if (newSalary) {
            updateData.salary = newSalary;
        }

        const updated = await this.employeeRepository.update(employeeId, updateData);

        if (updated && this.notificationService) {
            await this.notificationService.sendToUser({
                userId: employeeId,
                title: 'Congratulations on Your Promotion!',
                content: `You have been promoted to ${newPosition} (${newLevel})${newSalary ? ` with new salary ${newSalary.toLocaleString()} VND` : ''}`,
                type: 'success' // hợp lệ
                // link: '/employees/123' // thêm nếu muốn dẫn đến chi tiết nhân viên
            });
        }

        // Log activity
        if (this.activityLogService && promotedBy) {
            await this.activityLogService.log({
                user_id: promotedBy,
                action: 'PROMOTE_EMPLOYEE',
                entity_type: 'employee',
                entity_id: employeeId,
                old_values: JSON.stringify({
                    position: employee.position,
                    level: employee.level,
                    salary: employee.salary
                }),
                new_values: JSON.stringify(updateData)
            });
        }

        return this.employeeRepository.findById(employeeId);
    }

    /**
     * Nghỉ việc
     */
    async resignEmployee(
        employeeId: number,
        resignationDate: Date,
        reason: string,
        processedBy?: number
    ): Promise<Employee | null> {
        const employee = await this.employeeRepository.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }

        const updated = await this.employeeRepository.update(employeeId, {
            status: 'resigned',
            updated_at: new Date().toISOString(),
            notes: employee.notes
                ? `${employee.notes}\nResigned on ${resignationDate.toISOString().split('T')[0]}: ${reason}`
                : `Resigned on ${resignationDate.toISOString().split('T')[0]}: ${reason}`
        });

        // Log activity
        if (this.activityLogService && processedBy) {
            await this.activityLogService.log({
                user_id: processedBy,
                action: 'RESIGN_EMPLOYEE',
                entity_type: 'employee',
                entity_id: employeeId,
                old_values: JSON.stringify({ status: employee.status }),
                new_values: JSON.stringify({ status: 'resigned', reason })
            });
        }

        return this.employeeRepository.findById(employeeId);
    }

    /**
     * Thêm kỹ năng cho nhân viên
     */
    async addSkill(employeeId: number, skill: string, addedBy?: number): Promise<Employee | null> {
        const employee = await this.employeeRepository.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }

        const currentSkills = employee.skills ? JSON.parse(employee.skills) : [];
        if (!currentSkills.includes(skill)) {
            currentSkills.push(skill);
            await this.employeeRepository.update(employeeId, {
                skills: JSON.stringify(currentSkills),
                updated_at: new Date().toISOString()
            });
        }

        return this.employeeRepository.findById(employeeId);
    }

    /**
     * Xóa kỹ năng của nhân viên
     */
    async removeSkill(employeeId: number, skill: string, removedBy?: number): Promise<Employee | null> {
        const employee = await this.employeeRepository.findById(employeeId);
        if (!employee) {
            throw new Error('Employee not found');
        }

        const currentSkills = employee.skills ? JSON.parse(employee.skills) : [];
        const updatedSkills = currentSkills.filter((s: string) => s !== skill);

        await this.employeeRepository.update(employeeId, {
            skills: JSON.stringify(updatedSkills),
            updated_at: new Date().toISOString()
        });

        return this.employeeRepository.findById(employeeId);
    }

    // ==================== EXPORT METHODS ====================

    /**
     * Export danh sách nhân viên ra CSV
     */
    async exportToCsv(filters?: any): Promise<string> {
        let employees: Employee[];

        if (filters) {
            employees = await this.searchEmployees(filters);
        } else {
            employees = await this.employeeRepository.findAll();
        }

        if (employees.length === 0) return '';

        const headers = [
            'ID', 'Employee Code', 'Full Name', 'Email', 'Phone', 'Position',
            'Department ID', 'Manager ID', 'Status', 'Hire Date', 'Salary',
            'Gender', 'Birth Date', 'Contract Type', 'Bank Account', 'Tax Code'
        ];

        const rows = employees.map(emp => [
            emp.id,
            emp.employee_code,
            emp.full_name,
            emp.email,
            emp.phone || '',
            emp.position,
            emp.department_id || '',
            emp.manager_id || '',
            emp.status || '',
            emp.hire_date,
            emp.salary || '',
            emp.gender || '',
            emp.birth_date || '',
            emp.contract_type || '',
            emp.bank_account || '',
            emp.tax_code || ''
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        return csvContent;
    }

    /**
     * Lấy danh sách nhân viên có phân trang
     */
    async getPaginatedEmployees(
        page: number = 1,
        limit: number = 20,
        filters?: any
    ): Promise<PaginateResult<Employee>> {
        let condition = '1';
        const params: any[] = [];

        if (filters?.departmentId) {
            condition += ' AND department_id = ?';
            params.push(filters.departmentId);
        }

        if (filters?.status) {
            condition += ' AND status = ?';
            params.push(filters.status);
        }

        if (filters?.keyword) {
            condition += ' AND (full_name LIKE ? OR employee_code LIKE ? OR email LIKE ?)';
            const keyword = `%${filters.keyword}%`;
            params.push(keyword, keyword, keyword);
        }

        return this.paginate({
            page,
            limit,
            condition,
            params,
            orderBy: 'full_name ASC'
        });
    }
}

export default EmployeeService;