// frontend/src/pages/tasks/Create.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Save,
    X,
    Plus,
    User,
    Eye,
    Flag,
    Calendar,
    Clock,
    FolderKanban,
    Tag,
    FileText,
    AlertCircle,
    CheckCircle,
    ChevronDown,
    ChevronUp,
    HelpCircle
} from 'lucide-react';

// APIs
import * as TaskAPI from '@/api/task.api';
import * as ProjectAPI from '@/api/project.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Project, Employee, Task } from '@/types';

// ============================
// TYPES
// ============================
type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
type TaskType = 'task' | 'bug' | 'feature' | 'improvement' | 'meeting' | 'training';

interface TaskFormData {
    title: string;
    description: string;
    projectId: string;
    parentTaskId: string;
    assigneeId: string;
    reviewerId: string;
    priority: TaskPriority;
    taskType: TaskType;
    status: TaskStatus;
    estimatedHours: number;
    dueDate: string;
    tags: string[];
}

// ============================
// CONFIGURATION
// ============================
const PRIORITY_OPTIONS = [
    { value: 'low', label: 'Thấp', color: '#10b981', bg: '#ecfdf5' },
    { value: 'medium', label: 'Trung bình', color: '#3b82f6', bg: '#eff6ff' },
    { value: 'high', label: 'Cao', color: '#f59e0b', bg: '#fffbeb' },
    { value: 'urgent', label: 'Khẩn cấp', color: '#dc2626', bg: '#fef2f2' }
];

const TYPE_OPTIONS = [
    { value: 'task', label: 'Công việc', icon: '📋', color: '#3b82f6', bg: '#eff6ff' },
    { value: 'bug', label: 'Lỗi', icon: '🐛', color: '#dc2626', bg: '#fef2f2' },
    { value: 'feature', label: 'Tính năng mới', icon: '✨', color: '#10b981', bg: '#ecfdf5' },
    { value: 'improvement', label: 'Cải thiện', icon: '⚡', color: '#8b5cf6', bg: '#f5f3ff' },
    { value: 'meeting', label: 'Họp', icon: '👥', color: '#f59e0b', bg: '#fffbeb' },
    { value: 'training', label: 'Đào tạo', icon: '📚', color: '#06b6d4', bg: '#ecfeff' }
];

const STATUS_OPTIONS = [
    { value: 'pending', label: 'Chờ xử lý', color: '#64748b', bg: '#f1f5f9' },
    { value: 'assigned', label: 'Đã giao', color: '#3b82f6', bg: '#eff6ff' },
    { value: 'in_progress', label: 'Đang làm', color: '#f59e0b', bg: '#fffbeb' },
    { value: 'reviewing', label: 'Đang review', color: '#8b5cf6', bg: '#f5f3ff' },
    { value: 'completed', label: 'Hoàn thành', color: '#10b981', bg: '#ecfdf5' },
    { value: 'cancelled', label: 'Đã hủy', color: '#ef4444', bg: '#fef2f2' }
];

// ============================
// RICH TEXT EDITOR (Simple version)
// ============================
interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

const RichTextEditor = ({ value, onChange, placeholder }: RichTextEditorProps) => {
    const [showToolbar, setShowToolbar] = useState(false);

    const applyFormat = (command: string, value?: string) => {
        document.execCommand(command, false, value);
        const content = document.getElementById('editor-content')?.innerHTML || '';
        onChange(content);
    };

    return (
        <div className="rich-editor">
            <div className="editor-toolbar">
                <button type="button" onClick={() => applyFormat('bold')} title="In đậm">
                    <strong>B</strong>
                </button>
                <button type="button" onClick={() => applyFormat('italic')} title="In nghiêng">
                    <em>I</em>
                </button>
                <button type="button" onClick={() => applyFormat('underline')} title="Gạch chân">
                    <u>U</u>
                </button>
                <button type="button" onClick={() => applyFormat('insertUnorderedList')} title="Danh sách">
                    •••
                </button>
                <button type="button" onClick={() => applyFormat('insertOrderedList')} title="Danh sách số">
                    1.
                </button>
                <button type="button" onClick={() => applyFormat('justifyLeft')} title="Căn trái">
                    ⬅️
                </button>
                <button type="button" onClick={() => applyFormat('justifyCenter')} title="Căn giữa">
                    ⬌
                </button>
                <button type="button" onClick={() => applyFormat('justifyRight')} title="Căn phải">
                    ➡️
                </button>
            </div>
            <div
                id="editor-content"
                className="editor-content"
                contentEditable
                data-placeholder={placeholder}
                dangerouslySetInnerHTML={{ __html: value }}
                onInput={(e) => onChange(e.currentTarget.innerHTML)}
            />
        </div>
    );
};

// ============================
// TAG INPUT COMPONENT
// ============================
interface TagInputProps {
    tags: string[];
    onAddTag: (tag: string) => void;
    onRemoveTag: (tag: string) => void;
    suggestions?: string[];
}

const TagInput = ({ tags, onAddTag, onRemoveTag, suggestions = [] }: TagInputProps) => {
    const [inputValue, setInputValue] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && inputValue.trim()) {
            e.preventDefault();
            onAddTag(inputValue.trim());
            setInputValue('');
            setShowSuggestions(false);
        }
    };

    const handleSelectSuggestion = (suggestion: string) => {
        onAddTag(suggestion);
        setInputValue('');
        setShowSuggestions(false);
    };

    const filteredSuggestions = suggestions.filter(
        s => !tags.includes(s) && s.toLowerCase().includes(inputValue.toLowerCase())
    );

    return (
        <div className="tag-input-container">
            <div className="tags-list">
                {tags.map(tag => (
                    <span key={tag} className="tag-item">
                        <Tag size={10} />
                        {tag}
                        <button type="button" onClick={() => onRemoveTag(tag)}>
                            <X size={10} />
                        </button>
                    </span>
                ))}
                <div className="tag-input-wrapper">
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => {
                            setInputValue(e.target.value);
                            setShowSuggestions(true);
                        }}
                        onKeyDown={handleKeyDown}
                        onFocus={() => setShowSuggestions(true)}
                        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        placeholder="Thêm tag..."
                        className="tag-input"
                    />
                    {showSuggestions && filteredSuggestions.length > 0 && (
                        <div className="tag-suggestions">
                            {filteredSuggestions.map(suggestion => (
                                <div
                                    key={suggestion}
                                    className="suggestion-item"
                                    onClick={() => handleSelectSuggestion(suggestion)}
                                >
                                    <Tag size={12} />
                                    {suggestion}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function CreateTask() {
    const navigate = useNavigate();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [formData, setFormData] = useState<TaskFormData>({
        title: '',
        description: '',
        projectId: '',
        parentTaskId: '',
        assigneeId: '',
        reviewerId: '',
        priority: 'medium',
        taskType: 'task',
        status: 'pending',
        estimatedHours: 0,
        dueDate: '',
        tags: []
    });

    const [projects, setProjects] = useState<Project[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(true);
    const [tagInput, setTagInput] = useState('');
    const [tagSuggestions] = useState([
        'Urgent', 'Important', 'Backend', 'Frontend', 'Database',
        'API', 'UI/UX', 'Documentation', 'Testing', 'Deployment',
        'Research', 'Meeting', 'Review', 'Bugfix', 'Feature'
    ]);

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR && !isManager) {
            navigate('/tasks');
        }
    }, [isAdmin, isHR, isManager, navigate]);

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoadingData(true);
        try {
            const [projectsData, employeesData, tasksData]: any[] = await Promise.all([
                ProjectAPI.getAllProjects(),
                EmployeeAPI.getAllEmployees(),
                TaskAPI.getAllTasks()
            ]);
            setProjects(projectsData || projectsData.data);
            setEmployees(employeesData || employeesData.data);
            setTasks(tasksData || tasksData.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleChange = (field: keyof TaskFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleAddTag = (tag: string) => {
        if (!formData.tags.includes(tag)) {
            handleChange('tags', [...formData.tags, tag]);
        }
    };

    const handleRemoveTag = (tag: string) => {
        handleChange('tags', formData.tags.filter(t => t !== tag));
    };

    const validateForm = (): boolean => {
        if (!formData.title.trim()) {
            alert('Vui lòng nhập tiêu đề công việc');
            return false;
        }
        if (!formData.projectId) {
            alert('Vui lòng chọn dự án');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            const payload = {
                title: formData.title,
                description: formData.description,
                projectId: parseInt(formData.projectId),
                parentTaskId: formData.parentTaskId ? parseInt(formData.parentTaskId) : undefined,
                assigneeId: formData.assigneeId ? parseInt(formData.assigneeId) : undefined,
                reviewerId: formData.reviewerId ? parseInt(formData.reviewerId) : undefined,
                priority: formData.priority,
                taskType: formData.taskType,
                status: formData.status,
                estimatedHours: formData.estimatedHours || undefined,
                dueDate: formData.dueDate || undefined,
                tags: formData.tags
            };

            await TaskAPI.createTask(payload);
            alert('Tạo công việc thành công!');
            navigate('/tasks');
        } catch (error: any) {
            console.error('Failed to create task:', error);
            const message = error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
            alert(message);
        } finally {
            setLoading(false);
        }
    };

    // Filter tasks for parent task (exclude current if editing, but this is create)
    const availableParentTasks = tasks.filter(task =>
        task.project_id === parseInt(formData.projectId) &&
        task.status !== 'completed' &&
        task.status !== 'cancelled'
    );

    if (loadingData) {
        return (
            <div className="create-task-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải dữ liệu...</p>
            </div>
        );
    }

    return (
        <div className="create-task-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/tasks')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Tạo công việc mới</h1>
                        <p>Nhập thông tin chi tiết của công việc</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="cancel-btn" onClick={() => navigate('/tasks')}>
                        Hủy
                    </button>
                    <button className="submit-btn" onClick={handleSubmit} disabled={loading}>
                        {loading ? (
                            <>Đang lưu...</>
                        ) : (
                            <>
                                <Save size={16} />
                                Tạo công việc
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Form Content */}
            <div className="form-container">
                <div className="form-grid">
                    {/* Left Column */}
                    <div className="form-left">
                        {/* Title */}
                        <div className="form-group">
                            <label>Tiêu đề <span className="required">*</span></label>
                            <input
                                type="text"
                                placeholder="Nhập tiêu đề công việc"
                                value={formData.title}
                                onChange={(e) => handleChange('title', e.target.value)}
                                className="form-input"
                            />
                        </div>

                        {/* Description */}
                        <div className="form-group">
                            <label>Mô tả</label>
                            <RichTextEditor
                                value={formData.description}
                                onChange={(value) => handleChange('description', value)}
                                placeholder="Nhập mô tả chi tiết công việc..."
                            />
                        </div>

                        {/* Tags */}
                        <div className="form-group">
                            <label>Thẻ</label>
                            <TagInput
                                tags={formData.tags}
                                onAddTag={handleAddTag}
                                onRemoveTag={handleRemoveTag}
                                suggestions={tagSuggestions}
                            />
                            <p className="field-hint">
                                <HelpCircle size={12} />
                                Thêm thẻ để phân loại công việc. Nhấn Enter để thêm.
                            </p>
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="form-right">
                        {/* Project & Parent Task */}
                        <div className="form-group">
                            <label>Dự án <span className="required">*</span></label>
                            <div className="select-wrapper">
                                <FolderKanban size={16} />
                                <select
                                    value={formData.projectId}
                                    onChange={(e) => {
                                        handleChange('projectId', e.target.value);
                                        handleChange('parentTaskId', '');
                                    }}
                                    className="form-select"
                                >
                                    <option value="">Chọn dự án</option>
                                    {projects.map(project => (
                                        <option key={project.id} value={project.id}>
                                            {project.name} ({project.project_code})
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="form-group">
                            <label>Công việc cha (tùy chọn)</label>
                            <div className="select-wrapper">
                                <FolderKanban size={16} />
                                <select
                                    value={formData.parentTaskId}
                                    onChange={(e) => handleChange('parentTaskId', e.target.value)}
                                    className="form-select"
                                    disabled={!formData.projectId}
                                >
                                    <option value="">Không có (công việc cấp cao nhất)</option>
                                    {availableParentTasks.map(task => (
                                        <option key={task.id} value={task.id}>
                                            {task.title} ({task.task_code})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {!formData.projectId && (
                                <p className="field-hint warning">Chọn dự án trước để xem công việc cha</p>
                            )}
                        </div>

                        {/* Assignee & Reviewer */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Người thực hiện</label>
                                <div className="select-wrapper">
                                    <User size={16} />
                                    <select
                                        value={formData.assigneeId}
                                        onChange={(e) => handleChange('assigneeId', e.target.value)}
                                        className="form-select"
                                    >
                                        <option value="">Chọn người thực hiện</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.full_name} - {emp.position || 'Nhân viên'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Người review</label>
                                <div className="select-wrapper">
                                    <Eye size={16} />
                                    <select
                                        value={formData.reviewerId}
                                        onChange={(e) => handleChange('reviewerId', e.target.value)}
                                        className="form-select"
                                    >
                                        <option value="">Chọn người review</option>
                                        {employees.map(emp => (
                                            <option key={emp.id} value={emp.id}>
                                                {emp.full_name} - {emp.position || 'Nhân viên'}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Priority & Type */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Độ ưu tiên</label>
                                <div className="priority-options">
                                    {PRIORITY_OPTIONS.map(opt => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`priority-btn ${formData.priority === opt.value ? 'active' : ''}`}
                                            style={{
                                                background: formData.priority === opt.value ? opt.bg : '#f8fafc',
                                                borderColor: formData.priority === opt.value ? opt.color : '#e2e8f0',
                                                color: formData.priority === opt.value ? opt.color : '#64748b'
                                            }}
                                            onClick={() => handleChange('priority', opt.value as TaskPriority)}
                                        >
                                            <Flag size={14} />
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Loại công việc</label>
                                <div className="type-options">
                                    {TYPE_OPTIONS.map(opt => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`type-btn ${formData.taskType === opt.value ? 'active' : ''}`}
                                            style={{
                                                background: formData.taskType === opt.value ? opt.bg : '#f8fafc',
                                                borderColor: formData.taskType === opt.value ? opt.color : '#e2e8f0',
                                                color: formData.taskType === opt.value ? opt.color : '#64748b'
                                            }}
                                            onClick={() => handleChange('taskType', opt.value as TaskType)}
                                        >
                                            <span>{opt.icon}</span>
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Status */}
                        <div className="form-group">
                            <label>Trạng thái</label>
                            <div className="status-options">
                                {STATUS_OPTIONS.map(opt => (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        className={`status-btn ${formData.status === opt.value ? 'active' : ''}`}
                                        style={{
                                            background: formData.status === opt.value ? opt.bg : '#f8fafc',
                                            borderColor: formData.status === opt.value ? opt.color : '#e2e8f0',
                                            color: formData.status === opt.value ? opt.color : '#64748b'
                                        }}
                                        onClick={() => handleChange('status', opt.value as TaskStatus)}
                                    >
                                        {opt.label === 'Hoàn thành' ? <CheckCircle size={14} /> :
                                            opt.label === 'Đã hủy' ? <AlertCircle size={14} /> :
                                                <Clock size={14} />}
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Estimated Hours & Due Date */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Giờ dự kiến</label>
                                <div className="input-wrapper">
                                    <Clock size={16} />
                                    <input
                                        type="number"
                                        step="0.5"
                                        placeholder="0"
                                        value={formData.estimatedHours || ''}
                                        onChange={(e) => handleChange('estimatedHours', parseFloat(e.target.value))}
                                        className="form-input"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Ngày hạn</label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.dueDate}
                                        onChange={(e) => handleChange('dueDate', e.target.value)}
                                        className="form-input"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Preview Section */}
                        <div className="preview-section">
                            <h4>Xem trước</h4>
                            <div className="preview-card">
                                <div className="preview-title">
                                    {formData.title || 'Tiêu đề công việc'}
                                </div>
                                <div className="preview-badges">
                                    {formData.priority && (
                                        <span className="preview-badge priority" style={{
                                            background: PRIORITY_OPTIONS.find(p => p.value === formData.priority)?.bg,
                                            color: PRIORITY_OPTIONS.find(p => p.value === formData.priority)?.color
                                        }}>
                                            <Flag size={10} />
                                            {PRIORITY_OPTIONS.find(p => p.value === formData.priority)?.label}
                                        </span>
                                    )}
                                    {formData.taskType && (
                                        <span className="preview-badge type" style={{
                                            background: TYPE_OPTIONS.find(t => t.value === formData.taskType)?.bg,
                                            color: TYPE_OPTIONS.find(t => t.value === formData.taskType)?.color
                                        }}>
                                            {TYPE_OPTIONS.find(t => t.value === formData.taskType)?.icon}
                                            {TYPE_OPTIONS.find(t => t.value === formData.taskType)?.label}
                                        </span>
                                    )}
                                    {formData.status && (
                                        <span className="preview-badge status" style={{
                                            background: STATUS_OPTIONS.find(s => s.value === formData.status)?.bg,
                                            color: STATUS_OPTIONS.find(s => s.value === formData.status)?.color
                                        }}>
                                            {STATUS_OPTIONS.find(s => s.value === formData.status)?.label}
                                        </span>
                                    )}
                                </div>
                                <div className="preview-info">
                                    {formData.assigneeId && (
                                        <div className="preview-row">
                                            <User size={12} />
                                            {employees.find(e => e.id === parseInt(formData.assigneeId))?.full_name}
                                        </div>
                                    )}
                                    {formData.dueDate && (
                                        <div className="preview-row">
                                            <Calendar size={12} />
                                            {new Date(formData.dueDate).toLocaleDateString('vi-VN')}
                                        </div>
                                    )}
                                    {formData.estimatedHours > 0 && (
                                        <div className="preview-row">
                                            <Clock size={12} />
                                            {formData.estimatedHours} giờ
                                        </div>
                                    )}
                                </div>
                                {formData.tags.length > 0 && (
                                    <div className="preview-tags">
                                        {formData.tags.map(tag => (
                                            <span key={tag} className="preview-tag">
                                                <Tag size={10} />
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .create-task-page {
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

                .header-right {
                    display: flex;
                    gap: 12px;
                }

                .cancel-btn {
                    padding: 10px 20px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                    cursor: pointer;
                }

                .submit-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                }

                .submit-btn:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                .submit-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* Form Container */
                .form-container {
                    background: white;
                    border-radius: 20px;
                    padding: 32px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .form-grid {
                    display: grid;
                    grid-template-columns: 1fr 400px;
                    gap: 32px;
                }

                /* Form Groups */
                .form-group {
                    margin-bottom: 24px;
                }

                .form-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .required {
                    color: #ef4444;
                }

                .form-input {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    transition: all 0.2s;
                }

                .form-input:focus {
                    outline: none;
                    border-color: #3b82f6;
                    box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
                }

                .select-wrapper {
                    position: relative;
                }

                .select-wrapper svg {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .form-select {
                    width: 100%;
                    padding: 10px 12px 10px 38px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                    cursor: pointer;
                }

                .input-wrapper {
                    position: relative;
                }

                .input-wrapper svg {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .input-wrapper .form-input {
                    padding-left: 38px;
                }

                .form-row {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .field-hint {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 6px;
                }

                .field-hint.warning {
                    color: #f59e0b;
                }

                /* Rich Text Editor */
                .rich-editor {
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    overflow: hidden;
                }

                .editor-toolbar {
                    display: flex;
                    gap: 4px;
                    padding: 8px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }

                .editor-toolbar button {
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    color: #64748b;
                }

                .editor-toolbar button:hover {
                    background: #e2e8f0;
                }

                .editor-content {
                    min-height: 150px;
                    padding: 12px;
                    font-size: 13px;
                    line-height: 1.5;
                    outline: none;
                }

                .editor-content[placeholder]:empty:before {
                    content: attr(placeholder);
                    color: #94a3b8;
                }

                /* Priority, Type, Status Options */
                .priority-options, .type-options, .status-options {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .priority-btn, .type-btn, .status-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .priority-btn.active, .type-btn.active, .status-btn.active {
                    border-width: 2px;
                }

                /* Tag Input */
                .tag-input-container {
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    padding: 8px;
                }

                .tags-list {
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 8px;
                }

                .tag-item {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    background: #eff6ff;
                    color: #2563eb;
                    border-radius: 20px;
                    font-size: 12px;
                }

                .tag-item button {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #2563eb;
                    display: flex;
                    align-items: center;
                }

                .tag-input-wrapper {
                    position: relative;
                    flex: 1;
                    min-width: 100px;
                }

                .tag-input {
                    width: 100%;
                    padding: 6px 8px;
                    border: none;
                    font-size: 12px;
                    outline: none;
                }

                .tag-suggestions {
                    position: absolute;
                    top: 100%;
                    left: 0;
                    right: 0;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    margin-top: 4px;
                    z-index: 10;
                    max-height: 150px;
                    overflow-y: auto;
                }

                .suggestion-item {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 12px;
                    font-size: 12px;
                    cursor: pointer;
                }

                .suggestion-item:hover {
                    background: #f1f5f9;
                }

                /* Preview Section */
                .preview-section h4 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 12px 0;
                }

                .preview-card {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                }

                .preview-title {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 10px;
                }

                .preview-badges {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 6px;
                    margin-bottom: 12px;
                }

                .preview-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 2px 8px;
                    border-radius: 12px;
                    font-size: 10px;
                    font-weight: 500;
                }

                .preview-info {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .preview-row {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 11px;
                    color: #64748b;
                }

                .preview-tags {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 6px;
                }

                .preview-tag {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 2px 8px;
                    background: #e2e8f0;
                    border-radius: 12px;
                    font-size: 10px;
                    color: #475569;
                }

                /* Loading */
                .create-task-loading {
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

                /* Responsive */
                @media (max-width: 1024px) {
                    .create-task-page {
                        padding: 16px;
                    }

                    .form-grid {
                        grid-template-columns: 1fr;
                        gap: 24px;
                    }

                    .form-row {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                }

                @media (max-width: 768px) {
                    .page-header {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .header-left {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .header-right {
                        justify-content: flex-end;
                    }

                    .form-container {
                        padding: 20px;
                    }

                    .priority-options, .type-options, .status-options {
                        justify-content: center;
                    }
                }
            `}</style>
        </div>
    );
}