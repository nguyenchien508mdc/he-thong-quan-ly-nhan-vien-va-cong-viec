// backend/src/services/report.service.ts
import { BaseService } from './base.service';
import { EmployeeService } from './employee.service';
import { DepartmentService } from './department.service';
import { ProjectService } from './project.service';
import { TaskService } from './task.service';
import { LeaveService } from './leave.service';
import { AttendanceService } from './attendance.service';
import { PerformanceReviewService } from './performanceReview.service';
import { TaskProgressService } from './taskProgress.service';
import { ActivityLogService } from './activityLog.service';
import { Employee, Project, Task, Leave, Attendance, PerformanceReview } from '../types';

export interface DateRange {
    startDate: string;
    endDate: string;
}

export interface ReportOptions {
    format?: 'json' | 'csv' | 'pdf';
    includeCharts?: boolean;
    groupBy?: 'day' | 'week' | 'month' | 'quarter' | 'year';
}

export interface ExecutiveSummary {
    period: DateRange;
    overview: {
        total_employees: number;
        active_employees: number;
        total_departments: number;
        total_projects: number;
        active_projects: number;
        total_tasks: number;
        completed_tasks: number;
        task_completion_rate: number;
    };
    attendance: {
        avg_attendance_rate: number;
        total_working_days: number;
        total_overtime_hours: number;
        total_late_days: number;
        total_absent_days: number;
    };
    leave: {
        total_leave_requests: number;
        approved_leaves: number;
        total_leave_days: number;
        avg_leave_days_per_employee: number;
    };
    performance: {
        avg_performance_score: number;
        top_performers_count: number;
        underperformers_count: number;
    };
    financial: {
        total_salary_cost: number;
        total_project_budget: number;
        total_actual_cost: number;
        budget_usage_percent: number;
    };
}

export interface EmployeeReport {
    employee_id: number;
    employee_name: string;
    employee_code: string;
    department: string;
    position: string;
    join_date: string;
    status: string;
    performance: {
        avg_score: number;
        last_review_date: string;
        review_count: number;
        rating: string;
    };
    tasks: {
        total: number;
        completed: number;
        in_progress: number;
        overdue: number;
        completion_rate: number;
    };
    attendance: {
        total_days: number;
        present: number;
        absent: number;
        late: number;
        attendance_rate: number;
        total_overtime: number;
    };
    leave: {
        total_days: number;
        annual_used: number;
        annual_remaining: number;
        sick_days: number;
    };
}

export interface DepartmentReport {
    department_id: number;
    department_name: string;
    manager_name: string;
    employee_count: number;
    active_employees: number;
    project_count: number;
    active_projects: number;
    task_stats: {
        total: number;
        completed: number;
        completion_rate: number;
    };
    attendance: {
        avg_attendance_rate: number;
        total_overtime: number;
    };
    performance: {
        avg_score: number;
        top_performers: number;
    };
    budget: {
        allocated: number;
        actual: number;
        remaining: number;
        usage_percent: number;
    };
}

export interface ProjectReport {
    project_id: number;
    project_name: string;
    project_code: string;
    department: string;
    manager: string;
    status: string;
    priority: string;
    timeline: {
        start_date: string;
        end_date: string;
        actual_end_date: string;
        duration_days: number;
        is_overdue: boolean;
    };
    progress: {
        current: number;
        target: number;
        variance: number;
    };
    tasks: {
        total: number;
        completed: number;
        in_progress: number;
        pending: number;
        completion_rate: number;
    };
    budget: {
        planned: number;
        actual: number;
        variance: number;
        usage_percent: number;
    };
    team: {
        total_members: number;
        total_hours: number;
        avg_hours_per_member: number;
    };
}

export interface TaskReport {
    task_id: number;
    task_code: string;
    title: string;
    project: string;
    assignee: string;
    status: string;
    priority: string;
    task_type: string;
    timeline: {
        start_date: string;
        due_date: string;
        completed_date: string;
        days_late: number;
    };
    progress: {
        percent: number;
        estimated_hours: number;
        actual_hours: number;
        hours_remaining: number;
        efficiency: number;
    };
    subtasks: {
        total: number;
        completed: number;
    };
    team: {
        contributors: number;
        total_updates: number;
    };
}

export class ReportService extends BaseService<any> {
    constructor(
        private employeeService: EmployeeService,
        private departmentService: DepartmentService,
        private projectService: ProjectService,
        private taskService: TaskService,
        private leaveService: LeaveService,
        private attendanceService: AttendanceService,
        private performanceReviewService: PerformanceReviewService,
        private taskProgressService: TaskProgressService,
        private activityLogService: ActivityLogService
    ) {
        super(null as any);
    }

    // ==================== EXECUTIVE SUMMARY ====================

    /**
     * Báo cáo tổng quan điều hành
     */
    async getExecutiveSummary(dateRange: DateRange): Promise<ExecutiveSummary> {
        const [employees, departments, projects, tasks, leaveStats, attendanceStats, performanceStats] = await Promise.all([
            this.employeeService.findAll(),
            this.departmentService.findAll(),
            this.projectService.findAll(),
            this.taskService.findAll(),
            this.leaveService.getLeaveStats(),
            this.attendanceService.getCompanyStats(dateRange.startDate, dateRange.endDate),
            this.performanceReviewService.getReviewStats()
        ]);

        const activeEmployees = employees.filter(e => e.status === 'active').length;
        const activeProjects = projects.filter(p => p.status === 'active').length;
        const completedTasks = tasks.filter(t => t.status === 'completed').length;

        // Calculate total salary cost
        let totalSalaryCost = 0;
        for (const emp of employees) {
            if (emp.salary && emp.status === 'active') {
                totalSalaryCost += emp.salary;
            }
        }

        // Calculate budget usage
        let totalBudget = 0;
        let totalActualCost = 0;
        for (const project of projects) {
            if (project.budget) totalBudget += project.budget;
            if (project.actual_cost) totalActualCost += project.actual_cost;
        }

        return {
            period: dateRange,
            overview: {
                total_employees: employees.length,
                active_employees: activeEmployees,
                total_departments: departments.length,
                total_projects: projects.length,
                active_projects: activeProjects,
                total_tasks: tasks.length,
                completed_tasks: completedTasks,
                task_completion_rate: tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0
            },
            attendance: {
                avg_attendance_rate: attendanceStats.attendance_rate || 0,
                total_working_days: attendanceStats.total_records || 0,
                total_overtime_hours: attendanceStats.total_overtime || 0,
                total_late_days: attendanceStats.late || 0,
                total_absent_days: attendanceStats.absent || 0
            },
            leave: {
                total_leave_requests: leaveStats.total_requests,
                approved_leaves: leaveStats.approved,
                total_leave_days: leaveStats.total_days,
                avg_leave_days_per_employee: employees.length > 0 ? leaveStats.total_days / employees.length : 0
            },
            performance: {
                avg_performance_score: performanceStats.average_score || 0,
                top_performers_count: performanceStats.by_rating?.find(r => r.rating === 'Xuất sắc')?.count || 0,
                underperformers_count: performanceStats.by_rating?.find(r => r.rating === 'Cần cải thiện' || r.rating === 'Kém')?.count || 0
            },
            financial: {
                total_salary_cost: totalSalaryCost,
                total_project_budget: totalBudget,
                total_actual_cost: totalActualCost,
                budget_usage_percent: totalBudget > 0 ? (totalActualCost / totalBudget) * 100 : 0
            }
        };
    }

    // ==================== EMPLOYEE REPORTS ====================

    /**
     * Báo cáo nhân viên tổng hợp
     */
    async getEmployeeReport(employeeId: number, dateRange: DateRange): Promise<EmployeeReport | null> {
        const employee = await this.employeeService.findById(employeeId);
        if (!employee) return null;

        const [performance, tasks, attendance, leaveBalance] = await Promise.all([
            this.performanceReviewService.getReviewsByEmployee(employeeId),
            this.taskService.getTasksByAssignee(employeeId),
            this.attendanceService.getEmployeeStats(employeeId, dateRange.startDate, dateRange.endDate),
            this.leaveService.getLeaveBalance(employeeId, new Date().getFullYear())
        ]);

        // Performance stats
        const completedReviews = performance.filter(r => r.status === 'completed');
        const avgScore = completedReviews.length > 0
            ? completedReviews.reduce((sum, r) => sum + (r.overall_score || 0), 0) / completedReviews.length
            : 0;

        const lastReview = completedReviews.sort((a, b) =>
            new Date(b.review_date).getTime() - new Date(a.review_date).getTime()
        )[0];

        // Task stats
        const completedTasks = tasks.filter(t => t.status === 'completed').length;
        const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
        const overdueTasks = tasks.filter(t =>
            t.status !== 'completed' && t.due_date && t.due_date < new Date().toISOString().split('T')[0]
        ).length;

        return {
            employee_id: employee.id,
            employee_name: employee.full_name,
            employee_code: employee.employee_code,
            department: employee.department_id?.toString() || 'N/A',
            position: employee.position,
            join_date: employee.hire_date,
            status: employee.status || 'active',
            performance: {
                avg_score: avgScore,
                last_review_date: lastReview?.review_date || '',
                review_count: completedReviews.length,
                rating: this.getRatingLabel(avgScore)
            },
            tasks: {
                total: tasks.length,
                completed: completedTasks,
                in_progress: inProgressTasks,
                overdue: overdueTasks,
                completion_rate: tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0
            },
            attendance: {
                total_days: attendance.total_days,
                present: attendance.present_days,
                absent: attendance.absent_days,
                late: attendance.late_days,
                attendance_rate: attendance.attendance_rate,
                total_overtime: attendance.total_overtime
            },
            leave: {
                total_days: leaveBalance.annual.used + leaveBalance.sick.used,
                annual_used: leaveBalance.annual.used,
                annual_remaining: leaveBalance.annual.remaining,
                sick_days: leaveBalance.sick.used
            }
        };
    }

    /**
     * Báo cáo tất cả nhân viên
     */
    async getAllEmployeesReport(dateRange: DateRange): Promise<EmployeeReport[]> {
        const employees = await this.employeeService.findAll();
        const reports: EmployeeReport[] = [];

        for (const employee of employees) {
            const report = await this.getEmployeeReport(employee.id, dateRange);
            if (report) reports.push(report);
        }

        return reports;
    }

    // ==================== DEPARTMENT REPORTS ====================

    /**
     * Báo cáo phòng ban
     */
    async getDepartmentReport(departmentId: number): Promise<DepartmentReport | null> {
        const department = await this.departmentService.findById(departmentId);
        if (!department) return null;

        const [employees, projects, tasks, attendance, performance, budget] = await Promise.all([
            this.employeeService.getEmployeesByDepartment(departmentId),
            this.projectService.getProjectsByDepartment(departmentId),
            this.getDepartmentTasks(departmentId),
            this.getDepartmentAttendance(departmentId),
            this.getDepartmentPerformance(departmentId),
            this.departmentService.getBudgetStats(departmentId)
        ]);

        const activeEmployees = employees.filter(e => e.status === 'active').length;
        const activeProjects = projects.filter(p => p.status === 'active').length;

        let totalTasks = 0;
        let completedTasks = 0;
        for (const task of tasks) {
            totalTasks++;
            if (task.status === 'completed') completedTasks++;
        }

        let managerName = '';
        if (department.manager_id) {
            const manager = await this.employeeService.findById(department.manager_id);
            if (manager) managerName = manager.full_name;
        }

        const budgetData = budget[0] || {};

        return {
            department_id: department.id,
            department_name: department.name,
            manager_name: managerName,
            employee_count: employees.length,
            active_employees: activeEmployees,
            project_count: projects.length,
            active_projects: activeProjects,
            task_stats: {
                total: totalTasks,
                completed: completedTasks,
                completion_rate: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0
            },
            attendance: {
                avg_attendance_rate: attendance.avg_rate || 0,
                total_overtime: attendance.total_overtime || 0
            },
            performance: {
                avg_score: performance.avg_score || 0,
                top_performers: performance.top_performers || 0
            },
            budget: {
                allocated: department.budget || 0,
                actual: budgetData.actual_spent || 0,
                remaining: (department.budget || 0) - (budgetData.actual_spent || 0),
                usage_percent: budgetData.budget_usage_percent || 0
            }
        };
    }

    /**
     * Báo cáo tất cả phòng ban
     */
    async getAllDepartmentsReport(): Promise<DepartmentReport[]> {
        const departments = await this.departmentService.findAll();
        const reports: DepartmentReport[] = [];

        for (const department of departments) {
            const report = await this.getDepartmentReport(department.id);
            if (report) reports.push(report);
        }

        return reports;
    }

    // ==================== PROJECT REPORTS ====================

    /**
     * Báo cáo dự án
     */
    async getProjectReport(projectId: number): Promise<ProjectReport | null> {
        const project = await this.projectService.findById(projectId);
        if (!project) return null;

        const [tasks, team] = await Promise.all([
            this.taskService.getTasksByProject(projectId),
            this.getProjectTeam(projectId)
        ]);

        const completedTasks = tasks.filter(t => t.status === 'completed').length;
        const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
        const pendingTasks = tasks.filter(t => t.status === 'pending' || t.status === 'assigned').length;

        const totalHours = team.reduce((sum, m) => sum + m.total_hours, 0);
        const avgHoursPerMember = team.length > 0 ? totalHours / team.length : 0;

        const isOverdue = project.end_date && project.status !== 'completed'
            ? new Date(project.end_date) < new Date()
            : false;

        let departmentName = '';
        if (project.department_id) {
            const dept = await this.departmentService.findById(project.department_id);
            if (dept) departmentName = dept.name;
        }

        let managerName = '';
        if (project.manager_id) {
            const manager = await this.employeeService.findById(project.manager_id);
            if (manager) managerName = manager.full_name;
        }

        const startDate = project.start_date ? new Date(project.start_date) : null;
        const endDate = project.end_date ? new Date(project.end_date) : null;
        const durationDays = startDate && endDate
            ? Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
            : 0;

        return {
            project_id: project.id,
            project_name: project.name,
            project_code: project.project_code,
            department: departmentName,
            manager: managerName,
            status: project.status || 'planning',
            priority: project.priority || 'medium',
            timeline: {
                start_date: project.start_date || '',
                end_date: project.end_date || '',
                actual_end_date: project.actual_end_date || '',
                duration_days: durationDays,
                is_overdue: isOverdue
            },
            progress: {
                current: project.progress_percent || 0,
                target: 100,
                variance: 100 - (project.progress_percent || 0)
            },
            tasks: {
                total: tasks.length,
                completed: completedTasks,
                in_progress: inProgressTasks,
                pending: pendingTasks,
                completion_rate: tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0
            },
            budget: {
                planned: project.budget || 0,
                actual: project.actual_cost || 0,
                variance: (project.budget || 0) - (project.actual_cost || 0),
                usage_percent: project.budget && project.budget > 0
                    ? ((project.actual_cost || 0) / project.budget) * 100
                    : 0
            },
            team: {
                total_members: team.length,
                total_hours: totalHours,
                avg_hours_per_member: avgHoursPerMember
            }
        };
    }

    /**
     * Báo cáo tất cả dự án
     */
    async getAllProjectsReport(): Promise<ProjectReport[]> {
        const projects = await this.projectService.findAll();
        const reports: ProjectReport[] = [];

        for (const project of projects) {
            const report = await this.getProjectReport(project.id);
            if (report) reports.push(report);
        }

        return reports;
    }

    // ==================== TASK REPORTS ====================

    /**
     * Báo cáo task
     */
    async getTaskReport(taskId: number): Promise<TaskReport | null> {
        const task = await this.taskService.findById(taskId);
        if (!task) return null;

        const [subtasks, progress, contributors] = await Promise.all([
            this.taskService.findByCondition('parent_task_id = ?', [taskId]),
            this.taskProgressService.getTaskProgressReport(taskId),
            this.taskProgressService.getTaskContributors(taskId)
        ]);

        const completedSubtasks = subtasks.filter(st => st.status === 'completed').length;

        let projectName = '';
        if (task.project_id) {
            const project = await this.projectService.findById(task.project_id);
            if (project) projectName = project.name;
        }

        let assigneeName = '';
        if (task.assignee_id) {
            const assignee = await this.employeeService.findById(task.assignee_id);
            if (assignee) assigneeName = assignee.full_name;
        }

        const dueDate = task.due_date ? new Date(task.due_date) : null;
        const completedDate = task.completed_date ? new Date(task.completed_date) : null;
        const daysLate = dueDate && !completedDate && dueDate < new Date()
            ? Math.ceil((new Date().getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24))
            : 0;

        return {
            task_id: task.id,
            task_code: task.task_code,
            title: task.title,
            project: projectName,
            assignee: assigneeName,
            status: task.status ?? 'unknown',
            priority: task.priority || 'medium',
            task_type: task.task_type || 'task',
            timeline: {
                start_date: task.start_date || '',
                due_date: task.due_date || '',
                completed_date: task.completed_date || '',
                days_late: daysLate
            },
            progress: {
                percent: task.completion_percent || 0,
                estimated_hours: task.estimated_hours || 0,
                actual_hours: task.actual_hours || 0,
                hours_remaining: Math.max(0, (task.estimated_hours || 0) - (task.actual_hours || 0)),
                efficiency: task.estimated_hours && task.estimated_hours > 0
                    ? ((task.estimated_hours - (task.actual_hours || 0)) / task.estimated_hours) * 100
                    : 0
            },
            subtasks: {
                total: subtasks.length,
                completed: completedSubtasks
            },
            team: {
                contributors: contributors.length,
                total_updates: progress?.updates?.length || 0
            }
        };
    }

    // ==================== ATTENDANCE REPORTS ====================

    /**
     * Báo cáo chấm công tổng hợp
     */
    async getAttendanceSummaryReport(dateRange: DateRange): Promise<any> {
        const stats = await this.attendanceService.getCompanyStats(dateRange.startDate, dateRange.endDate);
        const departments = await this.departmentService.findAll();

        const departmentReports: any[] = [];
        for (const dept of departments) {
            const deptStats = await this.attendanceService.getDepartmentMonthlyReport(
                dept.id,
                new Date(dateRange.startDate).getMonth() + 1,
                new Date(dateRange.startDate).getFullYear()
            );
            departmentReports.push(deptStats);
        }

        return {
            period: dateRange,
            summary: stats,
            by_department: departmentReports,
            top_performers: await this.attendanceService.getTopPerformers(dateRange.startDate, dateRange.endDate, 10)
        };
    }

    /**
     * Báo cáo chấm công theo phòng ban
     */
    async getDepartmentAttendanceReport(departmentId: number, month: number, year: number): Promise<any> {
        return this.attendanceService.getDepartmentMonthlyReport(departmentId, month, year);
    }

    // ==================== LEAVE REPORTS ====================

    /**
     * Báo cáo nghỉ phép tổng hợp
     */
    async getLeaveSummaryReport(year: number): Promise<any> {
        const stats = await this.leaveService.getLeaveStats(year);
        const departments = await this.departmentService.findAll();

        const departmentReports: any[] = [];
        for (const dept of departments) {
            const deptStats = await this.leaveService.getLeaveStatsByDepartment(dept.id, year);
            departmentReports.push(deptStats);
        }

        return {
            year,
            summary: stats,
            by_department: departmentReports,
            employees_low_on_leave: await this.leaveService.getEmployeesLowOnLeave(5, year)
        };
    }

    // ==================== PERFORMANCE REPORTS ====================

    /**
     * Báo cáo hiệu suất tổng hợp
     */
    async getPerformanceSummaryReport(year: number): Promise<any> {
        const stats = await this.performanceReviewService.getReviewStats(year);
        const topPerformers = await this.performanceReviewService.getTopPerformers(10, year);
        const underperformers = await this.performanceReviewService.getUnderperformers(2.5, year);

        return {
            year,
            summary: stats,
            top_performers: topPerformers,
            underperformers: underperformers,
            by_department: stats.by_department
        };
    }

    /**
     * Báo cáo hiệu suất theo phòng ban
     */
    async getDepartmentPerformanceReport(departmentId: number, year: number): Promise<any> {
        return this.performanceReviewService.getDepartmentReviewStats(departmentId, year);
    }

    // ==================== PRODUCTIVITY REPORTS ====================

    /**
     * Báo cáo năng suất làm việc
     */
    async getProductivityReport(dateRange: DateRange): Promise<any> {
        const [tasks, progress, attendance] = await Promise.all([
            this.taskService.findAll(),
            this.taskProgressService.getProgressStats(dateRange.startDate, dateRange.endDate),
            this.attendanceService.getCompanyStats(dateRange.startDate, dateRange.endDate)
        ]);

        const completedTasks = tasks.filter(t =>
            t.status === 'completed' &&
            t.completed_date &&
            t.completed_date >= dateRange.startDate &&
            t.completed_date <= dateRange.endDate
        ).length;

        const totalEstimatedHours = tasks.reduce((sum, t) => sum + (t.estimated_hours || 0), 0);
        const totalActualHours = tasks.reduce((sum, t) => sum + (t.actual_hours || 0), 0);

        return {
            period: dateRange,
            productivity_metrics: {
                tasks_completed: completedTasks,
                tasks_completed_per_day: this.calculatePerDay(completedTasks, dateRange),
                total_hours_logged: progress.total_hours,
                average_hours_per_day: progress.total_hours / this.getDaysInRange(dateRange),
                estimated_vs_actual: {
                    estimated: totalEstimatedHours,
                    actual: totalActualHours,
                    variance: totalEstimatedHours - totalActualHours,
                    efficiency: totalEstimatedHours > 0 ? (totalActualHours / totalEstimatedHours) * 100 : 0
                }
            },
            attendance_impact: {
                avg_attendance_rate: attendance.attendance_rate || 0,
                total_overtime: attendance.total_overtime || 0,
                overtime_impact: attendance.total_overtime ? (attendance.total_overtime / progress.total_hours) * 100 : 0
            },
            top_contributors: await this.taskProgressService.getTopContributors(10, dateRange.startDate, dateRange.endDate)
        };
    }

    // ==================== FINANCIAL REPORTS ====================

    /**
     * Báo cáo tài chính tổng hợp
     */
    async getFinancialReport(year: number): Promise<any> {
        const [employees, projects] = await Promise.all([
            this.employeeService.findAll(),
            this.projectService.findAll()
        ]);

        // Salary cost
        let totalSalaryCost = 0;
        let salaryByDepartment = new Map<number, number>();

        for (const emp of employees) {
            if (emp.salary && emp.status === 'active') {
                totalSalaryCost += emp.salary;
                if (emp.department_id) {
                    salaryByDepartment.set(
                        emp.department_id,
                        (salaryByDepartment.get(emp.department_id) || 0) + emp.salary
                    );
                }
            }
        }

        // Project budget
        let totalBudget = 0;
        let totalActualCost = 0;
        let budgetByDepartment = new Map<number, { budget: number; actual: number }>();

        for (const project of projects) {
            if (project.budget) totalBudget += project.budget;
            if (project.actual_cost) totalActualCost += project.actual_cost;

            if (project.department_id) {
                const existing = budgetByDepartment.get(project.department_id) || { budget: 0, actual: 0 };
                budgetByDepartment.set(project.department_id, {
                    budget: existing.budget + (project.budget || 0),
                    actual: existing.actual + (project.actual_cost || 0)
                });
            }
        }

        return {
            year,
            summary: {
                total_salary_cost: totalSalaryCost,
                total_project_budget: totalBudget,
                total_actual_cost: totalActualCost,
                total_variance: totalBudget - totalActualCost,
                budget_usage_percent: totalBudget > 0 ? (totalActualCost / totalBudget) * 100 : 0,
                total_operating_cost: totalSalaryCost + totalActualCost
            },
            by_department: Array.from(salaryByDepartment.keys()).map(deptId => ({
                department_id: deptId,
                salary_cost: salaryByDepartment.get(deptId) || 0,
                project_budget: budgetByDepartment.get(deptId)?.budget || 0,
                project_actual: budgetByDepartment.get(deptId)?.actual || 0
            }))
        };
    }

    // ==================== EXPORT FUNCTIONS ====================

    /**
     * Export report to CSV
     */
    async exportToCsv(data: any[], filename: string): Promise<string> {
        if (!data || data.length === 0) return '';

        const headers = Object.keys(data[0]);
        const rows = data.map(row =>
            headers.map(header => {
                let value = row[header];
                if (typeof value === 'object') value = JSON.stringify(value);
                if (typeof value === 'string' && value.includes(',')) value = `"${value}"`;
                return value;
            }).join(',')
        );

        return [headers.join(','), ...rows].join('\n');
    }

    /**
     * Generate complete company report
     */
    async generateCompanyReport(dateRange: DateRange): Promise<any> {
        const [executiveSummary, employees, departments, projects, attendance, leave, performance, productivity] = await Promise.all([
            this.getExecutiveSummary(dateRange),
            this.getAllEmployeesReport(dateRange),
            this.getAllDepartmentsReport(),
            this.getAllProjectsReport(),
            this.getAttendanceSummaryReport(dateRange),
            this.getLeaveSummaryReport(new Date(dateRange.startDate).getFullYear()),
            this.getPerformanceSummaryReport(new Date(dateRange.startDate).getFullYear()),
            this.getProductivityReport(dateRange)
        ]);

        return {
            generated_at: new Date().toISOString(),
            period: dateRange,
            executive_summary: executiveSummary,
            employee_report: employees,
            department_report: departments,
            project_report: projects,
            attendance_report: attendance,
            leave_report: leave,
            performance_report: performance,
            productivity_report: productivity
        };
    }

    // ==================== HELPER METHODS ====================

    /**
     * Get rating label
     */
    private getRatingLabel(score: number): string {
        if (score >= 4.5) return 'Xuất sắc';
        if (score >= 3.5) return 'Tốt';
        if (score >= 2.5) return 'Đạt yêu cầu';
        if (score >= 1.5) return 'Cần cải thiện';
        return 'Kém';
    }

    /**
     * Calculate per day value
     */
    private calculatePerDay(value: number, dateRange: DateRange): number {
        const days = this.getDaysInRange(dateRange);
        return days > 0 ? value / days : 0;
    }

    /**
     * Get number of days in range
     */
    private getDaysInRange(dateRange: DateRange): number {
        const start = new Date(dateRange.startDate);
        const end = new Date(dateRange.endDate);
        return Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    }

    /**
     * Get department tasks
     */
    private async getDepartmentTasks(departmentId: number): Promise<Task[]> {
        const projects = await this.projectService.getProjectsByDepartment(departmentId);
        const allTasks: Task[] = [];

        for (const project of projects) {
            const tasks = await this.taskService.getTasksByProject(project.id);
            allTasks.push(...tasks);
        }

        return allTasks;
    }

    /**
     * Get department attendance
     */
    private async getDepartmentAttendance(departmentId: number): Promise<any> {
        const employees = await this.employeeService.getEmployeesByDepartment(departmentId);
        let totalRate = 0;
        let totalOvertime = 0;
        let count = 0;

        for (const employee of employees) {
            const stats = await this.attendanceService.getEmployeeStats(
                employee.id,
                new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
                new Date().toISOString().split('T')[0]
            );
            totalRate += stats.attendance_rate;
            totalOvertime += stats.total_overtime;
            count++;
        }

        return {
            avg_rate: count > 0 ? totalRate / count : 0,
            total_overtime: totalOvertime
        };
    }

    /**
     * Get department performance
     */
    private async getDepartmentPerformance(departmentId: number): Promise<any> {
        const employees = await this.employeeService.getEmployeesByDepartment(departmentId);
        let totalScore = 0;
        let topPerformers = 0;
        let count = 0;

        for (const employee of employees) {
            const reviews = await this.performanceReviewService.getReviewsByEmployee(employee.id);
            const completedReviews = reviews.filter(r => r.status === 'completed');
            const avgScore = completedReviews.length > 0
                ? completedReviews.reduce((sum, r) => sum + (r.overall_score || 0), 0) / completedReviews.length
                : 0;

            if (avgScore >= 4.5) topPerformers++;
            if (avgScore > 0) {
                totalScore += avgScore;
                count++;
            }
        }

        return {
            avg_score: count > 0 ? totalScore / count : 0,
            top_performers: topPerformers
        };
    }

    /**
     * Get project team
     */
    private async getProjectTeam(projectId: number): Promise<any[]> {
        const tasks = await this.taskService.getTasksByProject(projectId);
        const employeeMap = new Map<number, { employee_id: number; total_hours: number }>();

        for (const task of tasks) {
            if (task.assignee_id) {
                if (!employeeMap.has(task.assignee_id)) {
                    employeeMap.set(task.assignee_id, {
                        employee_id: task.assignee_id,
                        total_hours: 0
                    });
                }
                const emp = employeeMap.get(task.assignee_id)!;
                emp.total_hours += task.actual_hours || 0;
            }
        }

        const result: any[] = [];
        for (const [empId, data] of employeeMap) {
            const employee = await this.employeeService.findById(empId);
            result.push({
                employee_id: empId,
                employee_name: employee?.full_name || `Employee ${empId}`,
                total_hours: data.total_hours
            });
        }

        return result;
    }
}

export default ReportService;