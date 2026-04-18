// frontend/src/pages/tasks/Index.tsx
import { useState, useEffect, useCallback, useMemo, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    CheckSquare,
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
    Flag,
    FolderKanban,
    TrendingUp,
    MoreVertical,
    Download,
    Grid3x3,
    Table as TableIcon
} from 'lucide-react';

// APIs
import * as TaskAPI from '@/api/task.api';
import * as ProjectAPI from '@/api/project.api';
import * as EmployeeAPI from '@/api/employee.api';

// Components
import ProgressChart from '@/components/charts/ProgressChart';

// Types
import type { Task, Project, Employee } from '@/types';

// ============================
// TYPES
// ============================
type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

interface TaskFilters {
    search: string;
    status: TaskStatus | 'all';
    priority: TaskPriority | 'all';
    projectId: string;
    assigneeId: string;
}

interface TaskWithDetails extends Task {
    projectName?: string;
    assigneeName?: string;
    reviewerName?: string;
}

// ============================
// STATUS & PRIORITY CONFIG
// ============================
const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    pending: { label: 'Chờ xử lý', color: '#64748b', bg: '#f1f5f9', icon: <Clock size={12} /> },
    assigned: { label: 'Đã giao', color: '#3b82f6', bg: '#eff6ff', icon: <User size={12} /> },
    in_progress: { label: 'Đang làm', color: '#f59e0b', bg: '#fffbeb', icon: <TrendingUp size={12} /> },
    reviewing: { label: 'Đang review', color: '#8b5cf6', bg: '#f5f3ff', icon: <Eye size={12} /> },
    completed: { label: 'Hoàn thành', color: '#10b981', bg: '#ecfdf5', icon: <CheckCircle size={12} /> },
    cancelled: { label: 'Đã hủy', color: '#ef4444', bg: '#fef2f2', icon: <AlertCircle size={12} /> }
};

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    low: { label: 'Thấp', color: '#10b981', bg: '#ecfdf5', icon: <Flag size={10} /> },
    medium: { label: 'Trung bình', color: '#3b82f6', bg: '#eff6ff', icon: <Flag size={10} /> },
    high: { label: 'Cao', color: '#f59e0b', bg: '#fffbeb', icon: <Flag size={10} /> },
    urgent: { label: 'Khẩn cấp', color: '#dc2626', bg: '#fef2f2', icon: <AlertCircle size={10} /> }
};

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    taskName: string;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, taskName, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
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
                        <CheckSquare size={48} />
                        <p>Bạn có chắc chắn muốn xóa công việc <strong>{taskName}</strong>?</p>
                        <p className="warning-text">Hành động này không thể hoàn tác!</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn delete" onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xóa...' : 'Xóa công việc'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function TaskIndex() {
    const navigate = useNavigate();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<TaskFilters>({
        search: '',
        status: 'all',
        priority: 'all',
        projectId: 'all',
        assigneeId: 'all'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);
    const [showFilters, setShowFilters] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTask, setDeleteTask] = useState<TaskWithDetails | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [tasksData, projectsData, employeesData]: any[] = await Promise.all([
                TaskAPI.getAllTasks(),
                ProjectAPI.getAllProjects(),
                EmployeeAPI.getAllEmployees()
            ]);

            // Create maps for names
            const projectMap = new Map<number, string>();
            projectsData.data.forEach((p: any) => projectMap.set(p.id, p.name));

            const employeeMap = new Map<number, string>();
            employeesData.data.forEach((e: any) => employeeMap.set(e.id, e.full_name));

            // Enrich tasks with names
            const enrichedTasks = tasksData.data.map((task: Task) => ({
                ...task,
                projectName: task.project_id ? projectMap.get(task.project_id) : undefined,
                assigneeName: task.assignee_id ? employeeMap.get(task.assignee_id) : undefined,
                reviewerName: task.reviewer_id ? employeeMap.get(task.reviewer_id) : undefined
            }));

            setTasks(enrichedTasks);
            setProjects(projectsData.data);
            setEmployees(employeesData.data);
        } catch (error) {
            console.error('Failed to fetch tasks:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter tasks
    const filteredTasks = useMemo(() => {
        let result = [...tasks];

        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            result = result.filter(t =>
                t.title?.toLowerCase().includes(searchLower) ||
                t.task_code?.toLowerCase().includes(searchLower)
            );
        }

        if (filters.status !== 'all') {
            result = result.filter(t => t.status === filters.status);
        }

        if (filters.priority !== 'all') {
            result = result.filter(t => t.priority === filters.priority);
        }

        if (filters.projectId !== 'all') {
            result = result.filter(t => t.project_id === parseInt(filters.projectId));
        }

        if (filters.assigneeId !== 'all') {
            result = result.filter(t => t.assignee_id === parseInt(filters.assigneeId));
        }

        return result;
    }, [tasks, filters]);

    // Pagination
    const totalPages = Math.ceil(filteredTasks.length / pageSize);
    const paginatedTasks = filteredTasks.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters.search, filters.status, filters.priority, filters.projectId, filters.assigneeId]);

    const handleDelete = async () => {
        if (!deleteTask) return;
        setDeleting(true);
        try {
            await TaskAPI.deleteTask(String(deleteTask.id));
            await fetchData();
            setShowDeleteModal(false);
            setDeleteTask(null);
        } catch (error) {
            console.error('Failed to delete task:', error);
            alert('Không thể xóa công việc này');
        } finally {
            setDeleting(false);
        }
    };

    // Stats
    const stats = {
        total: tasks.length,
        completed: tasks.filter(t => t.status === 'completed').length,
        inProgress: tasks.filter(t => t.status === 'in_progress').length,
        reviewing: tasks.filter(t => t.status === 'reviewing').length,
        overdue: tasks.filter(t =>
            t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
        ).length,
        completionRate: tasks.length > 0
            ? Math.round((tasks.filter(t => t.status === 'completed').length / tasks.length) * 100)
            : 0
    };

    if (loading) {
        return (
            <div className="tasks-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách công việc...</p>
            </div>
        );
    }

    return (
        <div className="tasks-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Quản lý công việc</h1>
                    <p>Quản lý và theo dõi tiến độ các công việc</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    {(isAdmin || isHR || isManager) && (
                        <button className="add-btn" onClick={() => navigate('/tasks/create')}>
                            <Plus size={18} />
                            Thêm công việc
                        </button>
                    )}
                </div>
            </div>

            {/* Stats Summary */}
            <div className="stats-summary">
                <div className="stat-item">
                    <div className="stat-icon purple">
                        <CheckSquare size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng công việc</span>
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
                <div className="stat-item progress">
                    <div className="stat-icon orange">
                        <TrendingUp size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.inProgress}</span>
                        <span className="stat-label">Đang làm</span>
                    </div>
                </div>
                <div className="stat-item reviewing">
                    <div className="stat-icon purple">
                        <Eye size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.reviewing}</span>
                        <span className="stat-label">Chờ review</span>
                    </div>
                </div>
                <div className="stat-item overdue">
                    <div className="stat-icon red">
                        <AlertCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.overdue}</span>
                        <span className="stat-label">Quá hạn</span>
                    </div>
                </div>
            </div>

            {/* Completion Rate Bar */}
            <div className="completion-bar-container">
                <div className="completion-header">
                    <span className="completion-title">Tỷ lệ hoàn thành</span>
                    <span className="completion-percent">{stats.completionRate}%</span>
                </div>
                <div className="completion-bar">
                    <div className="completion-fill" style={{ width: `${stats.completionRate}%` }} />
                </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo tiêu đề, mã công việc..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>

                <button className="filter-toggle-btn" onClick={() => setShowFilters(!showFilters)}>
                    <Filter size={16} />
                    Bộ lọc
                    {showFilters ? <ChevronRight size={14} /> : <ChevronRight size={14} />}
                </button>

                {(filters.status !== 'all' || filters.priority !== 'all' ||
                    filters.projectId !== 'all' || filters.assigneeId !== 'all' || filters.search) && (
                        <button
                            className="clear-filter-btn"
                            onClick={() => setFilters({
                                search: '',
                                status: 'all',
                                priority: 'all',
                                projectId: 'all',
                                assigneeId: 'all'
                            })}
                        >
                            <X size={14} />
                            Xóa lọc
                        </button>
                    )}
            </div>

            {/* Advanced Filters Panel */}
            {showFilters && (
                <div className="advanced-filters">
                    <div className="filter-group">
                        <label>Trạng thái</label>
                        <select
                            value={filters.status}
                            onChange={(e) => setFilters({ ...filters, status: e.target.value as TaskStatus | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="pending">Chờ xử lý</option>
                            <option value="assigned">Đã giao</option>
                            <option value="in_progress">Đang làm</option>
                            <option value="reviewing">Đang review</option>
                            <option value="completed">Hoàn thành</option>
                            <option value="cancelled">Đã hủy</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Độ ưu tiên</label>
                        <select
                            value={filters.priority}
                            onChange={(e) => setFilters({ ...filters, priority: e.target.value as TaskPriority | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="low">Thấp</option>
                            <option value="medium">Trung bình</option>
                            <option value="high">Cao</option>
                            <option value="urgent">Khẩn cấp</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Dự án</label>
                        <select
                            value={filters.projectId}
                            onChange={(e) => setFilters({ ...filters, projectId: e.target.value })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả dự án</option>
                            {projects.map(project => (
                                <option key={project.id} value={project.id}>{project.name}</option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Người thực hiện</label>
                        <select
                            value={filters.assigneeId}
                            onChange={(e) => setFilters({ ...filters, assigneeId: e.target.value })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            {employees.map(emp => (
                                <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {/* Result Count */}
            <div className="result-count">
                <span>Tìm thấy <strong>{filteredTasks.length}</strong> công việc</span>
                <button className="export-btn" onClick={() => { }}>
                    <Download size={14} />
                    Xuất Excel
                </button>
            </div>

            {/* Tasks Table */}
            <div className="table-wrapper">
                <table className="tasks-table">
                    <thead>
                        <tr>
                            <th>Tiêu đề</th>
                            <th>Dự án</th>
                            <th>Người thực hiện</th>
                            <th>Độ ưu tiên</th>
                            <th>Trạng thái</th>
                            <th>Tiến độ</th>
                            <th>Hạn</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedTasks.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="empty-row">
                                    <div className="empty-state">
                                        <CheckSquare size={48} />
                                        <p>Không tìm thấy công việc nào</p>
                                        {(isAdmin || isHR || isManager) && (
                                            <button className="empty-btn" onClick={() => navigate('/tasks/create')}>
                                                Thêm công việc mới
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedTasks.map(task => {
                                const statusConfig = STATUS_CONFIG[task.status as TaskStatus] || STATUS_CONFIG.pending;
                                const priorityConfig = PRIORITY_CONFIG[task.priority as TaskPriority] || PRIORITY_CONFIG.medium;
                                const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

                                return (
                                    <tr key={task.id} className="table-row">
                                        <td className="title-cell">
                                            <div className="task-title-wrapper">
                                                <span className="task-title">{task.title}</span>
                                                {task.task_code && (
                                                    <span className="task-code">{task.task_code}</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="project-cell">
                                            {task.projectName ? (
                                                <div className="project-link">
                                                    <FolderKanban size={12} />
                                                    {task.projectName}
                                                </div>
                                            ) : '—'}
                                        </td>
                                        <td className="assignee-cell">
                                            {task.assigneeName ? (
                                                <div className="assignee-info">
                                                    <User size={12} />
                                                    {task.assigneeName}
                                                </div>
                                            ) : '—'}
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
                                                    <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                                                </div>
                                                <span className="progress-value">{task.completion_percent || 0}%</span>
                                            </div>
                                        </td>
                                        <td className={`due-cell ${isOverdue ? 'overdue' : ''}`}>
                                            {task.due_date ? (
                                                <div className="due-info">
                                                    <Calendar size={12} />
                                                    {new Date(task.due_date).toLocaleDateString('vi-VN')}
                                                    {isOverdue && <span className="overdue-badge-small">Quá hạn</span>}
                                                </div>
                                            ) : '—'}
                                        </td>
                                        <td>
                                            <div className="action-buttons">
                                                <button
                                                    className="action-btn view"
                                                    onClick={() => navigate(`/tasks/${task.id}`)}
                                                    title="Xem chi tiết"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                                {(isAdmin || isHR || isManager) && (
                                                    <>
                                                        <button
                                                            className="action-btn edit"
                                                            onClick={() => navigate(`/tasks/${task.id}/edit`)}
                                                            title="Chỉnh sửa"
                                                        >
                                                            <Edit2 size={16} />
                                                        </button>
                                                        <button
                                                            className="action-btn delete"
                                                            onClick={() => {
                                                                setDeleteTask(task);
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
                taskName={deleteTask?.title || ''}
                onClose={() => {
                    setShowDeleteModal(false);
                    setDeleteTask(null);
                }}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <style>{`
                .tasks-page {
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
                }

                .add-btn:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                /* Stats Summary */
                .stats-summary {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 20px;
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
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.red { background: #fef2f2; color: #ef4444; }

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

                /* Completion Bar */
                .completion-bar-container {
                    background: white;
                    border-radius: 12px;
                    padding: 12px 16px;
                    margin-bottom: 20px;
                }

                .completion-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 8px;
                }

                .completion-title {
                    font-size: 12px;
                    color: #64748b;
                }

                .completion-percent {
                    font-size: 12px;
                    font-weight: 600;
                    color: #10b981;
                }

                .completion-bar {
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .completion-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #10b981, #059669);
                    border-radius: 4px;
                    transition: width 0.5s;
                }

                /* Filter Bar */
                .filter-bar {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 16px;
                    align-items: center;
                    flex-wrap: wrap;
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

                .filter-toggle-btn {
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

                /* Advanced Filters */
                .advanced-filters {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 20px;
                    padding: 16px;
                    background: white;
                    border-radius: 12px;
                    flex-wrap: wrap;
                }

                .filter-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    min-width: 160px;
                }

                .filter-group label {
                    font-size: 11px;
                    font-weight: 500;
                    color: #64748b;
                }

                .filter-select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 13px;
                    background: white;
                    cursor: pointer;
                }

                /* Result Count */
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
                }

                /* Table */
                .table-wrapper {
                    background: white;
                    border-radius: 16px;
                    overflow-x: auto;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .tasks-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 900px;
                }

                .tasks-table th {
                    text-align: left;
                    padding: 14px 16px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .tasks-table td {
                    padding: 12px 16px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .title-cell {
                    font-weight: 500;
                }

                .task-title-wrapper {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .task-title {
                    color: #1e293b;
                    font-weight: 500;
                }

                .task-code {
                    font-size: 11px;
                    color: #94a3b8;
                    font-family: monospace;
                }

                .project-link, .assignee-info, .due-info {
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
                    min-width: 100px;
                }

                .progress-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .progress-bar {
                    flex: 1;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 4px;
                }

                .progress-value {
                    font-size: 11px;
                    font-weight: 600;
                    min-width: 35px;
                }

                .due-cell.overdue {
                    color: #dc2626;
                    font-weight: 500;
                }

                .overdue-badge-small {
                    display: inline-block;
                    margin-left: 6px;
                    padding: 2px 6px;
                    background: #fef2f2;
                    color: #dc2626;
                    border-radius: 4px;
                    font-size: 9px;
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

                /* Empty State */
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
                .tasks-loading {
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
                    .tasks-page {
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

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-group {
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