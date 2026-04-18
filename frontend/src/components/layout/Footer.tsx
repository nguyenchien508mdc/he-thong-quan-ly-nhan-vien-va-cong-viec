import React, { useState, useEffect } from 'react';
import { useApp } from '@/hooks/useApp';

const Footer: React.FC = () => {
    const { theme, t } = useApp();
    const currentYear = new Date().getFullYear();
    const isDark = theme === 'dark';

    const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' ? window.innerWidth >= 768 : true);

    useEffect(() => {
        const handleResize = () => setIsDesktop(window.innerWidth >= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const styles: { [key: string]: React.CSSProperties } = {
        footer: {
            borderTop: `1px solid ${isDark ? '#333' : '#ddd'}`,
            padding: '40px 20px',
            background: isDark ? '#111' : '#fdfdfd',
            color: isDark ? '#ccc' : '#333',
            fontFamily: 'sans-serif',
        },
        container: {
            display: 'flex',
            flexDirection: isDesktop ? 'row' : 'column',
            gap: '40px',
            flexWrap: 'wrap',
        },
        left: { flex: 1, minWidth: '280px' },
        right: { flex: 1, display: 'flex', gap: '30px', flexWrap: 'wrap', minWidth: '280px' },
        logoSection: { display: 'flex', alignItems: 'center', gap: '12px' },
        logoIcon: {
            width: '40px',
            height: '40px',
            background: 'linear-gradient(to bottom right, #3b82f6, #6366f1)',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '16px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            borderRadius: '10px',
        },
        contactGrid: { display: 'flex', gap: '20px', marginTop: '20px', flexWrap: 'wrap' },
        contactItem: { display: 'flex', gap: '8px', marginBottom: '10px' },
        linkSection: { minWidth: '120px', marginBottom: '20px' },
        linkSectionH3: { fontSize: '14px', marginBottom: '12px' },
        link: { textDecoration: 'none', color: 'inherit', display: 'block', marginBottom: '8px' },
        socialIcons: { display: 'flex', gap: '12px', marginBottom: '12px' },
        newsletterForm: { display: 'flex', marginTop: '6px' },
        input: {
            flex: 1,
            padding: '6px 10px',
            border: '1px solid #ccc',
            borderRight: 'none',
            borderRadius: '4px 0 0 4px',
        },
        button: {
            padding: '6px 12px',
            border: 'none',
            background: 'linear-gradient(to right, #3b82f6, #6366f1)',
            color: 'white',
            borderRadius: '0 4px 4px 0',
            cursor: 'pointer',
        },
        bottom: {
            display: 'flex',
            flexDirection: isDesktop ? 'row' : 'column',
            gap: '8px',
            marginTop: '40px',
            fontSize: '12px',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
        },
    };

    return (
        <footer style={styles.footer}>
            <div style={styles.container}>
                {/* Left */}
                <div style={styles.left}>
                    <div style={styles.logoSection}>
                        <div style={styles.logoIcon}>TM</div>
                        <div>
                            <h2>{t('taskManager')}</h2>
                            <p>Giải pháp quản lý công việc thông minh</p>
                        </div>
                    </div>

                    <p style={{ marginTop: '12px' }}>
                        {t('taskManager')} giúp đội nhóm của bạn làm việc hiệu quả hơn mỗi ngày với các công cụ quản lý dự án, theo dõi tiến độ và cộng tác thông minh.
                    </p>

                    <div style={styles.contactGrid}>
                        <div>
                            <div style={styles.contactItem}>
                                <span>🏢</span>
                                <span>123 Nguyễn Trãi, P.2, Q.5<br />TP. Hồ Chí Minh, Việt Nam</span>
                            </div>
                            <div style={styles.contactItem}>
                                <span>📞</span>
                                <div>
                                    <a href="tel:+842812345678" style={styles.link}>+84 28 1234 5678</a>
                                    <a href="tel:+842887654321" style={styles.link}>+84 28 8765 4321</a>
                                </div>
                            </div>
                        </div>
                        <div>
                            <div style={styles.contactItem}>
                                <span>✉️</span>
                                <div>
                                    <a href="mailto:info@taskmanager.vn" style={styles.link}>info@taskmanager.vn</a>
                                    <a href="mailto:support@taskmanager.vn" style={styles.link}>support@taskmanager.vn</a>
                                </div>
                            </div>
                            <div style={styles.contactItem}>
                                <span>🕒</span>
                                <span>T2 - T6: 8:00 - 17:30</span>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: '20px', fontSize: '12px' }}>
                        MST: 0123456789 | Cấp: 01/01/2020 | Sở KHĐT TP.HCM
                    </div>
                </div>

                {/* Right */}
                <div style={styles.right}>
                    {/* Explore Links */}
                    <div style={styles.linkSection}>
                        <h3 style={styles.linkSectionH3}>🔗 Khám phá</h3>
                        {['about', 'services', 'pricing', 'blog', 'faq', 'contact'].map(item => (
                            <a key={item} href={`/${item}`} style={styles.link}>{t(item) || item}</a>
                        ))}
                    </div>
                    {/* Policies */}
                    <div style={styles.linkSection}>
                        <h3 style={styles.linkSectionH3}>⚖️ Chính sách</h3>
                        {[
                            { key: 'privacy', label: 'Bảo mật' },
                            { key: 'terms', label: 'Điều khoản' },
                            { key: 'returns', label: 'Đổi trả' },
                            { key: 'shipping', label: 'Vận chuyển' },
                            { key: 'payment', label: 'Thanh toán' },
                            { key: 'security', label: 'An ninh' },
                        ].map(item => (
                            <a key={item.key} href={`/${item.key}`} style={styles.link}>{t(item.key) || item.label}</a>
                        ))}
                    </div>
                    {/* Social + Newsletter */}
                    <div style={styles.linkSection}>
                        <h3 style={styles.linkSectionH3}>📱 Kết nối</h3>
                        <div style={styles.socialIcons}>
                            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer">FB</a>
                            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer">TW</a>
                            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer">IN</a>
                            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer">YT</a>
                        </div>
                        <div>
                            <p>📧 Nhận ưu đãi & tin mới</p>
                            <div style={styles.newsletterForm}>
                                <input type="email" placeholder="Email của bạn" style={styles.input} />
                                <button style={styles.button}>Gửi</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Bottom */}
            <div style={styles.bottom}>
                <span>© {currentYear} Company. {t('allRightsReserved') || 'Tất cả quyền được bảo lưu.'}</span>
                <span>Phiên bản 1.0.0 • ⚡ Team</span>
            </div>
        </footer>
    );
};

export default Footer;