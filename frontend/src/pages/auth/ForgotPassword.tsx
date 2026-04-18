// frontend/src/pages/auth/ForgotPassword.tsx
import React, { useState } from 'react';
import { forgotPassword } from '@/api/auth.api';
import { Link } from 'react-router-dom';
import { EnvelopeIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { Helmet } from 'react-helmet-async';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setLoading(true);

        try {
            const res = await forgotPassword({ email });
            setMessage(res.message || 'Password reset link has been sent to your email.');
            setEmail(''); // Clear email after success
        } catch (err: any) {
            setError('If the email exists, you will receive a reset link shortly.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <Helmet>
                <title>Forgot Password | YourApp</title>
                <meta name="description" content="Reset your password by providing your email address" />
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
                {/* Main forgot password box */}
                <div style={{
                    backgroundColor: 'white',
                    padding: '32px',
                    borderRadius: '8px',
                    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
                    width: '100%',
                    maxWidth: '400px',
                    margin: '16px'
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

                    {/* Title */}
                    <h2 style={{
                        textAlign: 'center',
                        fontSize: '24px',
                        fontWeight: 'bold',
                        marginBottom: '8px',
                        color: '#111827'
                    }}>
                        Forgot password?
                    </h2>

                    <p style={{
                        textAlign: 'center',
                        fontSize: '14px',
                        color: '#6b7280',
                        marginBottom: '24px'
                    }}>
                        Enter your email address and we'll send you a link to reset your password.
                    </p>

                    {/* Form */}
                    <form onSubmit={handleSubmit}>
                        {/* Email Field */}
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{
                                display: 'block',
                                fontSize: '14px',
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '4px'
                            }}>
                                Email Address
                            </label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        paddingLeft: '36px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                                    placeholder="you@example.com"
                                    required
                                />
                                <EnvelopeIcon style={{
                                    position: 'absolute',
                                    left: '10px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    width: '16px',
                                    height: '16px',
                                    color: '#9ca3af'
                                }} />
                            </div>
                        </div>

                        {/* Success Message */}
                        {message && (
                            <div style={{
                                backgroundColor: '#f0fdf4',
                                border: '1px solid #bbf7d0',
                                borderRadius: '6px',
                                padding: '12px',
                                marginBottom: '16px'
                            }}>
                                <p style={{
                                    fontSize: '14px',
                                    color: '#16a34a',
                                    margin: 0
                                }}>
                                    {message}
                                </p>
                            </div>
                        )}

                        {/* Error Message */}
                        {error && (
                            <div style={{
                                backgroundColor: '#fef2f2',
                                border: '1px solid #fecaca',
                                borderRadius: '6px',
                                padding: '12px',
                                marginBottom: '16px'
                            }}>
                                <p style={{
                                    fontSize: '14px',
                                    color: '#dc2626',
                                    margin: 0
                                }}>
                                    {error}
                                </p>
                            </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: '100%',
                                padding: '8px 12px',
                                backgroundColor: loading ? '#9ca3af' : '#2563eb',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: loading ? 'not-allowed' : 'pointer',
                                marginBottom: '16px'
                            }}
                        >
                            {loading ? 'Sending...' : 'Send Reset Link'}
                        </button>

                        {/* Back to Login Link */}
                        <div style={{ textAlign: 'center' }}>
                            <Link to="/auth/login" style={{
                                fontSize: '14px',
                                color: '#6b7280',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}>
                                <ArrowLeftIcon style={{ width: '14px', height: '14px' }} />
                                Back to login
                            </Link>
                        </div>
                    </form>

                    {/* Help Text */}
                    <div style={{
                        marginTop: '24px',
                        paddingTop: '24px',
                        borderTop: '1px solid #e5e7eb',
                        textAlign: 'center'
                    }}>
                        <p style={{
                            fontSize: '12px',
                            color: '#9ca3af'
                        }}>
                            We'll send a password reset link to your email address.
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
};

export default ForgotPassword;