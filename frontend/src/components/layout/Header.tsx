// frontend/src/components/layout/Header.tsx
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useApp } from '@/hooks/useApp';
import { useNavigate } from 'react-router-dom';
import {
    ArrowRightOnRectangleIcon,
    Cog6ToothIcon,
    SunIcon,
    MoonIcon,
    LanguageIcon,
    BellIcon,
    UserCircleIcon
} from '@heroicons/react/24/outline';

const Header: React.FC = () => {
    const { user, logout } = useAuth();
    const { theme, setTheme, language, setLanguage, t } = useApp();
    const navigate = useNavigate();
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const dropdownRef = useRef<HTMLDivElement>(null);

    const iconStyle = { width: 18, height: 18 };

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

    const goHome = () => {
        navigate('/');
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target as Node)
            ) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <header
            style={{
                backgroundColor: theme === 'dark' ? '#1f2937' : '#ffffff',
                borderBottom: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}`,
                position: 'sticky',
                top: 0,
                zIndex: 50,
                transition: 'all 0.3s'
            }}
        >
            <div
                style={{
                    maxWidth: '1280px',
                    margin: '0 auto',
                    padding: '0 16px',
                    height: '64px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}
            >
                {/* Logo */}
                <div
                    onClick={goHome}
                    style={{
                        fontSize: '24px',
                        fontWeight: 'bold',
                        color: theme === 'dark' ? '#f3f4f6' : '#111827',
                        cursor: 'pointer',
                    }}
                >
                    {t('companyEmployeeAndTaskManagementSystem')}
                </div>

                {/* Right actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>

                    {/* Theme toggle */}
                    <button
                        onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
                        style={{
                            padding: '8px',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            backgroundColor: theme === 'dark' ? '#374151' : '#f3f4f6'
                        }}
                    >
                        {theme === 'light' ? (
                            <MoonIcon style={iconStyle} />
                        ) : (
                            <SunIcon style={iconStyle} />
                        )}
                    </button>

                    {/* Language toggle */}
                    <button
                        onClick={() => setLanguage(language === 'vi' ? 'en' : 'vi')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '8px 10px',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            backgroundColor: theme === 'dark' ? '#374151' : '#f3f4f6',
                            fontSize: '13px',
                            fontWeight: 500
                        }}
                    >
                        <LanguageIcon style={iconStyle} />
                        {language === 'vi' ? '🇻🇳 VI' : '🇺🇸 EN'}
                    </button>

                    {/* Notifications */}
                    <button
                        style={{
                            position: 'relative',
                            padding: '8px',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            backgroundColor: theme === 'dark' ? '#374151' : '#f3f4f6'
                        }}
                    >
                        <BellIcon style={iconStyle} />
                        <span
                            style={{
                                position: 'absolute',
                                top: '4px',
                                right: '4px',
                                width: '6px',
                                height: '6px',
                                backgroundColor: '#ef4444',
                                borderRadius: '50%'
                            }}
                        />
                    </button>

                    {/* Settings */}
                    <button
                        onClick={() => navigate('/settings')}
                        style={{
                            padding: '8px',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            backgroundColor: theme === 'dark' ? '#374151' : '#f3f4f6'
                        }}
                    >
                        <Cog6ToothIcon style={iconStyle} />
                    </button>

                    {/* User dropdown */}
                    <div
                        ref={dropdownRef}
                        style={{ position: 'relative' }}
                    >
                        <button
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 10px',
                                borderRadius: '6px',
                                border: 'none',
                                cursor: 'pointer',
                                backgroundColor: theme === 'dark' ? '#374151' : '#f3f4f6'
                            }}
                        >
                            <UserCircleIcon style={{ width: 24, height: 24 }} />
                            <span
                                style={{
                                    fontSize: '13px',
                                    color: theme === 'dark' ? '#f3f4f6' : '#111827'
                                }}
                            >
                                {user?.username}
                            </span>
                        </button>

                        {dropdownOpen && (
                            <div
                                style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: 'calc(100% + 4px)',
                                    minWidth: '160px',
                                    backgroundColor: theme === 'dark' ? '#374151' : '#fff',
                                    border: `1px solid ${theme === 'dark' ? '#4b5563' : '#e5e7eb'}`,
                                    borderRadius: '8px',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                    zIndex: 1000,
                                    overflow: 'hidden'
                                }}
                            >
                                <button
                                    onClick={() => navigate('/settings/profile')}
                                    style={{
                                        width: '100%',
                                        textAlign: 'left',
                                        padding: '8px 12px',
                                        border: 'none',
                                        background: 'none',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827'
                                    }}
                                >
                                    Profile
                                </button>
                                <button
                                    onClick={() => navigate('/settings')}
                                    style={{
                                        width: '100%',
                                        textAlign: 'left',
                                        padding: '8px 12px',
                                        border: 'none',
                                        background: 'none',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827'
                                    }}
                                >
                                    Settings
                                </button>
                                <button
                                    onClick={handleLogout}
                                    style={{
                                        width: '100%',
                                        textAlign: 'left',
                                        padding: '8px 12px',
                                        border: 'none',
                                        background: 'none',
                                        cursor: 'pointer',
                                        fontSize: '13px',
                                        color: '#ef4444'
                                    }}
                                >
                                    {isLoggingOut ? '...' : t('logout')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;