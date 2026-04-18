// frontend/src/pages/departments/Index.tsx
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    Building2,
    Plus,
    Eye,
    Edit2,
    Trash2,
    Search,
    X,
    ChevronRight,
    ChevronDown,
    Users,
    DollarSign,
    RefreshCw,
    Filter,
    ChevronLeft,
    ChevronRight as ChevronRightIcon,
    Home,
    MoreVertical,
    CheckCircle,
    XCircle
} from 'lucide-react';

// APIs
import * as DepartmentAPI from '@/api/department.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Department, Employee } from '@/types';

// ============================
// TYPES
// ============================
interface DepartmentWithStats extends Department {
    children?: DepartmentWithStats[];
    employeeCount?: number;
    managerName?: string;
    level?: number;
    expanded?: boolean;
}

type ViewMode = 'tree' | 'table';

// ============================
// STATUS CONFIG
// ============================
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    active: { label: 'Hoạt động', color: '#059669', bg: '#ecfdf5' },
    inactive: { label: 'Ngừng hoạt động', color: '#dc2626', bg: '#fef2f2' }
};

// ============================
// TREE NODE COMPONENT
// ============================
interface TreeNodeProps {
    department: any;
    onView: (id: number) => void;
    onEdit: (id: number) => void;
    onDelete: (id: number, name: string) => void;
    onAddChild: (parentId: number) => void;
    onToggleExpand: (id: number) => void;
}

const TreeNode = ({ department, onView, onEdit, onDelete, onAddChild, onToggleExpand }: TreeNodeProps) => {
    const [showActions, setShowActions] = useState(false);
    const statusConfig = STATUS_CONFIG[department.data.status] || STATUS_CONFIG.active;
    const hasChildren = department.children && department.children.length > 0;
    const indentLevel = department.level || 0;

    return (
        <div className="tree-node">
            <div
                className="tree-node-row"
                style={{ paddingLeft: `${indentLevel * 28 + 16}px` }}
                onMouseEnter={() => setShowActions(true)}
                onMouseLeave={() => setShowActions(false)}
            >
                <div className="tree-node-expand">
                    {hasChildren ? (
                        <button className="expand-btn" onClick={() => onToggleExpand(department.id)}>
                            {department.expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </button>
                    ) : (
                        <span className="expand-placeholder" />
                    )}
                </div>

                <div className="tree-node-info" onClick={() => onView(department.id)}>
                    <Building2 size={16} className="dept-icon" />
                    <span className="dept-code">{department.code}</span>
                    <span className="dept-name">{department.name}</span>
                </div>

                <div className="tree-node-stats">
                    <span className="stat-badge">
                        <Users size={12} />
                        {department.employeeCount || 0}
                    </span>
                    <span className="stat-badge">
                        <DollarSign size={12} />
                        {department.budget?.toLocaleString('vi-VN') || 0}đ
                    </span>
                    <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.label}
                    </span>
                </div>

                {showActions && (
                    <div className="tree-node-actions">
                        <button className="action-btn child" onClick={() => onAddChild(department.id)} title="Thêm phòng ban con">
                            <Plus size={14} />
                        </button>
                        <button className="action-btn view" onClick={() => onView(department.id)} title="Xem chi tiết">
                            <Eye size={14} />
                        </button>
                        <button className="action-btn edit" onClick={() => onEdit(department.id)} title="Chỉnh sửa">
                            <Edit2 size={14} />
                        </button>
                        <button className="action-btn delete" onClick={() => onDelete(department.id, department.name)} title="Xóa">
                            <Trash2 size={14} />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    departmentName: string;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, departmentName, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
    if (!isOpen) return null;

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
                        <Building2 size={48} />
                        <p>Bạn có chắc chắn muốn xóa phòng ban <strong>{departmentName}</strong>?</p>
                        <p className="warning-text">Lưu ý: Phòng ban có chứa nhân viên hoặc phòng ban con sẽ không thể xóa!</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn delete" onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xóa...' : 'Xóa phòng ban'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// ADD/EDIT DEPARTMENT MODAL
// ============================
interface DepartmentModalProps {
    isOpen: boolean;
    mode: 'add' | 'addChild' | 'edit';
    department: DepartmentWithStats | null;
    parentDepartment: DepartmentWithStats | null;
    departments: Department[];
    onClose: () => void;
    onSuccess: () => void;
}

const DepartmentModal = ({ isOpen, mode, department, parentDepartment, departments, onClose, onSuccess }: DepartmentModalProps) => {
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        description: '',
        managerId: '',
        parentDepartmentId: '',
        budget: 0,
        location: '',
        phone: '',
        email: '',
        status: 'active'
    });
    const [loading, setLoading] = useState(false);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);

    useEffect(() => {
        if (isOpen) {
            fetchEmployees();
            if (mode === 'edit' && department) {
                setFormData({
                    code: department.code || '',
                    name: department.name || '',
                    description: department.description || '',
                    managerId: department.manager_id ? String(department.manager_id) : '',
                    parentDepartmentId: department.parent_department_id ? String(department.parent_department_id) : '',
                    budget: department.budget || 0,
                    location: department.location || '',
                    phone: department.phone || '',
                    email: department.email || '',
                    status: department.status || 'active'
                });
            } else if (mode === 'addChild' && parentDepartment) {
                setFormData({
                    code: '',
                    name: '',
                    description: '',
                    managerId: '',
                    parentDepartmentId: String(parentDepartment.id),
                    budget: 0,
                    location: '',
                    phone: '',
                    email: '',
                    status: 'active'
                });
            } else {
                setFormData({
                    code: '',
                    name: '',
                    description: '',
                    managerId: '',
                    parentDepartmentId: '',
                    budget: 0,
                    location: '',
                    phone: '',
                    email: '',
                    status: 'active'
                });
            }
        }
    }, [isOpen, mode, department, parentDepartment]);

    const fetchEmployees = async () => {
        setLoadingEmployees(true);
        try {
            const data = await EmployeeAPI.getAllEmployees();
            setEmployees(data);
        } catch (error) {
            console.error('Failed to fetch employees:', error);
        } finally {
            setLoadingEmployees(false);
        }
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const payload = {
                code: formData.code,
                name: formData.name,
                description: formData.description,
                managerId: formData.managerId ? parseInt(formData.managerId) : undefined,
                parentDepartmentId: formData.parentDepartmentId ? parseInt(formData.parentDepartmentId) : undefined,
                budget: formData.budget,
                location: formData.location,
                phone: formData.phone,
                email: formData.email,
                status: formData.status as 'active' | 'inactive'
            };

            if (mode === 'edit' && department) {
                await DepartmentAPI.updateDepartment(String(department.id), payload);
            } else {
                await DepartmentAPI.createDepartment(payload);
            }
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Failed to save department:', error);
            alert('Có lỗi xảy ra, vui lòng thử lại');
        } finally {
            setLoading(false);
        }
    };

    const getTitle = () => {
        if (mode === 'add') return 'Thêm phòng ban mới';
        if (mode === 'addChild') return `Thêm phòng ban con cho ${parentDepartment?.name}`;
        return 'Chỉnh sửa phòng ban';
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container department-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>
                        <Building2 size={20} />
                        {getTitle()}
                    </h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="form-grid">
                        <div className="form-group">
                            <label>Mã phòng ban <span className="required">*</span></label>
                            <input
                                type="text"
                                placeholder="DEPT001"
                                value={formData.code}
                                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>Tên phòng ban <span className="required">*</span></label>
                            <input
                                type="text"
                                placeholder="Phòng Nhân sự"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group full-width">
                            <label>Mô tả</label>
                            <textarea
                                rows={3}
                                placeholder="Mô tả về phòng ban..."
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="form-textarea"
                            />
                        </div>
                        <div className="form-group">
                            <label>Trưởng phòng</label>
                            <select
                                value={formData.managerId}
                                onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
                                className="form-select"
                            >
                                <option value="">Chọn trưởng phòng</option>
                                {employees.map(emp => (
                                    <option key={emp.id} value={emp.id}>{emp.full_name} - {emp.employee_code}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Phòng ban cha</label>
                            <select
                                value={formData.parentDepartmentId}
                                onChange={(e) => setFormData({ ...formData, parentDepartmentId: e.target.value })}
                                className="form-select"
                                disabled={mode === 'addChild'}
                            >
                                <option value="">Không có (phòng ban cấp cao nhất)</option>
                                {departments.filter(d => mode !== 'edit' || d.id !== department?.id).map(dept => (
                                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Ngân sách</label>
                            <input
                                type="number"
                                placeholder="0"
                                value={formData.budget || ''}
                                onChange={(e) => setFormData({ ...formData, budget: parseFloat(e.target.value) })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>Địa điểm</label>
                            <input
                                type="text"
                                placeholder="Tầng 3, Tòa nhà A"
                                value={formData.location}
                                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>Số điện thoại</label>
                            <input
                                type="tel"
                                placeholder="024xxxxxxx"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>Email</label>
                            <input
                                type="email"
                                placeholder="hr@company.com"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>Trạng thái</label>
                            <select
                                value={formData.status}
                                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                className="form-select"
                            >
                                <option value="active">Hoạt động</option>
                                <option value="inactive">Ngừng hoạt động</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn submit" onClick={handleSubmit} disabled={loading}>
                        {loading ? 'Đang lưu...' : mode === 'edit' ? 'Cập nhật' : 'Thêm mới'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function DepartmentIndex() {
    const navigate = useNavigate();
    const { isAdmin, isHR } = useUserRole();

    const [departments, setDepartments] = useState<DepartmentWithStats[]>([]);
    const [allDepartmentsFlat, setAllDepartmentsFlat] = useState<Department[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<ViewMode>('table');
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);

    // Modal states
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState<'add' | 'addChild' | 'edit'>('add');
    const [selectedDepartment, setSelectedDepartment] = useState<DepartmentWithStats | null>(null);
    const [parentDepartment, setParentDepartment] = useState<DepartmentWithStats | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [deleteName, setDeleteName] = useState('');
    const [deleting, setDeleting] = useState(false);

    // Build tree structure from flat departments
    const buildTree = useCallback((flatDepartments: Department[], employeeCountMap: Map<number, number>, managerNameMap: Map<number, string>): DepartmentWithStats[] => {
        const departmentMap = new Map<number, DepartmentWithStats>();
        const roots: DepartmentWithStats[] = [];

        // First pass: create map
        flatDepartments.forEach(dept => {
            departmentMap.set(dept.id, {
                ...dept,
                children: [],
                employeeCount: employeeCountMap.get(dept.id) || 0,
                managerName: managerNameMap.get(dept.manager_id || 0) || '',
                level: 0,
                expanded: true
            });
        });

        // Second pass: build hierarchy
        flatDepartments.forEach(dept => {
            const node = departmentMap.get(dept.id)!;
            if (dept.parent_department_id && departmentMap.has(dept.parent_department_id)) {
                const parent = departmentMap.get(dept.parent_department_id)!;
                parent.children = parent.children || [];
                parent.children.push(node);
                node.level = (parent.level || 0) + 1;
            } else {
                roots.push(node);
            }
        });

        // Sort children by name
        const sortChildren = (nodes: DepartmentWithStats[]) => {
            nodes.sort((a, b) => a.name.localeCompare(b.name));
            nodes.forEach(node => {
                if (node.children && node.children.length > 0) {
                    sortChildren(node.children);
                }
            });
        };
        sortChildren(roots);

        return roots;
    }, []);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [departmentsData, employeesData]: any[] = await Promise.all([
                DepartmentAPI.getAllDepartments(),
                EmployeeAPI.getAllEmployees()
            ]);

            setAllDepartmentsFlat(departmentsData.data);

            // Calculate employee count per department
            const employeeCountMap = new Map<number, number>();
            employeesData.data.forEach((emp: any) => {
                if (emp.department_id) {
                    employeeCountMap.set(emp.department_id, (employeeCountMap.get(emp.department_id) || 0) + 1);
                }
            });

            // Map manager names
            const managerNameMap = new Map<number, string>();
            employeesData.data.forEach((emp: any) => {
                managerNameMap.set(emp.id, emp.full_name);
            });

            setDepartments(departmentsData.data);
        } catch (error) {
            console.error('Failed to fetch departments:', error);
        } finally {
            setLoading(false);
        }
    }, [buildTree]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Flatten tree for table view with search/filter
    const flattenTree = (nodes: DepartmentWithStats[], result: DepartmentWithStats[] = []) => {
        for (const node of nodes) {
            result.push(node);
            if (node.children && node.children.length > 0) {
                flattenTree(node.children, result);
            }
        }
        return result;
    };

    const filteredDepartments = useMemo(() => {
        const flat = flattenTree(departments);
        return flat.filter(dept => {
            const matchesSearch = !searchTerm ||
                dept.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                dept.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                dept.managerName?.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesStatus = statusFilter === 'all' || dept.status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [departments, searchTerm, statusFilter]);

    // Pagination for table view
    const totalPages = Math.ceil(filteredDepartments.length / pageSize);
    const paginatedDepartments = filteredDepartments.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const handleDelete = async () => {
        if (!deleteId) return;
        setDeleting(true);
        try {
            await DepartmentAPI.deleteDepartment(String(deleteId));
            await fetchData();
            setShowDeleteModal(false);
            setDeleteId(null);
        } catch (error: any) {
            console.error('Failed to delete department:', error);
            alert(error.response?.data?.message || 'Không thể xóa phòng ban này');
        } finally {
            setDeleting(false);
        }
    };

    const openAddModal = () => {
        setModalMode('add');
        setSelectedDepartment(null);
        setParentDepartment(null);
        setShowModal(true);
    };

    const openAddChildModal = (parent: DepartmentWithStats) => {
        setModalMode('addChild');
        setParentDepartment(parent);
        setSelectedDepartment(null);
        setShowModal(true);
    };

    const openEditModal = (dept: DepartmentWithStats) => {
        setModalMode('edit');
        setSelectedDepartment(dept);
        setParentDepartment(null);
        setShowModal(true);
    };

    if (loading) {
        return (
            <div className="departments-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách phòng ban...</p>
            </div>
        );
    }

    return (
        <div className="departments-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Quản lý phòng ban</h1>
                    <p>Quản lý cơ cấu tổ chức, phân cấp phòng ban</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    {(isAdmin || isHR) && (
                        <button className="add-btn" onClick={openAddModal}>
                            <Plus size={18} />
                            Thêm phòng ban
                        </button>
                    )}
                </div>
            </div>

            {/* Stats Summary */}
            <div className="stats-summary">
                <div className="stat-item">
                    <Building2 size={18} />
                    <div>
                        <span className="stat-value">{allDepartmentsFlat.length}</span>
                        <span className="stat-label">Tổng phòng ban</span>
                    </div>
                </div>
                <div className="stat-item active">
                    <CheckCircle size={18} />
                    <div>
                        <span className="stat-value">{allDepartmentsFlat.filter(d => d.status === 'active').length}</span>
                        <span className="stat-label">Đang hoạt động</span>
                    </div>
                </div>
                <div className="stat-item inactive">
                    <XCircle size={18} />
                    <div>
                        <span className="stat-value">{allDepartmentsFlat.filter(d => d.status === 'inactive').length}</span>
                        <span className="stat-label">Ngừng hoạt động</span>
                    </div>
                </div>
            </div>

            {/* Toolbar */}
            <div className="toolbar">
                <div className="toolbar-left">
                    <div className="view-toggle">
                        <button
                            className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
                            onClick={() => setViewMode('table')}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M3 6h18M3 12h18M3 18h18" />
                                <path d="M8 6v12M16 6v12" />
                            </svg>
                            Dạng bảng
                        </button>
                    </div>
                    <div className="search-wrapper">
                        <Search size={16} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm theo mã, tên, trưởng phòng..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                        className="filter-select"
                    >
                        <option value="all">Tất cả trạng thái</option>
                        <option value="active">Đang hoạt động</option>
                        <option value="inactive">Ngừng hoạt động</option>
                    </select>
                    {(searchTerm || statusFilter !== 'all') && (
                        <button className="clear-filter" onClick={() => { setSearchTerm(''); setStatusFilter('all'); }}>
                            <X size={14} />
                            Xóa lọc
                        </button>
                    )}
                </div>
                <div className="toolbar-right">
                    <span className="result-count">Tìm thấy <strong>{filteredDepartments.length}</strong> phòng ban</span>
                </div>
            </div>

            {/* Table View */}
            {viewMode === 'table' && (
                <div className="table-view">
                    <div className="table-wrapper">
                        <table className="department-table">
                            <thead>
                                <tr>
                                    <th>Mã</th>
                                    <th>Tên phòng ban</th>
                                    <th>Trưởng phòng</th>
                                    <th>Số nhân viên</th>
                                    <th>Ngân sách</th>
                                    <th>Trạng thái</th>
                                    <th>Hành động</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedDepartments.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="empty-row">
                                            <div className="empty-state-small">
                                                <Building2 size={32} />
                                                <p>Không tìm thấy phòng ban nào</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    paginatedDepartments.map(dept => {
                                        const statusConfig = STATUS_CONFIG[dept.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.active;
                                        return (
                                            <tr key={dept.id} className="table-row">
                                                <td className="code-cell">{dept.code}</td>
                                                <td className="name-cell">
                                                    <div className="dept-name-wrapper">
                                                        {dept.level && dept.level > 0 && (
                                                            <span className="level-indent" style={{ marginLeft: `${dept.level * 16}px` }}>
                                                                └─
                                                            </span>
                                                        )}
                                                        <span>{dept.name}</span>
                                                    </div>
                                                </td>
                                                <td>{dept.managerName || '—'}</td>
                                                <td>{dept.employeeCount || 0}</td>
                                                <td className="budget-cell">{dept.budget?.toLocaleString('vi-VN') || 0}đ</td>
                                                <td>
                                                    <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                                                        {statusConfig.label}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="action-buttons">
                                                        <button className="action-btn view" onClick={() => navigate(`/departments/${dept.id}`)} title="Xem chi tiết">
                                                            <Eye size={16} />
                                                        </button>
                                                        {(isAdmin || isHR) && (
                                                            <>
                                                                <button className="action-btn child" onClick={() => openAddChildModal(dept)} title="Thêm phòng ban con">
                                                                    <Plus size={14} />
                                                                </button>
                                                                <button className="action-btn edit" onClick={() => openEditModal(dept)} title="Chỉnh sửa">
                                                                    <Edit2 size={16} />
                                                                </button>
                                                                <button className="action-btn delete" onClick={() => {
                                                                    setDeleteId(dept.id);
                                                                    setDeleteName(dept.name);
                                                                    setShowDeleteModal(true);
                                                                }} title="Xóa">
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

                    {/* Pagination for table view */}
                    {totalPages > 1 && (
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
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    let pageNum;
                                    if (totalPages <= 5) {
                                        pageNum = i + 1;
                                    } else if (currentPage <= 3) {
                                        pageNum = i + 1;
                                    } else if (currentPage >= totalPages - 2) {
                                        pageNum = totalPages - 4 + i;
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
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(p => p + 1)}
                            >
                                Sau
                                <ChevronRightIcon size={16} />
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Modals */}
            <DepartmentModal
                isOpen={showModal}
                mode={modalMode}
                department={selectedDepartment}
                parentDepartment={parentDepartment}
                departments={allDepartmentsFlat}
                onClose={() => setShowModal(false)}
                onSuccess={fetchData}
            />

            <DeleteConfirmModal
                isOpen={showDeleteModal}
                departmentName={deleteName}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <style>{`
                .departments-page {
                    padding: 24px 32px;
                    max-width: 1200px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .page-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .header-left h1 {
                    font-size: 24px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 6px;
                }

                .header-left p {
                    color: #64748b;
                    font-size: 13px;
                }

                .header-right {
                    display: flex;
                    gap: 12px;
                }

                .refresh-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .refresh-btn:hover {
                    background: #f8fafc;
                }

                .add-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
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

                /* Stats Summary */
                .stats-summary {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                }

                .stat-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 20px;
                    background: white;
                    border-radius: 12px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .stat-item.active svg { color: #059669; }
                .stat-item.inactive svg { color: #dc2626; }

                .stat-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    display: block;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 11px;
                    color: #64748b;
                }

                /* Toolbar */
                .toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                    flex-wrap: wrap;
                    gap: 12px;
                }

                .toolbar-left {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex-wrap: wrap;
                }

                .view-toggle {
                    display: flex;
                    gap: 4px;
                    background: #f1f5f9;
                    padding: 4px;
                    border-radius: 12px;
                }

                .view-btn {
                    padding: 6px 12px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: all 0.2s;
                }

                .view-btn.active {
                    background: white;
                    color: #3b82f6;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                }

                .search-wrapper {
                    position: relative;
                }

                .search-icon {
                    position: absolute;
                    left: 10px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .search-input {
                    padding: 8px 12px 8px 34px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    width: 240px;
                    font-size: 13px;
                    background: white;
                }

                .search-input:focus {
                    outline: none;
                    border-color: #3b82f6;
                }

                .filter-select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                    cursor: pointer;
                }

                .clear-filter {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    padding: 6px 12px;
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #dc2626;
                    cursor: pointer;
                }

                .result-count {
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                }

                /* Tree View */
                .tree-view {
                    background: white;
                    border-radius: 16px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .tree-node {
                    border-bottom: 1px solid #f1f5f9;
                }

                .tree-node:last-child {
                    border-bottom: none;
                }

                .tree-node-row {
                    display: flex;
                    align-items: center;
                    padding: 12px 16px;
                    transition: background 0.2s;
                }

                .tree-node-row:hover {
                    background: #f8fafc;
                }

                .tree-node-expand {
                    width: 28px;
                    flex-shrink: 0;
                }

                .expand-btn {
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .expand-btn:hover {
                    background: #e2e8f0;
                }

                .expand-placeholder {
                    width: 24px;
                    display: inline-block;
                }

                .tree-node-info {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    flex: 1;
                    cursor: pointer;
                }

                .dept-icon {
                    color: #667eea;
                }

                .dept-code {
                    font-family: monospace;
                    font-size: 12px;
                    color: #94a3b8;
                    background: #f1f5f9;
                    padding: 2px 8px;
                    border-radius: 4px;
                }

                .dept-name {
                    font-weight: 500;
                    color: #1e293b;
                }

                .tree-node-stats {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-right: 16px;
                }

                .stat-badge {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 12px;
                    color: #64748b;
                }

                .status-badge {
                    display: inline-flex;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .tree-node-actions {
                    display: flex;
                    gap: 4px;
                }

                .action-btn {
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .action-btn.child { color: #3b82f6; }
                .action-btn.child:hover { background: #eff6ff; }
                .action-btn.view { color: #8b5cf6; }
                .action-btn.view:hover { background: #f5f3ff; }
                .action-btn.edit { color: #f59e0b; }
                .action-btn.edit:hover { background: #fffbeb; }
                .action-btn.delete { color: #ef4444; }
                .action-btn.delete:hover { background: #fef2f2; }

                .tree-node-children {
                    border-left: 1px dashed #e2e8f0;
                    margin-left: 44px;
                }

                /* Table View */
                .table-view {
                    background: white;
                    border-radius: 16px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .table-wrapper {
                    overflow-x: auto;
                }

                .department-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .department-table th {
                    text-align: left;
                    padding: 14px 16px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .department-table td {
                    padding: 12px 16px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .code-cell {
                    font-family: monospace;
                    font-weight: 500;
                    color: #1e293b;
                }

                .name-cell {
                    font-weight: 500;
                    color: #1e293b;
                }

                .dept-name-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                .level-indent {
                    color: #94a3b8;
                    font-size: 12px;
                }

                .budget-cell {
                    font-weight: 500;
                    color: #059669;
                }

                .action-buttons {
                    display: flex;
                    gap: 4px;
                }

                /* Pagination */
                .pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    padding: 16px;
                    border-top: 1px solid #f1f5f9;
                }

                .pagination-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: transparent;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .pagination-btn:hover:not(:disabled) {
                    background: #f8fafc;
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
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                }

                .pagination-page.active {
                    background: #3b82f6;
                    border-color: #3b82f6;
                    color: white;
                }

                /* Empty States */
                .empty-state {
                    text-align: center;
                    padding: 60px 20px;
                }

                .empty-state svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .empty-state p {
                    color: #94a3b8;
                    margin-bottom: 16px;
                }

                .empty-btn {
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    cursor: pointer;
                }

                .empty-state-small {
                    text-align: center;
                    padding: 40px;
                }

                .empty-state-small svg {
                    color: #cbd5e1;
                    margin-bottom: 8px;
                }

                .empty-row td {
                    padding: 0;
                }

                /* Loading */
                .departments-loading {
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

                @keyframes spin {
                    to { transform: rotate(360deg); }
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

                .department-modal {
                    width: 600px;
                }

                .delete-modal {
                    width: 450px;
                }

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
                }

                .modal-body {
                    padding: 24px;
                }

                .modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    padding: 16px 24px 24px;
                    border-top: 1px solid #f1f5f9;
                }

                .modal-btn {
                    padding: 10px 20px;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    border: none;
                }

                .modal-btn.cancel {
                    background: #f1f5f9;
                    color: #475569;
                }

                .modal-btn.submit {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .modal-btn.delete {
                    background: #dc2626;
                    color: white;
                }

                /* Form */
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

                .form-group.full-width {
                    grid-column: 1 / -1;
                }

                .form-group label {
                    font-size: 12px;
                    font-weight: 500;
                    color: #475569;
                }

                .required {
                    color: #ef4444;
                }

                .form-input, .form-select, .form-textarea {
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    font-family: inherit;
                }

                .form-input:focus, .form-select:focus, .form-textarea:focus {
                    outline: none;
                    border-color: #3b82f6;
                }

                .form-textarea {
                    resize: vertical;
                }

                /* Delete Warning */
                .delete-warning {
                    text-align: center;
                    padding: 20px;
                }

                .delete-warning svg {
                    color: #dc2626;
                    margin-bottom: 16px;
                }

                .warning-text {
                    font-size: 12px;
                    color: #94a3b8;
                    margin-top: 8px;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .departments-page {
                        padding: 16px;
                    }

                    .toolbar-left {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .search-input {
                        width: 100%;
                    }

                    .tree-node-stats {
                        display: none;
                    }

                    .tree-node-row {
                        flex-wrap: wrap;
                    }

                    .tree-node-actions {
                        margin-left: auto;
                    }

                    .form-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
}