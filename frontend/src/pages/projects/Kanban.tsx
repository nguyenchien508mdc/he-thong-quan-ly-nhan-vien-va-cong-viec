// frontend/src/pages/projects/Kanban.tsx
import { useState, useEffect, useCallback, useRef, type JSX } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    Plus,
    X,
    Edit2,
    Trash2,
    Eye,
    User,
    Calendar,
    Clock,
    Flag,
    AlertCircle,
    CheckCircle,
    MoreVertical,
    GripVertical,
    Filter,
    Search,
    ChevronDown,
    ChevronUp,
    RefreshCw,
    ArrowLeft,
    FolderKanban,
    MessageCircle,
    Paperclip,
    Link as LinkIcon,
    Send,
    Target,
    Award,
    Zap,
    TrendingUp
} from 'lucide-react';

// APIs
import * as TaskAPI from '@/api/task.api';
import * as ProjectAPI from '@/api/project.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Task, Employee, Project } from '@/types';

// ============================
// TYPES
// ============================
type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

interface KanbanTask extends Task {
    assigneeName?: string;
    reviewerName?: string;
    projectName?: string;
}

interface Column {
    id: TaskStatus;
    title: string;
    color: string;
    bgColor: string;
    tasks: KanbanTask[];
}

// ============================
// CONFIGURATION
// ============================
const COLUMNS: Column[] = [
    {
        id: 'pending',
        title: 'Chờ xử lý',
        color: '#64748b',
        bgColor: '#f1f5f9',
        tasks: []
    },
    {
        id: 'assigned',
        title: 'Đã giao',
        color: '#3b82f6',
        bgColor: '#eff6ff',
        tasks: []
    },
    {
        id: 'in_progress',
        title: 'Đang làm',
        color: '#f59e0b',
        bgColor: '#fffbeb',
        tasks: []
    },
    {
        id: 'reviewing',
        title: 'Đang review',
        color: '#8b5cf6',
        bgColor: '#f5f3ff',
        tasks: []
    },
    {
        id: 'completed',
        title: 'Hoàn thành',
        color: '#10b981',
        bgColor: '#ecfdf5',
        tasks: []
    },
    {
        id: 'cancelled',
        title: 'Đã hủy',
        color: '#ef4444',
        bgColor: '#fef2f2',
        tasks: []
    }
];

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    low: { label: 'Thấp', color: '#10b981', bg: '#ecfdf5', icon: <Flag size={10} /> },
    medium: { label: 'Trung bình', color: '#3b82f6', bg: '#eff6ff', icon: <Flag size={10} /> },
    high: { label: 'Cao', color: '#f59e0b', bg: '#fffbeb', icon: <Flag size={10} /> },
    urgent: { label: 'Khẩn cấp', color: '#dc2626', bg: '#fef2f2', icon: <AlertCircle size={10} /> }
};

// ============================
// TASK CARD COMPONENT
// ============================
interface TaskCardProps {
    task: KanbanTask;
    onDragStart: (e: React.DragEvent, taskId: number, status: TaskStatus) => void;
    onDragEnd: (e: React.DragEvent) => void;
    onClick: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

const TaskCard = ({ task, onDragStart, onDragEnd, onClick, onEdit, onDelete }: TaskCardProps) => {
    const priorityConfig = PRIORITY_CONFIG[task.priority as TaskPriority] || PRIORITY_CONFIG.medium;
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';
    const [showActions, setShowActions] = useState(false);

    return (
        <div
            className="task-card"
            draggable
            onDragStart={(e) => onDragStart(e, task.id, task.status as TaskStatus)}
            onDragEnd={onDragEnd}
            onMouseEnter={() => setShowActions(true)}
            onMouseLeave={() => setShowActions(false)}
            onClick={onClick}
        >
            <div className="task-card-header">
                <div className="task-badges">
                    <span className="priority-badge" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                        {priorityConfig.icon}
                        {priorityConfig.label}
                    </span>
                    {isOverdue && (
                        <span className="overdue-badge">
                            <Clock size={10} />
                            Quá hạn
                        </span>
                    )}
                    {task.completion_percent === 100 && (
                        <span className="completed-badge">
                            <CheckCircle size={10} />
                            Hoàn thành
                        </span>
                    )}
                </div>
                {showActions && (
                    <div className="task-actions">
                        <button className="action-icon" onClick={(e) => { e.stopPropagation(); onEdit(); }}>
                            <Edit2 size={12} />
                        </button>
                        <button className="action-icon delete" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
                            <Trash2 size={12} />
                        </button>
                    </div>
                )}
            </div>

            <div className="task-card-title">
                {task.title}
            </div>

            <div className="task-card-progress">
                <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                </div>
                <span className="progress-value">{task.completion_percent || 0}%</span>
            </div>

            <div className="task-card-footer">
                {task.assigneeName && (
                    <div className="task-assignee">
                        <User size={12} />
                        {task.assigneeName}
                    </div>
                )}
                {task.due_date && (
                    <div className={`task-due ${isOverdue ? 'overdue' : ''}`}>
                        <Calendar size={12} />
                        {new Date(task.due_date).toLocaleDateString('vi-VN')}
                    </div>
                )}
            </div>
        </div>
    );
};

// ============================
// COLUMN COMPONENT
// ============================
interface ColumnProps {
    column: Column;
    onDragStart: (e: React.DragEvent, taskId: number, status: TaskStatus) => void;
    onDragEnd: (e: React.DragEvent) => void;
    onDragOver: (e: React.DragEvent, status: TaskStatus) => void;
    onDrop: (e: React.DragEvent, status: TaskStatus) => void;
    onTaskClick: (task: KanbanTask) => void;
    onTaskEdit: (task: KanbanTask) => void;
    onTaskDelete: (task: KanbanTask) => void;
}

const ColumnComponent = ({
    column,
    onDragStart,
    onDragEnd,
    onDragOver,
    onDrop,
    onTaskClick,
    onTaskEdit,
    onTaskDelete
}: ColumnProps) => {
    const [isDragOver, setIsDragOver] = useState(false);

    return (
        <div
            className={`kanban-column ${isDragOver ? 'drag-over' : ''}`}
            style={{ backgroundColor: column.bgColor }}
            onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
                onDragOver(e, column.id);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                onDrop(e, column.id);
            }}
        >
            <div className="kanban-column-header" style={{ borderBottomColor: column.color }}>
                <div className="column-title">
                    <span className="column-dot" style={{ backgroundColor: column.color }} />
                    <h3>{column.title}</h3>
                    <span className="task-count">{column.tasks.length}</span>
                </div>
            </div>

            <div className="kanban-tasks">
                {column.tasks.map(task => (
                    <TaskCard
                        key={task.id}
                        task={task}
                        onDragStart={onDragStart}
                        onDragEnd={onDragEnd}
                        onClick={() => onTaskClick(task)}
                        onEdit={() => onTaskEdit(task)}
                        onDelete={() => onTaskDelete(task)}
                    />
                ))}
                {column.tasks.length === 0 && (
                    <div className="empty-column">
                        <div className="empty-icon">📋</div>
                        <p>Không có công việc</p>
                    </div>
                )}
            </div>
        </div>
    );
};

// ============================
// TASK DETAIL MODAL
// ============================
interface TaskDetailModalProps {
    isOpen: boolean;
    task: KanbanTask | null;
    onClose: () => void;
    onUpdate: () => void;
}

const TaskDetailModal = ({ isOpen, task, onClose, onUpdate }: TaskDetailModalProps) => {
    const [progress, setProgress] = useState(0);
    const [comment, setComment] = useState('');
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        if (task) {
            setProgress(task.completion_percent || 0);
        }
    }, [task]);

    if (!isOpen || !task) return null;

    const handleUpdateProgress = async () => {
        setUpdating(true);
        try {
            await TaskAPI.updateProgress(String(task.id), progress);
            onUpdate();
            onClose();
        } catch (error) {
            console.error('Failed to update progress:', error);
        } finally {
            setUpdating(false);
        }
    };

    const priorityConfig = PRIORITY_CONFIG[task.priority as TaskPriority] || PRIORITY_CONFIG.medium;
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container task-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>{task.title}</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="task-detail-badges">
                        <span className="priority-badge-large" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                            {priorityConfig.label}
                        </span>
                        {isOverdue && (
                            <span className="overdue-badge-large">
                                <Clock size={14} />
                                Quá hạn
                            </span>
                        )}
                    </div>

                    {task.description && (
                        <div className="task-description">
                            <h4>Mô tả</h4>
                            <p>{task.description}</p>
                        </div>
                    )}

                    <div className="task-detail-info">
                        <div className="info-row">
                            <User size={14} />
                            <span>Người thực hiện: {task.assigneeName || 'Chưa phân công'}</span>
                        </div>
                        {task.reviewerName && (
                            <div className="info-row">
                                <Eye size={14} />
                                <span>Người review: {task.reviewerName}</span>
                            </div>
                        )}
                        {task.due_date && (
                            <div className="info-row">
                                <Calendar size={14} />
                                <span>Hạn: {new Date(task.due_date).toLocaleDateString('vi-VN')}</span>
                            </div>
                        )}
                        {task.estimated_hours && (
                            <div className="info-row">
                                <Clock size={14} />
                                <span>Dự kiến: {task.estimated_hours}h</span>
                            </div>
                        )}
                    </div>

                    <div className="progress-update">
                        <h4>Cập nhật tiến độ</h4>
                        <div className="progress-slider-container">
                            <input
                                type="range"
                                min="0"
                                max="100"
                                step="5"
                                value={progress}
                                onChange={(e) => setProgress(parseInt(e.target.value))}
                                className="progress-slider"
                            />
                            <span className="progress-percent">{progress}%</span>
                        </div>
                        <textarea
                            placeholder="Nhập ghi chú (tùy chọn)..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="comment-input"
                            rows={3}
                        />
                        <button className="update-btn" onClick={handleUpdateProgress} disabled={updating}>
                            {updating ? 'Đang cập nhật...' : 'Cập nhật tiến độ'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

// ============================
// CREATE TASK MODAL
// ============================
interface CreateTaskModalProps {
    isOpen: boolean;
    projectId: number;
    defaultStatus: TaskStatus;
    employees: Employee[];
    onClose: () => void;
    onSuccess: () => void;
}

const CreateTaskModal = ({ isOpen, projectId, defaultStatus, employees, onClose, onSuccess }: CreateTaskModalProps) => {
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        priority: 'medium' as TaskPriority,
        assigneeId: '',
        dueDate: '',
        estimatedHours: '',
        status: defaultStatus
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setFormData(prev => ({ ...prev, status: defaultStatus }));
        }
    }, [isOpen, defaultStatus]);

    const handleSubmit = async () => {
        if (!formData.title.trim()) {
            alert('Vui lòng nhập tiêu đề công việc');
            return;
        }

        setLoading(true);
        try {
            await TaskAPI.createTask({
                title: formData.title,
                description: formData.description,
                projectId: projectId,
                priority: formData.priority,
                assigneeId: formData.assigneeId ? parseInt(formData.assigneeId) : undefined,
                dueDate: formData.dueDate || undefined,
                estimatedHours: formData.estimatedHours ? parseFloat(formData.estimatedHours) : undefined
            });
            onSuccess();
            onClose();
        } catch (error) {
            console.error('Failed to create task:', error);
            alert('Có lỗi xảy ra, vui lòng thử lại');
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container task-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Thêm công việc mới</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="form-group">
                        <label>Tiêu đề <span className="required">*</span></label>
                        <input
                            type="text"
                            placeholder="Nhập tiêu đề công việc"
                            value={formData.title}
                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                            className="form-input"
                        />
                    </div>
                    <div className="form-group">
                        <label>Mô tả</label>
                        <textarea
                            rows={3}
                            placeholder="Mô tả chi tiết công việc..."
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            className="form-textarea"
                        />
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Độ ưu tiên</label>
                            <select
                                value={formData.priority}
                                onChange={(e) => setFormData({ ...formData, priority: e.target.value as TaskPriority })}
                                className="form-select"
                            >
                                <option value="low">Thấp</option>
                                <option value="medium">Trung bình</option>
                                <option value="high">Cao</option>
                                <option value="urgent">Khẩn cấp</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Người thực hiện</label>
                            <select
                                value={formData.assigneeId}
                                onChange={(e) => setFormData({ ...formData, assigneeId: e.target.value })}
                                className="form-select"
                            >
                                <option value="">Chọn người thực hiện</option>
                                {employees.map(emp => (
                                    <option key={emp.id} value={emp.id}>{emp.full_name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Ngày hạn</label>
                            <input
                                type="date"
                                value={formData.dueDate}
                                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                className="form-input"
                            />
                        </div>
                        <div className="form-group">
                            <label>Giờ dự kiến</label>
                            <input
                                type="number"
                                step="0.5"
                                placeholder="Giờ"
                                value={formData.estimatedHours}
                                onChange={(e) => setFormData({ ...formData, estimatedHours: e.target.value })}
                                className="form-input"
                            />
                        </div>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn submit" onClick={handleSubmit} disabled={loading}>
                        {loading ? 'Đang tạo...' : 'Tạo công việc'}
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
                        <AlertCircle size={48} />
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
export default function ProjectKanban() {
    // const { id } = useParams<{ id: string }>();
    const id = "1";
    const navigate = useNavigate();

    const [project, setProject] = useState<Project | null>(null);
    const [columns, setColumns] = useState<Column[]>(COLUMNS);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [draggedTask, setDraggedTask] = useState<{ id: number; fromStatus: TaskStatus } | null>(null);

    // Modal states
    const [showTaskDetail, setShowTaskDetail] = useState(false);
    const [selectedTask, setSelectedTask] = useState<KanbanTask | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createDefaultStatus, setCreateDefaultStatus] = useState<TaskStatus>('pending');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteTask, setDeleteTask] = useState<KanbanTask | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Fetch data
    const fetchData = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const [projectData, tasksData, employeesData]: any[] = await Promise.all([
                ProjectAPI.getProjectById(id),
                TaskAPI.getTasksByProject(id),
                EmployeeAPI.getAllEmployees()
            ]);

            setProject(projectData || projectData.data);
            setEmployees(employeesData || employeesData.data);

            // Create employee name map
            const employeeNameMap = new Map<number, string>();
            employeesData.data.forEach((emp: any) => {
                employeeNameMap.set(emp.id, emp.full_name);
            });

            // Group tasks by status
            const tasksByStatus = new Map<TaskStatus, KanbanTask[]>();
            COLUMNS.forEach(col => tasksByStatus.set(col.id, []));

            tasksData.data.forEach((task: Task) => {
                const status = task.status as TaskStatus;
                if (tasksByStatus.has(status)) {
                    tasksByStatus.get(status)!.push({
                        ...task,
                        assigneeName: task.assignee_id ? employeeNameMap.get(task.assignee_id) : undefined,
                        reviewerName: task.reviewer_id ? employeeNameMap.get(task.reviewer_id) : undefined
                    });
                }
            });

            // Update columns
            setColumns(prev => prev.map(col => ({
                ...col,
                tasks: tasksByStatus.get(col.id) || []
            })));
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Drag and drop handlers
    const handleDragStart = (e: React.DragEvent, taskId: number, fromStatus: TaskStatus) => {
        e.dataTransfer.setData('text/plain', JSON.stringify({ taskId, fromStatus }));
        setDraggedTask({ id: taskId, fromStatus });
    };

    const handleDragEnd = (e: React.DragEvent) => {
        setDraggedTask(null);
    };

    const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
        e.preventDefault();
    };

    const handleDrop = async (e: React.DragEvent, toStatus: TaskStatus) => {
        e.preventDefault();

        const data = JSON.parse(e.dataTransfer.getData('text/plain'));
        const { taskId, fromStatus } = data;

        if (fromStatus === toStatus) return;

        // Find the task
        let taskToMove: KanbanTask | undefined;
        const fromColumn = columns.find(col => col.id === fromStatus);
        if (fromColumn) {
            taskToMove = fromColumn.tasks.find(t => t.id === taskId);
        }

        if (!taskToMove) return;

        // Optimistically update UI
        setColumns(prev => {
            const newColumns = prev.map(col => {
                if (col.id === fromStatus) {
                    return { ...col, tasks: col.tasks.filter(t => t.id !== taskId) };
                }
                if (col.id === toStatus) {
                    return { ...col, tasks: [{ ...taskToMove, status: toStatus }, ...col.tasks] };
                }
                return col;
            });
            return newColumns;
        });

        // Update on server
        try {
            await TaskAPI.updateTask(String(taskId), { status: toStatus });
        } catch (error) {
            console.error('Failed to update task status:', error);
            // Revert on error
            fetchData();
        }
    };

    const handleAddTask = (status: TaskStatus) => {
        setCreateDefaultStatus(status);
        setShowCreateModal(true);
    };

    const handleTaskClick = (task: KanbanTask) => {
        setSelectedTask(task);
        setShowTaskDetail(true);
    };

    const handleTaskEdit = (task: KanbanTask) => {
        navigate(`/tasks/${task.id}/edit`);
    };

    const handleTaskDelete = (task: KanbanTask) => {
        setDeleteTask(task);
        setShowDeleteModal(true);
    };

    const confirmDelete = async () => {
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

    if (loading) {
        return (
            <div className="kanban-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải bảng Kanban...</p>
            </div>
        );
    }

    return (
        <div className="kanban-page">
            {/* Header */}
            <div className="kanban-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate(`/projects/${id}`)}>
                        <ArrowLeft size={18} />
                        Quay lại dự án
                    </button>
                    <div>
                        <h1>Bảng Kanban</h1>
                        <p>{project?.name} - Quản lý công việc theo trạng thái</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Kanban Board */}
            <div className="kanban-board-container">
                {columns.map(column => (
                    <ColumnComponent
                        key={column.id}
                        column={column}
                        onDragStart={handleDragStart}
                        onDragEnd={handleDragEnd}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        onTaskClick={handleTaskClick}
                        onTaskEdit={handleTaskEdit}
                        onTaskDelete={handleTaskDelete}
                    />
                ))}
            </div>

            {/* Add Task Button (Floating) */}
            <div className="floating-add-btn">
                <button className="add-task-fab" onClick={() => handleAddTask('pending')}>
                    <Plus size={20} />
                </button>
            </div>

            {/* Modals */}
            <TaskDetailModal
                isOpen={showTaskDetail}
                task={selectedTask}
                onClose={() => {
                    setShowTaskDetail(false);
                    setSelectedTask(null);
                }}
                onUpdate={fetchData}
            />

            <CreateTaskModal
                isOpen={showCreateModal}
                projectId={parseInt(id!)}
                defaultStatus={createDefaultStatus}
                employees={employees}
                onClose={() => setShowCreateModal(false)}
                onSuccess={fetchData}
            />

            <DeleteConfirmModal
                isOpen={showDeleteModal}
                taskName={deleteTask?.title || ''}
                onClose={() => {
                    setShowDeleteModal(false);
                    setDeleteTask(null);
                }}
                onConfirm={confirmDelete}
                loading={deleting}
            />

            <style>{`
                .kanban-page {
                    padding: 24px 32px;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .kanban-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 28px;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .header-left {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                }

                .back-btn {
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
                }

                .header-left h1 {
                    font-size: 24px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 4px;
                }

                .header-left p {
                    color: #64748b;
                    font-size: 13px;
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

                /* Kanban Board */
                .kanban-board-container {
                    display: flex;
                    gap: 20px;
                    overflow-x: auto;
                    padding-bottom: 20px;
                    min-height: calc(100vh - 160px);
                }

                .kanban-column {
                    flex: 1;
                    min-width: 320px;
                    border-radius: 16px;
                    background: #f8fafc;
                    display: flex;
                    flex-direction: column;
                    transition: all 0.2s;
                }

                .kanban-column.drag-over {
                    background: #e2e8f0;
                    transform: scale(1.01);
                }

                .kanban-column-header {
                    padding: 16px;
                    border-bottom: 3px solid;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }

                .column-title {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .column-dot {
                    width: 10px;
                    height: 10px;
                    border-radius: 50%;
                }

                .column-title h3 {
                    font-size: 14px;
                    font-weight: 600;
                    margin: 0;
                    color: #1e293b;
                }

                .task-count {
                    background: #e2e8f0;
                    padding: 2px 8px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                    color: #475569;
                }

                .kanban-tasks {
                    flex: 1;
                    padding: 12px;
                    min-height: 400px;
                }

                /* Task Card */
                .task-card {
                    background: white;
                    border-radius: 12px;
                    padding: 14px;
                    margin-bottom: 12px;
                    cursor: grab;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                    transition: all 0.2s;
                    border: 1px solid #e2e8f0;
                }

                .task-card:active {
                    cursor: grabbing;
                }

                .task-card:hover {
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                    transform: translateY(-2px);
                }

                .task-card-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 10px;
                }

                .task-badges {
                    display: flex;
                    gap: 6px;
                    flex-wrap: wrap;
                }

                .priority-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 2px 8px;
                    border-radius: 12px;
                    font-size: 10px;
                    font-weight: 500;
                }

                .overdue-badge, .completed-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 2px 8px;
                    border-radius: 12px;
                    font-size: 10px;
                    font-weight: 500;
                }

                .overdue-badge {
                    background: #fef2f2;
                    color: #dc2626;
                }

                .completed-badge {
                    background: #ecfdf5;
                    color: #10b981;
                }

                .task-actions {
                    display: flex;
                    gap: 4px;
                }

                .action-icon {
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

                .action-icon:hover {
                    background: #f1f5f9;
                    color: #3b82f6;
                }

                .action-icon.delete:hover {
                    background: #fef2f2;
                    color: #dc2626;
                }

                .task-card-title {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                    margin-bottom: 12px;
                    line-height: 1.4;
                }

                .task-card-progress {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 12px;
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
                    transition: width 0.3s;
                }

                .progress-value {
                    font-size: 10px;
                    font-weight: 600;
                    color: #64748b;
                    min-width: 32px;
                }

                .task-card-footer {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 10px;
                    color: #94a3b8;
                }

                .task-assignee, .task-due {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }

                .task-due.overdue {
                    color: #dc2626;
                }

                /* Empty Column */
                .empty-column {
                    text-align: center;
                    padding: 40px 20px;
                    color: #94a3b8;
                }

                .empty-icon {
                    font-size: 32px;
                    margin-bottom: 8px;
                }

                .empty-column p {
                    font-size: 12px;
                }

                /* Floating Add Button */
                .floating-add-btn {
                    position: fixed;
                    bottom: 32px;
                    right: 32px;
                    z-index: 100;
                }

                .add-task-fab {
                    width: 56px;
                    height: 56px;
                    border-radius: 28px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    color: white;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                    transition: all 0.2s;
                }

                .add-task-fab:hover {
                    transform: scale(1.05);
                    box-shadow: 0 6px 16px rgba(102,126,234,0.5);
                }

                /* Loading */
                .kanban-loading {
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

                .task-modal {
                    width: 500px;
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

                .modal-btn.submit {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .modal-btn.delete {
                    background: #dc2626;
                    color: white;
                }

                /* Task Detail Modal */
                .task-detail-badges {
                    display: flex;
                    gap: 8px;
                    margin-bottom: 16px;
                }

                .priority-badge-large {
                    display: inline-flex;
                    padding: 4px 12px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                .overdue-badge-large {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 12px;
                    background: #fef2f2;
                    color: #dc2626;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                .task-description {
                    margin-bottom: 20px;
                }

                .task-description h4 {
                    font-size: 12px;
                    font-weight: 600;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                .task-description p {
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.5;
                }

                .task-detail-info {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 12px;
                    margin-bottom: 20px;
                }

                .info-row {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 6px 0;
                    font-size: 13px;
                    color: #475569;
                }

                .progress-update h4 {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 12px;
                }

                .progress-slider-container {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .progress-slider {
                    flex: 1;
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

                .progress-percent {
                    font-size: 14px;
                    font-weight: 600;
                    color: #3b82f6;
                    min-width: 40px;
                }

                .comment-input {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    resize: vertical;
                    margin-bottom: 12px;
                }

                .update-btn {
                    width: 100%;
                    padding: 10px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                }

                /* Create Task Form */
                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    margin-bottom: 16px;
                }

                .form-group label {
                    font-size: 12px;
                    font-weight: 500;
                    color: #475569;
                }

                .required {
                    color: #ef4444;
                }

                .form-row {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 16px;
                }

                .form-input, .form-select, .form-textarea {
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                }

                .form-input:focus, .form-select:focus, .form-textarea:focus {
                    outline: none;
                    border-color: #3b82f6;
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
                    .kanban-page {
                        padding: 16px;
                    }

                    .header-left {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .kanban-board-container {
                        flex-direction: column;
                    }

                    .kanban-column {
                        min-width: 100%;
                    }

                    .form-row {
                        grid-template-columns: 1fr;
                    }

                    .task-modal {
                        width: 95%;
                    }
                }
            `}</style>
        </div>
    );
}