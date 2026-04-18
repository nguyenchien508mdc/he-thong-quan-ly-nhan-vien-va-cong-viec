// frontend/src/pages/tasks/Detail.tsx
import { useState, useEffect, useCallback, useRef, type JSX } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Edit2,
    Trash2,
    User,
    Eye,
    Flag,
    Calendar,
    Clock,
    Paperclip,
    MessageCircle,
    Send,
    Plus,
    X,
    CheckCircle,
    AlertCircle,
    ChevronRight,
    ChevronDown,
    Download,
    Link as LinkIcon,
    MoreVertical,
    RefreshCw,
    Save,
    TrendingUp,
    FileText,
    Image as ImageIcon,
    File,
    Archive
} from 'lucide-react';

// APIs
import * as TaskAPI from '@/api/task.api';
import * as TaskProgressAPI from '@/api/taskProgress.api';
import * as ProjectAPI from '@/api/project.api';
import * as EmployeeAPI from '@/api/employee.api';
// import * as CommentAPI from '@/api/comment.api';

// Types
import type { Task, Employee, Project, TaskProgress } from '@/types';

// ============================
// TYPES
// ============================
type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
type TaskType = 'task' | 'bug' | 'feature' | 'improvement' | 'meeting' | 'training';

interface SubTask extends Task {
    expanded?: boolean;
    children?: string[];
}

interface Attachment {
    id: number;
    fileName: string;
    fileUrl: string;
    fileSize: number;
    fileType: string;
    uploadedBy: string;
    uploadedAt: string;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    pending: { label: 'Chờ xử lý', color: '#64748b', bg: '#f1f5f9', icon: <Clock size={14} /> },
    assigned: { label: 'Đã giao', color: '#3b82f6', bg: '#eff6ff', icon: <User size={14} /> },
    in_progress: { label: 'Đang làm', color: '#f59e0b', bg: '#fffbeb', icon: <TrendingUp size={14} /> },
    reviewing: { label: 'Đang review', color: '#8b5cf6', bg: '#f5f3ff', icon: <Eye size={14} /> },
    completed: { label: 'Hoàn thành', color: '#10b981', bg: '#ecfdf5', icon: <CheckCircle size={14} /> },
    cancelled: { label: 'Đã hủy', color: '#ef4444', bg: '#fef2f2', icon: <AlertCircle size={14} /> }
};

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string }> = {
    low: { label: 'Thấp', color: '#10b981', bg: '#ecfdf5' },
    medium: { label: 'Trung bình', color: '#3b82f6', bg: '#eff6ff' },
    high: { label: 'Cao', color: '#f59e0b', bg: '#fffbeb' },
    urgent: { label: 'Khẩn cấp', color: '#dc2626', bg: '#fef2f2' }
};

const TYPE_CONFIG: Record<TaskType, { label: string; color: string; bg: string; icon: string }> = {
    task: { label: 'Công việc', color: '#3b82f6', bg: '#eff6ff', icon: '📋' },
    bug: { label: 'Lỗi', color: '#dc2626', bg: '#fef2f2', icon: '🐛' },
    feature: { label: 'Tính năng mới', color: '#10b981', bg: '#ecfdf5', icon: '✨' },
    improvement: { label: 'Cải thiện', color: '#8b5cf6', bg: '#f5f3ff', icon: '⚡' },
    meeting: { label: 'Họp', color: '#f59e0b', bg: '#fffbeb', icon: '👥' },
    training: { label: 'Đào tạo', color: '#06b6d4', bg: '#ecfeff', icon: '📚' }
};

// ============================
// SUBTASK COMPONENT
// ============================
interface SubTaskItemProps {
    subtask: SubTask;
    level: number;
    onToggle: (id: number) => void;
    onStatusChange: (id: number, status: TaskStatus) => void;
}

const SubTaskItem = ({ subtask, level, onToggle, onStatusChange }: SubTaskItemProps) => {
    const hasChildren = subtask.children && subtask.children.length > 0;
    const statusConfig = STATUS_CONFIG[subtask.status as TaskStatus] || STATUS_CONFIG.pending;

    return (
        <div className="subtask-item">
            <div className="subtask-row" style={{ paddingLeft: `${level * 24}px` }}>
                <div className="subtask-expand">
                    {hasChildren && (
                        <button className="expand-btn" onClick={() => onToggle(subtask.id)}>
                            {subtask.expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                        </button>
                    )}
                </div>
                <input
                    type="checkbox"
                    checked={subtask.status === 'completed'}
                    onChange={() => onStatusChange(subtask.id, subtask.status === 'completed' ? 'pending' : 'completed')}
                    className="subtask-checkbox"
                />
                <span className={`subtask-title ${subtask.status === 'completed' ? 'completed' : ''}`}>
                    {subtask.title}
                </span>
                <div className="subtask-meta">
                    {subtask.assignee_id && (
                        <span className="subtask-assignee">
                            <User size={10} />
                            {subtask.assignee_id}
                        </span>
                    )}
                    {subtask.due_date && (
                        <span className={`subtask-due ${new Date(subtask.due_date) < new Date() && subtask.status !== 'completed' ? 'overdue' : ''}`}>
                            <Calendar size={10} />
                            {new Date(subtask.due_date).toLocaleDateString('vi-VN')}
                        </span>
                    )}
                </div>
            </div>
            {/* {hasChildren && subtask.expanded && subtask.children && (
                <div className="subtask-children">
                    {subtask.children.map(child => (
                        <SubTaskItem
                            key={child.id}
                            subtask={child}
                            level={level + 1}
                            onToggle={onToggle}
                            onStatusChange={onStatusChange}
                        />
                    ))}
                </div>
            )} */}
        </div>
    );
};

// ============================
// COMMENT COMPONENT
// ============================
interface CommentItemProps {
    comment: Comment;
    onDelete?: (id: number) => void;
}

// const CommentItem = ({ comment, onDelete }: CommentItemProps) => {
//     const [showActions, setShowActions] = useState(false);

//     return (
//         <div
//             className="comment-item"
//             onMouseEnter={() => setShowActions(true)}
//             onMouseLeave={() => setShowActions(false)}
//         >
//             <div className="comment-avatar">
//                 {comment.authorName?.charAt(0) || 'U'}
//             </div>
//             <div className="comment-content">
//                 <div className="comment-header">
//                     <span className="comment-author">{comment.author_name}</span>
//                     <span className="comment-date">
//                         {new Date(comment.createdAt).toLocaleString('vi-VN')}
//                     </span>
//                     {showActions && onDelete && (
//                         <button className="comment-delete" onClick={() => onDelete(comment.id)}>
//                             <Trash2 size={12} />
//                         </button>
//                     )}
//                 </div>
//                 <div className="comment-text">{comment.content}</div>
//                 {comment.attachments && comment.attachments.length > 0 && (
//                     <div className="comment-attachments">
//                         {comment.attachments.map((att, idx) => (
//                             <a key={idx} href={att.url} className="attachment-link" target="_blank" rel="noopener noreferrer">
//                                 <Paperclip size={10} />
//                                 {att.name}
//                             </a>
//                         ))}
//                     </div>
//                 )}
//             </div>
//         </div>
//     );
// };

// ============================
// PROGRESS UPDATE FORM
// ============================
interface ProgressUpdateFormProps {
    taskId: number;
    currentProgress: number;
    onUpdate: () => void;
}

const ProgressUpdateForm = ({ taskId, currentProgress, onUpdate }: ProgressUpdateFormProps) => {
    const [progress, setProgress] = useState(currentProgress);
    const [hoursSpent, setHoursSpent] = useState<number | undefined>();
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async () => {
        setLoading(true);
        try {
            await TaskAPI.updateProgress(String(taskId), progress);
            if (hoursSpent && hoursSpent > 0) {
                await TaskProgressAPI.logProgress({
                    taskId: taskId,
                    hoursSpent: hoursSpent,
                    progressPercent: progress,
                    comment: comment || undefined
                });
            }
            onUpdate();
            setHoursSpent(undefined);
            setComment('');
        } catch (error) {
            console.error('Failed to update progress:', error);
            alert('Cập nhật thất bại');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="progress-update-form">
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
            </div>
            <div className="form-row">
                <div className="form-group">
                    <label>Số giờ làm (hôm nay)</label>
                    <input
                        type="number"
                        step="0.5"
                        placeholder="0"
                        value={hoursSpent || ''}
                        onChange={(e) => setHoursSpent(e.target.value ? parseFloat(e.target.value) : undefined)}
                        className="form-input"
                    />
                </div>
            </div>
            <div className="form-group">
                <label>Ghi chú (tùy chọn)</label>
                <textarea
                    rows={2}
                    placeholder="Nhập ghi chú về tiến độ..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="form-textarea"
                />
            </div>
            <button className="submit-progress-btn" onClick={handleSubmit} disabled={loading}>
                {loading ? 'Đang cập nhật...' : 'Cập nhật tiến độ'}
            </button>
        </div>
    );
};

// ============================
// ADD COMMENT FORM
// ============================
interface AddCommentFormProps {
    taskId: number;
    onAdd: () => void;
}

const AddCommentForm = ({ taskId, onAdd }: AddCommentFormProps) => {
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [attachments, setAttachments] = useState<File[]>([]);

    const handleSubmit = async () => {
        if (!comment.trim() && attachments.length === 0) return;
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('content', comment);
            attachments.forEach(file => {
                formData.append('attachments', file);
            });
            // await CommentAPI.createComment(taskId, formData);
            onAdd();
            setComment('');
            setAttachments([]);
        } catch (error) {
            console.error('Failed to add comment:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        setAttachments(prev => [...prev, ...files]);
    };

    const removeAttachment = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    return (
        <div className="add-comment-form">
            <textarea
                rows={3}
                placeholder="Viết bình luận... @đề cập đồng nghiệp"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="comment-input"
            />
            {attachments.length > 0 && (
                <div className="attachment-previews">
                    {attachments.map((file, idx) => (
                        <div key={idx} className="attachment-preview">
                            {file.type.startsWith('image/') ? (
                                <ImageIcon size={14} />
                            ) : (
                                <File size={14} />
                            )}
                            <span>{file.name}</span>
                            <button onClick={() => removeAttachment(idx)}>
                                <X size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
            <div className="comment-actions">
                <button className="attach-btn" onClick={() => fileInputRef.current?.click()}>
                    <Paperclip size={14} />
                    Đính kèm
                </button>
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    multiple
                    style={{ display: 'none' }}
                />
                <button className="submit-comment-btn" onClick={handleSubmit} disabled={loading}>
                    <Send size={14} />
                    Gửi
                </button>
            </div>
        </div>
    );
};

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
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
                        <p>Bạn có chắc chắn muốn xóa công việc này?</p>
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
export default function TaskDetail() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [task, setTask] = useState<Task | null>(null);
    const [subtasks, setSubtasks] = useState<SubTask[]>([]);
    const [comments, setComments] = useState<Comment[]>([]);
    const [progressHistory, setProgressHistory] = useState<TaskProgress[]>([]);
    const [attachments, setAttachments] = useState<Attachment[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Fetch all data
    const fetchData = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const [taskData, subtasksData, commentsData, progressData, employeesData]: any[] = await Promise.all([
                TaskAPI.getTaskById(id),
                TaskAPI.getTaskTree(id).catch(() => []),
                // CommentAPI.getComments(id).catch(() => []),
                TaskProgressAPI.getTaskProgressHistory(id).catch(() => []),
                EmployeeAPI.getAllEmployees()
            ]);

            setTask(taskData || taskData.data);

            // Build subtask tree
            const buildTree = (items: Task[]): SubTask[] => {
                const map = new Map<number, SubTask>();
                const roots: SubTask[] = [];

                items.forEach(item => {
                    map.set(item.id, { ...item, children: [], expanded: true });
                });

                items.forEach(item => {
                    const node = map.get(item.id)!;
                    if (item.parent_task_id && map.has(item.parent_task_id)) {
                        const parent = map.get(item.parent_task_id)!;
                        parent.children = parent.children || [];
                        // parent.children.push(node);
                    } else {
                        roots.push(node);
                    }
                });

                return roots;
            };

            setSubtasks(buildTree(subtasksData.data || subtasksData));
            setComments(commentsData.data || commentsData);
            setProgressHistory(progressData.data || progressData);
            setEmployees(employeesData.data || employeesData);

            // Mock attachments
            setAttachments([
                { id: 1, fileName: 'requirement.docx', fileUrl: '#', fileSize: 1024000, fileType: 'docx', uploadedBy: 'Nguyễn Văn A', uploadedAt: new Date().toISOString() }
            ]);
        } catch (error) {
            console.error('Failed to fetch task:', error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleDelete = async () => {
        if (!task) return;
        setDeleting(true);
        try {
            await TaskAPI.deleteTask(String(task.id));
            navigate('/tasks');
        } catch (error) {
            console.error('Failed to delete task:', error);
            alert('Không thể xóa công việc này');
        } finally {
            setDeleting(false);
        }
    };

    const handleStatusChange = async (status: TaskStatus) => {
        if (!task) return;
        try {
            await TaskAPI.updateTask(String(task.id), { status });
            fetchData();
        } catch (error) {
            console.error('Failed to update status:', error);
        }
    };

    const getEmployeeName = (id?: number) => {
        if (!id) return '—';
        const emp = employees.find(e => e.id === id);
        return emp?.full_name || '—';
    };

    if (loading) {
        return (
            <div className="task-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải thông tin công việc...</p>
            </div>
        );
    }

    if (!task) {
        return (
            <div className="task-error">
                <AlertCircle size={48} />
                <h2>Không tìm thấy công việc</h2>
                <button onClick={() => navigate('/tasks')}>Quay lại danh sách</button>
            </div>
        );
    }

    const statusConfig = STATUS_CONFIG[task.status as TaskStatus] || STATUS_CONFIG.pending;
    const priorityConfig = PRIORITY_CONFIG[task.priority as TaskPriority] || PRIORITY_CONFIG.medium;
    const typeConfig = TYPE_CONFIG[task.task_type as TaskType] || TYPE_CONFIG.task;
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

    return (
        <div className="task-detail">
            {/* Header */}
            <div className="detail-header">
                <button className="back-btn" onClick={() => navigate('/tasks')}>
                    <ArrowLeft size={18} />
                    Quay lại
                </button>
                <div className="header-actions">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                    </button>
                    {(isAdmin || isHR || isManager) && (
                        <>
                            <button className="edit-btn" onClick={() => navigate(`/tasks/${id}/edit`)}>
                                <Edit2 size={16} />
                                Chỉnh sửa
                            </button>
                            <button className="delete-btn" onClick={() => setShowDeleteModal(true)}>
                                <Trash2 size={16} />
                                Xóa
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* Task Title & Status */}
            <div className="task-header">
                <div className="task-title-section">
                    <h1>{task.title}</h1>
                    <div className="task-badges">
                        <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                            {statusConfig.icon}
                            {statusConfig.label}
                        </span>
                        <span className="priority-badge" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                            <Flag size={12} />
                            {priorityConfig.label}
                        </span>
                        <span className="type-badge" style={{ background: typeConfig.bg, color: typeConfig.color }}>
                            {typeConfig.icon} {typeConfig.label}
                        </span>
                        {isOverdue && (
                            <span className="overdue-badge">
                                <AlertCircle size={12} />
                                Quá hạn
                            </span>
                        )}
                    </div>
                </div>
                {task.status !== 'completed' && task.status !== 'cancelled' && (
                    <select
                        value={task.status}
                        onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                        className="status-select"
                    >
                        <option value="pending">Chờ xử lý</option>
                        <option value="assigned">Đã giao</option>
                        <option value="in_progress">Đang làm</option>
                        <option value="reviewing">Đang review</option>
                        <option value="completed">Hoàn thành</option>
                        <option value="cancelled">Đã hủy</option>
                    </select>
                )}
            </div>

            {/* Two Column Layout */}
            <div className="task-content">
                {/* Left Column */}
                <div className="task-left">
                    {/* Description */}
                    <div className="info-card">
                        <h3>Mô tả</h3>
                        <div className="description">
                            {task.description ? (
                                <div dangerouslySetInnerHTML={{ __html: task.description }} />
                            ) : (
                                <p className="no-description">Chưa có mô tả</p>
                            )}
                        </div>
                    </div>

                    {/* Progress Update Form */}
                    <div className="info-card">
                        <h3>Cập nhật tiến độ</h3>
                        <ProgressUpdateForm
                            taskId={task.id}
                            currentProgress={task.completion_percent || 0}
                            onUpdate={fetchData}
                        />
                    </div>

                    {/* Comments Section */}
                    {/* <div className="info-card">
                        <h3>
                            <MessageCircle size={16} />
                            Bình luận ({comments.length})
                        </h3>
                        <div className="comments-list">
                            {comments.length === 0 ? (
                                <p className="no-comments">Chưa có bình luận nào</p>
                            ) : (
                                comments.map(comment => (
                                    <CommentItem key={comment.id} comment={comment} />
                                ))
                            )}
                        </div>
                        <AddCommentForm taskId={task.id} onAdd={fetchData} />
                    </div> */}
                </div>

                {/* Right Column - Sidebar */}
                <div className="task-right">
                    {/* Task Info */}
                    <div className="info-card">
                        <h3>Thông tin</h3>
                        <div className="info-list">
                            <div className="info-row">
                                <span className="info-label">Mã công việc:</span>
                                <span className="info-value">{task.task_code || '—'}</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Người thực hiện:</span>
                                <span className="info-value">
                                    <User size={14} />
                                    {getEmployeeName(task.assignee_id)}
                                </span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Người review:</span>
                                <span className="info-value">
                                    <Eye size={14} />
                                    {getEmployeeName(task.reviewer_id)}
                                </span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Dự án:</span>
                                <span className="info-value">{task.project_id || '—'}</span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Ngày bắt đầu:</span>
                                <span className="info-value">
                                    <Calendar size={14} />
                                    {task.start_date ? new Date(task.start_date).toLocaleDateString('vi-VN') : '—'}
                                </span>
                            </div>
                            <div className="info-row">
                                <span className="info-label">Hạn hoàn thành:</span>
                                <span className={`info-value ${isOverdue ? 'overdue' : ''}`}>
                                    <Calendar size={14} />
                                    {task.due_date ? new Date(task.due_date).toLocaleDateString('vi-VN') : '—'}
                                    {isOverdue && <span className="overdue-text">(Quá hạn)</span>}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Time Tracking */}
                    <div className="info-card">
                        <h3>Theo dõi thời gian</h3>
                        <div className="time-tracking">
                            <div className="time-item">
                                <span className="time-label">Dự kiến</span>
                                <span className="time-value">{task.estimated_hours || 0}h</span>
                            </div>
                            <div className="time-item">
                                <span className="time-label">Thực tế</span>
                                <span className="time-value">{task.actual_hours || 0}h</span>
                            </div>
                            <div className="time-item">
                                <span className="time-label">Chênh lệch</span>
                                <span className={`time-value ${(task.actual_hours || 0) > (task.estimated_hours || 0) ? 'negative' : 'positive'}`}>
                                    {((task.actual_hours || 0) - (task.estimated_hours || 0)) >= 0 ? '+' : ''}{(task.actual_hours || 0) - (task.estimated_hours || 0)}h
                                </span>
                            </div>
                        </div>
                        <div className="progress-summary">
                            <div className="progress-label">Tiến độ</div>
                            <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                            </div>
                            <span className="progress-value">{task.completion_percent || 0}%</span>
                        </div>
                    </div>

                    {/* Sub-tasks */}
                    <div className="info-card">
                        <h3>
                            Công việc con
                            <button className="add-subtask-btn" onClick={() => { }}>
                                <Plus size={14} />
                                Thêm
                            </button>
                        </h3>
                        <div className="subtasks-list">
                            {subtasks.length === 0 ? (
                                <p className="no-subtasks">Chưa có công việc con</p>
                            ) : (
                                subtasks.map(subtask => (
                                    <SubTaskItem
                                        key={subtask.id}
                                        subtask={subtask}
                                        level={0}
                                        onToggle={() => { }}
                                        onStatusChange={() => { }}
                                    />
                                ))
                            )}
                        </div>
                    </div>

                    {/* Attachments */}
                    <div className="info-card">
                        <h3>
                            <Paperclip size={14} />
                            Tệp đính kèm ({attachments.length})
                            <button className="add-attachment-btn" onClick={() => { }}>
                                <Plus size={14} />
                                Thêm
                            </button>
                        </h3>
                        <div className="attachments-list">
                            {attachments.length === 0 ? (
                                <p className="no-attachments">Chưa có tệp đính kèm</p>
                            ) : (
                                attachments.map(att => (
                                    <div key={att.id} className="attachment-item">
                                        <div className="attachment-icon">
                                            {att.fileType === 'docx' ? <FileText size={16} /> : <Paperclip size={16} />}
                                        </div>
                                        <div className="attachment-info">
                                            <a href={att.fileUrl} className="attachment-name" target="_blank" rel="noopener noreferrer">
                                                {att.fileName}
                                            </a>
                                            <div className="attachment-meta">
                                                <span>{(att.fileSize / 1024).toFixed(1)} KB</span>
                                                <span>•</span>
                                                <span>{att.uploadedBy}</span>
                                            </div>
                                        </div>
                                        <button className="attachment-download">
                                            <Download size={14} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Progress History */}
                    {progressHistory.length > 0 && (
                        <div className="info-card">
                            <h3>Lịch sử cập nhật</h3>
                            <div className="progress-history">
                                {progressHistory.slice(0, 5).map(log => (
                                    <div key={log.id} className="history-item">
                                        <div className="history-date">
                                            {new Date(String(log.created_at)).toLocaleDateString('vi-VN')}
                                        </div>
                                        <div className="history-progress">
                                            <div className="progress-bar">
                                                <div className="progress-fill" style={{ width: `${log.progress_percent}%` }} />
                                            </div>
                                            <span>{log.progress_percent}%</span>
                                        </div>
                                        {log.hours_spent && (
                                            <div className="history-hours">+{log.hours_spent}h</div>
                                        )}
                                        {log.comment && (
                                            <div className="history-comment">{log.comment}</div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Delete Modal */}
            <DeleteConfirmModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <style>{`
                .task-detail {
                    padding: 24px 32px;
                    max-width: 1400px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .detail-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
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

                .header-actions {
                    display: flex;
                    gap: 8px;
                }

                .refresh-btn, .edit-btn, .delete-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    border-radius: 10px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .refresh-btn {
                    background: white;
                    border: 1px solid #e2e8f0;
                    color: #475569;
                }

                .edit-btn {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    color: white;
                }

                .delete-btn {
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                    color: #dc2626;
                }

                /* Task Header */
                .task-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    margin-bottom: 24px;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .task-title-section h1 {
                    font-size: 24px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0 0 12px 0;
                }

                .task-badges {
                    display: flex;
                    gap: 8px;
                    flex-wrap: wrap;
                }

                .status-badge, .priority-badge, .type-badge, .overdue-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 12px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                .status-select {
                    padding: 8px 16px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                    cursor: pointer;
                }

                /* Two Column Layout */
                .task-content {
                    display: grid;
                    grid-template-columns: 1fr 360px;
                    gap: 24px;
                }

                /* Info Cards */
                .info-card {
                    background: white;
                    border-radius: 16px;
                    padding: 20px;
                    margin-bottom: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .info-card h3 {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 15px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 16px 0;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #f1f5f9;
                }

                /* Description */
                .description {
                    font-size: 14px;
                    color: #475569;
                    line-height: 1.6;
                }

                .no-description {
                    color: #94a3b8;
                    font-style: italic;
                }

                /* Progress Update Form */
                .progress-update-form {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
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

                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .form-group label {
                    font-size: 12px;
                    font-weight: 500;
                    color: #64748b;
                }

                .form-row {
                    display: grid;
                    grid-template-columns: 1fr;
                    gap: 16px;
                }

                .form-input, .form-textarea {
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                }

                .form-textarea {
                    resize: vertical;
                }

                .submit-progress-btn {
                    padding: 10px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                }

                /* Comments */
                .comments-list {
                    max-height: 400px;
                    overflow-y: auto;
                    margin-bottom: 16px;
                }

                .no-comments {
                    text-align: center;
                    padding: 20px;
                    color: #94a3b8;
                }

                .comment-item {
                    display: flex;
                    gap: 12px;
                    padding: 12px 0;
                    border-bottom: 1px solid #f1f5f9;
                }

                .comment-avatar {
                    width: 32px;
                    height: 32px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-radius: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 12px;
                    font-weight: 600;
                    flex-shrink: 0;
                }

                .comment-content {
                    flex: 1;
                }

                .comment-header {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 6px;
                }

                .comment-author {
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .comment-date {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .comment-delete {
                    margin-left: auto;
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .comment-text {
                    font-size: 13px;
                    color: #475569;
                    line-height: 1.5;
                }

                .comment-attachments {
                    display: flex;
                    gap: 8px;
                    margin-top: 8px;
                }

                .attachment-link {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 11px;
                    color: #3b82f6;
                    text-decoration: none;
                }

                .add-comment-form {
                    margin-top: 16px;
                }

                .comment-input {
                    width: 100%;
                    padding: 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    font-size: 13px;
                    resize: vertical;
                }

                .attachment-previews {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-top: 8px;
                }

                .attachment-preview {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    background: #f1f5f9;
                    border-radius: 8px;
                    font-size: 12px;
                }

                .comment-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    margin-top: 12px;
                }

                .attach-btn, .submit-comment-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                }

                .attach-btn {
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    color: #475569;
                }

                .submit-comment-btn {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    color: white;
                }

                /* Info List */
                .info-list {
                    display: flex;
                    flex-direction: column;
                    gap: 14px;
                }

                .info-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    font-size: 13px;
                }

                .info-label {
                    color: #64748b;
                }

                .info-value {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    color: #1e293b;
                    font-weight: 500;
                }

                .info-value.overdue {
                    color: #dc2626;
                }

                .overdue-text {
                    font-size: 11px;
                    font-weight: normal;
                }

                /* Time Tracking */
                .time-tracking {
                    display: flex;
                    justify-content: space-between;
                    margin-bottom: 16px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .time-item {
                    text-align: center;
                    flex: 1;
                }

                .time-label {
                    font-size: 11px;
                    color: #64748b;
                    display: block;
                    margin-bottom: 4px;
                }

                .time-value {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .time-value.positive {
                    color: #10b981;
                }

                .time-value.negative {
                    color: #dc2626;
                }

                .progress-summary {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                }

                .progress-label {
                    font-size: 12px;
                    color: #64748b;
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
                }

                /* Subtasks */
                .add-subtask-btn, .add-attachment-btn {
                    margin-left: auto;
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    padding: 4px 10px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 11px;
                    cursor: pointer;
                }

                .subtasks-list {
                    max-height: 300px;
                    overflow-y: auto;
                }

                .no-subtasks {
                    text-align: center;
                    padding: 20px;
                    color: #94a3b8;
                }

                .subtask-item {
                    border-bottom: 1px solid #f1f5f9;
                }

                .subtask-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 0;
                }

                .subtask-expand {
                    width: 20px;
                }

                .expand-btn {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .subtask-checkbox {
                    width: 16px;
                    height: 16px;
                    cursor: pointer;
                }

                .subtask-title {
                    flex: 1;
                    font-size: 13px;
                    color: #1e293b;
                }

                .subtask-title.completed {
                    text-decoration: line-through;
                    color: #94a3b8;
                }

                .subtask-meta {
                    display: flex;
                    gap: 12px;
                }

                .subtask-assignee, .subtask-due {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 10px;
                    color: #64748b;
                }

                .subtask-due.overdue {
                    color: #dc2626;
                }

                .subtask-children {
                    margin-left: 24px;
                }

                /* Attachments */
                .attachments-list {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                .no-attachments {
                    text-align: center;
                    padding: 20px;
                    color: #94a3b8;
                }

                .attachment-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 10px;
                    background: #f8fafc;
                    border-radius: 10px;
                }

                .attachment-icon {
                    color: #64748b;
                }

                .attachment-info {
                    flex: 1;
                }

                .attachment-name {
                    font-size: 13px;
                    font-weight: 500;
                    color: #3b82f6;
                    text-decoration: none;
                }

                .attachment-meta {
                    display: flex;
                    gap: 8px;
                    font-size: 10px;
                    color: #94a3b8;
                    margin-top: 2px;
                }

                .attachment-download {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                }

                /* Progress History */
                .progress-history {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .history-item {
                    padding: 8px 0;
                    border-bottom: 1px solid #f1f5f9;
                }

                .history-date {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-bottom: 6px;
                }

                .history-progress {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 4px;
                }

                .history-hours {
                    font-size: 11px;
                    color: #10b981;
                }

                .history-comment {
                    font-size: 12px;
                    color: #64748b;
                    margin-top: 4px;
                }

                /* Loading & Error */
                .task-loading, .task-error {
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

                .task-error button {
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    cursor: pointer;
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
                @media (max-width: 1024px) {
                    .task-content {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .task-detail {
                        padding: 16px;
                    }

                    .task-header {
                        flex-direction: column;
                    }

                    .time-tracking {
                        flex-direction: column;
                        gap: 12px;
                    }
                }
            `}</style>
        </div>
    );
}