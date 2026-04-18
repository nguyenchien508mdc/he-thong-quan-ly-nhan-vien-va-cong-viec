// frontend/src/context/AppContext.tsx
import React, { createContext, useContext, useEffect, useState } from 'react';
import { viSettings, enSettings } from '@/i18n/settings';

type Theme = 'light' | 'dark';
type Language = 'vi' | 'en';

interface AppContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    language: Language;
    setLanguage: (language: Language) => void;
    t: (key: string) => string;
}

export const AppContext = createContext<AppContextType | undefined>(undefined);

// Translations
const translations = {
    vi: {
        ...viSettings,
        // Settings
        settings: 'Cài đặt',
        appearance: 'Giao diện',
        theme: 'Chủ đề',
        light: 'Sáng',
        dark: 'Tối',
        language: 'Ngôn ngữ',
        vietnamese: 'Tiếng Việt',
        english: 'Tiếng Anh',
        font: 'Phông chữ',
        default: 'Mặc định',
        modern: 'Hiện đại',
        classic: 'Cổ điển',
        color: 'Màu sắc',
        blue: 'Xanh dương',
        purple: 'Tím',
        green: 'Xanh lá',
        notifications: 'Thông báo',
        emailNotifications: 'Thông báo qua email',
        pushNotifications: 'Thông báo đẩy',
        sound: 'Âm thanh',
        privacy: 'Quyền riêng tư',
        profileVisibility: 'Hiển thị hồ sơ',
        public: 'Công khai',
        private: 'Riêng tư',
        onlyMe: 'Chỉ mình tôi',
        save: 'Lưu thay đổi',
        saved: 'Đã lưu!',

        // Home
        home: 'Trang chủ',
        welcome: 'Chào mừng bạn quay trở lại',
        profileInfo: 'Thông tin hồ sơ',
        username: 'Tên đăng nhập',
        email: 'Email',
        role: 'Vai trò',
        stats: 'Thống kê',
        projects: 'Dự án',
        tasks: 'Nhiệm vụ',
        notifications_count: 'Thông báo',
        recentActivity: 'Hoạt động gần đây',
        quickActions: 'Thao tác nhanh',
        createProject: 'Tạo dự án mới',
        accountSettings: 'Cài đặt tài khoản',
        logout: 'Đăng xuất',

        // bổ sung 
        my_tasks: 'Nhiệm vụ của tôi',
        employees: 'Nhân viên',
        attendance: 'Chấm công',
        my_attendance: 'Chấm công của tôi',
        team_attendance: 'Chấm công nhóm',
        leaves: 'Nghỉ phép',
        my_leaves: 'Nghỉ phép của tôi',
        pending_leaves: 'Đơn nghỉ chờ duyệt',
        assets: 'Tài sản',
        my_assets: 'Tài sản của tôi',
        performance: 'Hiệu suất',
        my_reviews: 'Đánh giá của tôi',
        pending_reviews: 'Đánh giá chờ duyệt',
        reports: 'Báo cáo',
    },
    en: {
        ...enSettings,
        // Settings
        settings: 'Settings',
        appearance: 'Appearance',
        theme: 'Theme',
        light: 'Light',
        dark: 'Dark',
        language: 'Language',
        vietnamese: 'Vietnamese',
        english: 'English',
        font: 'Font',
        default: 'Default',
        modern: 'Modern',
        classic: 'Classic',
        color: 'Color',
        blue: 'Blue',
        purple: 'Purple',
        green: 'Green',
        notifications: 'Notifications',
        emailNotifications: 'Email notifications',
        pushNotifications: 'Push notifications',
        sound: 'Sound',
        privacy: 'Privacy',
        profileVisibility: 'Profile visibility',
        public: 'Public',
        private: 'Private',
        onlyMe: 'Only me',
        save: 'Save changes',
        saved: 'Saved!',

        // Home
        home: ' Home',
        welcome: 'Welcome back',
        profileInfo: 'Profile Information',
        username: 'Username',
        email: 'Email',
        role: 'Role',
        stats: 'Statistics',
        projects: 'Projects',
        tasks: 'Tasks',
        notifications_count: 'Notifications',
        recentActivity: 'Recent Activity',
        quickActions: 'Quick Actions',
        createProject: 'Create New Project',
        accountSettings: 'Account Settings',
        logout: 'Logout',

        // Bổ sung 
        my_tasks: 'My Tasks',
        employees: 'Employees',
        attendance: 'Attendance',
        my_attendance: 'My Attendance',
        team_attendance: 'Team Attendance',
        leaves: 'Leaves',
        my_leaves: 'My Leaves',
        pending_leaves: 'Pending Leaves',
        assets: 'Assets',
        my_assets: 'My Assets',
        performance: 'Performance',
        my_reviews: 'My Reviews',
        pending_reviews: 'Pending Reviews',
        reports: 'Reports',
    }
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [theme, setTheme] = useState<Theme>(() => {
        const saved = localStorage.getItem('theme');
        return (saved as Theme) || 'light';
    });

    const [language, setLanguage] = useState<Language>(() => {
        const saved = localStorage.getItem('language');
        return (saved as Language) || 'vi';
    });

    useEffect(() => {
        localStorage.setItem('theme', theme);
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [theme]);

    useEffect(() => {
        localStorage.setItem('language', language);
        document.documentElement.lang = language === 'vi' ? 'vi' : 'en';
    }, [language]);

    const t = (key: string): string => {
        return translations[language][key as keyof typeof translations[typeof language]] || key;
    };

    return (
        <AppContext.Provider value={{ theme, setTheme, language, setLanguage, t }}>
            {children}
        </AppContext.Provider>
    );
};
