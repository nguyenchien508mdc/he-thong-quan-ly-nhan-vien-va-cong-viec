import apiClient from '@/utils/apiClient';
import type {
    Attendance,
    AttendanceStatus,
} from '@/types';

export type AttendanceRecordDTO = {
    employeeId: number;
    workDate: string;
    checkIn?: string;
    checkOut?: string;
    status?: AttendanceStatus;
    note?: string;
    createdBy?: number;
};

export type PayrollData = {
    employeeId: number;
    month: number;
    year: number;
    totalWorkDays: number;
    totalHours: number;
    totalOvertime: number;
    absentDays: number;
    lateDays: number;
    deductionAmount: number;
    overtimeAmount: number;
};

export type AttendancePaginationParams = {
    page?: number;
    limit?: number;
    employeeId?: number;
    status?: AttendanceStatus;
    fromDate?: string;
    toDate?: string;
};


/* =========================
   CRUD (STANDARDIZED) ko có controller
========================= */

// Create
export const createAttendance = async (
    payload: Partial<Attendance>
): Promise<Attendance> => {
    const res = await apiClient.post('/attendance', payload);
    return res.data;
};

// Update
export const updateAttendance = async (
    id: string,
    payload: Partial<Attendance>
): Promise<Attendance> => {
    const res = await apiClient.put(`/attendance/${id}`, payload);
    return res.data;
};

// Delete
export const deleteAttendance = async (
    id: string
): Promise<void> => {
    await apiClient.delete(`/attendance/${id}`);
};

// Get by id
export const getAttendanceById = async (
    id: string
): Promise<Attendance> => {
    const res = await apiClient.get(`/attendance/${id}`);
    return res.data;
};

// Get all
export const getAllAttendance = async (): Promise<Attendance[]> => {
    const res = await apiClient.get('/attendance');
    return res.data;
};

/* =========================
   CHECK-IN / CHECK-OUT
========================= */

export const checkIn = async (
    data?: {
        location?: string;
        note?: string;
    }
): Promise<any> => {
    const res = await apiClient.post('/attendance/check-in', data);

    return res.data;
};

export const checkOut = async (
    data?: {
        note?: string;
    }
): Promise<any> => {
    const res = await apiClient.post('/attendance/check-out', data);

    return res.data;
};

export const manualRecord = async (payload: AttendanceRecordDTO): Promise<Attendance> => {
    const res = await apiClient.post('/attendance/manual', payload);
    return res.data;
};

/* =========================
   MY ATTENDANCE
========================= */

export const getMyAttendance = async (
    params?: {
        month?: number;
        year?: number;
    }
): Promise<Attendance[]> => {
    const res = await apiClient.get('/attendance/my-attendance', {
        params: {
            ...(params?.month !== undefined && { month: params.month }),
            ...(params?.year !== undefined && { year: params.year }),
        },
    });

    return res.data;
};

export const getMyMonthlyReport = async (
    params?: {
        month?: number;
        year?: number;
    }
): Promise<any> => {
    const res = await apiClient.get('/attendance/my-monthly-report', {
        params: {
            ...(params?.month !== undefined && { month: params.month }),
            ...(params?.year !== undefined && { year: params.year }),
        },
    });

    return res.data;
};

export const exportMyAttendanceToCsv = async (
    params: {
        startDate: string;
        endDate: string;
    }
): Promise<Blob> => {
    const res = await apiClient.get('/attendance/my-export/csv', {
        params: {
            startDate: params.startDate,
            endDate: params.endDate,
        },
        responseType: 'blob',
    });

    return res.data;
};

export const generateMyPayrollData = async (
    params?: {
        month?: number;
        year?: number;
    }
): Promise<PayrollData> => {
    const res = await apiClient.get('/attendance/my-payroll', {
        params: {
            ...(params?.month !== undefined && { month: params.month }),
            ...(params?.year !== undefined && { year: params.year }),
        },
    });

    return res.data;
};

/* =========================
   QUERY BY EMPLOYEE
========================= */

export const getAttendanceByEmployee = async (
    employeeId: string,
    params?: {
        month?: number;
        year?: number;
    }
): Promise<Attendance[]> => {
    const res = await apiClient.get(
        `/attendance/employee/${employeeId}`,
        {
            params: {
                ...(params?.month !== undefined && { month: params.month }),
                ...(params?.year !== undefined && { year: params.year }),
            },
        }
    );

    return res.data;
};

export const getEmployeeStats = async (
    employeeId: string,
    params: {
        startDate: string;
        endDate: string;
    }
): Promise<any> => {
    const res = await apiClient.get(
        `/attendance/employee/${employeeId}/stats`,
        {
            params: {
                startDate: params.startDate,
                endDate: params.endDate,
            },
        }
    );

    return res.data;
};

export const getEmployeeMonthlyReport = async (
    employeeId: string,
    params?: {
        month?: number;
        year?: number;
    }
): Promise<any> => {
    const res = await apiClient.get(
        `/attendance/employee/${employeeId}/monthly-report`,
        {
            params: {
                ...(params?.month !== undefined && { month: params.month }),
                ...(params?.year !== undefined && { year: params.year }),
            },
        }
    );

    return res.data;
};

export const generateEmployeePayroll = async (
    employeeId: string,
    params?: {
        month?: number;
        year?: number;
    }
): Promise<PayrollData> => {
    const res = await apiClient.get(
        `/attendance/employee/${employeeId}/payroll`,
        {
            params: {
                ...(params?.month !== undefined && { month: params.month }),
                ...(params?.year !== undefined && { year: params.year }),
            },
        }
    );

    return res.data;
};

/* =========================
   QUERY BY DEPARTMENT
========================= */

export const getAttendanceByDepartment = async (
    departmentId: string,
    params?: {
        date?: string;
    }
): Promise<Attendance[]> => {
    const res = await apiClient.get(
        `/attendance/department/${departmentId}`,
        {
            params: {
                ...(params?.date && { date: params.date }),
            },
        }
    );

    return res.data;
};

export const getDepartmentMonthlyReport = async (
    departmentId: string,
    params?: {
        month?: number;
        year?: number;
    }
): Promise<any> => {
    const res = await apiClient.get(
        `/attendance/department/${departmentId}/monthly-report`,
        {
            params: {
                ...(params?.month !== undefined && { month: params.month }),
                ...(params?.year !== undefined && { year: params.year }),
            },
        }
    );

    return res.data;
};

/* =========================
   SUMMARY & STATS
========================= */

export const getTodaySummary = async (): Promise<any> => {
    const res = await apiClient.get('/attendance/today-summary');
    return res.data;
};

export const getCompanyStats = async (
    params: {
        startDate: string;
        endDate: string;
    }
): Promise<any> => {
    const res = await apiClient.get('/attendance/company-stats', {
        params: {
            startDate: params.startDate,
            endDate: params.endDate,
        },
    });

    return res.data;
};

export const getTopPerformers = async (params: {
    startDate: string;
    endDate: string;
    limit?: number;
}): Promise<any[]> => {
    const res = await apiClient.get('/attendance/top-performers', {
        params: {
            startDate: params.startDate,
            endDate: params.endDate,
            ...(params.limit !== undefined && { limit: params.limit }),
        },
    });

    return res.data;
};

export const getEmployeesOnLeave = async (
    params?: {
        date?: string;
    }
): Promise<any[]> => {
    const res = await apiClient.get('/attendance/on-leave', {
        params: {
            ...(params?.date && { date: params.date }),
        },
    });

    return res.data;
};

/* =========================
   DATE RANGE
========================= */

export const getAttendanceByDateRange = async (params: {
    employeeId: number;
    startDate: string;
    endDate: string;
}): Promise<Attendance[]> => {
    const res = await apiClient.get('/attendance/date-range', {
        params,
    });

    return res.data;
};

/* =========================
   EXPORT
========================= */

export const exportAttendanceToCsv = async (params: {
    employeeId: number;
    startDate: string;
    endDate: string;
}): Promise<Blob> => {
    const res = await apiClient.get('/attendance/export/csv', {
        params: {
            employeeId: params.employeeId,
            startDate: params.startDate,
            endDate: params.endDate,
        },
        responseType: 'blob',
    });

    return res.data;
};

/* =========================
   AUTO PROCESS (ADMIN)
========================= */

export const autoMarkAbsent = async (params?: {
    date?: string;
}): Promise<{
    count: number;
    message: string;
    date: string;
}> => {
    const res = await apiClient.post('/attendance/auto-mark-absent', {
        date: params?.date,
    });

    return res.data;
};

/* =========================
   PAGINATION
========================= */

export const getPaginatedAttendance = async (
    params: AttendancePaginationParams
): Promise<{
    data: Attendance[];
    total: number;
}> => {
    const res = await apiClient.get('/attendance/paginated', {
        params,
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};