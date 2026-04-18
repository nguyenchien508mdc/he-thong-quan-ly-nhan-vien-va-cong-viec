// frontend/src/pages/auth/VerifyEmail.tsx
import React, { useEffect, useState } from 'react';
import { verifyEmail } from '@/api/auth.api';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircleIcon, XCircleIcon, EnvelopeIcon } from '@heroicons/react/24/outline';
import { Helmet } from 'react-helmet-async';

const VerifyEmail: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token') || '';

    const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
    const [message, setMessage] = useState('Verifying your email...');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token) {
            setStatus('error');
            setMessage('Invalid or missing verification token');
            setLoading(false);
            setTimeout(() => navigate('/auth/login'), 3000);
            return;
        }

        verifyEmail(token)
            .then(() => {
                setStatus('success');
                setMessage('Email verified successfully!');
                setLoading(false);
                setTimeout(() => navigate('/auth/login'), 3000);
            })
            .catch((err) => {
                setStatus('error');
                setMessage(err.response?.data?.message || 'Verification failed. The link may be invalid or expired.');
                setLoading(false);
                setTimeout(() => navigate('/auth/login'), 3000);
            });
    }, [token, navigate]);

    return (
        <>
            <Helmet>
                <title>Verify Email | YourApp</title>
                <meta name="description" content="Verify your email address to activate your account" />
                <meta name="robots" content="noindex, follow" />
            </Helmet>

            {/* Full screen container */}
            <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#f3f4f6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'auto'
            }}>
                {/* Main verify box */}
                <div style={{
                    backgroundColor: 'white',
                    padding: '32px',
                    borderRadius: '8px',
                    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
                    width: '100%',
                    maxWidth: '400px',
                    margin: '16px',
                    textAlign: 'center'
                }}>
                    {/* Logo */}
                    <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                        <Link to="/" style={{
                            fontSize: '24px',
                            fontWeight: 'bold',
                            color: '#111827',
                            textDecoration: 'none'
                        }}>
                            YourApp
                        </Link>
                    </div>

                    {/* Icon */}
                    <div style={{
                        width: '64px',
                        height: '64px',
                        margin: '0 auto 24px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: status === 'verifying' ? '#f3f4f6' : status === 'success' ? '#f0fdf4' : '#fef2f2'
                    }}>
                        {status === 'verifying' && (
                            <div style={{
                                width: '32px',
                                height: '32px',
                                border: '3px solid #e5e7eb',
                                borderTopColor: '#3b82f6',
                                borderRadius: '50%',
                                animation: 'spin 1s linear infinite'
                            }} />
                        )}
                        {status === 'success' && (
                            <CheckCircleIcon style={{ width: '40px', height: '40px', color: '#16a34a' }} />
                        )}
                        {status === 'error' && (
                            <XCircleIcon style={{ width: '40px', height: '40px', color: '#dc2626' }} />
                        )}
                    </div>

                    {/* Title */}
                    <h2 style={{
                        fontSize: '20px',
                        fontWeight: 'bold',
                        marginBottom: '8px',
                        color: status === 'verifying' ? '#374151' : status === 'success' ? '#16a34a' : '#dc2626'
                    }}>
                        {status === 'verifying' && 'Verifying Email'}
                        {status === 'success' && 'Verification Successful'}
                        {status === 'error' && 'Verification Failed'}
                    </h2>

                    {/* Message */}
                    <p style={{
                        fontSize: '14px',
                        color: '#6b7280',
                        marginBottom: '24px'
                    }}>
                        {message}
                    </p>

                    {/* Loading indicator */}
                    {loading && (
                        <p style={{
                            fontSize: '13px',
                            color: '#9ca3af',
                            marginBottom: '16px'
                        }}>
                            Please wait...
                        </p>
                    )}

                    {/* Action buttons */}
                    {!loading && (
                        <>
                            <button
                                onClick={() => navigate('/auth/login')}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    backgroundColor: status === 'success' ? '#16a34a' : '#2563eb',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '14px',
                                    fontWeight: '500',
                                    cursor: 'pointer',
                                    marginBottom: '12px'
                                }}
                            >
                                Go to Login
                            </button>

                            {status === 'error' && (
                                <Link to="/auth/forgot-password" style={{
                                    display: 'block',
                                    fontSize: '14px',
                                    color: '#2563eb',
                                    textDecoration: 'none',
                                    marginTop: '8px'
                                }}>
                                    Resend verification email?
                                </Link>
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* Add spin animation */}
            <style>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </>
    );
};

export default VerifyEmail;