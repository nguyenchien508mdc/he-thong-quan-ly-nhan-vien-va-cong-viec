import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useApp } from '@/hooks/useApp';
import Header from './Header';
import Sidebar from './Sidebar';
import Footer from './Footer';

const MainLayout: React.FC = () => {
    const { loading } = useAuth();
    const { theme } = useApp();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth < 1024;
            setIsMobile(mobile);
            setSidebarOpen(!mobile); // Desktop luôn mở, mobile mặc định đóng
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100vh',
                backgroundColor: theme === 'dark' ? '#1f2937' : '#f9fafb',
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        borderTop: '4px solid #3b82f6',
                        borderRight: '4px solid transparent',
                        borderRadius: '50%',
                        width: 64,
                        height: 64,
                        margin: '0 auto 16px',
                        animation: 'spin 1s linear infinite'
                    }} />
                    <p style={{ fontSize: 14, color: theme === 'dark' ? '#9ca3af' : '#6b7280' }}>Loading...</p>
                    <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
                </div>
            </div>
        );
    }

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: theme === 'dark' ? '#1f2937' : '#f9fafb',
            transition: 'background-color 0.3s'
        }}>
            <Header />

            <div style={{ display: 'flex', flex: 1, position: 'relative' }}>

                {/* Hot zone bên trái màn hình chỉ cho desktop khi sidebar đang đóng */}
                {!isMobile && !sidebarOpen && (
                    <div
                        onMouseEnter={() => setSidebarOpen(true)}
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            width: '10px', // vùng cảm ứng
                            height: '100%',
                            zIndex: 40,
                            cursor: 'pointer',
                        }}
                    />
                )}

                <Sidebar
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                />

                <main style={{
                    flex: 1,
                    transition: 'margin-left 0.3s',
                    marginLeft: !isMobile && sidebarOpen ? '256px' : '0',
                    padding: '24px',
                    maxWidth: `calc(100% - ${!isMobile && sidebarOpen ? 256 : 0}px)`,
                    width: '100%',
                }}>
                    <Outlet />
                </main>
            </div>

            <Footer />
        </div>
    );
};

export default MainLayout;