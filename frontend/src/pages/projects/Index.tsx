// frontend/src/pages/projects/Index.tsx
import { useState, useEffect, useCallback, useMemo, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    FolderKanban,
    Plus,
    Eye,
    Edit2,
    Trash2,
    Search,
    X,
    ChevronLeft,
    ChevronRight,
    Calendar,
    User,
    Filter,
    RefreshCw,
    AlertCircle,
    CheckCircle,
    Clock,
    TrendingUp,
    Pause,
    Archive,
    XCircle,
    Flag,
    BarChart3
} from 'lucide-react';

// APIs
import * as ProjectAPI from '@/api/project.api';
import * as DepartmentAPI from '@/api/department.api';
import * as EmployeeAPI from '@/api/employee.api';

// Components
import ProgressChart from '@/components/charts/ProgressChart';

// Types
import type { Project, Department, Employee } from '@/types';

// ============================
// TYPES
// ============================
type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'cancelled' | 'archived';
type ProjectPriority = 'low' | 'medium' | 'high' | 'urgent';

interface ProjectFilters {
    search: string;
    status: ProjectStatus | 'all';
    priority: ProjectPriority | 'all';
    departmentId: string;
}

// ============================
// STATUS & PRIORITY CONFIG
// ============================
const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    planning: {
        label: 'Lên kế hoạch',
        color: '#8b5cf6',
        bg: '#f5f3ff',
        icon: <Clock size={12} />
    },
    active: {
        label: 'Đang triển khai',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <TrendingUp size={12} />
    },
    on_hold: {
        label: 'Tạm dừng',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <Pause size={12} />
    },
    completed: {
        label: 'Hoàn thành',
        color: '#10b981',
        bg: '#ecfdf5',
        icon: <CheckCircle size={12} />
    },
    cancelled: {
        label: 'Đã hủy',
        color: '#ef4444',
        bg: '#fef2f2',
        icon: <XCircle size={12} />
    },
    archived: {
        label: 'Lưu trữ',
        color: '#64748b',
        bg: '#f1f5f9',
        icon: <Archive size={12} />
    }
};

const PRIORITY_CONFIG: Record<ProjectPriority, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    low: {
        label: 'Thấp',
        color: '#10b981',
        bg: '#ecfdf5',
        icon: <Flag size={12} />
    },
    medium: {
        label: 'Trung bình',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <Flag size={12} />
    },
    high: {
        label: 'Cao',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <Flag size={12} />
    },
    urgent: {
        label: 'Khẩn cấp',
        color: '#dc2626',
        bg: '#fef2f2',
        icon: <AlertCircle size={12} />
    }
};

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    projectName: string;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, projectName, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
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
                        <FolderKanban size={48} />
                        <p>Bạn có chắc chắn muốn xóa dự án <strong>{projectName}</strong>?</p>
                        <p className="warning-text">Hành động này không thể hoàn tác!</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn delete" onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xóa...' : 'Xóa dự án'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function ProjectIndex() {
    const navigate = useNavigate();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [projects, setProjects] = useState<Project[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<ProjectFilters>({
        search: '',
        status: 'all',
        priority: 'all',
        departmentId: 'all'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteProject, setDeleteProject] = useState<Project | null>(null);
    const [deleting, setDeleting] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [projectsData, departmentsData, employeesData]: any[] = await Promise.all([
                ProjectAPI.getAllProjects(),
                DepartmentAPI.getAllDepartments(),
                EmployeeAPI.getAllEmployees()
            ]);
            setProjects(projectsData.data);
            setDepartments(departmentsData.data);
            setEmployees(employeesData.data);
        } catch (error) {
            console.error('Failed to fetch projects:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Get manager name
    const getManagerName = (managerId?: number) => {
        const manager = employees.find(emp => emp.id === managerId);
        return manager?.full_name || '—';
    };

    // Get department name
    const getDepartmentName = (departmentId?: number) => {
        const dept = departments.find(d => d.id === departmentId);
        return dept?.name || '—';
    };

    // Filter projects
    const filteredProjects = useMemo(() => {
        let result = [...projects];

        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            result = result.filter(p =>
                p.name?.toLowerCase().includes(searchLower) ||
                p.project_code?.toLowerCase().includes(searchLower)
            );
        }

        if (filters.status !== 'all') {
            result = result.filter(p => p.status === filters.status);
        }

        if (filters.priority !== 'all') {
            result = result.filter(p => p.priority === filters.priority);
        }

        if (filters.departmentId !== 'all') {
            result = result.filter(p => p.department_id === parseInt(filters.departmentId));
        }

        return result;
    }, [projects, filters]);

    // Pagination
    const totalPages = Math.ceil(filteredProjects.length / pageSize);
    const paginatedProjects = filteredProjects.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters.search, filters.status, filters.priority, filters.departmentId]);

    const handleDelete = async () => {
        if (!deleteProject) return;
        setDeleting(true);
        try {
            await ProjectAPI.deleteProject(String(deleteProject.id));
            await fetchData();
            setShowDeleteModal(false);
            setDeleteProject(null);
        } catch (error) {
            console.error('Failed to delete project:', error);
            alert('Không thể xóa dự án này');
        } finally {
            setDeleting(false);
        }
    };

    // Stats
    const stats = {
        total: projects.length,
        active: projects.filter(p => p.status === 'active').length,
        completed: projects.filter(p => p.status === 'completed').length,
        onHold: projects.filter(p => p.status === 'on_hold').length,
        avgProgress: projects.length > 0
            ? Math.round(projects.reduce((sum, p) => sum + (p.progress_percent || 0), 0) / projects.length)
            : 0
    };

    if (loading) {
        return (
            <div className="projects-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách dự án...</p>
            </div>
        );
    }

    return (
        <div className="projects-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Quản lý dự án</h1>
                    <p>Quản lý tiến độ, ngân sách và phân công dự án</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    {(isAdmin || isHR || isManager) && (
                        <button className="add-btn" onClick={() => navigate('/projects/create')}>
                            <Plus size={18} />
                            Thêm dự án
                        </button>
                    )}
                </div>
            </div>

            {/* Stats Summary */}
            <div className="stats-summary">
                <div className="stat-item">
                    <div className="stat-icon purple">
                        <FolderKanban size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng dự án</span>
                    </div>
                </div>
                <div className="stat-item active">
                    <div className="stat-icon blue">
                        <TrendingUp size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.active}</span>
                        <span className="stat-label">Đang triển khai</span>
                    </div>
                </div>
                <div className="stat-item completed">
                    <div className="stat-icon green">
                        <CheckCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.completed}</span>
                        <span className="stat-label">Hoàn thành</span>
                    </div>
                </div>
                <div className="stat-item onhold">
                    <div className="stat-icon orange">
                        <Pause size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.onHold}</span>
                        <span className="stat-label">Tạm dừng</span>
                    </div>
                </div>
                <div className="stat-item">
                    <div className="stat-icon teal">
                        <BarChart3 size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.avgProgress}%</span>
                        <span className="stat-label">TB tiến độ</span>
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo mã, tên dự án..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>

                <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value as ProjectStatus | 'all' })}
                    className="filter-select"
                >
                    <option value="all">Tất cả trạng thái</option>
                    <option value="planning">Lên kế hoạch</option>
                    <option value="active">Đang triển khai</option>
                    <option value="on_hold">Tạm dừng</option>
                    <option value="completed">Hoàn thành</option>
                    <option value="cancelled">Đã hủy</option>
                    <option value="archived">Lưu trữ</option>
                </select>

                <select
                    value={filters.priority}
                    onChange={(e) => setFilters({ ...filters, priority: e.target.value as ProjectPriority | 'all' })}
                    className="filter-select"
                >
                    <option value="all">Tất cả độ ưu tiên</option>
                    <option value="low">Thấp</option>
                    <option value="medium">Trung bình</option>
                    <option value="high">Cao</option>
                    <option value="urgent">Khẩn cấp</option>
                </select>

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

                {(filters.search || filters.status !== 'all' || filters.priority !== 'all' || filters.departmentId !== 'all') && (
                    <button
                        className="clear-filter-btn"
                        onClick={() => setFilters({ search: '', status: 'all', priority: 'all', departmentId: 'all' })}
                    >
                        <X size={14} />
                        Xóa lọc
                    </button>
                )}
            </div>

            {/* Result Count */}
            <div className="result-count">
                <span>Tìm thấy <strong>{filteredProjects.length}</strong> dự án</span>
            </div>

            {/* Projects Table */}
            <div className="table-wrapper">
                <table className="projects-table">
                    <thead>
                        <tr>
                            <th>Mã dự án</th>
                            <th>Tên dự án</th>
                            <th>Phòng ban</th>
                            <th>Quản lý</th>
                            <th>Độ ưu tiên</th>
                            <th>Trạng thái</th>
                            <th>Tiến độ</th>
                            <th>Ngày bắt đầu</th>
                            <th>Ngày kết thúc</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedProjects.length === 0 ? (
                            <tr>
                                <td colSpan={10} className="empty-row">
                                    <div className="empty-state">
                                        <FolderKanban size={48} />
                                        <p>Không tìm thấy dự án nào</p>
                                        {(isAdmin || isHR || isManager) && (
                                            <button className="empty-btn" onClick={() => navigate('/projects/create')}>
                                                Thêm dự án mới
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedProjects.map(project => {
                                const statusConfig = STATUS_CONFIG[project.status as ProjectStatus] || STATUS_CONFIG.planning;
                                const priorityConfig = PRIORITY_CONFIG[project.priority as ProjectPriority] || PRIORITY_CONFIG.medium;
                                const isOverdue = project.end_date && new Date(project.end_date) < new Date() && project.status !== 'completed';

                                return (
                                    <tr key={project.id} className="table-row">
                                        <td className="code-cell">{project.project_code}</td>
                                        <td className="name-cell">{project.name}</td>
                                        <td>{getDepartmentName(project.department_id)}</td>
                                        <td>
                                            <div className="manager-cell">
                                                <User size={12} />
                                                {getManagerName(project.manager_id)}
                                            </div>
                                        </td>
                                        <td>
                                            <span className="priority-badge" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                                                {priorityConfig.icon}
                                                {priorityConfig.label}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                                                {statusConfig.icon}
                                                {statusConfig.label}
                                            </span>
                                        </td>
                                        <td className="progress-cell">
                                            <div className="progress-wrapper">
                                                <div className="progress-bar">
                                                    <div className="progress-fill" style={{ width: `${project.progress_percent || 0}%` }} />
                                                </div>
                                                <span className="progress-value">{project.progress_percent || 0}%</span>
                                            </div>
                                        </td>
                                        <td className="date-cell">
                                            {project.start_date ? new Date(project.start_date).toLocaleDateString('vi-VN') : '—'}
                                        </td>
                                        <td className={`date-cell ${isOverdue ? 'overdue' : ''}`}>
                                            {project.end_date ? new Date(project.end_date).toLocaleDateString('vi-VN') : '—'}
                                            {isOverdue && <span className="overdue-badge">Quá hạn</span>}
                                        </td>
                                        <td>
                                            <div className="action-buttons">
                                                <button
                                                    className="action-btn view"
                                                    onClick={() => navigate(`/projects/${project.id}`)}
                                                    title="Xem chi tiết"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                                {(isAdmin || isHR || isManager) && (
                                                    <>
                                                        <button
                                                            className="action-btn edit"
                                                            onClick={() => navigate(`/projects/${project.id}/edit`)}
                                                            title="Chỉnh sửa"
                                                        >
                                                            <Edit2 size={16} />
                                                        </button>
                                                        <button
                                                            className="action-btn delete"
                                                            onClick={() => {
                                                                setDeleteProject(project);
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
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}

            {/* Delete Modal */}
            <DeleteConfirmModal
                isOpen={showDeleteModal}
                projectName={deleteProject?.name || ''}
                onClose={() => {
                    setShowDeleteModal(false);
                    setDeleteProject(null);
                }}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <style>{`
                .projects-page {
                    padding: 24px 32px;
                    max-width: 1400px;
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
                    flex: 1;
                    min-width: 120px;
                }

                .stat-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.teal { background: #f0fdfa; color: #14b8a6; }

                .stat-info {
                    flex: 1;
                }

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

                /* Filter Bar */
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
                    min-width: 240px;
                }

                .search-icon {
                    position: absolute;
                    left: 10px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .search-input {
                    width: 100%;
                    padding: 8px 12px 8px 34px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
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
                    min-width: 140px;
                }

                .clear-filter-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #dc2626;
                    cursor: pointer;
                }

                .result-count {
                    margin-bottom: 16px;
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                }

                /* Table */
                .table-wrapper {
                    background: white;
                    border-radius: 16px;
                    overflow-x: auto;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .projects-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 1000px;
                }

                .projects-table th {
                    text-align: left;
                    padding: 14px 16px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .projects-table td {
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

                .manager-cell {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                }

                .priority-badge, .status-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .progress-cell {
                    min-width: 120px;
                }

                .progress-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .progress-bar {
                    flex: 1;
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 4px;
                    transition: width 0.3s ease;
                }

                .progress-value {
                    font-size: 11px;
                    font-weight: 600;
                    color: #1e293b;
                    min-width: 35px;
                }

                .date-cell {
                    font-size: 12px;
                }

                .date-cell.overdue {
                    color: #dc2626;
                    font-weight: 500;
                }

                .overdue-badge {
                    display: inline-block;
                    margin-left: 6px;
                    padding: 2px 6px;
                    background: #fef2f2;
                    color: #dc2626;
                    border-radius: 4px;
                    font-size: 10px;
                }

                .action-buttons {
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

                .action-btn.view { color: #8b5cf6; }
                .action-btn.view:hover { background: #f5f3ff; }
                .action-btn.edit { color: #f59e0b; }
                .action-btn.edit:hover { background: #fffbeb; }
                .action-btn.delete { color: #ef4444; }
                .action-btn.delete:hover { background: #fef2f2; }

                /* Pagination */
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
                    padding: 6px 12px;
                    background: white;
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
                    background: white;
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

                .empty-row td {
                    padding: 0;
                }

                /* Loading */
                .projects-loading {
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

                /* Modal */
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
                    animation: modalSlideIn 0.3s ease;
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

                .modal-btn.delete {
                    background: #dc2626;
                    color: white;
                }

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
                    .projects-page {
                        padding: 16px;
                    }

                    .stats-summary {
                        flex-wrap: wrap;
                    }

                    .stat-item {
                        min-width: calc(50% - 8px);
                    }

                    .filter-bar {
                        flex-direction: column;
                    }

                    .search-wrapper {
                        width: 100%;
                    }

                    .filter-select {
                        width: 100%;
                    }

                    .table-wrapper {
                        overflow-x: auto;
                    }
                }
            `}</style>
        </div>
    );
}