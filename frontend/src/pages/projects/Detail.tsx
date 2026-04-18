// frontend/src/pages/projects/Detail.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Edit2,
    Trash2,
    FolderKanban,
    Users,
    CheckSquare,
    TrendingUp,
    BarChart3,
    Calendar,
    User,
    Building2,
    DollarSign,
    Clock,
    AlertCircle,
    CheckCircle,
    Flag,
    Pause,
    Archive,
    XCircle,
    Eye,
    Plus,
    MoreVertical,
    RefreshCw,
    Download,
    Target,
    Award,
    Zap,
    MessageCircle,
    Paperclip,
    Link as LinkIcon,
    Send,
    X,
    ChevronRight,
    ChevronDown,
    GripVertical,
    Settings,
    Filter
} from 'lucide-react';

// APIs
import * as ProjectAPI from '@/api/project.api';
import * as TaskAPI from '@/api/task.api';
import * as EmployeeAPI from '@/api/employee.api';
import * as DepartmentAPI from '@/api/department.api';
import * as AssignmentAPI from '@/api/assignment.api';
import * as TaskProgressAPI from '@/api/taskProgress.api';
import * as ReportAPI from '@/api/report.api';

// Components
import ProgressChart from '@/components/charts/ProgressChart';
import LineChart from '@/components/charts/LineChart';
import BarChart from '@/components/charts/BarChart';
import PieChart from '@/components/charts/PieChart';

// Types
import type { Project, Task, Employee, Department, Assignment } from '@/types';

// ============================
// TYPES
// ============================
type TabType = 'overview' | 'tasks' | 'members' | 'progress' | 'report';

interface TabConfig {
    id: TabType;
    label: string;
    icon: React.ReactNode;
}

interface TaskWithChildren extends Task {
    children?: TaskWithChildren[];
    expanded?: boolean;
    sort_order?: number;
    level?: number;
}

// ============================
// STATUS & PRIORITY CONFIG
// ============================
const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    planning: { label: 'Lên kế hoạch', color: '#8b5cf6', bg: '#f5f3ff', icon: <Clock size={12} /> },
    active: { label: 'Đang triển khai', color: '#3b82f6', bg: '#eff6ff', icon: <TrendingUp size={12} /> },
    on_hold: { label: 'Tạm dừng', color: '#f59e0b', bg: '#fffbeb', icon: <Pause size={12} /> },
    completed: { label: 'Hoàn thành', color: '#10b981', bg: '#ecfdf5', icon: <CheckCircle size={12} /> },
    cancelled: { label: 'Đã hủy', color: '#ef4444', bg: '#fef2f2', icon: <XCircle size={12} /> },
    archived: { label: 'Lưu trữ', color: '#64748b', bg: '#f1f5f9', icon: <Archive size={12} /> }
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    low: { label: 'Thấp', color: '#10b981', bg: '#ecfdf5' },
    medium: { label: 'Trung bình', color: '#3b82f6', bg: '#eff6ff' },
    high: { label: 'Cao', color: '#f59e0b', bg: '#fffbeb' },
    urgent: { label: 'Khẩn cấp', color: '#dc2626', bg: '#fef2f2' }
};

const TASK_STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: 'Chờ xử lý', color: '#64748b', bg: '#f1f5f9' },
    assigned: { label: 'Đã giao', color: '#3b82f6', bg: '#eff6ff' },
    in_progress: { label: 'Đang làm', color: '#f59e0b', bg: '#fffbeb' },
    reviewing: { label: 'Đang review', color: '#8b5cf6', bg: '#f5f3ff' },
    completed: { label: 'Hoàn thành', color: '#10b981', bg: '#ecfdf5' },
    cancelled: { label: 'Đã hủy', color: '#ef4444', bg: '#fef2f2' }
};

// ============================
// TASK TREE NODE COMPONENT
// ============================
interface TaskTreeNodeProps {
    task: TaskWithChildren;
    level: number;
    onToggleExpand: (id: number) => void;
    onViewTask: (id: number) => void;
}

const TaskTreeNode = ({ task, level, onToggleExpand, onViewTask }: TaskTreeNodeProps) => {
    const hasChildren = task.children && task.children.length > 0;
    const statusConfig = TASK_STATUS_CONFIG[task.status || 'pending'];
    const priorityConfig = PRIORITY_CONFIG[task.priority || 'medium'];
    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

    return (
        <div className="task-tree-node">
            <div
                className="task-tree-row"
                style={{ paddingLeft: `${level * 24 + 16}px` }}
            >
                <div className="task-tree-expand">
                    {hasChildren ? (
                        <button className="expand-btn" onClick={() => onToggleExpand(task.id)}>
                            {task.expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                    ) : (
                        <span className="expand-placeholder" />
                    )}
                </div>
                <div className="task-tree-info" onClick={() => onViewTask(task.id)}>
                    <span className="task-title">{task.title}</span>
                </div>
                <div className="task-tree-badges">
                    <span className="priority-badge" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                        {priorityConfig.label}
                    </span>
                    <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                        {statusConfig.label}
                    </span>
                    {isOverdue && <span className="overdue-badge">Quá hạn</span>}
                </div>
                <div className="task-tree-progress">
                    <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                    </div>
                    <span>{task.completion_percent || 0}%</span>
                </div>
                <div className="task-tree-assignee">
                    {task.assignee_id && (
                        <>
                            <User size={12} />
                            {task.assignee_id}
                        </>
                    )}
                </div>
                <div className="task-tree-due">
                    {task.due_date && (
                        <span className={isOverdue ? 'overdue' : ''}>
                            {new Date(task.due_date).toLocaleDateString('vi-VN')}
                        </span>
                    )}
                </div>
            </div>
            {hasChildren && task.expanded && (
                <div className="task-tree-children">
                    {task.children!.map(child => (
                        <TaskTreeNode
                            key={child.id}
                            task={child}
                            level={level + 1}
                            onToggleExpand={onToggleExpand}
                            onViewTask={onViewTask}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

// ============================
// KANBAN COLUMN COMPONENT
// ============================
interface KanbanColumnProps {
    title: string;
    status: string;
    tasks: Task[];
    color: string;
    onTaskClick: (taskId: number) => void;
}

const KanbanColumn = ({ title, status, tasks, color, onTaskClick }: KanbanColumnProps) => {
    const [isDragOver, setIsDragOver] = useState(false);

    return (
        <div
            className={`kanban-column ${isDragOver ? 'drag-over' : ''}`}
            onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
            }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                // Handle drop logic here
            }}
        >
            <div className="kanban-column-header" style={{ borderColor: color }}>
                <span className="kanban-title">{title}</span>
                <span className="kanban-count">{tasks.length}</span>
            </div>
            <div className="kanban-tasks">
                {tasks.map(task => {
                    const priorityConfig = PRIORITY_CONFIG[task.priority || 'medium'];
                    return (
                        <div key={task.id} className="kanban-task" onClick={() => onTaskClick(task.id)}>
                            <div className="kanban-task-title">{task.title}</div>
                            <div className="kanban-task-meta">
                                <span className="priority-tag" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                                    {priorityConfig.label}
                                </span>
                                {task.due_date && (
                                    <span className="due-date">
                                        <Clock size={10} />
                                        {new Date(task.due_date).toLocaleDateString('vi-VN')}
                                    </span>
                                )}
                            </div>
                            <div className="kanban-task-progress">
                                <div className="progress-bar">
                                    <div className="progress-fill" style={{ width: `${task.completion_percent || 0}%` }} />
                                </div>
                            </div>
                            {task.assignee_id && (
                                <div className="kanban-task-assignee">
                                    <User size={10} />
                                    {task.assignee_id}
                                </div>
                            )}
                        </div>
                    );
                })}
                {tasks.length === 0 && (
                    <div className="kanban-empty">Không có công việc</div>
                )}
            </div>
        </div>
    );
};

// ============================
// OVERVIEW TAB
// ============================
interface OverviewTabProps {
    project: Project;
    departmentName: string;
    managerName: string;
    onUpdate: () => void;
}

const OverviewTab = ({ project, departmentName, managerName, onUpdate }: OverviewTabProps) => {
    const statusConfig = STATUS_CONFIG[project.status || 'planning'];
    const priorityConfig = PRIORITY_CONFIG[project.priority || 'medium'];
    const isOverdue = project.end_date && new Date(project.end_date) < new Date() && project.status !== 'completed';

    const budgetUsage = project.budget && project.actual_cost
        ? (project.actual_cost / project.budget) * 100
        : 0;

    return (
        <div className="overview-tab">
            {/* Header Info */}
            <div className="project-header-info">
                <div className="project-title-section">
                    <h2>{project.name}</h2>
                    <div className="project-badges">
                        <span className="status-badge" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                            {statusConfig.icon}
                            {statusConfig.label}
                        </span>
                        <span className="priority-badge" style={{ background: priorityConfig.bg, color: priorityConfig.color }}>
                            <Flag size={12} />
                            {priorityConfig.label}
                        </span>
                        {isOverdue && (
                            <span className="overdue-badge-large">
                                <AlertCircle size={14} />
                                Quá hạn
                            </span>
                        )}
                    </div>
                </div>
                <p className="project-description">{project.description || 'Chưa có mô tả'}</p>
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <Building2 size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-label">Phòng ban</span>
                        <span className="stat-value">{departmentName}</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue">
                        <User size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-label">Quản lý dự án</span>
                        <span className="stat-value">{managerName}</span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">
                        <Calendar size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-label">Thời gian</span>
                        <span className="stat-value">
                            {project.start_date ? new Date(project.start_date).toLocaleDateString('vi-VN') : '—'}
                            {' → '}
                            {project.end_date ? new Date(project.end_date).toLocaleDateString('vi-VN') : '—'}
                        </span>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon orange">
                        <Target size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-label">Tiến độ</span>
                        <div className="progress-wrapper">
                            <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${project.progress_percent || 0}%` }} />
                            </div>
                            <span className="progress-value">{project.progress_percent || 0}%</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Budget Section */}
            <div className="budget-section">
                <h3>Ngân sách & Chi phí</h3>
                <div className="budget-cards">
                    <div className="budget-card">
                        <div className="budget-label">Ngân sách dự kiến</div>
                        <div className="budget-amount">{project.budget?.toLocaleString('vi-VN') || 0}đ</div>
                    </div>
                    <div className="budget-card">
                        <div className="budget-label">Chi phí thực tế</div>
                        <div className="budget-amount actual">{project.actual_cost?.toLocaleString('vi-VN') || 0}đ</div>
                    </div>
                    <div className="budget-card">
                        <div className="budget-label">Sử dụng ngân sách</div>
                        <div className="budget-progress">
                            <div className="progress-bar">
                                <div className="progress-fill" style={{ width: `${Math.min(budgetUsage, 100)}%`, background: budgetUsage > 100 ? '#dc2626' : '#10b981' }} />
                            </div>
                            <span className={`budget-percent ${budgetUsage > 100 ? 'over' : ''}`}>{budgetUsage.toFixed(1)}%</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tags Section */}
            {project.tags && project.tags.length > 0 && (
                <div className="tags-section">
                    <h3>Thẻ dự án</h3>
                    <div className="tags-list">
                        {/* {project.tags.map((tag, idx) => (
                            <span key={idx} className="tag">{tag}</span>
                        ))} */}
                    </div>
                </div>
            )}
        </div>
    );
};

// ============================
// TASKS TAB
// ============================
interface TasksTabProps {
    projectId: number;
    onViewTask: (taskId: number) => void;
}

const TasksTab = ({ projectId, onViewTask }: TasksTabProps) => {
    const [tasks, setTasks] = useState<TaskWithChildren[]>([]);
    const [viewMode, setViewMode] = useState<'tree' | 'kanban'>('tree');
    const [loading, setLoading] = useState(true);

    const buildTaskTree = (flatTasks: Task[]): TaskWithChildren[] => {
        const taskMap = new Map<number, TaskWithChildren>();
        const roots: TaskWithChildren[] = [];

        flatTasks.forEach(task => {
            taskMap.set(task.id, { ...task, children: [], expanded: true, level: 0 });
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

        const sortChildren = (nodes: TaskWithChildren[]) => {
            nodes.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
            nodes.forEach(node => {
                if (node.children && node.children.length > 0) {
                    sortChildren(node.children);
                }
            });
        };
        sortChildren(roots);

        return roots;
    };

    const fetchTasks = useCallback(async () => {
        setLoading(true);
        try {
            const data: any = await TaskAPI.getTasksByProject(String(projectId));
            const tree = buildTaskTree(data.data || data);

            setTasks(tree);
        } catch (error) {
            console.error('Failed to fetch tasks:', error);
        } finally {
            setLoading(false);
        }
    }, [projectId]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const toggleExpand = (id: number) => {
        const updateNode = (nodes: TaskWithChildren[]): boolean => {
            for (const node of nodes) {
                if (node.id === id) {
                    node.expanded = !node.expanded;
                    return true;
                }
                if (node.children && updateNode(node.children)) {
                    return true;
                }
            }
            return false;
        };
        setTasks(prev => {
            const newTree = [...prev];
            updateNode(newTree);
            return newTree;
        });
    };

    // Group tasks by status for Kanban
    const tasksByStatus = {
        pending: tasks.filter(t => t.status === 'pending' || t.status === 'assigned'),
        in_progress: tasks.filter(t => t.status === 'in_progress'),
        reviewing: tasks.filter(t => t.status === 'reviewing'),
        completed: tasks.filter(t => t.status === 'completed')
    };

    if (loading) {
        return <div className="tab-loading">Đang tải công việc...</div>;
    }

    return (
        <div className="tasks-tab">
            <div className="tasks-toolbar">
                <div className="view-toggle">
                    <button
                        className={`view-btn ${viewMode === 'tree' ? 'active' : ''}`}
                        onClick={() => setViewMode('tree')}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 3v12m0 0-3-3m3 3 3-3M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
                        </svg>
                        Dạng cây
                    </button>
                    <button
                        className={`view-btn ${viewMode === 'kanban' ? 'active' : ''}`}
                        onClick={() => setViewMode('kanban')}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" />
                            <path d="M3 9h18M3 15h18M9 3v18M15 3v18" />
                        </svg>
                        Kanban
                    </button>
                </div>
                <button className="add-task-btn" onClick={() => { }}>
                    <Plus size={14} />
                    Thêm công việc
                </button>
            </div>

            {viewMode === 'tree' ? (
                <div className="task-tree-view">
                    <div className="task-tree-header">
                        <span className="col-title">Công việc</span>
                        <span className="col-title">Trạng thái</span>
                        <span className="col-title">Tiến độ</span>
                        <span className="col-title">Người thực hiện</span>
                        <span className="col-title">Hạn</span>
                    </div>
                    <div className="task-tree-body">
                        {tasks.length === 0 ? (
                            <div className="empty-state-small">
                                <CheckSquare size={32} />
                                <p>Chưa có công việc nào</p>
                            </div>
                        ) : (
                            tasks.map(task => (
                                <TaskTreeNode
                                    key={task.id}
                                    task={task}
                                    level={0}
                                    onToggleExpand={toggleExpand}
                                    onViewTask={onViewTask}
                                />
                            ))
                        )}
                    </div>
                </div>
            ) : (
                <div className="kanban-board">
                    <KanbanColumn
                        title="Chờ xử lý"
                        status="pending"
                        tasks={tasksByStatus.pending}
                        color="#64748b"
                        onTaskClick={onViewTask}
                    />
                    <KanbanColumn
                        title="Đang làm"
                        status="in_progress"
                        tasks={tasksByStatus.in_progress}
                        color="#f59e0b"
                        onTaskClick={onViewTask}
                    />
                    <KanbanColumn
                        title="Đang review"
                        status="reviewing"
                        tasks={tasksByStatus.reviewing}
                        color="#8b5cf6"
                        onTaskClick={onViewTask}
                    />
                    <KanbanColumn
                        title="Hoàn thành"
                        status="completed"
                        tasks={tasksByStatus.completed}
                        color="#10b981"
                        onTaskClick={onViewTask}
                    />
                </div>
            )}
        </div>
    );
};

// ============================
// MEMBERS TAB
// ============================
interface MembersTabProps {
    projectId: number;
}

const MembersTab = ({ projectId }: MembersTabProps) => {
    const [assignments, setAssignments] = useState<Assignment[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMembers = async () => {
            setLoading(true);
            try {
                const [assignmentsData, employeesData]: any[] = await Promise.all([
                    AssignmentAPI.getAssignmentsByTask(String(projectId)),
                    EmployeeAPI.getAllEmployees()
                ]);
                setAssignments(assignmentsData.data || assignmentsData);
                setEmployees(employeesData.data || employeesData);
            } catch (error) {
                console.error('Failed to fetch members:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchMembers();
    }, [projectId]);

    const getEmployeeName = (employeeId: number) => {
        const emp = employees.find(e => e.id === employeeId);
        return emp?.full_name || '—';
    };

    const roleConfig: Record<string, { label: string; color: string; bg: string }> = {
        leader: { label: 'Trưởng nhóm', color: '#dc2626', bg: '#fef2f2' },
        member: { label: 'Thành viên', color: '#3b82f6', bg: '#eff6ff' },
        reviewer: { label: 'Người review', color: '#8b5cf6', bg: '#f5f3ff' },
        supporter: { label: 'Hỗ trợ', color: '#10b981', bg: '#ecfdf5' },
        observer: { label: 'Quan sát', color: '#64748b', bg: '#f1f5f9' }
    };

    const leader = assignments.find(a => a.role === 'leader');
    const members = assignments.filter(a => a.role === 'member');
    const reviewers = assignments.filter(a => a.role === 'reviewer');
    const supporters = assignments.filter(a => a.role === 'supporter');
    const observers = assignments.filter(a => a.role === 'observer');

    if (loading) {
        return <div className="tab-loading">Đang tải thành viên...</div>;
    }

    return (
        <div className="members-tab">
            {/* Team Leader */}
            {leader && (
                <div className="member-section leader-section">
                    <h3>Trưởng nhóm</h3>
                    <div className="member-card leader">
                        <div className="member-avatar">
                            {getEmployeeName(leader.employee_id).charAt(0)}
                        </div>
                        <div className="member-info">
                            <div className="member-name">{getEmployeeName(leader.employee_id)}</div>
                            <div className="member-role" style={{ color: roleConfig.leader.color }}>
                                {roleConfig.leader.label}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Team Members Grid */}
            <div className="member-section">
                <h3>Thành viên ({members.length})</h3>
                <div className="members-grid">
                    {members.map(member => (
                        <div key={member.id} className="member-card">
                            <div className="member-avatar">
                                {getEmployeeName(member.employee_id).charAt(0)}
                            </div>
                            <div className="member-info">
                                <div className="member-name">{getEmployeeName(member.employee_id)}</div>
                                <div className="member-role" style={{ color: roleConfig.member.color }}>
                                    {roleConfig.member.label}
                                </div>
                            </div>
                        </div>
                    ))}
                    {members.length === 0 && (
                        <div className="empty-state-small">Chưa có thành viên</div>
                    )}
                </div>
            </div>

            {/* Reviewers */}
            {reviewers.length > 0 && (
                <div className="member-section">
                    <h3>Người review ({reviewers.length})</h3>
                    <div className="members-grid">
                        {reviewers.map(reviewer => (
                            <div key={reviewer.id} className="member-card">
                                <div className="member-avatar">
                                    {getEmployeeName(reviewer.employee_id).charAt(0)}
                                </div>
                                <div className="member-info">
                                    <div className="member-name">{getEmployeeName(reviewer.employee_id)}</div>
                                    <div className="member-role" style={{ color: roleConfig.reviewer.color }}>
                                        {roleConfig.reviewer.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Supporters */}
            {supporters.length > 0 && (
                <div className="member-section">
                    <h3>Hỗ trợ ({supporters.length})</h3>
                    <div className="members-grid">
                        {supporters.map(supporter => (
                            <div key={supporter.id} className="member-card">
                                <div className="member-avatar">
                                    {getEmployeeName(supporter.employee_id).charAt(0)}
                                </div>
                                <div className="member-info">
                                    <div className="member-name">{getEmployeeName(supporter.employee_id)}</div>
                                    <div className="member-role" style={{ color: roleConfig.supporter.color }}>
                                        {roleConfig.supporter.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

// ============================
// PROGRESS TAB
// ============================
interface ProgressTabProps {
    projectId: number;
}

const ProgressTab = ({ projectId }: ProgressTabProps) => {
    const [progressHistory, setProgressHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProgress = async () => {
            setLoading(true);
            try {
                const data: any = await ProjectAPI.getProgressHistory(String(projectId));
                setProgressHistory(data.data || data);
            } catch (error) {
                console.error('Failed to fetch progress history:', error);
                // Mock data for demo
                setProgressHistory([
                    { date: '2024-01-01', progress: 0, tasksCompleted: 0 },
                    { date: '2024-01-15', progress: 15, tasksCompleted: 3 },
                    { date: '2024-02-01', progress: 28, tasksCompleted: 7 },
                    { date: '2024-02-15', progress: 45, tasksCompleted: 12 },
                    { date: '2024-03-01', progress: 62, tasksCompleted: 18 },
                    { date: '2024-03-15', progress: 78, tasksCompleted: 24 },
                    { date: '2024-04-01', progress: 85, tasksCompleted: 28 },
                ]);
            } finally {
                setLoading(false);
            }
        };
        fetchProgress();
    }, [projectId]);

    if (loading) {
        return <div className="tab-loading">Đang tải lịch sử tiến độ...</div>;
    }

    return (
        <div className="progress-tab">
            <div className="chart-card">
                <div className="chart-header">
                    <h3>Biểu đồ tiến độ dự án</h3>
                    <TrendingUp size={18} />
                </div>
                <div className="chart-content">
                    <LineChart
                        data={progressHistory}
                        xKey="date"
                        series={[
                            { key: "progress", name: "Tiến độ (%)", color: "#3b82f6" }
                        ]}
                        title=""
                        height={400}
                    />
                </div>
            </div>

            <div className="chart-card">
                <div className="chart-header">
                    <h3>Số lượng công việc hoàn thành theo thời gian</h3>
                    <CheckSquare size={18} />
                </div>
                <div className="chart-content">
                    <BarChart
                        data={progressHistory}
                        xKey="date"
                        series={[
                            { key: "tasksCompleted", name: "Công việc hoàn thành", color: "#10b981" }
                        ]}
                        title=""
                        height={400}
                    />
                </div>
            </div>

            <div className="history-table">
                <h3>Lịch sử cập nhật chi tiết</h3>
                <div className="table-wrapper">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Ngày cập nhật</th>
                                <th>Tiến độ</th>
                                <th>Công việc hoàn thành</th>
                                <th>Thay đổi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {progressHistory.map((item, idx) => {
                                const prevProgress = idx > 0 ? progressHistory[idx - 1].progress : 0;
                                const change = item.progress - prevProgress;
                                return (
                                    <tr key={idx}>
                                        <td>{new Date(item.date).toLocaleDateString('vi-VN')}</td>
                                        <td>
                                            <div className="progress-cell">
                                                <div className="progress-bar">
                                                    <div className="progress-fill" style={{ width: `${item.progress}%` }} />
                                                </div>
                                                <span>{item.progress}%</span>
                                            </div>
                                        </td>
                                        <td>{item.tasksCompleted}</td>
                                        <td className={change >= 0 ? 'positive' : 'negative'}>
                                            {change >= 0 ? `+${change}%` : `${change}%`}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

// ============================
// REPORT TAB
// ============================
interface ProjectReportAPI {
    project_id: number;
    project_name: string;
    project_code: string;
    department: string;
    manager: string;
    status: string;
    priority: string;

    timeline: {
        start_date: string;
        end_date: string;
        actual_end_date: string;
        duration_days: number;
        is_overdue: boolean;
    };

    progress: {
        current: number;
        target: number;
        variance: number;
    };

    tasks: {
        total: number;
        completed: number;
        in_progress: number;
        pending: number;
        completion_rate: number;
    };

    budget: {
        planned: number;
        actual: number;
        variance: number;
        usage_percent: number;
    };

    team: {
        total_members: number;
        total_hours: number;
        avg_hours_per_member: number;
    };
}

interface ReportTabProps {
    projectId: number;
    projectName: string;
}

// =====================
// COMPONENT
// =====================
const ReportTab = ({ projectId, projectName }: ReportTabProps) => {
    const [report, setReport] = useState<ProjectReportAPI | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReport = async () => {
            setLoading(true);

            try {
                const res: any = await ReportAPI.getProjectReport(String(projectId));
                setReport(res.data);
            } catch (error) {
                console.error('Failed to fetch report:', error);

                // fallback safe data
                setReport({
                    project_id: projectId,
                    project_name: projectName,
                    project_code: '',
                    department: '',
                    manager: '',
                    status: '',
                    priority: '',

                    timeline: {
                        start_date: '',
                        end_date: '',
                        actual_end_date: '',
                        duration_days: 0,
                        is_overdue: false
                    },

                    progress: {
                        current: 0,
                        target: 100,
                        variance: 100
                    },

                    tasks: {
                        total: 0,
                        completed: 0,
                        in_progress: 0,
                        pending: 0,
                        completion_rate: 0
                    },

                    budget: {
                        planned: 0,
                        actual: 0,
                        variance: 0,
                        usage_percent: 0
                    },

                    team: {
                        total_members: 0,
                        total_hours: 0,
                        avg_hours_per_member: 0
                    }
                });
            } finally {
                setLoading(false);
            }
        };

        fetchReport();
    }, [projectId, projectName]);

    if (loading) {
        return <div className="tab-loading">Đang tạo báo cáo...</div>;
    }

    if (!report) return null;

    return (
        <div className="report-tab">

            {/* HEADER */}
            <div className="report-header">
                <h2>Báo cáo dự án: {report.project_name}</h2>
                <div className="report-date">
                    Ngày tạo: {new Date().toLocaleDateString('vi-VN')}
                </div>
            </div>

            {/* TASK STATS */}
            <div className="report-stats">
                <div className="report-stat-card">
                    <div className="stat-value">{report.tasks.total}</div>
                    <div className="stat-label">Tổng công việc</div>
                </div>

                <div className="report-stat-card">
                    <div className="stat-value">{report.tasks.completed}</div>
                    <div className="stat-label">Hoàn thành</div>
                </div>

                <div className="report-stat-card">
                    <div className="stat-value">{report.tasks.completion_rate}%</div>
                    <div className="stat-label">Tỷ lệ hoàn thành</div>
                </div>

                <div className="report-stat-card">
                    <div className="stat-value">{report.team.total_members}</div>
                    <div className="stat-label">Thành viên</div>
                </div>
            </div>

            {/* TIME TRACKING */}
            <div className="report-section">
                <h3>Theo dõi thời gian</h3>

                <div className="time-stats">
                    <div className="time-card">
                        <div className="time-label">Tổng giờ</div>
                        <div className="time-value">{report.team.total_hours}h</div>
                    </div>

                    <div className="time-card">
                        <div className="time-label">TB / thành viên</div>
                        <div className="time-value">{report.team.avg_hours_per_member}h</div>
                    </div>

                    <div className="time-card">
                        <div className="time-label">Thời lượng</div>
                        <div className="time-value">
                            {report.timeline.duration_days} ngày
                        </div>
                    </div>

                    <div className="time-card">
                        <div className="time-label">Trạng thái</div>
                        <div className={`time-value ${report.timeline.is_overdue ? 'negative' : 'positive'}`}>
                            {report.timeline.is_overdue ? 'Trễ hạn' : 'Đúng hạn'}
                        </div>
                    </div>
                </div>
            </div>

            {/* PROGRESS + BUDGET */}
            <div className="report-section">
                <h3>Tiến độ & Ngân sách</h3>

                <div className="time-stats">

                    <div className="time-card">
                        <div className="time-label">Tiến độ</div>
                        <div className="time-value">{report.progress.current}%</div>
                    </div>

                    <div className="time-card">
                        <div className="time-label">Ngân sách kế hoạch</div>
                        <div className="time-value">
                            {report.budget.planned.toLocaleString()} đ
                        </div>
                    </div>

                    <div className="time-card">
                        <div className="time-label">Ngân sách thực tế</div>
                        <div className="time-value">
                            {report.budget.actual.toLocaleString()} đ
                        </div>
                    </div>

                    <div className="time-card">
                        <div className="time-label">Sử dụng</div>
                        <div className="time-value">
                            {report.budget.usage_percent}%
                        </div>
                    </div>

                </div>
            </div>

            {/* ACTIONS */}
            <div className="report-actions">
                <button className="export-btn">
                    <Download size={16} />
                    Xuất PDF
                </button>

                <button className="export-btn">
                    <Download size={16} />
                    Xuất Excel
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
                        <p className="warning-text">Hành động này sẽ xóa tất cả công việc và dữ liệu liên quan!</p>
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
export default function ProjectDetail() {
    // const { id } = useParams<{ id: string }>();
    const id = "1";
    const navigate = useNavigate();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [project, setProject] = useState<Project | null>(null);
    const [departmentName, setDepartmentName] = useState('');
    const [managerName, setManagerName] = useState('');
    const [activeTab, setActiveTab] = useState<TabType>('overview');
    const [loading, setLoading] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const tabs: TabConfig[] = [
        { id: 'overview', label: 'Tổng quan', icon: <FolderKanban size={16} /> },
        { id: 'tasks', label: 'Công việc', icon: <CheckSquare size={16} /> },
        { id: 'members', label: 'Thành viên', icon: <Users size={16} /> },
        { id: 'progress', label: 'Tiến độ', icon: <TrendingUp size={16} /> },
        { id: 'report', label: 'Báo cáo', icon: <BarChart3 size={16} /> }
    ];

    const fetchProject = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        try {
            const data: any = await ProjectAPI.getProjectById(id);
            setProject(data.data || data);

            if (data.department_id) {
                const dept: any = await DepartmentAPI.getDepartmentById(String(data.department_id));
                setDepartmentName(dept.data.name || dept.name);
            }
            if (data.manager_id) {
                const manager: any = await EmployeeAPI.getEmployeeById(String(data.manager_id));
                setManagerName(manager.data.full_name || manager.full_name);
            }
        } catch (error) {
            console.error('Failed to fetch project:', error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchProject();
    }, [fetchProject]);

    const handleDelete = async () => {
        if (!project) return;
        setDeleting(true);
        try {
            await ProjectAPI.deleteProject(String(project.id));
            navigate('/projects');
        } catch (error) {
            console.error('Failed to delete project:', error);
            alert('Không thể xóa dự án này');
        } finally {
            setDeleting(false);
        }
    };

    const handleViewTask = (taskId: number) => {
        navigate(`/tasks/${taskId}`);
    };

    if (loading) {
        return (
            <div className="project-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải thông tin dự án...</p>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="project-error">
                <AlertCircle size={48} />
                <h2>Không tìm thấy dự án</h2>
                <button onClick={() => navigate('/projects')}>Quay lại danh sách</button>
            </div>
        );
    }

    return (
        <div className="project-detail">
            {/* Header */}
            <div className="detail-header">
                <button className="back-btn" onClick={() => navigate('/projects')}>
                    <ArrowLeft size={18} />
                    Quay lại
                </button>
                <div className="header-actions">
                    {(isAdmin || isHR || isManager) && (
                        <>
                            <button className="edit-btn" onClick={() => navigate(`/projects/${id}/edit`)}>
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

            {/* Tabs */}
            <div className="detail-tabs">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="tab-content">
                {activeTab === 'overview' && (
                    <OverviewTab
                        project={project}
                        departmentName={departmentName}
                        managerName={managerName}
                        onUpdate={fetchProject}
                    />
                )}
                {activeTab === 'tasks' && (
                    <TasksTab
                        projectId={project.id}
                        onViewTask={handleViewTask}
                    />
                )}
                {activeTab === 'members' && (
                    <MembersTab projectId={project.id} />
                )}
                {activeTab === 'progress' && (
                    <ProgressTab projectId={project.id} />
                )}
                {activeTab === 'report' && (
                    <ReportTab projectId={project.id} projectName={project.name} />
                )}
            </div>

            {/* Delete Modal */}
            <DeleteConfirmModal
                isOpen={showDeleteModal}
                projectName={project.name}
                onClose={() => setShowDeleteModal(false)}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <style>{`
                .project-detail {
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
                    margin-bottom: 24px;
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
                    gap: 12px;
                }

                .edit-btn, .delete-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 20px;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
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

                /* Tabs */
                .detail-tabs {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    background: white;
                    padding: 8px 16px;
                    border-radius: 16px;
                    margin-bottom: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .tab-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 20px;
                    background: transparent;
                    border: none;
                    border-radius: 12px;
                    font-size: 13px;
                    font-weight: 500;
                    color: #64748b;
                    cursor: pointer;
                }

                .tab-btn:hover {
                    background: #f1f5f9;
                    color: #1e293b;
                }

                .tab-btn.active {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    color: white;
                }

                .tab-content {
                    background: white;
                    border-radius: 20px;
                    padding: 24px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                /* Overview Tab */
                .project-header-info {
                    margin-bottom: 24px;
                    padding-bottom: 20px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .project-title-section {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    flex-wrap: wrap;
                    margin-bottom: 12px;
                }

                .project-title-section h2 {
                    font-size: 22px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0;
                }

                .project-badges {
                    display: flex;
                    gap: 8px;
                }

                .status-badge, .priority-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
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

                .project-description {
                    color: #64748b;
                    font-size: 14px;
                    line-height: 1.5;
                }

                .stats-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .stat-card {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 16px;
                }

                .stat-icon {
                    width: 44px;
                    height: 44px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }

                .stat-info {
                    flex: 1;
                }

                .stat-label {
                    font-size: 11px;
                    color: #64748b;
                    display: block;
                    margin-bottom: 4px;
                }

                .stat-value {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .progress-wrapper {
                    display: flex;
                    align-items: center;
                    gap: 10px;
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

                .budget-section {
                    margin-bottom: 24px;
                }

                .budget-section h3, .tags-section h3 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 12px;
                }

                .budget-cards {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                }

                .budget-card {
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .budget-label {
                    font-size: 11px;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                .budget-amount {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .budget-amount.actual {
                    color: #3b82f6;
                }

                .budget-progress {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .budget-percent {
                    font-size: 14px;
                    font-weight: 600;
                    min-width: 45px;
                }

                .budget-percent.over {
                    color: #dc2626;
                }

                .tags-list {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                }

                .tag {
                    padding: 4px 12px;
                    background: #f1f5f9;
                    color: #475569;
                    border-radius: 20px;
                    font-size: 12px;
                }

                /* Tasks Tab */
                .tasks-toolbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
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

                .add-task-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 14px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 8px;
                    color: white;
                    font-size: 12px;
                    cursor: pointer;
                }

                /* Task Tree View */
                .task-tree-view {
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    overflow: hidden;
                }

                .task-tree-header {
                    display: grid;
                    grid-template-columns: 1fr 100px 100px 120px 100px;
                    background: #f8fafc;
                    padding: 10px 16px;
                    border-bottom: 1px solid #e2e8f0;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                }

                .task-tree-body {
                    max-height: 500px;
                    overflow-y: auto;
                }

                .task-tree-node {
                    border-bottom: 1px solid #f1f5f9;
                }

                .task-tree-row {
                    display: grid;
                    grid-template-columns: 1fr 100px 100px 120px 100px;
                    align-items: center;
                    padding: 10px 16px;
                    cursor: pointer;
                }

                .task-tree-row:hover {
                    background: #f8fafc;
                }

                .task-tree-expand {
                    width: 20px;
                    margin-right: 8px;
                }

                .expand-btn {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .expand-placeholder {
                    width: 20px;
                    display: inline-block;
                }

                .task-tree-info {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }

                .task-title {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .task-tree-badges {
                    display: flex;
                    gap: 6px;
                }

                .overdue-badge {
                    padding: 2px 8px;
                    background: #fef2f2;
                    color: #dc2626;
                    border-radius: 12px;
                    font-size: 10px;
                }

                .task-tree-assignee, .task-tree-due {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 12px;
                    color: #64748b;
                }

                .task-tree-due .overdue {
                    color: #dc2626;
                    font-weight: 500;
                }

                /* Kanban Board */
                .kanban-board {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 16px;
                    overflow-x: auto;
                    min-width: 800px;
                }

                .kanban-column {
                    background: #f8fafc;
                    border-radius: 12px;
                    min-width: 260px;
                }

                .kanban-column-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 12px 16px;
                    border-bottom: 3px solid;
                    font-weight: 600;
                    font-size: 13px;
                }

                .kanban-count {
                    background: #e2e8f0;
                    padding: 2px 8px;
                    border-radius: 20px;
                    font-size: 11px;
                }

                .kanban-tasks {
                    padding: 12px;
                    min-height: 400px;
                }

                .kanban-task {
                    background: white;
                    border-radius: 10px;
                    padding: 12px;
                    margin-bottom: 10px;
                    cursor: pointer;
                    box-shadow: 0 1px 2px rgba(0,0,0,0.05);
                }

                .kanban-task:hover {
                    box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                }

                .kanban-task-title {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .kanban-task-meta {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 8px;
                }

                .due-date {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 10px;
                    color: #94a3b8;
                }

                .kanban-task-progress {
                    margin-bottom: 8px;
                }

                .kanban-task-assignee {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 10px;
                    color: #94a3b8;
                }

                .kanban-empty {
                    text-align: center;
                    padding: 20px;
                    color: #94a3b8;
                    font-size: 12px;
                }

                /* Members Tab */
                .member-section {
                    margin-bottom: 32px;
                }

                .member-section h3 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 16px;
                }

                .members-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
                    gap: 12px;
                }

                .member-card {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    padding: 14px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .member-card.leader {
                    background: linear-gradient(135deg, #fef2f2, #fff5f5);
                    border: 1px solid #fee2e2;
                }

                .member-avatar {
                    width: 44px;
                    height: 44px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-radius: 22px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-weight: 600;
                    font-size: 18px;
                }

                .member-info {
                    flex: 1;
                }

                .member-name {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .member-role {
                    font-size: 11px;
                    margin-top: 4px;
                }

                /* Progress Tab */
                .chart-card {
                    margin-bottom: 24px;
                }

                .chart-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 20px;
                }

                .chart-header h3 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .chart-content {
                    min-height: 350px;
                }

                .history-table h3 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 16px;
                }

                .data-table {
                    width: 100%;
                    border-collapse: collapse;
                }

                .data-table th {
                    text-align: left;
                    padding: 12px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .data-table td {
                    padding: 12px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .positive {
                    color: #10b981;
                    font-weight: 500;
                }

                .negative {
                    color: #dc2626;
                    font-weight: 500;
                }

                /* Report Tab */
                .report-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 24px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .report-header h2 {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .report-date {
                    font-size: 12px;
                    color: #94a3b8;
                }

                .report-stats {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .report-stat-card {
                    text-align: center;
                    padding: 20px;
                    background: #f8fafc;
                    border-radius: 16px;
                }

                .report-stat-card .stat-value {
                    font-size: 28px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .report-stat-card .stat-label {
                    font-size: 12px;
                    color: #64748b;
                    margin-top: 4px;
                }

                .report-section {
                    margin-bottom: 24px;
                }

                .report-section h3 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 16px;
                }

                .time-stats {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                }

                .time-card {
                    text-align: center;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                }

                .time-label {
                    font-size: 11px;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                .time-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .time-value.positive {
                    color: #10b981;
                }

                .time-value.negative {
                    color: #dc2626;
                }

                .efficiency-cell {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    min-width: 100px;
                }

                .report-actions {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    margin-top: 24px;
                    padding-top: 20px;
                    border-top: 1px solid #e2e8f0;
                }

                .export-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 20px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                }

                /* Empty States */
                .empty-state-small {
                    text-align: center;
                    padding: 40px;
                    color: #94a3b8;
                }

                .tab-loading {
                    text-align: center;
                    padding: 60px;
                    color: #94a3b8;
                }

                /* Loading & Error */
                .project-loading, .project-error {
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

                .project-error button {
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
                @media (max-width: 768px) {
                    .project-detail {
                        padding: 16px;
                    }

                    .detail-tabs {
                        overflow-x: auto;
                        flex-wrap: nowrap;
                    }

                    .stats-grid {
                        grid-template-columns: 1fr;
                    }

                    .budget-cards {
                        grid-template-columns: 1fr;
                    }

                    .report-stats {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .time-stats {
                        grid-template-columns: 1fr;
                    }

                    .task-tree-header {
                        display: none;
                    }

                    .task-tree-row {
                        grid-template-columns: 1fr;
                        gap: 8px;
                    }

                    .task-tree-badges, .task-tree-progress, .task-tree-assignee, .task-tree-due {
                        margin-left: 28px;
                    }
                }
            `}</style>
        </div>
    );
}