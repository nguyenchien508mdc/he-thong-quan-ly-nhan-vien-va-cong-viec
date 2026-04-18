import React, { useState, useEffect } from 'react';
import { useApp } from '@/hooks/useApp';
import { useNavigate, Link } from 'react-router-dom';
import { EyeIcon, EyeSlashIcon, KeyIcon } from '@heroicons/react/24/outline';
import { AuthAPI } from '@/api';
import ToastNotification from '@/components/common/ToastNotification';
import { Helmet } from 'react-helmet-async';
import { useCurrentUser } from '@/hooks/useAuth';

const ChangePassword: React.FC = () => {
    const { t, theme } = useApp();
    const navigate = useNavigate();

    // Lấy thông tin người dùng và trạng thái đăng nhập
    const { user, loading: userLoading, isAuthenticated } = useCurrentUser();

    const [formData, setFormData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
    });
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [showPassword, setShowPassword] = useState(false);
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');

    useEffect(() => {
        if (!isAuthenticated && !userLoading) {
            navigate('/auth/login');
        }
    }, [isAuthenticated, userLoading, navigate]);

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.currentPassword) newErrors.currentPassword = t('currentPasswordRequired');
        if (!formData.newPassword) {
            newErrors.newPassword = t('newPasswordRequired');
        } else if (formData.newPassword.length < 6) {
            newErrors.newPassword = t('passwordMinLength');
        }
        if (!formData.confirmPassword) {
            newErrors.confirmPassword = t('confirmPasswordRequired');
        } else if (formData.newPassword !== formData.confirmPassword) {
            newErrors.confirmPassword = t('passwordsDoNotMatch');
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateForm()) return;

        setLoading(true);
        try {
            await AuthAPI.changePassword({
                current_password: formData.currentPassword,
                new_password: formData.newPassword,
                confirm_password: formData.confirmPassword,
            });

            setToastMessage(t('passwordChangeSuccess'));
            setToastType('success');
            setToastVisible(true);

            setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error: any) {
            setToastMessage(error.response?.data?.message || t('passwordChangeFailed'));
            setToastType('error');
            setToastVisible(true);
        } finally {
            setLoading(false);
        }
    };

    const getPasswordStrength = (password: string) => {
        let score = 0;
        if (password.length >= 8) score++;
        if (password.match(/[a-z]/) && password.match(/[A-Z]/)) score++;
        if (password.match(/[0-9]/)) score++;
        if (password.match(/[^a-zA-Z0-9]/)) score++;

        if (score === 0) return { score: 0, label: t('veryWeak'), color: '#ef4444' };
        if (score === 1) return { score: 25, label: t('weak'), color: '#f59e0b' };
        if (score === 2) return { score: 50, label: t('fair'), color: '#3b82f6' };
        if (score === 3) return { score: 75, label: t('good'), color: '#10b981' };
        return { score: 100, label: t('strong'), color: '#059669' };
    };

    const passwordStrength = getPasswordStrength(formData.newPassword);

    if (userLoading || !isAuthenticated) return null;

    return (
        <>
            <Helmet>
                <title>{t('changePassword')} | YourApp</title>
            </Helmet>

            <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: theme === 'dark' ? '#1f2937' : '#f3f4f6',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16px',
                overflow: 'auto'
            }}>
                <div style={{
                    backgroundColor: theme === 'dark' ? '#111827' : 'white',
                    padding: '32px',
                    borderRadius: '8px',
                    width: '100%',
                    maxWidth: '400px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06)'
                }}>
                    <div style={{ textAlign: 'center', marginBottom: '24px' }}>
                        <KeyIcon style={{ width: '32px', height: '32px', color: theme === 'dark' ? '#f3f4f6' : '#111827', marginBottom: '8px' }} />
                        <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: theme === 'dark' ? '#f3f4f6' : '#111827' }}>
                            {t('changePassword')}
                        </h2>
                    </div>

                    <form onSubmit={handleSubmit}>
                        {/* Current Password */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', color: theme === 'dark' ? '#f3f4f6' : '#374151' }}>
                                {t('currentPassword')} <span style={{ color: '#ef4444' }}>*</span>
                            </label>
                            <input
                                type="password"
                                name="currentPassword"
                                value={formData.currentPassword}
                                onChange={handleChange}
                                placeholder={t('enterCurrentPassword')}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '6px',
                                    outline: 'none',
                                    backgroundColor: theme === 'dark' ? '#1f2937' : 'white',
                                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                    boxSizing: 'border-box'
                                }}
                                required
                            />
                            {errors.currentPassword && <p style={{ color: '#ef4444', fontSize: '12px' }}>{errors.currentPassword}</p>}
                        </div>

                        {/* New Password */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', color: theme === 'dark' ? '#f3f4f6' : '#374151' }}>
                                {t('newPassword')} <span style={{ color: '#ef4444' }}>*</span>
                            </label>
                            <div style={{ position: 'relative' }}>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    name="newPassword"
                                    value={formData.newPassword}
                                    onChange={handleChange}
                                    placeholder={t('enterNewPassword')}
                                    style={{
                                        width: '100%',
                                        padding: '8px 36px 8px 12px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '6px',
                                        outline: 'none',
                                        backgroundColor: theme === 'dark' ? '#1f2937' : 'white',
                                        color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                        boxSizing: 'border-box'
                                    }}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{
                                        position: 'absolute',
                                        top: '50%',
                                        right: '8px',
                                        transform: 'translateY(-50%)',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    {showPassword ? <EyeSlashIcon style={{ width: '18px', height: '18px', color: '#9ca3af' }} /> : <EyeIcon style={{ width: '18px', height: '18px', color: '#9ca3af' }} />}
                                </button>
                            </div>
                            {errors.newPassword && <p style={{ color: '#ef4444', fontSize: '12px' }}>{errors.newPassword}</p>}

                            {formData.newPassword && (
                                <div style={{ marginTop: '8px' }}>
                                    <div style={{ height: '4px', backgroundColor: '#e5e7eb', borderRadius: '2px', overflow: 'hidden' }}>
                                        <div style={{ width: `${passwordStrength.score}%`, height: '100%', backgroundColor: passwordStrength.color, transition: 'width 0.3s' }} />
                                    </div>
                                    <p style={{ fontSize: '12px', color: passwordStrength.color, marginTop: '4px' }}>
                                        {t('passwordStrength')}: {passwordStrength.label}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Confirm Password */}
                        <div style={{ marginBottom: '16px' }}>
                            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px', color: theme === 'dark' ? '#f3f4f6' : '#374151' }}>
                                {t('confirmPassword')} <span style={{ color: '#ef4444' }}>*</span>
                            </label>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder={t('confirmNewPassword')}
                                style={{
                                    width: '100%',
                                    padding: '8px 12px',
                                    border: '1px solid #d1d5db',
                                    borderRadius: '6px',
                                    outline: 'none',
                                    backgroundColor: theme === 'dark' ? '#1f2937' : 'white',
                                    color: theme === 'dark' ? '#f3f4f6' : '#111827',
                                    boxSizing: 'border-box'
                                }}
                                required
                            />
                            {errors.confirmPassword && <p style={{ color: '#ef4444', fontSize: '12px' }}>{errors.confirmPassword}</p>}
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: '100%',
                                padding: '10px',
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
                            {loading ? t('changing') : t('changePassword')}
                        </button>
                    </form>

                    {/* Nút quay lại */}
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        style={{
                            width: '100%',
                            padding: '10px',
                            backgroundColor: '#4b5563',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            fontSize: '14px',
                            fontWeight: '500',
                            cursor: 'pointer',
                            marginBottom: '16px'
                        }}
                    >
                        {t('goBack')}
                    </button>
                </div>
            </div>

            {toastVisible && (
                <ToastNotification
                    message={toastMessage}
                    type={toastType}
                    onClose={() => setToastVisible(false)}
                    duration={5000}
                />
            )}
        </>
    );
};

export default ChangePassword;