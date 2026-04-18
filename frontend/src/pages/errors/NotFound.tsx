// frontend/src/pages/errors/NotFound.tsx
import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound: React.FC = () => {
    const navigate = useNavigate();

    const styles: { [key: string]: React.CSSProperties } = {
        container: {
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(to bottom right, #f3f4f6, #e5e7eb)',
            fontFamily: 'Arial, sans-serif'
        },
        box: {
            textAlign: 'center',
            maxWidth: '500px',
            padding: '20px'
        },
        code: {
            fontSize: '100px',
            fontWeight: 'bold',
            background: 'linear-gradient(to right, #2563eb, #9333ea)',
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
            marginTop: '10px'
        },
        actions: {
            marginTop: '20px',
            display: 'flex',
            gap: '10px',
            justifyContent: 'center'
        },
        btn: {
            padding: '10px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontSize: '14px'
        },
        btnPrimary: {
            background: 'linear-gradient(to right, #2563eb, #9333ea)',
            color: '#fff',
            border: 'none'
        },
        btnOutline: {
            border: '1px solid #ccc',
            background: '#fff'
        },
        linksWrap: {
            marginTop: '30px'
        },
        links: {
            marginTop: '10px',
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            justifyContent: 'center'
        },
        linkBtn: {
            background: 'none',
            border: 'none',
            color: '#2563eb',
            cursor: 'pointer'
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.box}>
                <h1 style={styles.code}>404</h1>

                <h2 style={styles.title}>
                    Trang không tồn tại
                </h2>

                <p style={styles.desc}>
                    Rất tiếc, trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển.
                </p>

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

                <div style={styles.linksWrap}>
                    <p>Bạn có thể thử:</p>

                    <div style={styles.links}>
                        <button style={styles.linkBtn} onClick={() => navigate('/dashboard')}>
                            Dashboard
                        </button>
                        <button style={styles.linkBtn} onClick={() => navigate('/projects')}>
                            Dự án
                        </button>
                        <button style={styles.linkBtn} onClick={() => navigate('/tasks')}>
                            Công việc
                        </button>
                        <button style={styles.linkBtn} onClick={() => navigate('/employees')}>
                            Nhân viên
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NotFound;