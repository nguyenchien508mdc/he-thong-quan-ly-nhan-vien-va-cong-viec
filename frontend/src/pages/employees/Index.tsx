// frontend/src/pages/employees/Index.tsx
import { useState, useEffect, useCallback, useMemo, type JSX } from 'react';
import { useUserRole } from '@/hooks/useAuth';
import {
    Users,
    Search,
    Plus,
    Eye,
    Edit2,
    Trash2,
    ChevronLeft,
    ChevronRight,
    X,
    UserPlus,
    Image as ImageIcon,
    CheckCircle,
    AlertCircle,
    Clock,
    Download,
    RefreshCw,
} from 'lucide-react';

// APIs
import * as EmployeeAPI from '@/api/employee.api';
import * as DepartmentAPI from '@/api/department.api';

// Types
import type { Employee, Department } from '@/types';

// ============================
// TYPES
// ============================
type EmployeeStatus = 'active' | 'probation' | 'on_leave' | 'resigned' | 'terminated';
type EmployeeGender = 'male' | 'female' | 'other';

interface EmployeeFilters {
    search: string;
    departmentId: string;
    status: EmployeeStatus | 'all';
}

interface CreateEmployeeFormData {
    employee_code: string;
    full_name: string;
    email: string;
    phone: string;
    gender: EmployeeGender;
    birthday: string;
    address: string;
    department_id: string;
    position: string;
    manager_id: string;
    join_date: string;
    contract_type: 'official' | 'probation' | 'parttime' | 'contractor';
    contract_end_date: string;
    salary: number;
    bank_account: string;
    tax_code: string;
    skills: string[];
    status: EmployeeStatus;
    avatar?: File;
}

// ============================
// STATUS CONFIG
// ============================
const STATUS_CONFIG: Record<EmployeeStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    active: {
        label: 'Đang làm',
        color: '#059669',
        bg: '#ecfdf5',
        icon: <CheckCircle size={12} />
    },
    probation: {
        label: 'Thử việc',
        color: '#d97706',
        bg: '#fffbeb',
        icon: <Clock size={12} />
    },
    on_leave: {
        label: 'Nghỉ phép',
        color: '#0284c7',
        bg: '#f0f9ff',
        icon: <Clock size={12} />
    },
    resigned: {
        label: 'Đã nghỉ',
        color: '#dc2626',
        bg: '#fef2f2',
        icon: <AlertCircle size={12} />
    },
    terminated: {
        label: 'Bị sa thải',
        color: '#991b1b',
        bg: '#fef2f2',
        icon: <AlertCircle size={12} />
    }
};

// ============================
// AVATAR COMPONENT
// ============================
const EmployeeAvatar = ({ employee, size = 'md' }: { employee: Employee; size?: 'sm' | 'md' | 'lg' }) => {
    const sizeClass = size === 'sm' ? 'w-8 h-8 text-sm' : size === 'lg' ? 'w-12 h-12 text-lg' : 'w-10 h-10 text-base';

    if (employee.avatar_url) {
        return (
            <img
                src={employee.avatar_url}
                alt={employee.full_name}
                className={`${sizeClass} rounded-full object-cover`}
            />
        );
    }

    const initials = employee.full_name
        ?.split(' ')
        .map(n => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || '?';

    const colors = ['#667eea', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899'];
    const colorIndex = (employee.full_name?.length || 0) % colors.length;

    return (
        <div
            className={`${sizeClass} rounded-full flex items-center justify-center text-white font-medium`}
            style={{ background: colors[colorIndex] }}
        >
            {initials}
        </div>
    );
};

// ============================
// CREATE EMPLOYEE MODAL
// ============================
interface CreateEmployeeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    departments: Department[];
}

const CreateEmployeeModal = ({ isOpen, onClose, onSuccess, departments }: CreateEmployeeModalProps) => {
    const [formData, setFormData] = useState<CreateEmployeeFormData>({
        employee_code: '',
        full_name: '',
        email: '',
        phone: '',
        gender: 'male',
        birthday: '',
        address: '',
        department_id: '',
        position: '',
        manager_id: '',
        join_date: '',
        contract_type: 'official',
        contract_end_date: '',
        salary: 0,
        bank_account: '',
        tax_code: '',
        skills: [],
        status: 'active'
    });
    const [skillInput, setSkillInput] = useState('');
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleChange = (field: keyof CreateEmployeeFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleAddSkill = () => {
        if (skillInput.trim() && !formData.skills.includes(skillInput.trim())) {
            handleChange('skills', [...formData.skills, skillInput.trim()]);
            setSkillInput('');
        }
    };

    const handleRemoveSkill = (skill: string) => {
        handleChange('skills', formData.skills.filter(s => s !== skill));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            handleChange('avatar', file);
            const reader = new FileReader();
            reader.onloadend = () => setAvatarPreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const payload = new FormData();
            Object.entries(formData).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    if (key === 'skills') {
                        payload.append(key, JSON.stringify(value));
                    } else if (key === 'avatar' && value instanceof File) {
                        payload.append(key, value);
                    } else {
                        payload.append(key, String(value));
                    }
                }
            });

            await EmployeeAPI.createEmployee(payload as any);
            onSuccess();
            onClose();
            resetForm();
        } catch (error) {
            console.error('Failed to create employee:', error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            employee_code: '',
            full_name: '',
            email: '',
            phone: '',
            gender: 'male',
            birthday: '',
            address: '',
            department_id: '',
            position: '',
            manager_id: '',
            join_date: '',
            contract_type: 'official',
            contract_end_date: '',
            salary: 0,
            bank_account: '',
            tax_code: '',
            skills: [],
            status: 'active'
        });
        setSkillInput('');
        setAvatarPreview(null);
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container create-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>
                        <UserPlus size={20} />
                        Thêm nhân viên mới
                    </h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-body">
                    <div className="avatar-upload-section">
                        <div className="avatar-preview">
                            {avatarPreview ? (
                                <img src={avatarPreview} alt="Avatar preview" />
                            ) : (
                                <div className="avatar-placeholder">
                                    <ImageIcon size={32} />
                                </div>
                            )}
                        </div>
                        <label className="upload-btn">
                            <Upload size={14} />
                            Tải ảnh đại diện
                            <input type="file" accept="image/*" onChange={handleFileChange} hidden />
                        </label>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label>Mã nhân viên <span className="required">*</span></label>
                            <input
                                type="text"
                                placeholder="NV001"
                                value={formData.employee_code}
                                onChange={(e) => handleChange('employee_code', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Họ tên <span className="required">*</span></label>
                            <input
                                type="text"
                                placeholder="Nguyễn Văn A"
                                value={formData.full_name}
                                onChange={(e) => handleChange('full_name', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Email</label>
                            <input
                                type="email"
                                placeholder="example@company.com"
                                value={formData.email}
                                onChange={(e) => handleChange('email', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Số điện thoại</label>
                            <input
                                type="tel"
                                placeholder="0912345678"
                                value={formData.phone}
                                onChange={(e) => handleChange('phone', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Giới tính</label>
                            <select
                                value={formData.gender}
                                onChange={(e) => handleChange('gender', e.target.value)}
                                className="form-select"
                            >
                                <option value="male">Nam</option>
                                <option value="female">Nữ</option>
                                <option value="other">Khác</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Ngày sinh</label>
                            <input
                                type="date"
                                value={formData.birthday}
                                onChange={(e) => handleChange('birthday', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group full-width">
                            <label>Địa chỉ</label>
                            <input
                                type="text"
                                placeholder="Địa chỉ hiện tại"
                                value={formData.address}
                                onChange={(e) => handleChange('address', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Phòng ban</label>
                            <select
                                value={formData.department_id}
                                onChange={(e) => handleChange('department_id', e.target.value)}
                                className="form-select"
                            >
                                <option value="">Chọn phòng ban</option>
                                {departments.map(dept => (
                                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Chức vụ</label>
                            <input
                                type="text"
                                placeholder="Nhân viên"
                                value={formData.position}
                                onChange={(e) => handleChange('position', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Ngày vào làm</label>
                            <input
                                type="date"
                                value={formData.join_date}
                                onChange={(e) => handleChange('join_date', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Loại hợp đồng</label>
                            <select
                                value={formData.contract_type}
                                onChange={(e) => handleChange('contract_type', e.target.value)}
                                className="form-select"
                            >
                                <option value="official">Chính thức</option>
                                <option value="probation">Thử việc</option>
                                <option value="parttime">Bán thời gian</option>
                                <option value="contractor">Thầu</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>Ngày kết thúc HĐ</label>
                            <input
                                type="date"
                                value={formData.contract_end_date}
                                onChange={(e) => handleChange('contract_end_date', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Lương cơ bản</label>
                            <input
                                type="number"
                                placeholder="0"
                                value={formData.salary || ''}
                                onChange={(e) => handleChange('salary', parseFloat(e.target.value))}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Số tài khoản</label>
                            <input
                                type="text"
                                placeholder="Số tài khoản ngân hàng"
                                value={formData.bank_account}
                                onChange={(e) => handleChange('bank_account', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Mã số thuế</label>
                            <input
                                type="text"
                                placeholder="Mã số thuế TNCN"
                                value={formData.tax_code}
                                onChange={(e) => handleChange('tax_code', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        <div className="form-group">
                            <label>Trạng thái</label>
                            <select
                                value={formData.status}
                                onChange={(e) => handleChange('status', e.target.value as EmployeeStatus)}
                                className="form-select"
                            >
                                <option value="active">Đang làm</option>
                                <option value="probation">Thử việc</option>
                                <option value="on_leave">Nghỉ phép</option>
                                <option value="resigned">Đã nghỉ</option>
                                <option value="terminated">Bị sa thải</option>
                            </select>
                        </div>

                        <div className="form-group full-width">
                            <label>Kỹ năng</label>
                            <div className="skills-input">
                                <div className="skills-list">
                                    {formData.skills.map(skill => (
                                        <span key={skill} className="skill-tag">
                                            {skill}
                                            <button onClick={() => handleRemoveSkill(skill)}>
                                                <X size={12} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                                <div className="skill-add">
                                    <input
                                        type="text"
                                        placeholder="Thêm kỹ năng (VD: React, Python...)"
                                        value={skillInput}
                                        onChange={(e) => setSkillInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                                        className="form-input"
                                    />
                                    <button type="button" onClick={handleAddSkill} className="add-skill-btn">
                                        Thêm
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn submit" onClick={handleSubmit} disabled={loading}>
                        {loading ? 'Đang tạo...' : 'Tạo nhân viên'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    employee: Employee | null;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, employee, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
    if (!isOpen || !employee) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container delete-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Xác nhận xóa</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="delete-warning">
                        <AlertCircle size={48} />
                        <p>Bạn có chắc chắn muốn xóa nhân viên <strong>{employee.full_name}</strong>?</p>
                        <p className="warning-text">Hành động này không thể hoàn tác!</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn delete" onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xóa...' : 'Xóa nhân viên'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// Helper component for Upload icon
const Upload = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="17 8 12 3 7 8" />
        <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
);

// ============================
// MAIN COMPONENT
// ============================
export default function EmployeeIndex() {
    const { isAdmin, isHR } = useUserRole();
    const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filters, setFilters] = useState<EmployeeFilters>({
        search: '',
        departmentId: 'all',
        status: 'all'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Fetch all employees (get all data for client-side filtering)
    const fetchData = useCallback(async (showRefresh = false) => {
        if (showRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        try {
            // Fetch all employees without pagination for client-side filtering
            const employeesRes: any = await EmployeeAPI.getPaginatedEmployees({
                page: 1,
                limit: 1000, // Get all employees
            });

            const departmentsRes: any = await DepartmentAPI.getAllDepartments();

            setAllEmployees(employeesRes.data.data || []);
            setDepartments(departmentsRes.data || []);
        } catch (error) {
            console.error("❌ ERROR fetching data:", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter employees based on filters
    const filteredEmployees = useMemo(() => {
        let result = [...allEmployees];

        // Search filter
        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            result = result.filter(emp =>
                emp.full_name?.toLowerCase().includes(searchLower) ||
                emp.employee_code?.toLowerCase().includes(searchLower) ||
                emp.email?.toLowerCase().includes(searchLower)
            );
        }

        // Department filter
        if (filters.departmentId !== 'all') {
            result = result.filter(emp => emp.department_id === parseInt(filters.departmentId));
        }

        // Status filter
        if (filters.status !== 'all') {
            result = result.filter(emp => emp.status === filters.status);
        }

        return result;
    }, [allEmployees, filters]);

    // Calculate pagination based on filtered employees
    const totalFilteredPages = Math.ceil(filteredEmployees.length / pageSize);
    const paginatedEmployees = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        const end = start + pageSize;
        return filteredEmployees.slice(start, end);
    }, [filteredEmployees, currentPage, pageSize]);

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters.search, filters.departmentId, filters.status]);

    const handleDelete = async () => {
        if (!selectedEmployee) return;
        setDeleting(true);
        try {
            await EmployeeAPI.deleteEmployee(String(selectedEmployee.id));
            await fetchData();
            setShowDeleteModal(false);
            setSelectedEmployee(null);
        } catch (error) {
            console.error('Failed to delete employee:', error);
        } finally {
            setDeleting(false);
        }
    };

    const handleRefresh = () => {
        fetchData(true);
    };

    const getDepartmentName = (departmentId?: number) => {
        const dept = departments.find(d => d.id === departmentId);
        return dept?.name || '-';
    };

    const clearFilters = () => {
        setFilters({ search: '', departmentId: 'all', status: 'all' });
    };

    if (loading) {
        return (
            <div className="employees-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách nhân viên...</p>
            </div>
        );
    }

    return (
        <div className="employees-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Quản lý nhân viên</h1>
                    <p>Quản lý thông tin, hợp đồng và lương của nhân viên</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={handleRefresh} disabled={refreshing}>
                        <RefreshCw size={16} className={refreshing ? 'spin-animation' : ''} />
                        {refreshing ? 'Đang tải...' : 'Làm mới'}
                    </button>
                    {(isAdmin || isHR) && (
                        <button className="add-btn" onClick={() => setShowCreateModal(true)}>
                            <Plus size={18} />
                            Thêm nhân viên
                        </button>
                    )}
                </div>
            </div>

            {/* Stats Summary */}
            <div className="stats-summary">
                <div className="stat-item">
                    <span className="stat-label">Tổng số</span>
                    <span className="stat-value">{allEmployees.length}</span>
                </div>
                <div className="stat-item active">
                    <span className="stat-label">Đang làm</span>
                    <span className="stat-value">{allEmployees.filter(e => e.status === 'active').length}</span>
                </div>
                <div className="stat-item probation">
                    <span className="stat-label">Thử việc</span>
                    <span className="stat-value">{allEmployees.filter(e => e.status === 'probation').length}</span>
                </div>
                <div className="stat-item leave">
                    <span className="stat-label">Nghỉ phép</span>
                    <span className="stat-value">{allEmployees.filter(e => e.status === 'on_leave').length}</span>
                </div>
                <div className="stat-item resigned">
                    <span className="stat-label">Đã nghỉ</span>
                    <span className="stat-value">{allEmployees.filter(e => e.status === 'resigned').length}</span>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <Search size={18} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tên, mã NV, email..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>

                <select
                    value={filters.departmentId}
                    onChange={(e) => setFilters({ ...filters, departmentId: e.target.value })}
                    className="filter-select"
                >
                    <option value="all">Tất cả phòng ban</option>
                    {departments.map(dept => (
                        <option key={dept.id} value={dept.id}>{dept.name}</option>
                    ))}
                </select>

                <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value as EmployeeStatus | 'all' })}
                    className="filter-select"
                >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="active">Đang làm</option>
                    <option value="probation">Thử việc</option>
                    <option value="on_leave">Nghỉ phép</option>
                    <option value="resigned">Đã nghỉ</option>
                    <option value="terminated">Bị sa thải</option>
                </select>

                {(filters.search || filters.departmentId !== 'all' || filters.status !== 'all') && (
                    <button className="clear-filter-btn" onClick={clearFilters}>
                        <X size={14} />
                        Xóa lọc
                    </button>
                )}
            </div>

            {/* Result Count */}
            <div className="result-count">
                <span>Tìm thấy <strong>{filteredEmployees.length}</strong> nhân viên</span>
                <button className="export-btn">
                    <Download size={14} />
                    Xuất Excel
                </button>
            </div>

            {/* Employee Table */}
            <div className="table-wrapper">
                <table className="employee-table">
                    <thead>
                        <tr>
                            <th>Avatar</th>
                            <th>Mã NV</th>
                            <th>Họ tên</th>
                            <th>Phòng ban</th>
                            <th>Chức vụ</th>
                            <th>Trạng thái</th>
                            <th>SĐT</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedEmployees.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="empty-row">
                                    <div className="empty-state">
                                        <Users size={48} />
                                        <p>{allEmployees.length === 0 ? 'Chưa có nhân viên nào' : 'Không tìm thấy nhân viên phù hợp'}</p>
                                        {(isAdmin || isHR) && allEmployees.length === 0 && (
                                            <button className="empty-btn" onClick={() => setShowCreateModal(true)}>
                                                Thêm nhân viên mới
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        )
                            : (
                                paginatedEmployees.map((employee) => {
                                    const statusConfig = STATUS_CONFIG[employee.status as EmployeeStatus] || STATUS_CONFIG.active;
                                    return (
                                        <tr key={employee.id} className="table-row">
                                            <td>
                                                <EmployeeAvatar employee={employee} size="sm" />
                                            </td>
                                            <td className="code-cell">{employee.employee_code}</td>
                                            <td className="name-cell">{employee.full_name}</td>
                                            <td>{getDepartmentName(employee.department_id)}</td>
                                            <td>{employee.position || '-'}</td>
                                            <td>
                                                <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                                                    {statusConfig.icon}
                                                    {statusConfig.label}
                                                </span>
                                            </td>
                                            <td>{employee.phone || '-'}</td>
                                            <td>
                                                <div className="action-buttons">
                                                    <button
                                                        className="action-btn view"
                                                        onClick={() => window.location.href = `/employees/${employee.id}`}
                                                        title="Xem chi tiết"
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                    {(isAdmin || isHR) && (
                                                        <>
                                                            <button
                                                                className="action-btn edit"
                                                                onClick={() => window.location.href = `/employees/${employee.id}/edit`}
                                                                title="Chỉnh sửa"
                                                            >
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button
                                                                className="action-btn delete"
                                                                onClick={() => {
                                                                    setSelectedEmployee(employee);
                                                                    setShowDeleteModal(true);
                                                                }}
                                                                title="Xóa"
                                                            >
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalFilteredPages > 1 && (
                <div className="pagination">
                    <button
                        className="pagination-btn"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(p => p - 1)}
                    >
                        <ChevronLeft size={16} />
                        Trước
                    </button>
                    <div className="pagination-pages">
                        {Array.from({ length: Math.min(5, totalFilteredPages) }, (_, i) => {
                            let pageNum;
                            if (totalFilteredPages <= 5) {
                                pageNum = i + 1;
                            } else if (currentPage <= 3) {
                                pageNum = i + 1;
                            } else if (currentPage >= totalFilteredPages - 2) {
                                pageNum = totalFilteredPages - 4 + i;
                            } else {
                                pageNum = currentPage - 2 + i;
                            }
                            return (
                                <button
                                    key={pageNum}
                                    className={`pagination-page ${currentPage === pageNum ? 'active' : ''}`}
                                    onClick={() => setCurrentPage(pageNum)}
                                >
                                    {pageNum}
                                </button>
                            );
                        })}
                    </div>
                    <button
                        className="pagination-btn"
                        disabled={currentPage === totalFilteredPages}
                        onClick={() => setCurrentPage(p => p + 1)}
                    >
                        Sau
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}

            {/* Modals */}
            <CreateEmployeeModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onSuccess={fetchData}
                departments={departments}
            />

            <DeleteConfirmModal
                isOpen={showDeleteModal}
                employee={selectedEmployee}
                onClose={() => {
                    setShowDeleteModal(false);
                    setSelectedEmployee(null);
                }}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <style>{`
                .employees-page {
                    padding: 24px 32px;
                    max-width: 1400px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                .spin-animation {
                    animation: spin 0.8s linear infinite;
                }

                @keyframes spin {
                    from { transform: rotate(0deg); }
                    to { transform: rotate(360deg); }
                }

                .page-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 28px;
                }

                .header-left h1 {
                    font-size: 28px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 8px;
                }

                .header-left p {
                    color: #64748b;
                    font-size: 14px;
                }

                .header-right {
                    display: flex;
                    gap: 12px;
                }

                .refresh-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .refresh-btn:hover:not(:disabled) {
                    background: #f8fafc;
                    border-color: #cbd5e1;
                }

                .refresh-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .add-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 12px;
                    font-size: 13px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .add-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                .stats-summary {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                }

                .stat-item {
                    background: white;
                    padding: 12px 20px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .stat-label {
                    font-size: 12px;
                    color: #64748b;
                }

                .stat-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .stat-item.active .stat-value { color: #059669; }
                .stat-item.probation .stat-value { color: #d97706; }
                .stat-item.leave .stat-value { color: #0284c7; }
                .stat-item.resigned .stat-value { color: #dc2626; }

                .filter-bar {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 20px;
                    flex-wrap: wrap;
                    align-items: center;
                }

                .search-wrapper {
                    position: relative;
                    flex: 1;
                    min-width: 250px;
                }

                .search-icon {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .search-input {
                    width: 100%;
                    padding: 10px 12px 10px 38px;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    font-size: 13px;
                    background: white;
                    transition: all 0.2s;
                }

                .search-input:focus {
                    outline: none;
                    border-color: #3b82f6;
                    box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
                }

                .filter-select {
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    font-size: 13px;
                    background: white;
                    cursor: pointer;
                    min-width: 160px;
                }

                .clear-filter-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 14px;
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                    border-radius: 10px;
                    font-size: 12px;
                    color: #dc2626;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .clear-filter-btn:hover {
                    background: #fee2e2;
                }

                .result-count {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                }

                .result-count span {
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                    font-weight: 600;
                }

                .export-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .export-btn:hover {
                    background: #f8fafc;
                }

                .table-wrapper {
                    background: white;
                    border-radius: 20px;
                    overflow-x: auto;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .employee-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 800px;
                }

                .employee-table th {
                    text-align: left;
                    padding: 16px 20px;
                    background: #f8fafc;
                    font-size: 13px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .employee-table td {
                    padding: 14px 20px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .code-cell {
                    font-weight: 500;
                    color: #1e293b;
                }

                .name-cell {
                    font-weight: 500;
                    color: #1e293b;
                }

                .status-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .action-buttons {
                    display: flex;
                    gap: 8px;
                }

                .action-btn {
                    padding: 6px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .action-btn.view { color: #3b82f6; }
                .action-btn.view:hover { background: #eff6ff; }
                .action-btn.edit { color: #f59e0b; }
                .action-btn.edit:hover { background: #fffbeb; }
                .action-btn.delete { color: #ef4444; }
                .action-btn.delete:hover { background: #fef2f2; }

                .pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    margin-top: 24px;
                }

                .pagination-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .pagination-btn:hover:not(:disabled) {
                    background: #f8fafc;
                    border-color: #cbd5e1;
                }

                .pagination-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .pagination-pages {
                    display: flex;
                    gap: 4px;
                }

                .pagination-page {
                    width: 36px;
                    height: 36px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .pagination-page.active {
                    background: #3b82f6;
                    border-color: #3b82f6;
                    color: white;
                }

                .pagination-page:hover:not(.active) {
                    background: #f8fafc;
                }

                .empty-row td {
                    text-align: center;
                    padding: 60px;
                }

                .empty-state {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 12px;
                }

                .empty-state svg {
                    color: #cbd5e1;
                }

                .empty-state p {
                    color: #94a3b8;
                    font-size: 14px;
                }

                .empty-btn {
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .employees-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 60vh;
                    gap: 16px;
                }

                .loading-spinner {
                    width: 50px;
                    height: 50px;
                }

                .spinner-circle {
                    width: 100%;
                    height: 100%;
                    border: 3px solid #e2e8f0;
                    border-top-color: #667eea;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                .employees-loading p {
                    color: #94a3b8;
                    font-size: 14px;
                }

                /* Modal Styles */
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0,0,0,0.5);
                    backdrop-filter: blur(4px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                }

                .modal-container {
                    background: white;
                    border-radius: 24px;
                    max-width: 90%;
                    max-height: 90vh;
                    overflow-y: auto;
                    animation: modalSlideIn 0.3s ease;
                }

                .create-modal { width: 800px; }
                .delete-modal { width: 450px; }

                @keyframes modalSlideIn {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px 24px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .modal-header h3 {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .modal-close {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: color 0.2s;
                }

                .modal-close:hover { color: #475569; }

                .modal-body { padding: 24px; }
                .modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    padding: 16px 24px 24px;
                    border-top: 1px solid #f1f5f9;
                }

                .modal-btn {
                    padding: 10px 20px;
                    border-radius: 12px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: none;
                }

                .modal-btn.cancel {
                    background: #f1f5f9;
                    color: #475569;
                }
                .modal-btn.cancel:hover { background: #e2e8f0; }
                .modal-btn.submit {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }
                .modal-btn.submit:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }
                .modal-btn.delete {
                    background: #dc2626;
                    color: white;
                }
                .modal-btn.delete:hover:not(:disabled) { background: #b91c1c; }
                .modal-btn:disabled { opacity: 0.6; cursor: not-allowed; }

                .avatar-upload-section {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                    margin-bottom: 24px;
                    padding-bottom: 20px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .avatar-preview {
                    width: 80px;
                    height: 80px;
                    border-radius: 40px;
                    overflow: hidden;
                    background: #f1f5f9;
                }

                .avatar-preview img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .avatar-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #94a3b8;
                }

                .upload-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                }

                .upload-btn:hover { background: #f1f5f9; }

                .form-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 16px;
                }

                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .form-group.full-width { grid-column: 1 / -1; }
                .form-group label { font-size: 12px; font-weight: 500; color: #475569; }
                .required { color: #ef4444; }

                .form-input, .form-select {
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    transition: all 0.2s;
                }

                .form-input:focus, .form-select:focus {
                    outline: none;
                    border-color: #3b82f6;
                    box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
                }

                .skills-input {
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    padding: 8px;
                }

                .skills-list {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-bottom: 8px;
                }

                .skill-tag {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    background: #eff6ff;
                    color: #2563eb;
                    border-radius: 20px;
                    font-size: 12px;
                }

                .skill-tag button {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #2563eb;
                    display: flex;
                    align-items: center;
                }

                .skill-add {
                    display: flex;
                    gap: 8px;
                }

                .skill-add .form-input { flex: 1; }
                .add-skill-btn {
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                }

                .delete-warning {
                    text-align: center;
                    padding: 20px;
                }

                .delete-warning svg {
                    color: #dc2626;
                    margin-bottom: 16px;
                }

                .delete-warning p {
                    margin-bottom: 8px;
                    color: #475569;
                }

                .warning-text {
                    font-size: 12px;
                    color: #94a3b8;
                }

                @media (max-width: 768px) {
                    .employees-page { padding: 16px; }
                    .page-header { flex-direction: column; gap: 16px; }
                    .header-right { width: 100%; }
                    .refresh-btn, .add-btn { flex: 1; justify-content: center; }
                    .filter-bar { flex-direction: column; }
                    .search-wrapper { width: 100%; }
                    .filter-select { width: 100%; }
                    .form-grid { grid-template-columns: 1fr; }
                    .stats-summary { justify-content: space-between; }
                    .stat-item { flex: 1; justify-content: center; }
                }
            `}</style>
        </div>
    );
}