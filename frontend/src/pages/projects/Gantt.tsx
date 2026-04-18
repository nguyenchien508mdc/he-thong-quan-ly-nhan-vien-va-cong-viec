// frontend/src/pages/projects/Gantt.tsx
import { useState, useEffect, useCallback, useRef, type JSX } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    ZoomIn,
    ZoomOut,
    RefreshCw,
    Calendar,
    Download,
    Settings,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ChevronUp,
    Filter,
    Search,
    Eye,
    Edit2,
    Trash2,
    Plus,
    X,
    AlertCircle,
    CheckCircle,
    Clock,
    Flag,
    User,
    Link as LinkIcon,
    Maximize2,
    Minimize2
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
type ViewMode = 'day' | 'week' | 'month';
type TaskStatus = 'pending' | 'assigned' | 'in_progress' | 'reviewing' | 'completed' | 'cancelled';
type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

interface GanttTask extends Task {
    assigneeName?: string;
    children?: GanttTask[];
    expanded?: boolean;
    level?: number;
    startDateObj?: Date;
    endDateObj?: Date;
    duration?: number;
}

interface DateRange {
    start: Date;
    end: Date;
    totalDays: number;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_COLORS: Record<TaskStatus, string> = {
    pending: '#64748b',
    assigned: '#3b82f6',
    in_progress: '#f59e0b',
    reviewing: '#8b5cf6',
    completed: '#10b981',
    cancelled: '#ef4444'
};

const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string }> = {
    low: { label: 'Thấp', color: '#10b981' },
    medium: { label: 'Trung bình', color: '#3b82f6' },
    high: { label: 'Cao', color: '#f59e0b' },
    urgent: { label: 'Khẩn cấp', color: '#dc2626' }
};

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const MONTHS = ['Thg 1', 'Thg 2', 'Thg 3', 'Thg 4', 'Thg 5', 'Thg 6', 'Thg 7', 'Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12'];

// ============================
// HELPER FUNCTIONS
// ============================
const formatDate = (date: Date): string => {
    return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
};

const getDaysBetween = (start: Date, end: Date): number => {
    const diff = end.getTime() - start.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
};

const addDays = (date: Date, days: number): Date => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

// ============================
// GANTT CHART COMPONENT
// ============================
interface GanttChartProps {
    tasks: GanttTask[];
    dateRange: DateRange;
    viewMode: ViewMode;
    onTaskClick: (task: GanttTask) => void;
    onTaskUpdate?: (task: GanttTask, newStartDate: Date, newEndDate: Date) => void;
}

const GanttChart = ({ tasks, dateRange, viewMode, onTaskClick, onTaskUpdate }: GanttChartProps) => {
    const [hoveredTask, setHoveredTask] = useState<number | null>(null);
    const [resizingTask, setResizingTask] = useState<{ id: number; edge: 'left' | 'right' } | null>(null);
    const chartRef = useRef<HTMLDivElement>(null);

    const totalDays = dateRange.totalDays;
    const cellWidth = viewMode === 'day' ? 40 : viewMode === 'week' ? 80 : 120;
    const totalWidth = totalDays * cellWidth;

    const getTaskPosition = (task: GanttTask) => {
        if (!task.startDateObj || !task.endDateObj) return { left: 0, width: 0 };
        const startOffset = Math.max(0, (task.startDateObj.getTime() - dateRange.start.getTime()) / (1000 * 60 * 60 * 24));
        const duration = getDaysBetween(task.startDateObj, task.endDateObj);
        return {
            left: startOffset * cellWidth,
            width: duration * cellWidth
        };
    };

    const renderTimelineHeader = () => {
        const headers = [];
        let currentDate = new Date(dateRange.start);

        if (viewMode === 'day') {
            for (let i = 0; i < totalDays; i++) {
                const date = addDays(currentDate, i);
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                headers.push(
                    <div
                        key={i}
                        className={`timeline-day ${isWeekend ? 'weekend' : ''}`}
                        style={{ width: cellWidth }}
                    >
                        <div className="day-number">{date.getDate()}</div>
                        <div className="day-name">{WEEKDAYS[date.getDay() === 0 ? 6 : date.getDay() - 1]}</div>
                    </div>
                );
            }
        } else if (viewMode === 'week') {
            let weekStart = new Date(dateRange.start);
            weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
            let weekIndex = 0;
            while (weekStart <= dateRange.end) {
                const weekEnd = addDays(weekStart, 6);
                const weekNumber = getWeekNumber(weekStart);
                headers.push(
                    <div key={weekIndex} className="timeline-week" style={{ width: cellWidth }}>
                        <div className="week-range">Tuần {weekNumber}</div>
                        <div className="week-dates">
                            {weekStart.getDate()}/{weekStart.getMonth() + 1} - {weekEnd.getDate()}/{weekEnd.getMonth() + 1}
                        </div>
                    </div>
                );
                weekStart = addDays(weekStart, 7);
                weekIndex++;
            }
        } else {
            let currentMonth = new Date(dateRange.start);
            currentMonth.setDate(1);
            while (currentMonth <= dateRange.end) {
                const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
                headers.push(
                    <div key={currentMonth.getMonth()} className="timeline-month" style={{ width: cellWidth }}>
                        <div className="month-name">{MONTHS[currentMonth.getMonth()]}</div>
                        <div className="month-year">{currentMonth.getFullYear()}</div>
                    </div>
                );
                currentMonth.setMonth(currentMonth.getMonth() + 1);
            }
        }
        return headers;
    };

    const getWeekNumber = (date: Date): number => {
        const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
        const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
        return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
    };

    const renderTaskRow = (task: GanttTask, level: number = 0) => {
        const position = getTaskPosition(task);
        const hasChildren = task.children && task.children.length > 0;
        const statusColor = STATUS_COLORS[task.status as TaskStatus] || '#64748b';
        const isOverdue = task.endDateObj && task.endDateObj < new Date() && task.status !== 'completed';
        const isHovered = hoveredTask === task.id;

        return (
            <div key={task.id} className="gantt-row">
                <div className="task-info-cell" style={{ paddingLeft: `${level * 24 + 16}px` }}>
                    <div className="task-info-content">
                        {hasChildren && (
                            <button className="expand-btn" onClick={() => toggleExpand(task.id)}>
                                {task.expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                        )}
                        <div className="task-title" onClick={() => onTaskClick(task)}>
                            {task.title}
                        </div>
                        <div className="task-badges">
                            <span className="priority-badge" style={{ backgroundColor: PRIORITY_CONFIG[task.priority as TaskPriority]?.color + '15', color: PRIORITY_CONFIG[task.priority as TaskPriority]?.color }}>
                                {PRIORITY_CONFIG[task.priority as TaskPriority]?.label}
                            </span>
                            {task.assigneeName && (
                                <span className="assignee-badge">
                                    <User size={10} />
                                    {task.assigneeName}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <div className="task-timeline-cell" ref={chartRef}>
                    <div className="timeline-bars">
                        <div
                            className={`gantt-bar ${isOverdue ? 'overdue' : ''}`}
                            style={{
                                left: position.left,
                                width: position.width,
                                backgroundColor: statusColor,
                                opacity: task.status === 'completed' ? 0.6 : 1
                            }}
                            onMouseEnter={() => setHoveredTask(task.id)}
                            onMouseLeave={() => setHoveredTask(null)}
                            onClick={() => onTaskClick(task)}
                        >
                            <div className="bar-label">
                                {task.title}
                                {task.completion_percent ? ` (${task.completion_percent}%)` : ''}
                            </div>
                            {isHovered && (
                                <div className="bar-tooltip">
                                    <div className="tooltip-title">{task.title}</div>
                                    <div className="tooltip-date">
                                        {formatDate(task.startDateObj!)} → {formatDate(task.endDateObj!)}
                                    </div>
                                    <div className="tooltip-progress">Tiến độ: {task.completion_percent || 0}%</div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const toggleExpand = (taskId: number) => {
        const updateNode = (nodes: GanttTask[]): boolean => {
            for (const node of nodes) {
                if (node.id === taskId) {
                    node.expanded = !node.expanded;
                    return true;
                }
                if (node.children && updateNode(node.children)) {
                    return true;
                }
            }
            return false;
        };
        // This will be handled by parent state
    };

    const renderTaskRows = (taskList: GanttTask[], level: number = 0): JSX.Element[] => {
        const rows: JSX.Element[] = [];
        for (const task of taskList) {
            rows.push(renderTaskRow(task, level));
            if (task.expanded && task.children && task.children.length > 0) {
                rows.push(...renderTaskRows(task.children, level + 1));
            }
        }
        return rows;
    };

    return (
        <div className="gantt-container">
            <div className="gantt-header">
                <div className="task-header">Công việc</div>
                <div className="timeline-header">{renderTimelineHeader()}</div>
            </div>
            <div className="gantt-body">
                {renderTaskRows(tasks)}
                {tasks.length === 0 && (
                    <div className="empty-gantt">
                        <div className="empty-icon">📊</div>
                        <p>Chưa có công việc nào có ngày bắt đầu/kết thúc</p>
                        <p className="empty-hint">Hãy thêm công việc và thiết lập thời gian để xem biểu đồ Gantt</p>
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
    task: GanttTask | null;
    onClose: () => void;
    onUpdate: () => void;
}

const TaskDetailModal = ({ isOpen, task, onClose, onUpdate }: TaskDetailModalProps) => {
    const [formData, setFormData] = useState({
        startDate: '',
        endDate: '',
        progress: 0
    });
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        if (task) {
            setFormData({
                startDate: task.start_date ? task.start_date.split('T')[0] : '',
                endDate: task.due_date ? task.due_date.split('T')[0] : '',
                progress: task.completion_percent || 0
            });
        }
    }, [task]);

    if (!isOpen || !task) return null;

    const handleUpdate = async () => {
        setUpdating(true);
        try {
            await TaskAPI.updateTask(String(task.id), {
                startDate: formData.startDate || undefined,
                dueDate: formData.endDate || undefined,
                completionPercent: formData.progress
            });
            onUpdate();
            onClose();
        } catch (error) {
            console.error('Failed to update task:', error);
            alert('Cập nhật thất bại');
        } finally {
            setUpdating(false);
        }
    };

    const priorityConfig = PRIORITY_CONFIG[task.priority as TaskPriority] || PRIORITY_CONFIG.medium;
    const isOverdue = task.endDateObj && task.endDateObj < new Date() && task.status !== 'completed';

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
                    <div className="task-info-section">
                        <div className="info-row">
                            <span className="info-label">Độ ưu tiên:</span>
                            <span className="priority-badge" style={{ backgroundColor: priorityConfig.color + '15', color: priorityConfig.color }}>
                                {priorityConfig.label}
                            </span>
                        </div>
                        <div className="info-row">
                            <span className="info-label">Trạng thái:</span>
                            <span className="status-badge" style={{ backgroundColor: STATUS_COLORS[task.status as TaskStatus] + '15', color: STATUS_COLORS[task.status as TaskStatus] }}>
                                {task.status}
                            </span>
                        </div>
                        {isOverdue && (
                            <div className="info-row warning">
                                <AlertCircle size={14} />
                                <span>Công việc đã quá hạn!</span>
                            </div>
                        )}
                    </div>

                    <div className="form-group">
                        <label>Ngày bắt đầu</label>
                        <input
                            type="date"
                            value={formData.startDate}
                            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label>Ngày kết thúc</label>
                        <input
                            type="date"
                            value={formData.endDate}
                            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                            className="form-input"
                        />
                    </div>

                    <div className="form-group">
                        <label>Tiến độ: {formData.progress}%</label>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                            value={formData.progress}
                            onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) })}
                            className="progress-slider"
                        />
                    </div>

                    {task.description && (
                        <div className="task-description">
                            <h4>Mô tả</h4>
                            <p>{task.description}</p>
                        </div>
                    )}
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn submit" onClick={handleUpdate} disabled={updating}>
                        {updating ? 'Đang lưu...' : 'Cập nhật'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function ProjectGantt() {
    // const { id } = useParams<{ id: string }>();
    const id = "1";
    const navigate = useNavigate();

    const [project, setProject] = useState<Project | null>(null);
    const [tasks, setTasks] = useState<GanttTask[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<ViewMode>('week');
    const [dateRange, setDateRange] = useState<DateRange>({ start: new Date(), end: new Date(), totalDays: 30 });
    const [searchTerm, setSearchTerm] = useState('');
    const [showOnlyTasksWithDates, setShowOnlyTasksWithDates] = useState(false);
    const [showTaskDetail, setShowTaskDetail] = useState(false);
    const [selectedTask, setSelectedTask] = useState<GanttTask | null>(null);

    // Build task tree
    const buildTaskTree = useCallback((flatTasks: Task[]): GanttTask[] => {
        const taskMap = new Map<number, GanttTask>();
        const roots: GanttTask[] = [];

        flatTasks.forEach(task => {
            taskMap.set(task.id, {
                ...task,
                children: [],
                expanded: true,
                level: 0,
                startDateObj: task.start_date ? new Date(task.start_date) : undefined,
                endDateObj: task.due_date ? new Date(task.due_date) : undefined,
                duration: task.start_date && task.due_date ? getDaysBetween(new Date(task.start_date), new Date(task.due_date)) : 0
            });
        });

        flatTasks.forEach(task => {
            const node = taskMap.get(task.id)!;
            if (task.parent_task_id && taskMap.has(task.parent_task_id)) {
                const parent = taskMap.get(task.parent_task_id)!;
                parent.children = parent.children || [];
                parent.children.push(node);
                node.level = (parent.level || 0) + 1;
            } else {
                roots.push(node);
            }
        });

        const sortChildren = (nodes: GanttTask[]) => {
            nodes.sort((a, b) => (a.actual_hours || 0) - (b.actual_hours || 0));
            nodes.forEach(node => {
                if (node.children && node.children.length > 0) {
                    sortChildren(node.children);
                }
            });
        };
        sortChildren(roots);

        return roots;
    }, []);

    // Calculate date range from tasks
    const calculateDateRange = useCallback((taskList: Task[]): DateRange => {
        let minDate = new Date();
        let maxDate = new Date();
        let hasDates = false;

        taskList.forEach(task => {
            if (task.start_date) {
                const start = new Date(task.start_date);
                if (!hasDates || start < minDate) {
                    minDate = start;
                    hasDates = true;
                }
            }
            if (task.due_date) {
                const end = new Date(task.due_date);
                if (!hasDates || end > maxDate) {
                    maxDate = end;
                    hasDates = true;
                }
            }
        });

        if (!hasDates) {
            minDate = new Date();
            maxDate = addDays(minDate, 30);
        }

        // Add padding
        minDate = addDays(minDate, -7);
        maxDate = addDays(maxDate, 7);

        const totalDays = getDaysBetween(minDate, maxDate);
        return { start: minDate, end: maxDate, totalDays };
    }, []);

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

            // Add assignee names
            const employeeNameMap = new Map<number, string>();
            employeesData.data.forEach((emp: any) => {
                employeeNameMap.set(emp.id, emp.fullName);
            });

            const tasksWithNames = tasksData.data.map((task: Task) => ({
                ...task,
                assigneeName: task.assignee_id ? employeeNameMap.get(task.assignee_id) : undefined
            }));

            const tree = buildTaskTree(tasksWithNames);
            setTasks(tree);

            // Calculate date range from tasks
            const range = calculateDateRange(tasksWithNames);
            setDateRange(range);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    }, [id, buildTaskTree, calculateDateRange]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter tasks
    const filterTasks = (taskList: GanttTask[]): GanttTask[] => {
        return taskList
            .map(task => {
                const filteredChildren = task.children ? filterTasks(task.children) : [];
                const matchesSearch = !searchTerm ||
                    task.title.toLowerCase().includes(searchTerm.toLowerCase());
                const hasDates = task.start_date && task.due_date;
                const matchesDateFilter = !showOnlyTasksWithDates || hasDates;

                if (matchesSearch && matchesDateFilter) {
                    return { ...task, children: filteredChildren };
                }
                if (filteredChildren.length > 0) {
                    return { ...task, children: filteredChildren, expanded: true };
                }
                return null;
            })
            .filter(Boolean) as GanttTask[];
    };

    const filteredTasks = filterTasks(tasks);

    const handleZoomIn = () => {
        const newStart = addDays(dateRange.start, 7);
        const newEnd = addDays(dateRange.end, -7);
        if (getDaysBetween(newStart, newEnd) >= 14) {
            setDateRange({ start: newStart, end: newEnd, totalDays: getDaysBetween(newStart, newEnd) });
        }
    };

    const handleZoomOut = () => {
        const newStart = addDays(dateRange.start, -7);
        const newEnd = addDays(dateRange.end, 7);
        setDateRange({ start: newStart, end: newEnd, totalDays: getDaysBetween(newStart, newEnd) });
    };

    const handlePanLeft = () => {
        const newStart = addDays(dateRange.start, -14);
        const newEnd = addDays(dateRange.end, -14);
        setDateRange({ start: newStart, end: newEnd, totalDays: getDaysBetween(newStart, newEnd) });
    };

    const handlePanRight = () => {
        const newStart = addDays(dateRange.start, 14);
        const newEnd = addDays(dateRange.end, 14);
        setDateRange({ start: newStart, end: newEnd, totalDays: getDaysBetween(newStart, newEnd) });
    };

    const handleResetView = () => {
        if (tasks.length > 0) {
            const flatTasks: Task[] = [];
            const flatten = (taskList: GanttTask[]) => {
                taskList.forEach(task => {
                    flatTasks.push(task);
                    if (task.children) flatten(task.children);
                });
            };
            flatten(tasks);
            const range = calculateDateRange(flatTasks);
            setDateRange(range);
        }
    };

    const handleExportImage = () => {
        // Export as PNG functionality
        alert('Tính năng đang phát triển');
    };

    if (loading) {
        return (
            <div className="gantt-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải biểu đồ Gantt...</p>
            </div>
        );
    }

    return (
        <div className="gantt-page">
            {/* Header */}
            <div className="gantt-header-bar">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate(`/projects/${id}`)}>
                        <ArrowLeft size={18} />
                        Quay lại dự án
                    </button>
                    <div>
                        <h1>Biểu đồ Gantt</h1>
                        <p>{project?.name} - Theo dõi tiến độ công việc theo thời gian</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    <button className="export-btn" onClick={handleExportImage}>
                        <Download size={16} />
                        Xuất ảnh
                    </button>
                </div>
            </div>

            {/* Toolbar */}
            <div className="gantt-toolbar">
                <div className="toolbar-left">
                    <div className="view-mode-toggle">
                        <button
                            className={`mode-btn ${viewMode === 'day' ? 'active' : ''}`}
                            onClick={() => setViewMode('day')}
                        >
                            Ngày
                        </button>
                        <button
                            className={`mode-btn ${viewMode === 'week' ? 'active' : ''}`}
                            onClick={() => setViewMode('week')}
                        >
                            Tuần
                        </button>
                        <button
                            className={`mode-btn ${viewMode === 'month' ? 'active' : ''}`}
                            onClick={() => setViewMode('month')}
                        >
                            Tháng
                        </button>
                    </div>

                    <div className="zoom-controls">
                        <button className="zoom-btn" onClick={handleZoomOut}>
                            <ZoomOut size={16} />
                        </button>
                        <button className="zoom-btn" onClick={handleZoomIn}>
                            <ZoomIn size={16} />
                        </button>
                    </div>

                    <div className="pan-controls">
                        <button className="pan-btn" onClick={handlePanLeft}>
                            <ChevronLeft size={16} />
                        </button>
                        <button className="pan-btn" onClick={handlePanRight}>
                            <ChevronRight size={16} />
                        </button>
                        <button className="reset-btn" onClick={handleResetView}>
                            Reset
                        </button>
                    </div>
                </div>

                <div className="toolbar-right">
                    <div className="search-wrapper">
                        <Search size={14} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Tìm kiếm công việc..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                    <label className="filter-checkbox">
                        <input
                            type="checkbox"
                            checked={showOnlyTasksWithDates}
                            onChange={(e) => setShowOnlyTasksWithDates(e.target.checked)}
                        />
                        Chỉ hiển thị công việc có thời gian
                    </label>
                </div>
            </div>

            {/* Date Range Info */}
            <div className="date-range-info">
                <Calendar size={14} />
                <span>
                    Hiển thị từ {formatDate(dateRange.start)} đến {formatDate(dateRange.end)}
                </span>
                <span className="total-days">({dateRange.totalDays} ngày)</span>
            </div>

            {/* Gantt Chart */}
            <div className="gantt-wrapper">
                <GanttChart
                    tasks={filteredTasks}
                    dateRange={dateRange}
                    viewMode={viewMode}
                    onTaskClick={(task) => {
                        setSelectedTask(task);
                        setShowTaskDetail(true);
                    }}
                />
            </div>

            {/* Task Detail Modal */}
            <TaskDetailModal
                isOpen={showTaskDetail}
                task={selectedTask}
                onClose={() => {
                    setShowTaskDetail(false);
                    setSelectedTask(null);
                }}
                onUpdate={fetchData}
            />

            {/* Legend */}
            <div className="gantt-legend">
                <div className="legend-title">Chú thích:</div>
                <div className="legend-items">
                    {Object.entries(STATUS_COLORS).map(([status, color]) => (
                        <div key={status} className="legend-item">
                            <div className="legend-color" style={{ backgroundColor: color }} />
                            <span>{status === 'pending' ? 'Chờ xử lý' :
                                status === 'assigned' ? 'Đã giao' :
                                    status === 'in_progress' ? 'Đang làm' :
                                        status === 'reviewing' ? 'Đang review' :
                                            status === 'completed' ? 'Hoàn thành' : 'Đã hủy'}</span>
                        </div>
                    ))}
                    <div className="legend-item">
                        <div className="legend-color overdue-legend" />
                        <span>Quá hạn</span>
                    </div>
                </div>
            </div>

            <style>{`
                .gantt-page {
                    padding: 24px 32px;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .gantt-header-bar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 24px;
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

                .refresh-btn, .export-btn {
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

                /* Toolbar */
                .gantt-toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 16px;
                    flex-wrap: wrap;
                    gap: 12px;
                    padding: 12px 16px;
                    background: white;
                    border-radius: 12px;
                }

                .toolbar-left {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    flex-wrap: wrap;
                }

                .view-mode-toggle {
                    display: flex;
                    gap: 4px;
                    background: #f1f5f9;
                    padding: 4px;
                    border-radius: 10px;
                }

                .mode-btn {
                    padding: 6px 16px;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                    color: #64748b;
                }

                .mode-btn.active {
                    background: white;
                    color: #3b82f6;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                }

                .zoom-controls, .pan-controls {
                    display: flex;
                    gap: 4px;
                }

                .zoom-btn, .pan-btn, .reset-btn {
                    padding: 6px 12px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                    color: #475569;
                }

                .toolbar-right {
                    display: flex;
                    align-items: center;
                    gap: 16px;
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
                    padding: 6px 12px 6px 32px;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    width: 200px;
                    font-size: 12px;
                }

                .filter-checkbox {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 12px;
                    color: #475569;
                    cursor: pointer;
                }

                /* Date Range Info */
                .date-range-info {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 16px;
                    padding: 8px 16px;
                    background: #f1f5f9;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #475569;
                }

                .total-days {
                    color: #94a3b8;
                }

                /* Gantt Wrapper */
                .gantt-wrapper {
                    background: white;
                    border-radius: 12px;
                    overflow: hidden;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                /* Gantt Container */
                .gantt-container {
                    width: 100%;
                    overflow-x: auto;
                }

                .gantt-header {
                    display: flex;
                    border-bottom: 1px solid #e2e8f0;
                    background: #f8fafc;
                    position: sticky;
                    top: 0;
                    z-index: 10;
                }

                .task-header {
                    width: 350px;
                    flex-shrink: 0;
                    padding: 12px 16px;
                    font-weight: 600;
                    font-size: 13px;
                    color: #1e293b;
                    border-right: 1px solid #e2e8f0;
                }

                .timeline-header {
                    display: flex;
                    flex: 1;
                }

                .timeline-day, .timeline-week, .timeline-month {
                    text-align: center;
                    padding: 8px 0;
                    border-right: 1px solid #e2e8f0;
                    font-size: 12px;
                }

                .timeline-day.weekend {
                    background: #fef2f2;
                }

                .day-number {
                    font-weight: 600;
                    font-size: 14px;
                }

                .day-name {
                    font-size: 10px;
                    color: #94a3b8;
                }

                .week-range, .month-name {
                    font-weight: 500;
                }

                .week-dates, .month-year {
                    font-size: 10px;
                    color: #94a3b8;
                }

                .gantt-body {
                    position: relative;
                }

                .gantt-row {
                    display: flex;
                    border-bottom: 1px solid #f1f5f9;
                }

                .gantt-row:hover {
                    background: #f8fafc;
                }

                .task-info-cell {
                    width: 350px;
                    flex-shrink: 0;
                    padding: 12px 16px;
                    border-right: 1px solid #e2e8f0;
                }

                .task-info-content {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .expand-btn {
                    width: 20px;
                    height: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 4px;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .task-title {
                    flex: 1;
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                    cursor: pointer;
                }

                .task-badges {
                    display: flex;
                    gap: 6px;
                }

                .priority-badge, .assignee-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    padding: 2px 8px;
                    border-radius: 12px;
                    font-size: 10px;
                    font-weight: 500;
                }

                .assignee-badge {
                    background: #f1f5f9;
                    color: #64748b;
                }

                .task-timeline-cell {
                    flex: 1;
                    position: relative;
                    min-height: 48px;
                }

                .timeline-bars {
                    position: relative;
                    height: 100%;
                    min-height: 48px;
                }

                .gantt-bar {
                    position: absolute;
                    top: 8px;
                    height: 32px;
                    border-radius: 6px;
                    cursor: pointer;
                    transition: all 0.2s;
                    display: flex;
                    align-items: center;
                    padding: 0 8px;
                    overflow: hidden;
                }

                .gantt-bar:hover {
                    transform: scaleY(1.05);
                    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
                }

                .gantt-bar.overdue {
                    opacity: 0.8;
                    border: 1px solid #dc2626;
                }

                .bar-label {
                    font-size: 11px;
                    color: white;
                    font-weight: 500;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .bar-tooltip {
                    position: absolute;
                    bottom: 100%;
                    left: 0;
                    background: #1e293b;
                    color: white;
                    padding: 8px 12px;
                    border-radius: 8px;
                    font-size: 11px;
                    white-space: nowrap;
                    z-index: 100;
                    margin-bottom: 8px;
                }

                .tooltip-title {
                    font-weight: 600;
                    margin-bottom: 4px;
                }

                .tooltip-date, .tooltip-progress {
                    font-size: 10px;
                    opacity: 0.8;
                }

                /* Empty State */
                .empty-gantt {
                    text-align: center;
                    padding: 80px 20px;
                }

                .empty-icon {
                    font-size: 48px;
                    margin-bottom: 16px;
                }

                .empty-gantt p {
                    color: #94a3b8;
                    margin-bottom: 8px;
                }

                .empty-hint {
                    font-size: 12px;
                }

                /* Legend */
                .gantt-legend {
                    display: flex;
                    align-items: center;
                    gap: 24px;
                    margin-top: 20px;
                    padding: 12px 16px;
                    background: white;
                    border-radius: 12px;
                }

                .legend-title {
                    font-size: 12px;
                    font-weight: 500;
                    color: #64748b;
                }

                .legend-items {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .legend-item {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    color: #475569;
                }

                .legend-color {
                    width: 16px;
                    height: 16px;
                    border-radius: 4px;
                }

                .legend-color.overdue-legend {
                    background: #dc2626;
                    opacity: 0.8;
                }

                /* Loading */
                .gantt-loading {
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
                    max-height: 90vh;
                    overflow-y: auto;
                    animation: modalSlideIn 0.3s ease;
                }

                .task-modal {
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

                .task-info-section {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 12px;
                    margin-bottom: 20px;
                }

                .info-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 6px 0;
                    font-size: 13px;
                }

                .info-label {
                    width: 80px;
                    color: #64748b;
                }

                .info-row.warning {
                    color: #dc2626;
                }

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

                .form-input {
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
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

                .task-description {
                    margin-top: 16px;
                    padding-top: 16px;
                    border-top: 1px solid #f1f5f9;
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

                /* Responsive */
                @media (max-width: 768px) {
                    .gantt-page {
                        padding: 16px;
                    }

                    .header-left {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .gantt-toolbar {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .toolbar-left {
                        justify-content: space-between;
                    }

                    .toolbar-right {
                        justify-content: space-between;
                    }

                    .task-header, .task-info-cell {
                        width: 250px;
                    }

                    .gantt-legend {
                        flex-direction: column;
                        align-items: flex-start;
                    }
                }
            `}</style>
        </div>
    );
}