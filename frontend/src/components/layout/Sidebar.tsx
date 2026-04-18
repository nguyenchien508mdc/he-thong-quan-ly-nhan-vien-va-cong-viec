// frontend/src/components/layout/Sidebar.tsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '@/hooks/useApp';
import { useAuth } from '@/hooks/useAuth';
import {
    Squares2X2Icon,
    HomeIcon,
    UsersIcon,
    DocumentTextIcon,
    ChartBarIcon,
    CalendarIcon,
    FolderIcon,
    Cog6ToothIcon,
    ClipboardDocumentListIcon,
    ChatBubbleLeftRightIcon,
    UserGroupIcon
} from '@heroicons/react/24/outline';
import { usePermissions } from '@/hooks/usePermissions'

interface SidebarProps {
    isOpen: boolean;
    onOpen?: () => void;
    onClose?: () => void;
    isMobile?: boolean;
}

interface NavItem {
    name: string;
    href: string;
    icon: any;
    roles?: string[];
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onOpen, onClose, isMobile }) => {
    const { theme, t } = useApp();
    const { user, logout } = useAuth();
    const { role, isAdmin } = usePermissions();
    const navigate = useNavigate();
    const location = useLocation();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const handleLogout = async () => {
        try {
            setIsLoggingOut(true);
            await logout();
            navigate('/auth/login');
        } catch (error) {
            console.error('Logout failed', error);
        } finally {
            setIsLoggingOut(false);
            setDropdownOpen(false);
        }
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // const navigation: NavItem[] = [
    //     isAdmin && { name: t('dashboard'), href: '/admin/dashboard', icon: Squares2X2Icon },
    //     { name: t('home'), href: '/', icon: HomeIcon },
    //     { name: t('employees'), href: '/employees', icon: UsersIcon, roles: ['admin', 'manager'] },
    //     { name: t('projects'), href: '/projects', icon: FolderIcon },
    //     { name: t('tasks'), href: '/tasks', icon: ClipboardDocumentListIcon },
    //     { name: t('calendar'), href: '/calendar', icon: CalendarIcon },
    //     { name: t('reports'), href: '/reports', icon: ChartBarIcon, roles: ['admin', 'manager'] },
    //     { name: t('documents'), href: '/documents', icon: DocumentTextIcon },
    //     { name: t('chat'), href: '/chat', icon: ChatBubbleLeftRightIcon },
    //     { name: t('team'), href: '/team', icon: UserGroupIcon },
    //     { name: t('settings'), href: '/settings', icon: Cog6ToothIcon },
    // ].filter(Boolean) as NavItem[];

    const navigation: NavItem[] = [
        // ADMIN DASHBOARD
        isAdmin && {
            name: t('admin_dashboard'),
            href: '/admin/dashboard',
            icon: Squares2X2Icon,
            roles: ['admin', 'super_admin'],
        },

        // USER DASHBOARD
        {
            name: t('home'),
            href: '/dashboard',
            icon: HomeIcon,
        },

        // TASKS (user + personal)
        {
            name: t('tasks'),
            href: '/tasks',
            icon: ClipboardDocumentListIcon,
        },
        {
            name: t('my_tasks'),
            href: '/tasks/me',
            icon: ClipboardDocumentListIcon,
        },

        // EMPLOYEES
        {
            name: t('employees'),
            href: '/employees',
            icon: UsersIcon,
            roles: ['admin', 'manager', 'super_admin'],
        },

        // PROJECTS
        {
            name: t('projects'),
            href: '/projects',
            icon: FolderIcon,
        },

        // ATTENDANCE
        {
            name: t('attendance'),
            href: '/attendance',
            icon: CalendarIcon,
        },
        {
            name: t('my_attendance'),
            href: '/my-attendance',
            icon: CalendarIcon,
        },
        {
            name: t('team_attendance'),
            href: '/team-attendance',
            icon: CalendarIcon,
            roles: ['manager', 'admin', 'super_admin'],
        },

        // LEAVES
        {
            name: t('leaves'),
            href: '/leaves',
            icon: DocumentTextIcon,
        },
        {
            name: t('my_leaves'),
            href: '/my-leaves',
            icon: DocumentTextIcon,
        },
        {
            name: t('pending_leaves'),
            href: '/pending-leaves',
            icon: DocumentTextIcon,
            roles: ['manager', 'admin', 'super_admin'],
        },

        // ASSETS
        {
            name: t('assets'),
            href: '/assets',
            icon: FolderIcon,
        },
        {
            name: t('my_assets'),
            href: '/assets/me',
            icon: FolderIcon,
        },

        // PERFORMANCE
        {
            name: t('performance'),
            href: '/performance',
            icon: ChartBarIcon,
        },
        {
            name: t('my_reviews'),
            href: '/performance/me',
            icon: ChartBarIcon,
        },
        {
            name: t('pending_reviews'),
            href: '/pending-reviews',
            icon: ChartBarIcon,
            roles: ['manager', 'admin', 'super_admin'],
        },

        // REPORTS (admin/manager)
        {
            name: t('reports'),
            href: '/reports',
            icon: ChartBarIcon,
            roles: ['admin', 'manager', 'super_admin'],
        },

        // NOTIFICATIONS
        {
            name: t('notifications'),
            href: '/notifications',
            icon: ChatBubbleLeftRightIcon,
        },

        // SETTINGS
        {
            name: t('settings'),
            href: '/settings/profile',
            icon: Cog6ToothIcon,
        },
    ]
        .filter(Boolean) as NavItem[];

    const filteredNavigation = navigation.filter(item => !item.roles || item.roles.includes(user?.role || 'user'));

    const handleNavigation = (href: string) => {
        navigate(href);
        if (onClose && isMobile) onClose(); // Mobile click đóng sidebar
    };

    const sidebarStyle: React.CSSProperties = {
        position: 'fixed',
        top: 0,
        left: isOpen ? 0 : -256,
        width: 256,
        height: '100%',
        backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff',
        borderRight: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}`,
        boxShadow: '2px 0 6px rgba(0,0,0,0.1)',
        transition: 'left 0.3s',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
    };

    const navButtonStyle = (active: boolean): React.CSSProperties => ({
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        borderRadius: 6,
        cursor: 'pointer',
        backgroundColor: active
            ? theme === 'dark' ? '#374151' : '#e0f2fe'
            : 'transparent',
        color: active
            ? theme === 'dark' ? '#f3f4f6' : '#0c4a6e'
            : theme === 'dark' ? '#9ca3af' : '#374151',
        border: 'none',
        width: '100%',
        textAlign: 'left',
        fontSize: 14,
    });

    return (
        <>
            {/* Mobile backdrop */}
            {isOpen && isMobile && onClose && (
                <div
                    onClick={onClose}
                    style={{
                        position: 'fixed',
                        inset: 0,
                        backgroundColor: 'rgba(0,0,0,0.5)',
                        zIndex: 40
                    }}
                />
            )}

            {/* Hot zone desktop hover */}
            {!isOpen && !isMobile && onOpen && (
                <div
                    onMouseEnter={onOpen}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        width: 10,
                        height: '100%',
                        zIndex: 40,
                        cursor: 'pointer',
                    }}
                />
            )}

            <aside
                style={sidebarStyle}
                onMouseLeave={() => !isMobile && onClose && onClose()} // hover ra thì đóng
            >
                <div style={{ padding: '16px', borderBottom: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}` }}>
                    <div style={{ fontWeight: 'bold', fontSize: 18, color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>
                        {t('taskManager')}
                    </div>
                </div>

                <div style={{ flex: 1, overflowY: 'auto', padding: '16px 8px' }}>
                    {filteredNavigation.map(item => {
                        const isActive = location.pathname === item.href;
                        const Icon = item.icon;
                        return (
                            <button key={item.name} style={navButtonStyle(isActive)} onClick={() => handleNavigation(item.href)}>
                                <Icon style={{ width: 20, height: 20 }} />
                                {item.name}
                            </button>
                        );
                    })}
                </div>

                <div ref={dropdownRef} style={{ padding: 16, borderTop: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}` }}>
                    <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            width: '100%',
                            padding: '6px 12px',
                            borderRadius: 6,
                            backgroundColor: theme === 'dark' ? '#374151' : '#f3f4f6',
                            border: 'none',
                            cursor: 'pointer',
                        }}
                    >
                        <div
                            style={{
                                width: 32,
                                height: 32,
                                borderRadius: '50%',
                                backgroundColor: '#3b82f6',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                                fontSize: 14,
                                fontWeight: 'bold'
                            }}
                        >
                            {user?.username?.charAt(0) || 'U'}
                        </div>
                        <span style={{ fontSize: 14, color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>
                            {user?.username}
                        </span>
                    </button>

                    {dropdownOpen && (
                        <div
                            style={{
                                marginTop: 4,
                                minWidth: 160,
                                backgroundColor: theme === 'dark' ? '#374151' : '#ffffff',
                                border: `1px solid ${theme === 'dark' ? '#4b5563' : '#e5e7eb'}`,
                                borderRadius: 8,
                                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                overflow: 'hidden',
                                position: 'absolute',
                                bottom: 64,
                                left: 16,
                                zIndex: 100
                            }}
                        >
                            <button onClick={() => navigate('/settings/profile')} style={{ width: '100%', padding: 8, textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>Profile</button>
                            <button onClick={() => navigate('/settings')} style={{ width: '100%', padding: 8, textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>Settings</button>
                            <button onClick={handleLogout} style={{ width: '100%', padding: 8, textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer', fontSize: 13, color: '#ef4444' }}>
                                {isLoggingOut ? '...' : t('logout')}
                            </button>
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
};

export default Sidebar;