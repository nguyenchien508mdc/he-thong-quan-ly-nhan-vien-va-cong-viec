// frontend/src/pages/errors/ServerError.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const ServerError: React.FC = () => {
    const navigate = useNavigate();

    const [copied, setCopied] = useState(false);
    const [errorId, setErrorId] = useState('');
    const [timestamp, setTimestamp] = useState('');

    useEffect(() => {
        setErrorId(`ERR-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
        setTimestamp(new Date().toLocaleString('vi-VN'));
    }, []);

    const copyErrorId = async () => {
        await navigator.clipboard.writeText(errorId);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleReport = () => {
        const subject = encodeURIComponent(`[Server Error] ${errorId}`);
        const body = encodeURIComponent(
            `Error ID: ${errorId}\nTime: ${timestamp}\nURL: ${window.location.href}`
        );
        window.location.href = `mailto:support@company.com?subject=${subject}&body=${body}`;
    };

    const styles: { [key: string]: React.CSSProperties } = {
        container: {
            minHeight: '100vh',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            background: 'linear-gradient(to bottom right, #111827, #1f2937, #111827)',
            color: '#fff',
            fontFamily: 'Arial, sans-serif',
            padding: '20px'
        },
        box: {
            textAlign: 'center',
            maxWidth: '600px',
            width: '100%'
        },
        code: {
            fontSize: '90px',
            fontWeight: 'bold',
            background: 'linear-gradient(to right, #f87171, #facc15)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            margin: 0
        },
        title: {
            fontSize: '28px',
            marginTop: '10px'
        },
        desc: {
            color: '#d1d5db',
            marginTop: '10px',
            fontSize: '16px'
        },
        errorBox: {
            marginTop: '20px',
            padding: '15px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
            textAlign: 'left'
        },
        row: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
        },
        codeTag: {
            fontSize: '12px',
            background: '#111827',
            padding: '4px 8px',
            borderRadius: '4px',
            color: '#f87171'
        },
        actions: {
            marginTop: '20px',
            display: 'flex',
            gap: '10px',
            justifyContent: 'center',
            flexWrap: 'wrap'
        },
        btn: {
            padding: '10px 14px',
            borderRadius: '6px',
            cursor: 'pointer',
            border: 'none',
            fontSize: '14px'
        },
        btnPrimary: {
            background: 'linear-gradient(to right, #3b82f6, #9333ea)',
            color: '#fff'
        },
        btnOutline: {
            background: 'transparent',
            border: '1px solid #6b7280',
            color: '#fff'
        },
        smallBox: {
            marginTop: '25px',
            background: 'rgba(255,255,255,0.05)',
            padding: '15px',
            borderRadius: '8px',
            fontSize: '12px',
            textAlign: 'left',
            color: '#9ca3af'
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.box}>

                <h1 style={styles.code}>500</h1>

                <h2 style={styles.title}>Lỗi máy chủ nội bộ</h2>

                <p style={styles.desc}>
                    Máy chủ đang gặp sự cố. Vui lòng thử lại sau.
                </p>

                {/* Error ID */}
                <div style={styles.errorBox}>
                    <div style={styles.row}>
                        <span>🔴 Error ID:</span>

                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                            <code style={styles.codeTag}>{errorId || '...'}</code>

                            <button
                                onClick={copyErrorId}
                                style={{
                                    ...styles.btn,
                                    background: copied ? '#16a34a' : '#374151',
                                    color: '#fff',
                                    padding: '4px 8px'
                                }}
                            >
                                {copied ? '✓ Copied' : 'Copy'}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div style={styles.actions}>
                    <button
                        style={{ ...styles.btn, ...styles.btnOutline }}
                        onClick={() => window.location.reload()}
                    >
                        🔄 Thử lại
                    </button>

                    <button
                        style={{ ...styles.btn, ...styles.btnPrimary }}
                        onClick={() => navigate('/')}
                    >
                        🏠 Trang chủ
                    </button>
                </div>

                {/* Report */}
                <div style={styles.actions}>
                    <button
                        style={{ ...styles.btn, ...styles.btnOutline }}
                        onClick={handleReport}
                    >
                        📩 Báo cáo lỗi
                    </button>

                    <button
                        style={{ ...styles.btn, ...styles.btnOutline }}
                        onClick={() => {
                            if ('caches' in window) {
                                caches.keys().then(keys => keys.forEach(k => caches.delete(k)));
                            }
                            window.location.reload();
                        }}
                    >
                        🧹 Xóa cache
                    </button>
                </div>

                {/* Info */}
                <div style={styles.smallBox}>
                    <p>🔧 Gợi ý:</p>
                    <ul>
                        <li>F5 để reload</li>
                        <li>Xóa cache trình duyệt</li>
                        <li>Thử lại sau vài phút</li>
                    </ul>

                    <p style={{ marginTop: '10px' }}>
                        Support: support@company.com
                    </p>
                </div>

            </div>
        </div>
    );
};

export default ServerError;