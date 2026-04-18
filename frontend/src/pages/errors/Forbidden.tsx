// frontend/src/pages/errors/Forbidden.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';

const Forbidden: React.FC = () => {
    const navigate = useNavigate();

    const styles: { [key: string]: React.CSSProperties } = {
        container: {
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(to bottom right, #fef2f2, #fff7ed)',
            fontFamily: 'Arial, sans-serif',
            padding: '20px'
        },
        box: {
            textAlign: 'center',
            maxWidth: '520px',
            width: '100%'
        },
        iconWrap: {
            position: 'relative',
            marginBottom: '20px'
        },
        shield: {
            fontSize: '80px',
            color: '#ef4444'
        },
        lock: {
            fontSize: '40px',
            color: '#dc2626',
            position: 'absolute',
            bottom: '-10px',
            right: '30%'
        },
        code: {
            fontSize: '80px',
            fontWeight: 'bold',
            background: 'linear-gradient(to right, #dc2626, #f97316)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0
        },
        title: {
            fontSize: '28px',
            marginTop: '10px'
        },
        desc: {
            color: '#555',
            marginTop: '10px',
            fontSize: '16px'
        },
        warningBox: {
            marginTop: '20px',
            padding: '15px',
            background: '#fffbeb',
            borderLeft: '4px solid #facc15',
            textAlign: 'left',
            borderRadius: '6px'
        },
        actions: {
            marginTop: '25px',
            display: 'flex',
            gap: '10px',
            justifyContent: 'center',
            flexWrap: 'wrap'
        },
        btn: {
            padding: '10px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            border: 'none',
            fontSize: '14px'
        },
        btnOutline: {
            border: '1px solid #ccc',
            background: '#fff'
        },
        btnPrimary: {
            background: 'linear-gradient(to right, #dc2626, #f97316)',
            color: '#fff'
        },
        requestBtn: {
            marginTop: '20px',
            padding: '10px 14px',
            borderRadius: '6px',
            border: '1px solid #fca5a5',
            background: '#fff',
            color: '#dc2626',
            cursor: 'pointer'
        },
        infoBox: {
            marginTop: '25px',
            padding: '15px',
            background: '#f3f4f6',
            borderRadius: '8px'
        },
        smallText: {
            fontSize: '12px',
            color: '#666'
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.box}>

                {/* Icon */}
                <div style={styles.iconWrap}>
                    <div style={styles.shield}>🛡️</div>
                    <div style={styles.lock}>🔒</div>
                    <h1 style={styles.code}>403</h1>
                </div>

                {/* Content */}
                <h2 style={styles.title}>Truy cập bị từ chối</h2>

                <p style={styles.desc}>
                    Bạn không có quyền truy cập vào trang này.
                </p>

                <div style={styles.warningBox}>
                    <strong>Yêu cầu quyền truy cập</strong>
                    <p style={{ margin: '5px 0 0', fontSize: '13px' }}>
                        Vui lòng liên hệ quản trị viên để được cấp quyền.
                    </p>
                </div>

                {/* Actions */}
                <div style={styles.actions}>
                    <button
                        style={{ ...styles.btn, ...styles.btnOutline }}
                        onClick={() => navigate(-1)}
                    >
                        ← Quay lại
                    </button>

                    <button
                        style={{ ...styles.btn, ...styles.btnPrimary }}
                        onClick={() => navigate('/')}
                    >
                        🏠 Về trang chủ
                    </button>
                </div>

                {/* Request */}
                <button
                    style={styles.requestBtn}
                    onClick={() => {
                        const subject = encodeURIComponent('Yêu cầu quyền truy cập hệ thống');
                        const body = encodeURIComponent('Kính gửi Admin,\n\nTôi cần quyền truy cập.\n\nCảm ơn!');
                        window.location.href = `mailto:admin@company.com?subject=${subject}&body=${body}`;
                    }}
                >
                    Gửi yêu cầu đến Admin
                </button>

                {/* Info */}
                <div style={styles.infoBox}>
                    <p style={styles.smallText}>
                        Bạn đang đăng nhập với vai trò: <b>Nhân viên</b>
                    </p>
                    <p style={{ ...styles.smallText, marginTop: '5px' }}>
                        Nếu sai, hãy liên hệ{' '}
                        <a href="mailto:support@company.com">
                            hỗ trợ
                        </a>
                    </p>
                </div>

            </div>
        </div>
    );
};

export default Forbidden;