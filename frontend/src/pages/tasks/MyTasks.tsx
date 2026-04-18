// frontend/src/pages/tasks/MyTasks.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useUserRole } from '@/hooks/useAuth';
import {
    CheckSquare,
    Search,
    Filter,
    Clock,
    Calendar,
    User,
    Eye,
    TrendingUp,
    AlertCircle,
    CheckCircle,
    Flag,
    FolderKanban,
    RefreshCw,
    X,
    ChevronLeft,
    ChevronRight,
    Grid3x3,
    Table as TableIcon,
    Plus,
    Save,
    Send
} from 'lucide-react';

// APIs
import * as TaskAPI from '@/api/task.api';
import * as TaskProgressAPI from '@/api/taskProgress.api';
import * as ProjectAPI from '@/api/project.api';

// Components
import ProgressChart from '@/components/charts/ProgressChart';

// Types
import type { Task, Project } from '@/types';

// ============================
// TYPES
// ============================
type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
type ViewMode = 'grid' | 'table';

interface TaskWithDetails extends Task {
    projectName?: string;
    projectCode?: string;
    assigneeName?: string;
    reviewerName?: string;
}

interface TaskFilters {
    search: string;
    status: TaskStatus | 'all';
    priority: TaskPriority | 'all';
    projectId: string | 'all';
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    pending: { label: 'Chờ xử lý', color: '#64748b', bg: '#f1f5f9', icon: <Clock size={12} /> },
    assigned: { label: 'Đã giao', color: '#3b82f6', bg: '#eff6ff', icon: <User size={12} /> },
    in_progress: { label: 'Đang làm', color: '#f59e0b', bg: '#fffbeb', icon: <TrendingUp size={12} /> },
    reviewing: { label: 'Đang review', color: '#8b5cf6', bg: '#f5f3ff', icon: <Eye size={12} /> },
    completed: { label: 'Hoàn thành', color: '#10b981', bg: '#ecfdf5', icon: <CheckCircle size={12} /> },
    cancelled: { label: 'Đã hủy', color: '#ef4444', bg: '#fef2f2', icon: <AlertCircle size={12} /> }
};

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string }> = {
    low: { label: 'Thấp', color: '#10b981', bg: '#ecfdf5' },
    medium: { label: 'Trung bình', color: '#3b82f6', bg: '#eff6ff' },
    high: { label: 'Cao', color: '#f59e0b', bg: '#fffbeb' },
    urgent: { label: 'Khẩn cấp', color: '#dc2626', bg: '#fef2f2' }
};

// ============================
// QUICK UPDATE PROGRESS MODAL
// ============================
interface QuickUpdateModalProps {
    isOpen: boolean;
    task: TaskWithDetails | null;
    onClose: () => void;
    onUpdate: () => void;
}

const QuickUpdateModal = ({ isOpen, task, onClose, onUpdate }: QuickUpdateModalProps) => {
    const [progress, setProgress] = useState(0);
    const [hoursSpent, setHoursSpent] = useState<number | undefined>();
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (task) {
            setProgress(task.completion_percent || 0);
        }
    }, [task]);

    if (!isOpen || !task) return null;

    const handleSubmit = async () => {
        setLoading(true);
        try {
            await TaskAPI.updateProgress(String(task.id), progress);
            if (hoursSpent && hoursSpent > 0) {
                await TaskProgressAPI.logProgress({
                    taskId: task.id,
                    hoursSpent: hoursSpent,
                    progressPercent: progress,
                    comment: comment || undefined
                });
            }
            onUpdate();
            onClose();
        } catch (error) {
            console.error('Failed to update progress:', error);
            alert('Cập nhật thất bại');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container update-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Cập nhật tiến độ</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="modal-task-title">
                        <CheckSquare size={16} />
                        <span>{task.title}</span>
                    </div>

                    <div className="form-group">
                        <label>Tiến độ: {progress}%</label>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            value={progress}
                            onChange={(e) => setProgress(parseInt(e.target.value))}
                            className="progress-slider"
                        />
                        <div className="slider-labels">
                            <span>0%</span>
                            <span>25%</span>
                            <span>50%</span>
                            <span>75%</span>
                            <span>100%</span>
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Số giờ làm hôm nay (tùy chọn)</label>
                        <input
                            type="number"
                            step="0.5"
                            placeholder="Nhập số giờ"
                            value={hoursSpent || ''}
                            onChange={(e) => setHoursSpent(e.target.value ? parseFloat(e.target.value) : undefined)}
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label>Ghi chú (tùy chọn)</label>
                        <textarea
                            rows={3}
                            placeholder="Nhập ghi chú về tiến độ..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="form-textarea"
                        />
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn submit" onClick={handleSubmit} disabled={loading}>
                        {loading ? 'Đang cập nhật...' : 'Cập nhật'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// TASK CARD COMPONENT (Grid View)
// ============================
interface TaskCardProps {
    task: TaskWithDetails;
    onView: () => void;
    onUpdateProgress: () => void;
}

const TaskCard = ({ task, onView, onUpdateProgress }: TaskCardProps) => {
    const statusConfig = STATUS_CONFIG[task.status as TaskStatus] || STATUS_CONFIG.pending;
    const priorityConfig = PRIORITY_CONFIG[task.priority as TaskPriority] || PRIORITY_CONFIG.medium;
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
    const isHighProgress = (task.completion_percent || 0) >= 80 && task.status !== 'completed';

    return (
        <div className="task-card">
            <div className="task-card-header">
                <div className="task-badges">
                    <span className="priority-badge" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                        <Flag size={10} />
                        {priorityConfig.label}
                    </span>
                    <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.icon}
                        {statusConfig.label}
                    </span>
                    {isOverdue && (
                        <span className="overdue-badge">
                            <Clock size={10} />
                            Quá hạn
                        </span>
                    )}
                    {isHighProgress && (
                        <span className="high-progress-badge">
                            <TrendingUp size={10} />
                            Gần hoàn thành
                        </span>
                    )}
                </div>
                <h3 className="task-card-title">{task.title}</h3>
            </div>

            <div className="task-card-body">
                {task.projectName && (
                    <div className="task-project">
                        <FolderKanban size={12} />
                        {task.projectName}
                    </div>
                )}
                {task.due_date && (
                    <div className={`task-due ${isOverdue ? 'overdue' : ''}`}>
                        <Calendar size={12} />
                        Hạn: {new Date(task.due_date).toLocaleDateString('vi-VN')}
                        {isOverdue && ` (Quá ${Math.ceil((new Date().getTime() - new Date(task.due_date).getTime()) / (1000 * 60 * 60 * 24))} ngày)`}
                    </div>
                )}
            </div>

            <div className="task-card-progress">
                <div className="progress-header">
                    <span>Tiến độ</span>
                    <span className="progress-value">{task.completion_percent || 0}%</span>
                </div>
                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                </div>
            </div>

            <div className="task-card-actions">
                <button className="action-btn view" onClick={onView}>
                    <Eye size={14} />
                    Chi tiết
                </button>
                {task.status !== 'completed' && task.status !== 'cancelled' && (
                    <button className="action-btn update" onClick={onUpdateProgress}>
                        <TrendingUp size={14} />
                        Cập nhật
                    </button>
                )}
            </div>
        </div>
    );
};

// ============================
// TASK ROW COMPONENT (Table View)
// ============================
interface TaskRowProps {
    task: TaskWithDetails;
    onView: () => void;
    onUpdateProgress: () => void;
}

const TaskRow = ({ task, onView, onUpdateProgress }: TaskRowProps) => {
    const statusConfig = STATUS_CONFIG[task.status as TaskStatus] || STATUS_CONFIG.pending;
    const priorityConfig = PRIORITY_CONFIG[task.priority as TaskPriority] || PRIORITY_CONFIG.medium;
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

    return (
        <div className="task-row">
            <div className="task-row-info">
                <div className="task-title-wrapper">
                    <span className="task-title">{task.title}</span>
                    {task.task_code && <span className="task-code">{task.task_code}</span>}
                </div>
                <div className="task-meta">
                    {task.projectName && (
                        <span className="meta-item">
                            <FolderKanban size={10} />
                            {task.projectName}
                        </span>
                    )}
                    {task.due_date && (
                        <span className={`meta-item due ${isOverdue ? 'overdue' : ''}`}>
                            <Calendar size={10} />
                            {new Date(task.due_date).toLocaleDateString('vi-VN')}
                        </span>
                    )}
                </div>
            </div>
            <div className="task-row-badges">
                <span className="priority-badge" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                    <Flag size={10} />
                    {priorityConfig.label}
                </span>
                <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                    {statusConfig.icon}
                    {statusConfig.label}
                </span>
            </div>
            <div className="task-row-progress">
                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                </div>
                <span className="progress-value">{task.completion_percent || 0}%</span>
            </div>
            <div className="task-row-actions">
                <button className="icon-btn" onClick={onView} title="Chi tiết">
                    <Eye size={14} />
                </button>
                {task.status !== 'completed' && task.status !== 'cancelled' && (
                    <button className="icon-btn update" onClick={onUpdateProgress} title="Cập nhật tiến độ">
                        <TrendingUp size={14} />
                    </button>
                )}
            </div>
        </div>
    );
};

// ============================
// FILTER BAR COMPONENT
// ============================
interface FilterBarProps {
    filters: TaskFilters;
    onFilterChange: (filters: TaskFilters) => void;
    projects: Project[];
    onToggleFilters: () => void;
    showFilters: boolean;
}

const FilterBar = ({ filters, onFilterChange, projects, onToggleFilters, showFilters }: FilterBarProps) => {
    const statusOptions = [
        { value: 'all', label: 'Tất cả' },
        { value: 'pending', label: 'Chờ xử lý' },
        { value: 'assigned', label: 'Đã giao' },
        { value: 'in_progress', label: 'Đang làm' },
        { value: 'reviewing', label: 'Đang review' },
        { value: 'completed', label: 'Hoàn thành' }
    ];

    const priorityOptions = [
        { value: 'all', label: 'Tất cả' },
        { value: 'low', label: 'Thấp' },
        { value: 'medium', label: 'Trung bình' },
        { value: 'high', label: 'Cao' },
        { value: 'urgent', label: 'Khẩn cấp' }
    ];

    return (
        <div className="filter-bar">
            <div className="search-wrapper">
                <Search size={16} className="search-icon" />
                <input
                    type="text"
                    placeholder="Tìm kiếm công việc..."
                    value={filters.search}
                    onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
                    className="search-input"
                />
            </div>

            <button className="filter-toggle" onClick={onToggleFilters}>
                <Filter size={16} />
                Bộ lọc
                {showFilters ? <ChevronRight size={14} /> : <ChevronRight size={14} />}
            </button>

            {(filters.status !== 'all' || filters.priority !== 'all' || filters.projectId !== 'all' || filters.search) && (
                <button
                    className="clear-filter"
                    onClick={() => onFilterChange({ search: '', status: 'all', priority: 'all', projectId: 'all' })}
                >
                    <X size={14} />
                    Xóa lọc
                </button>
            )}

            {showFilters && (
                <div className="advanced-filters">
                    <select
                        value={filters.status}
                        onChange={(e) => onFilterChange({ ...filters, status: e.target.value as TaskStatus | 'all' })}
                        className="filter-select"
                    >
                        {statusOptions.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>

                    <select
                        value={filters.priority}
                        onChange={(e) => onFilterChange({ ...filters, priority: e.target.value as TaskPriority | 'all' })}
                        className="filter-select"
                    >
                        {priorityOptions.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>

                    <select
                        value={filters.projectId}
                        onChange={(e) => onFilterChange({ ...filters, projectId: e.target.value })}
                        className="filter-select"
                    >
                        <option value="all">Tất cả dự án</option>
                        {projects.map(project => (
                            <option key={project.id} value={project.id}>{project.name}</option>
                        ))}
                    </select>
                </div>
            )}
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function MyTasks() {
    const navigate = useNavigate();
    const { employee } = useAuth();
    // const { isAdmin, isHR, isManager } = useUserRole();

    const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<TaskFilters>({
        search: '',
        status: 'all',
        priority: 'all',
        projectId: 'all'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(9);

    // Modal states
    const [selectedTask, setSelectedTask] = useState<TaskWithDetails | null>(null);
    const [showUpdateModal, setShowUpdateModal] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [tasksData, projectsData]: any[] = await Promise.all([
                TaskAPI.getMyTasks(),
                ProjectAPI.getAllProjects()
            ]);

            // Enrich tasks with project names
            const projectMap = new Map<number, string>();
            projectsData.data.forEach((p: any) => projectMap.set(p.id, p.name));

            const enrichedTasks = tasksData.data.map((task: Task) => ({
                ...task,
                projectName: task.project_id ? projectMap.get(task.project_id) : undefined
            }));

            setTasks(enrichedTasks);
            setProjects(projectsData.data);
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
    const filteredTasks = tasks.filter(task => {
        if (filters.search && !task.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
        if (filters.status !== 'all' && task.status !== filters.status) return false;
        if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
        if (filters.projectId !== 'all' && task.project_id !== parseInt(filters.projectId)) return false;
        return true;
    });

    // Pagination
    const totalPages = Math.ceil(filteredTasks.length / pageSize);
    const paginatedTasks = filteredTasks.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    // Statistics
    const stats = {
        total: filteredTasks.length,
        completed: filteredTasks.filter(t => t.status === 'completed').length,
        inProgress: filteredTasks.filter(t => t.status === 'in_progress').length,
        reviewing: filteredTasks.filter(t => t.status === 'reviewing').length,
        overdue: filteredTasks.filter(t =>
            t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
        ).length,
        completionRate: filteredTasks.length > 0
            ? Math.round((filteredTasks.filter(t => t.status === 'completed').length / filteredTasks.length) * 100)
            : 0
    };

    const handleViewTask = (taskId: number) => {
        navigate(`/tasks/${taskId}`);
    };

    const handleUpdateProgress = (task: TaskWithDetails) => {
        setSelectedTask(task);
        setShowUpdateModal(true);
    };

    if (loading) {
        return (
            <div className="my-tasks-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải công việc của bạn...</p>
            </div>
        );
    }

    return (
        <div className="my-tasks-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Công việc của tôi</h1>
                    <p>Quản lý và theo dõi tiến độ các công việc được giao</p>
                </div>
                <button className="refresh-btn" onClick={fetchData}>
                    <RefreshCw size={16} />
                    Làm mới
                </button>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <CheckSquare size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng số</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">
                        <CheckCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.completed}</span>
                        <span className="stat-label">Hoàn thành</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange">
                        <TrendingUp size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.inProgress}</span>
                        <span className="stat-label">Đang làm</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red">
                        <AlertCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.overdue}</span>
                        <span className="stat-label">Quá hạn</span>
                    </div>
                </div>
            </div>

            {/* Completion Rate */}
            <div className="completion-section">
                <div className="completion-header">
                    <span>Tỷ lệ hoàn thành</span>
                    <span className="completion-percent">{stats.completionRate}%</span>
                </div>
                <div className="completion-bar">
                    <div className="completion-fill" style={{ width: `${stats.completionRate}%` }} />
                </div>
            </div>

            {/* Filter Bar */}
            <FilterBar
                filters={filters}
                onFilterChange={setFilters}
                projects={projects}
                onToggleFilters={() => setShowFilters(!showFilters)}
                showFilters={showFilters}
            />

            {/* View Toggle & Result Count */}
            <div className="toolbar">
                <div className="result-count">
                    Tìm thấy <strong>{filteredTasks.length}</strong> công việc
                </div>
                <div className="view-toggle">
                    <button
                        className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                        onClick={() => setViewMode('grid')}
                    >
                        <Grid3x3 size={14} />
                        Lưới
                    </button>
                    <button
                        className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
                        onClick={() => setViewMode('table')}
                    >
                        <TableIcon size={14} />
                        Bảng
                    </button>
                </div>
            </div>

            {/* Task List */}
            {filteredTasks.length === 0 ? (
                <div className="empty-state">
                    <CheckSquare size={48} />
                    <h3>Không có công việc nào</h3>
                    <p>Bạn chưa được giao công việc nào hoặc không có công việc phù hợp với bộ lọc</p>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="tasks-grid">
                    {paginatedTasks.map(task => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            onView={() => handleViewTask(task.id)}
                            onUpdateProgress={() => handleUpdateProgress(task)}
                        />
                    ))}
                </div>
            ) : (
                <div className="tasks-table">
                    <div className="table-header">
                        <div className="col-task">Công việc</div>
                        <div className="col-badges">Phân loại</div>
                        <div className="col-progress">Tiến độ</div>
                        <div className="col-actions"></div>
                    </div>
                    <div className="table-body">
                        {paginatedTasks.map(task => (
                            <TaskRow
                                key={task.id}
                                task={task}
                                onView={() => handleViewTask(task.id)}
                                onUpdateProgress={() => handleUpdateProgress(task)}
                            />
                        ))}
                    </div>
                </div>
            )}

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

            {/* Quick Update Modal */}
            <QuickUpdateModal
                isOpen={showUpdateModal}
                task={selectedTask}
                onClose={() => {
                    setShowUpdateModal(false);
                    setSelectedTask(null);
                }}
                onUpdate={fetchData}
            />

            <style>{`
                .my-tasks-page {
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
                    margin-bottom: 28px;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .header-left h1 {
                    font-size: 28px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 6px;
                }

                .header-left p {
                    color: #64748b;
                    font-size: 14px;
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

                /* Stats Grid */
                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 16px;
                    margin-bottom: 20px;
                }

                .stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 16px;
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .stat-icon {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.red { background: #fef2f2; color: #ef4444; }

                .stat-value {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 12px;
                    color: #64748b;
                }

                /* Completion Section */
                .completion-section {
                    background: white;
                    border-radius: 16px;
                    padding: 16px 20px;
                    margin-bottom: 20px;
                }

                .completion-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 10px;
                }

                .completion-header span {
                    font-size: 13px;
                    color: #64748b;
                }

                .completion-percent {
                    font-weight: 600;
                    color: #10b981;
                }

                .completion-bar {
                    height: 8px;
                    background: #e2e8f0;
                    border-radius: 6px;
                    overflow: hidden;
                }

                .completion-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #10b981, #059669);
                    border-radius: 6px;
                    transition: width 0.5s;
                }

                /* Filter Bar */
                .filter-bar {
                    background: white;
                    border-radius: 16px;
                    padding: 16px;
                    margin-bottom: 16px;
                }

                .search-wrapper {
                    position: relative;
                    margin-bottom: 12px;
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
                    border-radius: 10px;
                    font-size: 13px;
                }

                .filter-toggle {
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
                    margin-bottom: 12px;
                }

                .clear-filter {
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
                    margin-bottom: 12px;
                }

                .advanced-filters {
                    display: flex;
                    gap: 12px;
                    flex-wrap: wrap;
                }

                .filter-select {
                    flex: 1;
                    min-width: 140px;
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                }

                /* Toolbar */
                .toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                }

                .result-count {
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                }

                .view-toggle {
                    display: flex;
                    gap: 4px;
                    background: #f1f5f9;
                    padding: 4px;
                    border-radius: 10px;
                }

                .view-btn {
                    padding: 6px 12px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    color: #94a3b8;
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 12px;
                }

                .view-btn.active {
                    background: white;
                    color: #3b82f6;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                }

                /* Grid View */
                .tasks-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
                    gap: 20px;
                    margin-bottom: 24px;
                }

                .task-card {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: all 0.3s;
                }

                .task-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(0,0,0,0.1);
                }

                .task-card-header {
                    margin-bottom: 16px;
                }

                .task-badges {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-bottom: 12px;
                }

                .priority-badge, .status-badge, .overdue-badge, .high-progress-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .overdue-badge {
                    background: #fef2f2;
                    color: #dc2626;
                }

                .high-progress-badge {
                    background: #ecfdf5;
                    color: #059669;
                }

                .task-card-title {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                    line-height: 1.4;
                }

                .task-card-body {
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                    margin-bottom: 16px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .task-project, .task-due {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 12px;
                    color: #64748b;
                }

                .task-due.overdue {
                    color: #dc2626;
                }

                .task-card-progress {
                    margin-bottom: 16px;
                }

                .progress-header {
                    display: flex;
                    justify-content: space-between;
                    font-size: 12px;
                    color: #64748b;
                    margin-bottom: 6px;
                }

                .progress-value {
                    font-weight: 600;
                    color: #3b82f6;
                }

                .progress-bar {
                    height: 6px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 4px;
                    transition: width 0.3s;
                }

                .task-card-actions {
                    display: flex;
                    gap: 10px;
                }

                .action-btn {
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 6px;
                    padding: 10px;
                    border-radius: 12px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .action-btn.view {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    color: #475569;
                }

                .action-btn.update {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    color: white;
                }

                /* Table View */
                .tasks-table {
                    background: white;
                    border-radius: 16px;
                    overflow: hidden;
                    margin-bottom: 24px;
                }

                .table-header {
                    display: grid;
                    grid-template-columns: 1fr 160px 120px 80px;
                    background: #f8fafc;
                    padding: 14px 20px;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .task-row {
                    display: grid;
                    grid-template-columns: 1fr 160px 120px 80px;
                    align-items: center;
                    padding: 14px 20px;
                    border-bottom: 1px solid #f1f5f9;
                    transition: background 0.2s;
                }

                .task-row:hover {
                    background: #f8fafc;
                }

                .task-title-wrapper {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .task-title {
                    font-size: 14px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .task-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .task-meta {
                    display: flex;
                    gap: 12px;
                    margin-top: 4px;
                }

                .meta-item {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 11px;
                    color: #94a3b8;
                }

                .meta-item.due.overdue {
                    color: #dc2626;
                }

                .task-row-badges {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }

                .task-row-progress {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .task-row-actions {
                    display: flex;
                    gap: 8px;
                }

                .icon-btn {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .icon-btn:hover {
                    background: #f1f5f9;
                    color: #3b82f6;
                }

                .icon-btn.update:hover {
                    background: #f5f3ff;
                    color: #8b5cf6;
                }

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
                    padding: 80px 20px;
                    background: white;
                    border-radius: 20px;
                }

                .empty-state svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .empty-state h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .empty-state p {
                    color: #94a3b8;
                }

                /* Loading */
                .my-tasks-loading {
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

                .update-modal {
                    width: 500px;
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

                .modal-btn.submit {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .modal-task-title {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 12px;
                    background: #f8fafc;
                    border-radius: 12px;
                    margin-bottom: 20px;
                    font-size: 14px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .form-group {
                    margin-bottom: 20px;
                }

                .form-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                    margin-bottom: 8px;
                }

                .progress-slider {
                    width: 100%;
                    height: 4px;
                    -webkit-appearance: none;
                    background: #e2e8f0;
                    border-radius: 4px;
                }

                .progress-slider::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    width: 16px;
                    height: 16px;
                    background: #3b82f6;
                    border-radius: 50%;
                    cursor: pointer;
                }

                .slider-labels {
                    display: flex;
                    justify-content: space-between;
                    margin-top: 8px;
                    font-size: 10px;
                    color: #94a3b8;
                }

                .form-input, .form-textarea {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                }

                .form-textarea {
                    resize: vertical;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .my-tasks-page {
                        padding: 16px;
                    }

                    .tasks-grid {
                        grid-template-columns: 1fr;
                    }

                    .table-header, .task-row {
                        grid-template-columns: 1fr;
                        gap: 12px;
                    }

                    .task-row-badges, .task-row-progress, .task-row-actions {
                        margin-left: 0;
                    }

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-select {
                        width: 100%;
                    }
                }
            `}</style>
        </div>
    );
}