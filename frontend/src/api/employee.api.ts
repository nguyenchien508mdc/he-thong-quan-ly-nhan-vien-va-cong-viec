import apiClient from '@/utils/apiClient';
import type {
    Employee
} from '@/types';

export interface CreateEmployeeDTO {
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

export interface UpdateEmployeeDTO extends Partial<CreateEmployeeDTO> {
    status?: 'active' | 'probation' | 'on_leave' | 'resigned' | 'terminated';
    avatarUrl?: string;
}

/* =========================
   BASIC CRUD
========================= */

// Tạo employee
export const createEmployee = async (payload: CreateEmployeeDTO): Promise<Employee> => {
    const res = await apiClient.post('/employees', payload);
    return res.data;
};

// Cập nhật employee
export const updateEmployee = async (
    id: string,
    payload: UpdateEmployeeDTO & { avatar?: File } // avatar là file từ input
): Promise<Employee> => {
    const formData = new FormData();

    // Thêm tất cả key-value từ payload vào FormData
    Object.entries(payload).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
            formData.append(key, value as any); // 'any' vì FormData chỉ nhận string|Blob
        }
    });

    const res = await apiClient.put(`/employees/${id}`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data', // Axios tự handle boundary
        },
    });

    return res.data;
};

// Xóa employee
export const deleteEmployee = async (id: string, reason?: string): Promise<void> => {
    await apiClient.delete(`/employees/${id}`, { params: { reason: reason } });
};

// Lấy employee theo ID
export const getEmployeeById = async (id: string): Promise<Employee> => {
    const res = await apiClient.get(`/employees/${id}`);
    return res.data;
};

// Lấy tất cả employees
export const getAllEmployees = async (): Promise<Employee[]> => {
    const res = await apiClient.get('/employees');
    return res.data;
};


/* =========================
   MY PROFILE
========================= */

export const getMyProfile = async (): Promise<Employee> => {
    const res = await apiClient.get('/employees/me');
    return res.data;
};

export const updateMyProfile = async (payload: UpdateEmployeeDTO): Promise<Employee> => {
    const res = await apiClient.put('/employees/me', payload);
    return res.data;
};


/* =========================
   DETAILS & RELATIONS
========================= */

// Chi tiết đầy đủ
export const getEmployeeDetails = async (id: string): Promise<Employee> => {
    const res = await apiClient.get(`/employees/${id}/details`);
    return res.data;
};

// Theo phòng ban
export const getEmployeesByDepartment = async (departmentId: string): Promise<Employee[]> => {
    const res = await apiClient.get(`/employees/department/${departmentId}`);
    return res.data;
};

// Theo manager
export const getEmployeesByManager = async (managerId: string): Promise<Employee[]> => {
    const res = await apiClient.get(`/employees/manager/${managerId}`);
    return res.data;
};

// Subordinates
export const getSubordinates = async (
    id: string,
    recursive?: boolean
): Promise<Employee[]> => {
    const res = await apiClient.get(`/employees/${id}/subordinates`, {
        params: {
            ...(recursive !== undefined && { recursive }),
        },
    });

    return res.data;
};

// Manager chain
export const getManagerChain = async (id: string): Promise<Employee[]> => {
    const res = await apiClient.get(`/employees/${id}/manager-chain`);
    return res.data;
};


/* =========================
   FILTER / QUERY
========================= */

export const getEmployeesByStatus = async (status: string): Promise<Employee[]> => {
    const res = await apiClient.get(`/employees/status/${status}`);
    return res.data;
};

export const getEmployeesBySkill = async (skill: string): Promise<Employee[]> => {
    const res = await apiClient.get(`/employees/skill/${skill}`);
    return res.data;
};

// Tìm theo mã / identifier
export const findByIdentifier = async (identifier: string): Promise<Employee> => {
    const res = await apiClient.get(`/employees/search/identifier`, {
        params: { identifier }
    });
    return res.data;
};

// Search chung
export const searchEmployees = async (
    params: {
        keyword?: string;
        departmentId?: number;
        managerId?: number;
        status?: string;
        position?: string;
        level?: string;
        contractType?: string;
        fromDate?: string;
        toDate?: string;
    }
): Promise<Employee[]> => {
    const res = await apiClient.get('/employees/search', {
        params: {
            ...(params.keyword !== undefined && { keyword: params.keyword }),
            ...(params.departmentId !== undefined && { departmentId: params.departmentId }),
            ...(params.managerId !== undefined && { managerId: params.managerId }),
            ...(params.status !== undefined && { status: params.status }),
            ...(params.position !== undefined && { position: params.position }),
            ...(params.level !== undefined && { level: params.level }),
            ...(params.contractType !== undefined && { contractType: params.contractType }),
            ...(params.fromDate !== undefined && { fromDate: params.fromDate }),
            ...(params.toDate !== undefined && { toDate: params.toDate }),
        },
    });

    return res.data;
};

/* =========================
   SPECIAL LISTS
========================= */

export const getContractExpiringSoon = async (
    days?: number
): Promise<Employee[]> => {
    const res = await apiClient.get('/employees/contract-expiring', {
        params: {
            ...(days !== undefined && { days }),
        },
    });

    return res.data;
};

export const getProbationEmployees = async (): Promise<Employee[]> => {
    const res = await apiClient.get('/employees/probation');
    return res.data;
};

export const getBirthdayThisMonth = async (): Promise<Employee[]> => {
    const res = await apiClient.get('/employees/birthday-this-month');
    return res.data;
};


/* =========================
   STATISTICS
========================= */

export const getEmployeeStats = async (): Promise<any> => {
    const res = await apiClient.get('/employees/stats');
    return res.data;
};

export const getEmployeeSummaryByDepartment = async (): Promise<any> => {
    const res = await apiClient.get('/employees/stats/by-department');
    return res.data;
};

export const getAgeStats = async (): Promise<any> => {
    const res = await apiClient.get('/employees/stats/by-age');
    return res.data;
};

export const getTurnoverRate = async (
    startDate: string,
    endDate: string
): Promise<any> => {
    const res = await apiClient.get('/employees/stats/turnover', {
        params: {
            startDate,
            endDate,
        },
    });

    return res.data;
};


/* =========================
   BUSINESS OPERATIONS
========================= */

// Chuyển phòng ban
export const transferDepartment = async (
    id: string,
    departmentId: string,
    reason?: string
): Promise<void> => {
    const res = await apiClient.post(`/employees/${id}/transfer-department`, {
        departmentId,
        ...(reason !== undefined && { reason }),
    });

    return res.data;
};

// Promote
export const promoteEmployee = async (
    id: string,
    data: {
        position: string;
        level: string;
        salary?: number;
    }
): Promise<void> => {
    await apiClient.post(`/employees/${id}/promote`, data);
};

// Nghỉ việc
export const resignEmployee = async (
    id: string,
    data: {
        resignationDate: string;
        reason?: string;
    }
): Promise<void> => {
    await apiClient.post(`/employees/${id}/resign`, data);
};

// Add skill
export const addSkill = async (id: string, skill: string): Promise<void> => {
    await apiClient.post(`/employees/${id}/skills`, { skill });
};

// Remove skill
export const removeSkill = async (id: string, skill: string): Promise<void> => {
    await apiClient.delete(`/employees/${id}/skills/${skill}`);
};


/* =========================
   EXPORT
========================= */

export const exportEmployeesToCSV = async (
    filters?: {
        keyword?: string;
        departmentId?: number;
        status?: string;
    }
): Promise<Blob> => {
    const res = await apiClient.get('/employees/export/csv', {
        params: {
            ...(filters?.keyword && { keyword: filters.keyword }),
            ...(filters?.departmentId && { departmentId: filters.departmentId }),
            ...(filters?.status && { status: filters.status }),
        },
        responseType: 'blob',
    });

    return res.data;
};


/* =========================
   PAGINATION
========================= */

export const getPaginatedEmployees = async (
    params: {
        page?: number;
        limit?: number;
        departmentId?: number;
        status?: string;
        keyword?: string;
    }
): Promise<{
    data: Employee[];
    total: number;
}> => {
    const res = await apiClient.get('/employees/paginated', {
        params: {
            ...(params.page !== undefined && { page: params.page }),
            ...(params.limit !== undefined && { limit: params.limit }),
            ...(params.departmentId !== undefined && { departmentId: params.departmentId }),
            ...(params.status !== undefined && { status: params.status }),
            ...(params.keyword !== undefined && { keyword: params.keyword }),
        },
    });

    return {
        data: res.data.data,
        total: res.data.total,
    };
};