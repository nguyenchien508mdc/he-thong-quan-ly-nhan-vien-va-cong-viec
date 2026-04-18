// frontend/src/pages/dashboard/MyTasks.tsx
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
    Search,
    Filter,
    ChevronDown,
    ChevronUp,
    Clock,
    Calendar,
    User,
    CheckCircle2,
    Circle,
    PlayCircle,
    RefreshCw,
    AlertCircle,
    FileText,
    MessageCircle,
    Paperclip,
    Eye,
    Edit2,
    Trash2,
    MoreVertical,
    TrendingUp,
    Target,
    Award,
    Grid3x3,
    Table as TableIcon,
    X,
    Save,
    Zap,
    Sparkles
} from 'lucide-react';

// APIs
import * as TaskAPI from '@/api/task.api';
import * as TaskProgressAPI from '@/api/taskProgress.api';
import * as ProjectAPI from '@/api/project.api';

// Types
import type { Task, Project } from '@/types';

type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

interface TaskWithDetails extends Task {
    projectName?: string;
    projectCode?: string;
    assigneeName?: string;
    reviewerName?: string;
}

interface TaskFilters {
    status: TaskStatus | 'all';
    priority: TaskPriority | 'all';
    projectId: string | 'all';
    search: string;
}

export default function MyTasks() {
    const { employee } = useAuth();

    const [tasks, setTasks] = useState<TaskWithDetails[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<TaskFilters>({
        status: 'all',
        priority: 'all',
        projectId: 'all',
        search: '',
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(9);

    // Modal states
    const [selectedTask, setSelectedTask] = useState<TaskWithDetails | null>(null);
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
    const [updateProgress, setUpdateProgress] = useState(0);
    const [updateHours, setUpdateHours] = useState<number | undefined>();
    const [updateComment, setUpdateComment] = useState('');
    const [updating, setUpdating] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [projectsData, tasksData] = await Promise.all([
                ProjectAPI.getAllProjects(),
                TaskAPI.getMyTasks()
            ]);

            setProjects(projectsData);

            const enrichedTasks = tasksData.map((task: Task) => ({
                ...task,
                projectName: projectsData.find(p => p.id === task.project_id)?.name,
                projectCode: projectsData.find(p => p.id === task.project_id)?.project_code,
            }));

            setTasks(enrichedTasks);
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
        if (filters.status !== 'all' && task.status !== filters.status) return false;
        if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
        if (filters.projectId !== 'all' && String(task.project_id) !== filters.projectId) return false;
        if (filters.search && !task.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
        return true;
    });

    // Pagination
    const paginatedTasks = filteredTasks.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );
    const totalPages = Math.ceil(filteredTasks.length / pageSize);

    // Statistics
    const stats = {
        total: filteredTasks.length,
        completed: filteredTasks.filter(t => t.status === 'completed').length,
        inProgress: filteredTasks.filter(t => t.status === 'in_progress').length,
        reviewing: filteredTasks.filter(t => t.status === 'reviewing').length,
        pending: filteredTasks.filter(t => t.status === 'pending' || t.status === 'assigned').length,
        overdue: filteredTasks.filter(t =>
            t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed'
        ).length,
        completionRate: filteredTasks.length > 0
            ? Math.round((filteredTasks.filter(t => t.status === 'completed').length / filteredTasks.length) * 100)
            : 0
    };

    const handleUpdateProgress = (task: TaskWithDetails) => {
        setSelectedTask(task);
        setUpdateProgress(task.completion_percent || 0);
        setUpdateHours(undefined);
        setUpdateComment('');
        setIsUpdateModalOpen(true);
    };

    const handleSubmitUpdate = async () => {
        if (!selectedTask) return;
        setUpdating(true);
        try {
            await TaskAPI.updateProgress(String(selectedTask.id), updateProgress);

            if (updateHours && updateHours > 0) {
                await TaskProgressAPI.logProgress({
                    taskId: selectedTask.id,
                    hoursSpent: updateHours,
                    progressPercent: updateProgress,
                    comment: updateComment || undefined,
                });
            }

            await fetchData();
            setIsUpdateModalOpen(false);
        } catch (error) {
            console.error('Failed to update progress:', error);
        } finally {
            setUpdating(false);
        }
    };

    const getPriorityStyle = (priority: string) => {
        switch (priority) {
            case 'urgent': return { bg: '#fef2f2', text: '#dc2626', label: 'Khẩn cấp', border: '#fee2e2' };
            case 'high': return { bg: '#fff7ed', text: '#ea580c', label: 'Cao', border: '#fed7aa' };
            case 'medium': return { bg: '#fffbeb', text: '#d97706', label: 'Trung bình', border: '#fde68a' };
            default: return { bg: '#ecfdf5', text: '#059669', label: 'Thấp', border: '#d1fae5' };
        }
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'completed': return { bg: '#ecfdf5', text: '#059669', label: 'Hoàn thành', icon: '✅' };
            case 'in_progress': return { bg: '#eff6ff', text: '#2563eb', label: 'Đang làm', icon: '🔄' };
            case 'reviewing': return { bg: '#f5f3ff', text: '#7c3aed', label: 'Đang review', icon: '👀' };
            case 'assigned': return { bg: '#e0e7ff', text: '#4338ca', label: 'Đã giao', icon: '📋' };
            case 'pending': return { bg: '#fef3c7', text: '#d97706', label: 'Chờ xử lý', icon: '⏳' };
            case 'cancelled': return { bg: '#fef2f2', text: '#dc2626', label: 'Đã hủy', icon: '❌' };
            default: return { bg: '#f3f4f6', text: '#6b7280', label: 'Khác', icon: '📌' };
        }
    };

    if (loading) {
        return (
            <div className="mytasks-loading">
                <div className="mytasks-loading-spinner">
                    <div className="mytasks-spinner-circle" />
                    <Sparkles size={24} className="mytasks-spinner-icon" />
                </div>
                <p>Đang tải công việc của bạn...</p>
            </div>
        );
    }

    return (
        <div className="mytasks">
            {/* Header */}
            <div className="mytasks-header">
                <div className="mytasks-header-left">
                    <h1>Công việc của tôi</h1>
                    <p>Quản lý và theo dõi tiến độ các công việc được giao</p>
                </div>
                <button className="mytasks-refresh-btn" onClick={fetchData}>
                    <RefreshCw size={16} />
                    Làm mới
                </button>
            </div>

            {/* Stats Cards */}
            <div className="mytasks-stats">
                <div className="stat-card">
                    <div className="stat-icon blue">
                        <FileText size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng số</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">
                        <CheckCircle2 size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.completed}</span>
                        <span className="stat-label">Hoàn thành</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange">
                        <PlayCircle size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.inProgress}</span>
                        <span className="stat-label">Đang làm</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <Eye size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.reviewing}</span>
                        <span className="stat-label">Chờ review</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon yellow">
                        <Clock size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.pending}</span>
                        <span className="stat-label">Chờ xử lý</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon red">
                        <AlertCircle size={20} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.overdue}</span>
                        <span className="stat-label">Quá hạn</span>
                    </div>
                </div>
            </div>

            {/* Completion Rate Bar */}
            <div className="mytasks-completion">
                <div className="completion-header">
                    <span className="completion-title">Tỷ lệ hoàn thành</span>
                    <span className="completion-percent">{stats.completionRate}%</span>
                </div>
                <div className="completion-bar">
                    <div className="completion-fill" style={{ width: `${stats.completionRate}%` }} />
                </div>
            </div>

            {/* Toolbar */}
            <div className="mytasks-toolbar">
                <div className="toolbar-left">
                    <button
                        className={`toolbar-btn ${showFilters ? 'active' : ''}`}
                        onClick={() => setShowFilters(!showFilters)}
                    >
                        <Filter size={16} />
                        Lọc
                        {showFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                    <div className="search-wrapper">
                        <Search size={16} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm công việc..."
                            value={filters.search}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            className="search-input"
                        />
                    </div>
                </div>
                <div className="toolbar-right">
                    <div className="view-toggle">
                        <button
                            className={`view-btn ${viewMode === 'grid' ? 'active' : ''}`}
                            onClick={() => setViewMode('grid')}
                        >
                            <Grid3x3 size={16} />
                        </button>
                        <button
                            className={`view-btn ${viewMode === 'table' ? 'active' : ''}`}
                            onClick={() => setViewMode('table')}
                        >
                            <TableIcon size={16} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Filter Panel */}
            {showFilters && (
                <div className="mytasks-filters">
                    <div className="filter-group">
                        <label>Trạng thái</label>
                        <select
                            value={filters.status}
                            onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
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
                            onChange={(e) => setFilters({ ...filters, priority: e.target.value as any })}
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
                            {projects.map(p => (
                                <option key={p.id} value={String(p.id)}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                    {(filters.status !== 'all' || filters.priority !== 'all' || filters.projectId !== 'all' || filters.search) && (
                        <button
                            className="filter-clear"
                            onClick={() => setFilters({ status: 'all', priority: 'all', projectId: 'all', search: '' })}
                        >
                            <X size={14} />
                            Xóa lọc
                        </button>
                    )}
                </div>
            )}

            {/* Result Count */}
            <div className="mytasks-result-count">
                <span>Tìm thấy <strong>{filteredTasks.length}</strong> công việc</span>
            </div>

            {/* Task List */}
            {filteredTasks.length === 0 ? (
                <div className="mytasks-empty">
                    <FileText size={64} />
                    <h3>Không có công việc nào</h3>
                    <p>Bạn chưa được giao công việc nào hoặc không có công việc phù hợp với bộ lọc</p>
                    <button className="empty-btn" onClick={() => window.location.href = '/projects'}>
                        Xem dự án
                    </button>
                </div>
            ) : viewMode === 'grid' ? (
                <div className="mytasks-grid">
                    {paginatedTasks.map((task) => {
                        const priorityStyle = getPriorityStyle(task.priority || 'medium');
                        const statusStyle = getStatusStyle(task.status || 'pending');
                        const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
                        const isHighProgress = (task.completion_percent || 0) >= 80 && task.status !== 'completed';

                        return (
                            <div key={task.id} className="task-card">
                                <div className="task-card-header">
                                    <div className="task-badges">
                                        <span className="task-badge" style={{ backgroundColor: priorityStyle.bg, color: priorityStyle.text }}>
                                            {priorityStyle.label}
                                        </span>
                                        <span className="task-badge" style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}>
                                            {statusStyle.icon} {statusStyle.label}
                                        </span>
                                        {isOverdue && (
                                            <span className="task-badge overdue">
                                                <Clock size={12} /> Quá hạn
                                            </span>
                                        )}
                                        {isHighProgress && (
                                            <span className="task-badge high-progress">
                                                <TrendingUp size={12} /> Gần hoàn thành
                                            </span>
                                        )}
                                    </div>
                                    <h3 className="task-card-title">{task.title}</h3>
                                </div>

                                <div className="task-card-body">
                                    {task.projectName && (
                                        <div className="task-card-project">
                                            <FolderIcon size={14} />
                                            <span>{task.projectName}</span>
                                        </div>
                                    )}
                                    {task.due_date && (
                                        <div className="task-card-due">
                                            <Calendar size={14} />
                                            <span className={isOverdue ? 'overdue-text' : ''}>
                                                Hạn: {new Date(task.due_date).toLocaleDateString('vi-VN')}
                                                {isOverdue && ` (Quá ${Math.ceil((new Date().getTime() - new Date(task.due_date).getTime()) / (1000 * 60 * 60 * 24))} ngày)`}
                                            </span>
                                        </div>
                                    )}
                                    {task.assignee_id && (
                                        <div className="task-card-assignee">
                                            <User size={14} />
                                            <span>{task.assignee_id}</span>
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
                                    <button
                                        className="task-action-btn view"
                                        onClick={() => window.location.href = `/tasks/${task.id}`}
                                    >
                                        <Eye size={16} />
                                        Chi tiết
                                    </button>
                                    {task.status !== 'completed' && task.status !== 'cancelled' && (
                                        <button
                                            className="task-action-btn update"
                                            onClick={() => handleUpdateProgress(task)}
                                        >
                                            <TrendingUp size={16} />
                                            Cập nhật
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="mytasks-table">
                    <table className="tasks-table">
                        <thead>
                            <tr>
                                <th>Công việc</th>
                                <th>Dự án</th>
                                <th>Độ ưu tiên</th>
                                <th>Trạng thái</th>
                                <th>Hạn</th>
                                <th>Tiến độ</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedTasks.map((task) => {
                                const priorityStyle = getPriorityStyle(task.priority || 'medium');
                                const statusStyle = getStatusStyle(task.status || 'pending');
                                const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

                                return (
                                    <tr key={task.id} className="tasks-table-row">
                                        <td className="task-title-cell">
                                            <span className="task-title-text">{task.title}</span>
                                        </td>
                                        <td>{task.projectName || '-'}</td>
                                        <td>
                                            <span className="table-badge" style={{ backgroundColor: priorityStyle.bg, color: priorityStyle.text }}>
                                                {priorityStyle.label}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="table-badge" style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}>
                                                {statusStyle.label}
                                            </span>
                                        </td>
                                        <td className={isOverdue ? 'overdue-cell' : ''}>
                                            {task.due_date ? new Date(task.due_date).toLocaleDateString('vi-VN') : '-'}
                                        </td>
                                        <td className="progress-cell">
                                            <div className="table-progress">
                                                <div className="table-progress-bar">
                                                    <div className="table-progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                                                </div>
                                                <span>{task.completion_percent || 0}%</span>
                                            </div>
                                        </td>
                                        <td className="actions-cell">
                                            <button
                                                className="table-action-btn"
                                                onClick={() => window.location.href = `/tasks/${task.id}`}
                                                title="Chi tiết"
                                            >
                                                <Eye size={14} />
                                            </button>
                                            {task.status !== 'completed' && task.status !== 'cancelled' && (
                                                <button
                                                    className="table-action-btn"
                                                    onClick={() => handleUpdateProgress(task)}
                                                    title="Cập nhật tiến độ"
                                                >
                                                    <TrendingUp size={14} />
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="mytasks-pagination">
                    <button
                        className="pagination-btn"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(p => p - 1)}
                    >
                        ‹ Trước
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
                        Sau ›
                    </button>
                </div>
            )}

            {/* Update Progress Modal */}
            {isUpdateModalOpen && selectedTask && (
                <div className="modal-overlay" onClick={() => setIsUpdateModalOpen(false)}>
                    <div className="modal-container" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Cập nhật tiến độ</h3>
                            <button className="modal-close" onClick={() => setIsUpdateModalOpen(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="modal-task-title">
                                <FileText size={16} />
                                <span>{selectedTask.title}</span>
                            </div>

                            <div className="modal-field">
                                <label>Tiến độ: {updateProgress}%</label>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="5"
                                    value={updateProgress}
                                    onChange={(e) => setUpdateProgress(parseInt(e.target.value))}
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

                            <div className="modal-field">
                                <label>Số giờ làm hôm nay (tùy chọn)</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    placeholder="Nhập số giờ"
                                    value={updateHours || ''}
                                    onChange={(e) => setUpdateHours(e.target.value ? parseFloat(e.target.value) : undefined)}
                                    className="modal-input"
                                />
                            </div>

                            <div className="modal-field">
                                <label>Ghi chú (tùy chọn)</label>
                                <textarea
                                    rows={3}
                                    placeholder="Nhập ghi chú về tiến độ..."
                                    value={updateComment}
                                    onChange={(e) => setUpdateComment(e.target.value)}
                                    className="modal-textarea"
                                />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="modal-btn cancel" onClick={() => setIsUpdateModalOpen(false)}>
                                Hủy
                            </button>
                            <button className="modal-btn submit" onClick={handleSubmitUpdate} disabled={updating}>
                                {updating ? 'Đang cập nhật...' : 'Cập nhật'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                /* ============================================
                   MY TASKS PAGE - COMPLETE CSS
                ============================================ */
                
                .mytasks {
                    padding: 24px 32px;
                    max-width: 1400px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .mytasks-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 28px;
                }

                .mytasks-header-left h1 {
                    font-size: 28px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 8px;
                }

                .mytasks-header-left p {
                    color: #64748b;
                    font-size: 14px;
                }

                .mytasks-refresh-btn {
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

                .mytasks-refresh-btn:hover {
                    background: #f8fafc;
                    border-color: #cbd5e1;
                }

                /* Stats Cards */
                .mytasks-stats {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 16px;
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: transform 0.2s, box-shadow 0.2s;
                }

                .stat-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(0,0,0,0.08);
                }

                .stat-icon {
                    width: 44px;
                    height: 44px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.blue { background: #eff6ff; color: #2563eb; }
                .stat-icon.green { background: #ecfdf5; color: #059669; }
                .stat-icon.orange { background: #fff7ed; color: #ea580c; }
                .stat-icon.purple { background: #f5f3ff; color: #7c3aed; }
                .stat-icon.yellow { background: #fffbeb; color: #d97706; }
                .stat-icon.red { background: #fef2f2; color: #dc2626; }

                .stat-info {
                    display: flex;
                    flex-direction: column;
                }

                .stat-value {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .stat-label {
                    font-size: 12px;
                    color: #64748b;
                }

                /* Completion Bar */
                .mytasks-completion {
                    background: white;
                    border-radius: 16px;
                    padding: 16px 20px;
                    margin-bottom: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .completion-header {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 10px;
                }

                .completion-title {
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                }

                .completion-percent {
                    font-size: 13px;
                    font-weight: 700;
                    color: #059669;
                }

                .completion-bar {
                    height: 8px;
                    background: #e2e8f0;
                    border-radius: 10px;
                    overflow: hidden;
                }

                .completion-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #10b981, #059669);
                    border-radius: 10px;
                    transition: width 0.5s ease;
                }

                /* Toolbar */
                .mytasks-toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    flex-wrap: wrap;
                    gap: 12px;
                }

                .toolbar-left {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex-wrap: wrap;
                }

                .toolbar-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 14px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .toolbar-btn.active {
                    background: #eff6ff;
                    border-color: #3b82f6;
                    color: #2563eb;
                }

                .search-wrapper {
                    position: relative;
                }

                .search-icon {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .search-input {
                    padding: 8px 12px 8px 36px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    width: 260px;
                    font-size: 13px;
                    background: white;
                    transition: all 0.2s;
                }

                .search-input:focus {
                    outline: none;
                    border-color: #3b82f6;
                    box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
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

                /* Filters Panel */
                .mytasks-filters {
                    background: white;
                    border-radius: 16px;
                    padding: 20px;
                    margin-bottom: 20px;
                    display: flex;
                    flex-wrap: wrap;
                    gap: 20px;
                    align-items: flex-end;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .filter-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    min-width: 160px;
                }

                .filter-group label {
                    font-size: 12px;
                    font-weight: 500;
                    color: #64748b;
                }

                .filter-select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                    cursor: pointer;
                }

                .filter-clear {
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

                .filter-clear:hover {
                    background: #fee2e2;
                }

                /* Result Count */
                .mytasks-result-count {
                    margin-bottom: 20px;
                }

                .mytasks-result-count span {
                    font-size: 13px;
                    color: #64748b;
                }

                .mytasks-result-count strong {
                    color: #1e293b;
                    font-weight: 600;
                }

                /* Grid View */
                .mytasks-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
                    gap: 20px;
                    margin-bottom: 32px;
                }

                .task-card {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: all 0.3s ease;
                }

                .task-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 12px 24px rgba(0,0,0,0.1);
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

                .task-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    font-size: 11px;
                    font-weight: 500;
                    border-radius: 20px;
                }

                .task-badge.overdue {
                    background: #fef2f2;
                    color: #dc2626;
                }

                .task-badge.high-progress {
                    background: #ecfdf5;
                    color: #059669;
                }

                .task-card-title {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    line-height: 1.4;
                    margin: 0;
                }

                .task-card-body {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    margin-bottom: 16px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .task-card-project,
                .task-card-due,
                .task-card-assignee {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .overdue-text {
                    color: #dc2626;
                    font-weight: 500;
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
                    border-radius: 10px;
                    overflow: hidden;
                }

                .progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 10px;
                    transition: width 0.3s ease;
                }

                .task-card-actions {
                    display: flex;
                    gap: 10px;
                }

                .task-action-btn {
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
                    border: none;
                }

                .task-action-btn.view {
                    background: #f8fafc;
                    color: #475569;
                    border: 1px solid #e2e8f0;
                }

                .task-action-btn.view:hover {
                    background: #f1f5f9;
                }

                .task-action-btn.update {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .task-action-btn.update:hover {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                /* Table View */
                .mytasks-table {
                    background: white;
                    border-radius: 20px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    margin-bottom: 32px;
                }

                .tasks-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .tasks-table th {
                    text-align: left;
                    padding: 16px 20px;
                    background: #f8fafc;
                    font-size: 13px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .tasks-table-row td {
                    padding: 14px 20px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .tasks-table-row:hover {
                    background: #f8fafc;
                }

                .task-title-cell {
                    font-weight: 500;
                    color: #1e293b;
                }

                .task-title-text {
                    display: inline-block;
                    max-width: 300px;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .table-badge {
                    display: inline-block;
                    padding: 4px 10px;
                    font-size: 11px;
                    font-weight: 500;
                    border-radius: 20px;
                }

                .overdue-cell {
                    color: #dc2626;
                    font-weight: 500;
                }

                .progress-cell {
                    min-width: 120px;
                }

                .table-progress {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .table-progress-bar {
                    flex: 1;
                    height: 4px;
                    background: #e2e8f0;
                    border-radius: 4px;
                    overflow: hidden;
                }

                .table-progress-fill {
                    height: 100%;
                    background: linear-gradient(90deg, #3b82f6, #8b5cf6);
                    border-radius: 4px;
                }

                .actions-cell {
                    display: flex;
                    gap: 8px;
                }

                .table-action-btn {
                    padding: 6px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: all 0.2s;
                }

                .table-action-btn:hover {
                    background: #f1f5f9;
                    color: #3b82f6;
                }

                /* Pagination */
                .mytasks-pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    margin-top: 24px;
                }

                .pagination-btn {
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

                /* Empty State */
                .mytasks-empty {
                    text-align: center;
                    padding: 80px 20px;
                    background: white;
                    border-radius: 24px;
                }

                .mytasks-empty svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .mytasks-empty h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .mytasks-empty p {
                    color: #94a3b8;
                    margin-bottom: 24px;
                }

                .empty-btn {
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                    border: none;
                    border-radius: 12px;
                    font-size: 14px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .empty-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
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
                    width: 500px;
                    max-width: 90%;
                    max-height: 90vh;
                    overflow-y: auto;
                    animation: modalSlideIn 0.3s ease;
                }

                @keyframes modalSlideIn {
                    from {
                        opacity: 0;
                        transform: translateY(-20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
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
                    transition: color 0.2s;
                }

                .modal-close:hover {
                    color: #475569;
                }

                .modal-body {
                    padding: 24px;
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

                .modal-field {
                    margin-bottom: 20px;
                }

                .modal-field label {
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
                    outline: none;
                }

                .progress-slider::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    width: 16px;
                    height: 16px;
                    background: #3b82f6;
                    border-radius: 50%;
                    cursor: pointer;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.2);
                }

                .slider-labels {
                    display: flex;
                    justify-content: space-between;
                    margin-top: 8px;
                    font-size: 10px;
                    color: #94a3b8;
                }

                .modal-input,
                .modal-textarea {
                    width: 100%;
                    padding: 10px 14px;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    font-size: 13px;
                    transition: all 0.2s;
                }

                .modal-input:focus,
                .modal-textarea:focus {
                    outline: none;
                    border-color: #3b82f6;
                    box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
                }

                .modal-textarea {
                    resize: vertical;
                    font-family: inherit;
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

                .modal-btn.cancel:hover {
                    background: #e2e8f0;
                }

                .modal-btn.submit {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .modal-btn.submit:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                .modal-btn.submit:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* Loading */
                .mytasks-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 60vh;
                    gap: 16px;
                }

                .mytasks-loading-spinner {
                    position: relative;
                    width: 60px;
                    height: 60px;
                }

                .mytasks-spinner-circle {
                    width: 60px;
                    height: 60px;
                    border: 3px solid #e2e8f0;
                    border-top-color: #667eea;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                .mytasks-spinner-icon {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    transform: translate(-50%, -50%);
                    color: #667eea;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                .mytasks-loading p {
                    color: #94a3b8;
                    font-size: 14px;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .mytasks {
                        padding: 16px;
                    }

                    .mytasks-stats {
                        grid-template-columns: repeat(3, 1fr);
                    }

                    .mytasks-grid {
                        grid-template-columns: 1fr;
                    }

                    .tasks-table {
                        display: block;
                        overflow-x: auto;
                    }

                    .toolbar-left {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .search-input {
                        width: 100%;
                    }

                    .modal-container {
                        width: 95%;
                    }
                }
            `}</style>
        </div>
    );
}

// Helper component
const FolderIcon = ({ size }: { size: number }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
    </svg>
);