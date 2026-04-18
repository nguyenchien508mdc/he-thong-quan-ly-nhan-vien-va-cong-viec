// frontend/src/pages/Settings.tsx
import React, { useState, useEffect } from 'react';
import { useApp } from '@/hooks/useApp';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useNotification } from '@/hooks/useNotification';
import { Helmet } from 'react-helmet-async';
import {
    SunIcon,
    MoonIcon,
    BellIcon,
    ShieldCheckIcon,
    SwatchIcon,
    ArrowLeftIcon,
    GlobeAltIcon,
    XMarkIcon
} from '@heroicons/react/24/outline';

interface SettingsType {
    font: string;
    color: string;
    emailNotifications: boolean;
    pushNotifications: boolean;
    sound: boolean;
    profileVisibility: string;
}

const Settings: React.FC = () => {
    const { theme, setTheme, language, setLanguage, t } = useApp();
    const { success, error, info, warning, promise } = useNotification({
        defaultDuration: 3000,
        defaultPosition: 'top-right',
        maxNotifications: 5,
        showProgress: true
    });

    // Sử dụng useLocalStorage cho settings
    const [settings, setSettings] = useLocalStorage<SettingsType>('userSettings', {
        font: 'default',
        color: 'blue',
        emailNotifications: true,
        pushNotifications: true,
        sound: false,
        profileVisibility: 'public'
    });

    const [isSaving, setIsSaving] = useState(false);

    const updateSetting = (key: keyof SettingsType, value: any) => {
        setSettings({ ...settings, [key]: value });
    };

    // Hàm validate settings trước khi lưu
    const validateSettings = (): boolean => {
        if (!settings.font) {
            error(t('fontRequired'), 3000, t('validationError'));
            return false;
        }
        if (!settings.profileVisibility) {
            error(t('visibilityRequired'), 3000, t('validationError'));
            return false;
        }
        return true;
    };

    // Hàm lưu settings với notification
    const handleSave = async () => {
        if (!validateSettings()) {
            return;
        }

        setIsSaving(true);

        try {
            // Simulate async save operation (e.g., API call)
            await promise(
                new Promise((resolve) => setTimeout(resolve, 1000)),
                {
                    loading: t('savingSettings'),
                    success: t('settingsSavedSuccess'),
                    error: t('settingsSavedError')
                }
            );

            // Additional success actions if needed
            success(t('welcomeToNewSettings'), 4000, t('success'));

            // You can also trigger a page reload or other actions here
            // window.location.reload(); // Uncomment if needed

        } catch (err) {
            // Error is already handled by promise notification
            console.error('Failed to save settings:', err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleThemeChange = (newTheme: 'light' | 'dark') => {
        setTheme(newTheme);
        info(`${t('themeChanged')} ${t(newTheme)}`, 2000);
    };

    const handleLanguageChange = (newLanguage: 'vi' | 'en') => {
        setLanguage(newLanguage);
        success(
            `${t('languageChanged')} ${newLanguage === 'vi' ? t('vietnamese') : t('english')
            }`,
            2000
        );
    };

    // Auto-save effect (optional - saves when settings change)
    useEffect(() => {
        // Uncomment this if you want auto-save functionality
        // const autoSaveTimeout = setTimeout(() => {
        //     if (validateSettings()) {
        //         info(t('autoSaving'), 1500);
        //     }
        // }, 2000);
        // 
        // return () => clearTimeout(autoSaveTimeout);
    }, [settings]);

    return (
        <>
            <Helmet>
                <title>{t('settings')} | YourApp</title>
            </Helmet>

            <div style={{
                minHeight: '100vh',
                backgroundColor: theme === 'dark' ? '#111827' : '#d1d9e9',
                transition: 'background-color 0.3s'
            }}>
                <div style={{
                    maxWidth: '1024px',
                    margin: '0 auto',
                    padding: '2rem 1rem'
                }}>
                    {/* Header */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        marginBottom: '2rem'
                    }}>
                        <button
                            onClick={() => window.history.back()}
                            style={{
                                padding: '0.5rem',
                                backgroundColor: 'transparent',
                                border: 'none',
                                cursor: 'pointer',
                                borderRadius: '6px',
                                color: theme === 'dark' ? '#9ca3af' : '#6b7280'
                            }}
                        >
                            <ArrowLeftIcon style={{ width: '20px', height: '20px' }} />
                        </button>
                        <h1 style={{
                            fontSize: '28px',
                            fontWeight: 'bold',
                            color: theme === 'dark' ? '#f3f4f6' : '#111827'
                        }}>
                            {t('settings')}
                        </h1>
                    </div>

                    <div style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1.5rem'
                    }}>
                        {/* Appearance Section */}
                        <div style={{
                            backgroundColor: theme === 'dark' ? '#1f2937' : 'white',
                            borderRadius: '8px',
                            padding: '1.5rem',
                            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                        }}>
                            <h2 style={{
                                fontSize: '18px',
                                fontWeight: '600',
                                marginBottom: '1rem',
                                color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}>
                                <SwatchIcon style={{ width: '20px', height: '20px' }} />
                                {t('appearance')}
                            </h2>

                            {/* Theme Toggle */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.75rem 0',
                                borderBottom: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}`
                            }}>
                                <div>
                                    <div style={{
                                        fontWeight: '500',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827'
                                    }}>
                                        {t('theme')}
                                    </div>
                                    <div style={{
                                        fontSize: '12px',
                                        color: theme === 'dark' ? '#9ca3af' : '#6b7280'
                                    }}>
                                        {t('themeDescription')}
                                    </div>
                                </div>
                                <div style={{
                                    display: 'flex',
                                    gap: '0.5rem',
                                    backgroundColor: theme === 'dark' ? '#374151' : '#f3f4f6',
                                    padding: '0.25rem',
                                    borderRadius: '8px'
                                }}>
                                    <button
                                        onClick={() => handleThemeChange('light')}
                                        style={{
                                            padding: '0.5rem 1rem',
                                            backgroundColor: theme === 'light' ? 'white' : 'transparent',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                            boxShadow: theme === 'light' ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)' : 'none'
                                        }}
                                    >
                                        <SunIcon style={{ width: '16px', height: '16px' }} />
                                        {t('light')}
                                    </button>
                                    <button
                                        onClick={() => handleThemeChange('dark')}
                                        style={{
                                            padding: '0.5rem 1rem',
                                            backgroundColor: theme === 'dark' ? 'white' : 'transparent',
                                            border: 'none',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            color: theme === 'dark' ? '#111827' : '#212329',
                                            boxShadow: theme === 'dark' ? '0 1px 2px 0 rgba(0, 0, 0, 0.05)' : 'none'
                                        }}
                                    >
                                        <MoonIcon style={{ width: '16px', height: '16px' }} />
                                        {t('dark')}
                                    </button>
                                </div>
                            </div>

                            {/* Language Toggle */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.75rem 0',
                                borderBottom: `1px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'}`
                            }}>
                                <div>
                                    <div style={{
                                        fontWeight: '500',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827'
                                    }}>
                                        {t('language')}
                                    </div>
                                    <div style={{
                                        fontSize: '12px',
                                        color: theme === 'dark' ? '#9ca3af' : '#6b7280'
                                    }}>
                                        {t('languageDescription')}
                                    </div>
                                </div>
                                <div style={{
                                    display: 'flex',
                                    gap: '0.5rem'
                                }}>
                                    <button
                                        onClick={() => handleLanguageChange('vi')}
                                        style={{
                                            padding: '0.5rem 1rem',
                                            backgroundColor: language === 'vi' ? '#3b82f6' : 'transparent',
                                            color: language === 'vi' ? 'white' : (theme === 'dark' ? '#f3f4f6' : '#111827'),
                                            border: `1px solid ${language === 'vi' ? '#3b82f6' : (theme === 'dark' ? '#374151' : '#d1d5db')}`,
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        <GlobeAltIcon style={{ width: '16px', height: '16px' }} />
                                        🇻🇳 {t('vietnamese')}
                                    </button>
                                    <button
                                        onClick={() => handleLanguageChange('en')}
                                        style={{
                                            padding: '0.5rem 1rem',
                                            backgroundColor: language === 'en' ? '#3b82f6' : 'transparent',
                                            color: language === 'en' ? 'white' : (theme === 'dark' ? '#f3f4f6' : '#111827'),
                                            border: `1px solid ${language === 'en' ? '#3b82f6' : (theme === 'dark' ? '#374151' : '#d1d5db')}`,
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.5rem',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        <GlobeAltIcon style={{ width: '16px', height: '16px' }} />
                                        🇺🇸 {t('english')}
                                    </button>
                                </div>
                            </div>

                            {/* Font Selection */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.75rem 0'
                            }}>
                                <div>
                                    <div style={{
                                        fontWeight: '500',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827'
                                    }}>
                                        {t('font')}
                                    </div>
                                    <div style={{
                                        fontSize: '12px',
                                        color: theme === 'dark' ? '#9ca3af' : '#6b7280'
                                    }}>
                                        {t('fontDescription')}
                                    </div>
                                </div>
                                <select
                                    value={settings.font}
                                    onChange={(e) => updateSetting('font', e.target.value)}
                                    style={{
                                        padding: '0.5rem 1rem',
                                        backgroundColor: theme === 'dark' ? '#374151' : 'white',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                        border: `1px solid ${theme === 'dark' ? '#4b5563' : '#d1d5db'}`,
                                        borderRadius: '6px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="default">{t('default')}</option>
                                    <option value="modern">{t('modern')}</option>
                                    <option value="classic">{t('classic')}</option>
                                </select>
                            </div>
                        </div>

                        {/* Notifications Section */}
                        <div style={{
                            backgroundColor: theme === 'dark' ? '#1f2937' : 'white',
                            borderRadius: '8px',
                            padding: '1.5rem',
                            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                        }}>
                            <h2 style={{
                                fontSize: '18px',
                                fontWeight: '600',
                                marginBottom: '1rem',
                                color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}>
                                <BellIcon style={{ width: '20px', height: '20px' }} />
                                {t('notifications')}
                            </h2>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <label style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer'
                                }}>
                                    <span style={{ color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>
                                        {t('emailNotifications')}
                                    </span>
                                    <input
                                        type="checkbox"
                                        checked={settings.emailNotifications}
                                        onChange={(e) => updateSetting('emailNotifications', e.target.checked)}
                                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                    />
                                </label>

                                <label style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer'
                                }}>
                                    <span style={{ color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>
                                        {t('pushNotifications')}
                                    </span>
                                    <input
                                        type="checkbox"
                                        checked={settings.pushNotifications}
                                        onChange={(e) => updateSetting('pushNotifications', e.target.checked)}
                                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                    />
                                </label>

                                <label style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    cursor: 'pointer'
                                }}>
                                    <span style={{ color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>
                                        {t('sound')}
                                    </span>
                                    <input
                                        type="checkbox"
                                        checked={settings.sound}
                                        onChange={(e) => updateSetting('sound', e.target.checked)}
                                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                                    />
                                </label>
                            </div>
                        </div>

                        {/* Privacy Section */}
                        <div style={{
                            backgroundColor: theme === 'dark' ? '#1f2937' : 'white',
                            borderRadius: '8px',
                            padding: '1.5rem',
                            boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)'
                        }}>
                            <h2 style={{
                                fontSize: '18px',
                                fontWeight: '600',
                                marginBottom: '1rem',
                                color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem'
                            }}>
                                <ShieldCheckIcon style={{ width: '20px', height: '20px' }} />
                                {t('privacy')}
                            </h2>

                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.75rem 0'
                            }}>
                                <div>
                                    <div style={{
                                        fontWeight: '500',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827'
                                    }}>
                                        {t('profileVisibility')}
                                    </div>
                                    <div style={{
                                        fontSize: '12px',
                                        color: theme === 'dark' ? '#9ca3af' : '#6b7280'
                                    }}>
                                        {t('visibilityDescription')}
                                    </div>
                                </div>
                                <select
                                    value={settings.profileVisibility}
                                    onChange={(e) => updateSetting('profileVisibility', e.target.value)}
                                    style={{
                                        padding: '0.5rem 1rem',
                                        backgroundColor: theme === 'dark' ? '#374151' : 'white',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                        border: `1px solid ${theme === 'dark' ? '#4b5563' : '#d1d5db'}`,
                                        borderRadius: '6px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="public">{t('public')}</option>
                                    <option value="private">{t('private')}</option>
                                    <option value="onlyme">{t('onlyMe')}</option>
                                </select>
                            </div>
                        </div>

                        {/* Reset Settings Button (Optional) */}
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '1rem'
                        }}>
                            <button
                                onClick={() => {
                                    warning(t('resetSettingsWarning'), 5000, t('confirmReset'));
                                }}
                                style={{
                                    padding: '0.75rem 1.5rem',
                                    backgroundColor: 'transparent',
                                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                    border: `1px solid ${theme === 'dark' ? '#374151' : '#d1d5db'}`,
                                    borderRadius: '6px',
                                    fontWeight: '500',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                            >
                                {t('resetToDefault')}
                            </button>

                            {/* Save Button */}
                            <div style={{
                                display: 'flex',
                                gap: '1rem',
                                alignItems: 'center'
                            }}>
                                <button
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    style={{
                                        padding: '0.75rem 1.5rem',
                                        backgroundColor: '#3b82f6',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '6px',
                                        fontWeight: '500',
                                        cursor: isSaving ? 'not-allowed' : 'pointer',
                                        transition: 'background-color 0.2s',
                                        opacity: isSaving ? 0.7 : 1
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isSaving) e.currentTarget.style.backgroundColor = '#2563eb';
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isSaving) e.currentTarget.style.backgroundColor = '#3b82f6';
                                    }}
                                >
                                    {isSaving ? t('saving') : t('save')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default Settings;