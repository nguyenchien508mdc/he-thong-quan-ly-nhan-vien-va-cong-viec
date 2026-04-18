// pages/AdminDashboard.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/hooks/useApp';
import { useAuth } from '@/hooks/useAuth';
import { Helmet } from 'react-helmet-async';
import {
    BuildingOfficeIcon,
    UsersIcon,
    FolderIcon,
    ClipboardDocumentListIcon,
    CalendarIcon,
    ClockIcon,
    ChartBarIcon,
    KeyIcon,
    ComputerDesktopIcon,
    BellIcon,
    DocumentTextIcon,
    TruckIcon,
    ArrowPathIcon,
    PlusIcon,
    PencilIcon,
    TrashIcon,
    EyeIcon
} from '@heroicons/react/24/outline';

interface TableConfig {
    name: string;
    label: string;
    icon: any;
    description: string;
    color: string;
}

const AdminDashboard: React.FC = () => {
    const { t, theme } = useApp();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [selectedTable, setSelectedTable] = useState<string | null>(null);

    useEffect(() => {
        // Kiểm tra quyền admin
        if (user?.role !== 'super_admin' && user?.role !== 'admin') {
            navigate('/admin/dashboard');
        }
    }, [user, navigate]);

    const tables: TableConfig[] = [
        {
            name: 'departments',
            label: 'Phòng Ban',
            icon: BuildingOfficeIcon,
            description: 'Quản lý phòng ban, bộ phận trong công ty',
            color: '#3b82f6'
        },
        {
            name: 'employees',
            label: 'Nhân Viên',
            icon: UsersIcon,
            description: 'Quản lý thông tin nhân viên, hợp đồng, lương',
            color: '#10b981'
        },
        {
            name: 'projects',
            label: 'Dự Án',
            icon: FolderIcon,
            description: 'Quản lý dự án, tiến độ, ngân sách',
            color: '#f59e0b'
        },
        {
            name: 'tasks',
            label: 'Công Việc',
            icon: ClipboardDocumentListIcon,
            description: 'Quản lý công việc, phân công, deadline',
            color: '#ef4444'
        },
        {
            name: 'task-progress',
            label: 'Tiến Độ Công Việc',
            icon: ArrowPathIcon,
            description: 'Theo dõi và cập nhật tiến độ công việc',
            color: '#0ea5e9'
        },
        {
            name: 'leaves',
            label: 'Nghỉ Phép',
            icon: CalendarIcon,
            description: 'Quản lý đơn xin nghỉ phép',
            color: '#8b5cf6'
        },
        {
            name: 'attendances',
            label: 'Chấm Công',
            icon: ClockIcon,
            description: 'Quản lý chấm công, giờ làm việc',
            color: '#06b6d4'
        },
        {
            name: 'performance-reviews',
            label: 'Đánh Giá',
            icon: ChartBarIcon,
            description: 'Đánh giá hiệu suất nhân viên',
            color: '#ec489a'
        },
        {
            name: 'users',
            label: 'Tài Khoản',
            icon: KeyIcon,
            description: 'Quản lý tài khoản người dùng',
            color: '#6b7280'
        },
        {
            name: 'assets',
            label: 'Tài Sản',
            icon: ComputerDesktopIcon,
            description: 'Quản lý tài sản công ty',
            color: '#14b8a6'
        },
        {
            name: 'notifications',
            label: 'Thông Báo',
            icon: BellIcon,
            description: 'Quản lý thông báo hệ thống',
            color: '#f97316'
        },
        {
            name: 'activity-logs',
            label: 'Nhật Ký',
            icon: DocumentTextIcon,
            description: 'Theo dõi hoạt động hệ thống',
            color: '#a855f7'
        },
        {
            name: 'assignments',
            label: 'Phân Công',
            icon: TruckIcon,
            description: 'Phân công công việc chi tiết',
            color: '#eab308'
        },
    ];

    const handleTableClick = (tableName: string) => {
        navigate(`/admin/${tableName}`);
    };

    if (user?.role !== 'super_admin' && user?.role !== 'admin') {
        return null;
    }

    return (
        <>
            <Helmet>
                <title>Admin Dashboard | Quản lý hệ thống</title>
            </Helmet>

            <div className="admin-dashboard">
                <style>{`
                    .admin-dashboard {
                        min-height: 100vh;
                        background: ${theme === 'dark' ? '#0f172a' : '#f1f5f9'};
                        padding: 2rem;
                    }

                    .dashboard-header {
                        margin-bottom: 2rem;
                    }

                    .dashboard-title {
                        font-size: 2rem;
                        font-weight: bold;
                        color: ${theme === 'dark' ? '#f1f5f9' : '#0f172a'};
                        margin-bottom: 0.5rem;
                    }

                    .dashboard-subtitle {
                        color: ${theme === 'dark' ? '#94a3b8' : '#64748b'};
                        font-size: 0.875rem;
                    }

                    .stats-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 1rem;
                        margin-bottom: 2rem;
                    }

                    .stat-card {
                        background: ${theme === 'dark' ? '#1e293b' : 'white'};
                        border-radius: 0.75rem;
                        padding: 1.25rem;
                        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                    }

                    .stat-value {
                        font-size: 1.875rem;
                        font-weight: bold;
                        color: ${theme === 'dark' ? '#60a5fa' : '#3b82f6'};
                        margin-bottom: 0.25rem;
                    }

                    .stat-label {
                        font-size: 0.75rem;
                        color: ${theme === 'dark' ? '#94a3b8' : '#64748b'};
                    }

                    .tables-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
                        gap: 1.5rem;
                    }

                    .table-card {
                        background: ${theme === 'dark' ? '#1e293b' : 'white'};
                        border-radius: 1rem;
                        padding: 1.5rem;
                        cursor: pointer;
                        transition: all 0.3s ease;
                        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                        position: relative;
                        overflow: hidden;
                    }

                    .table-card:hover {
                        transform: translateY(-4px);
                        box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1);
                    }

                    .table-card::before {
                        content: '';
                        position: absolute;
                        top: 0;
                        left: 0;
                        right: 0;
                        height: 4px;
                    }

                    .card-header {
                        display: flex;
                        align-items: center;
                        gap: 1rem;
                        margin-bottom: 1rem;
                    }

                    .card-icon {
                        width: 48px;
                        height: 48px;
                        padding: 0.75rem;
                        border-radius: 0.75rem;
                        background: ${theme === 'dark' ? '#0f172a' : '#f1f5f9'};
                    }

                    .card-icon svg {
                        width: 100%;
                        height: 100%;
                    }

                    .card-title {
                        font-size: 1.25rem;
                        font-weight: 600;
                        color: ${theme === 'dark' ? '#f1f5f9' : '#0f172a'};
                    }

                    .card-description {
                        color: ${theme === 'dark' ? '#94a3b8' : '#64748b'};
                        font-size: 0.875rem;
                        margin-bottom: 1rem;
                        line-height: 1.5;
                    }

                    .card-footer {
                        display: flex;
                        justify-content: flex-end;
                        padding-top: 1rem;
                        border-top: 1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'};
                    }

                    .manage-btn {
                        padding: 0.5rem 1rem;
                        color: white;
                        border: none;
                        border-radius: 0.5rem;
                        font-size: 0.875rem;
                        cursor: pointer;
                        transition: all 0.3s;
                        display: flex;
                        align-items: center;
                        gap: 0.5rem;
                    }

                    .manage-btn:hover {
                        transform: scale(1.05);
                    }

                    @media (max-width: 768px) {
                        .admin-dashboard {
                            padding: 1rem;
                        }
                        
                        .tables-grid {
                            grid-template-columns: 1fr;
                        }
                    }
                `}</style>

                <div className="dashboard-header">
                    <h1 className="dashboard-title">
                        {t('adminDashboard')}
                    </h1>
                    <p className="dashboard-subtitle">
                        Quản lý toàn bộ dữ liệu hệ thống - Chỉ dành cho quản trị viên
                    </p>
                </div>

                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-value">{tables.length}</div>
                        <div className="stat-label">Bảng dữ liệu</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">12</div>
                        <div className="stat-label">Module chức năng</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-value">∞</div>
                        <div className="stat-label">Tùy chỉnh linh hoạt</div>
                    </div>
                </div>

                <div className="tables-grid">
                    {tables.map((table) => (
                        <div
                            key={table.name}
                            className="table-card"
                            style={{
                                borderTop: `4px solid ${table.color}`, // thay ::before
                                background: theme === 'dark' ? '#1e293b' : 'white',
                                cursor: 'pointer',
                                borderRadius: '1rem',
                                padding: '1.5rem',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                                position: 'relative',
                                overflow: 'hidden',
                                transition: 'all 0.3s ease'
                            }}
                            onClick={() => handleTableClick(table.name)}
                        >
                            <div className="card-header">
                                <div className="card-icon" style={{ color: table.color }}>
                                    <table.icon />
                                </div>
                                <h3 className="card-title">{table.label}</h3>
                            </div>
                            <p className="card-description">{table.description}</p>
                            <div className="card-footer">
                                <button
                                    className="manage-btn"
                                    style={{ backgroundColor: table.color }}
                                >
                                    Quản lý
                                    <ArrowPathIcon style={{ width: '16px', height: '16px' }} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
};

export default AdminDashboard;