import apiClient from '@/utils/apiClient';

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

/* =========================
   EXECUTIVE SUMMARY
========================= */
export const getExecutiveSummary = async (dateRange: DateRange): Promise<ExecutiveSummary> => {
    const res = await apiClient.get('/reports/executive-summary', {
        params: dateRange
    });
    return res.data;
};

/* =========================
   EMPLOYEE REPORTS
========================= */
export const getEmployeeReport = async (employeeId: string, dateRange: DateRange): Promise<EmployeeReport> => {
    const res = await apiClient.get(`/reports/employee/${employeeId}`, {
        params: dateRange
    });
    return res.data;
};

export const getMyReport = async (dateRange: DateRange): Promise<EmployeeReport> => {
    const res = await apiClient.get('/reports/my-report', {
        params: dateRange
    });
    return res.data;
};

export const getAllEmployeesReport = async (dateRange: DateRange): Promise<EmployeeReport[]> => {
    const res = await apiClient.get('/reports/employees', {
        params: dateRange
    });
    return res.data;
};

export const exportEmployeeReportToCsv = async (employeeId: string, dateRange: DateRange) => {
    const res = await apiClient.get(`/reports/employee/${employeeId}/export/csv`, { params: dateRange, responseType: 'blob' });
    return res.data;
};

/* =========================
   DEPARTMENT REPORTS
========================= */
export const getDepartmentReport = async (departmentId: string): Promise<DepartmentReport> => {
    const res = await apiClient.get(`/reports/department/${departmentId}`);
    return res.data;
};

export const getAllDepartmentsReport = async (): Promise<DepartmentReport[]> => {
    const res = await apiClient.get('/reports/departments');
    return res.data;
};

export const exportDepartmentReportToCsv = async (departmentId: string) => {
    const res = await apiClient.get(`/reports/department/${departmentId}/export/csv`, { responseType: 'blob' });
    return res.data;
};

/* =========================
   PROJECT REPORTS
========================= */
export const getProjectReport = async (projectId: string): Promise<ProjectReport> => {
    const res = await apiClient.get(`/reports/project/${projectId}`);
    return res.data;
};

export const getAllProjectsReport = async (): Promise<ProjectReport[]> => {
    const res = await apiClient.get('/reports/projects');
    return res.data;
};

export const exportProjectReportToCsv = async (projectId: string) => {
    const res = await apiClient.get(`/reports/project/${projectId}/export/csv`, { responseType: 'blob' });
    return res.data;
};

/* =========================
   ATTENDANCE REPORTS
========================= */
export const getAttendanceSummaryReport = async (dateRange: DateRange): Promise<any> => {
    const res = await apiClient.get('/reports/attendance-summary', {
        params: dateRange
    });
    return res.data;
};

export const getDepartmentAttendanceReport = async (departmentId: string, month?: string, year?: string): Promise<any> => {
    const res = await apiClient.get(`/reports/attendance/department/${departmentId}`, { params: { ...(month ? { month } : {}), ...(year ? { year } : {}) } });
    return res.data;
};

/* =========================
   LEAVE REPORTS
========================= */
export const getLeaveSummaryReport = async (year?: string): Promise<any> => {
    const res = await apiClient.get('/reports/leave-summary', { params: year ? { year } : undefined });
    return res.data;
};

/* =========================
   PERFORMANCE REPORTS
========================= */
export const getPerformanceSummaryReport = async (year?: string): Promise<any> => {
    const res = await apiClient.get('/reports/performance-summary', { params: year ? { year } : undefined });
    return res.data;
};

export const getDepartmentPerformanceReport = async (departmentId: string, year?: string): Promise<any> => {
    const res = await apiClient.get(`/reports/performance/department/${departmentId}`, { params: year ? { year } : undefined });
    return res.data;
};

/* =========================
   PRODUCTIVITY REPORT
========================= */
export const getProductivityReport = async (dateRange: DateRange): Promise<any> => {
    const res = await apiClient.get('/reports/productivity', { params: dateRange });
    return res.data;
};

/* =========================
   FINANCIAL REPORT
========================= */
export const getFinancialReport = async (year?: string): Promise<any> => {
    const res = await apiClient.get('/reports/financial', { params: year ? { year } : undefined });
    return res.data;
};

/* =========================
   COMPANY REPORT
========================= */
export const generateCompanyReport = async (dateRange: DateRange): Promise<any> => {
    const res = await apiClient.get('/reports/company', { params: dateRange });
    return res.data;
};

export const exportCompanyReportToCsv = async (dateRange: DateRange) => {
    const res = await apiClient.get('/reports/company/export/csv', { params: dateRange, responseType: 'blob' });
    return res.data;
};