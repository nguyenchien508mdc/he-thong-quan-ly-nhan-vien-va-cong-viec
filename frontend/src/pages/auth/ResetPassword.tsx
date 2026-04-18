// frontend/src/pages/auth/ResetPassword.tsx
import React, { useState } from 'react';
import { resetPassword } from '@/api/auth.api';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import type { ResetPasswordDTO } from '@/types';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { Helmet } from 'react-helmet-async';

const ResetPassword: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const token = searchParams.get('token') || '';

    const [form, setForm] = useState<ResetPasswordDTO>({
        token,
        new_password: '',
        confirm_password: ''
    });

    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (form.new_password !== form.confirm_password) {
            setError('Passwords do not match');
            return;
        }

        if (form.new_password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setLoading(true);
        try {
            await resetPassword({
                token: form.token,
                new_password: form.new_password,
                confirm_password: form.confirm_password,
            });
            setSuccess('Password reset successfully! Redirecting to login...');
            setTimeout(() => navigate('/auth/login'), 2000);
        } catch (err: any) {
            setError(err.response?.data?.message || 'Reset failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    // Kiểm tra nếu không có token
    if (!token) {
        return (
            <>
                <Helmet>
                    <title>Invalid Reset Link | YourApp</title>
                    <meta name="robots" content="noindex, follow" />
                </Helmet>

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
                        <div style={{
                            width: '48px',
                            height: '48px',
                            backgroundColor: '#fee2e2',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 16px'
                        }}>
                            <span style={{ fontSize: '24px' }}>⚠️</span>
                        </div>
                        <h2 style={{
                            fontSize: '20px',
                            fontWeight: 'bold',
                            marginBottom: '8px',
                            color: '#111827'
                        }}>
                            Invalid Reset Link
                        </h2>
                        <p style={{
                            fontSize: '14px',
                            color: '#6b7280',
                            marginBottom: '20px'
                        }}>
                            The password reset link is invalid or has expired.
                        </p>
                        <Link to="/auth/forgot-password" style={{
                            display: 'inline-block',
                            padding: '8px 16px',
                            backgroundColor: '#2563eb',
                            color: 'white',
                            textDecoration: 'none',
                            borderRadius: '6px',
                            fontSize: '14px',
                            fontWeight: '500'
                        }}>
                            Request New Reset Link
                        </Link>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Helmet>
                <title>Reset Password | YourApp</title>
                <meta name="description" content="Create a new password for your account" />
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
                {/* Main reset box */}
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
                        Create new password
                    </h2>

                    <p style={{
                        textAlign: 'center',
                        fontSize: '14px',
                        color: '#6b7280',
                        marginBottom: '24px'
                    }}>
                        Please enter your new password below
                    </p>

                    {/* Form */}
                    <form onSubmit={handleSubmit}>
                        {/* New Password */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{
                                display: 'block',
                                fontSize: '14px',
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '4px'
                            }}>
                                New Password
                            </label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showNewPassword ? "text" : "password"}
                                    name="new_password"
                                    value={form.new_password}
                                    onChange={handleChange}
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        paddingRight: '36px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                                    placeholder="Enter new password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                    style={{
                                        position: 'absolute',
                                        right: '8px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        padding: '4px'
                                    }}
                                >
                                    {showNewPassword ? (
                                        <EyeSlashIcon style={{ width: '16px', height: '16px', color: '#9ca3af' }} />
                                    ) : (
                                        <EyeIcon style={{ width: '16px', height: '16px', color: '#9ca3af' }} />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div style={{ marginBottom: '20px' }}>
                            <label style={{
                                display: 'block',
                                fontSize: '14px',
                                fontWeight: '500',
                                color: '#374151',
                                marginBottom: '4px'
                            }}>
                                Confirm New Password
                            </label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    name="confirm_password"
                                    value={form.confirm_password}
                                    onChange={handleChange}
                                    style={{
                                        width: '100%',
                                        padding: '8px 12px',
                                        paddingRight: '36px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px',
                                        fontSize: '14px',
                                        outline: 'none',
                                        boxSizing: 'border-box'
                                    }}
                                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                                    onBlur={(e) => e.target.style.borderColor = '#d1d5db'}
                                    placeholder="Confirm new password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    style={{
                                        position: 'absolute',
                                        right: '8px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        padding: '4px'
                                    }}
                                >
                                    {showConfirmPassword ? (
                                        <EyeSlashIcon style={{ width: '16px', height: '16px', color: '#9ca3af' }} />
                                    ) : (
                                        <EyeIcon style={{ width: '16px', height: '16px', color: '#9ca3af' }} />
                                    )}
                                </button>
                            </div>
                        </div>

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

                        {/* Success Message */}
                        {success && (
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
                                    {success}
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
                            {loading ? 'Resetting...' : 'Reset Password'}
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
                                ← Back to login
                            </Link>
                        </div>
                    </form>
                </div>
            </div>
        </>
    );
};

export default ResetPassword;