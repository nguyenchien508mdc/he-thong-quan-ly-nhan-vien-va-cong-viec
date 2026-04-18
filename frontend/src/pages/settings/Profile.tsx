import React, { useState, useEffect } from 'react';
import { useApp } from '@/hooks/useApp';
import { useNavigate } from 'react-router-dom';
import {
    UserIcon,
    EnvelopeIcon,
    PhoneIcon,
    MapPinIcon,
    BriefcaseIcon,
    BanknotesIcon,
    AcademicCapIcon,
    CalendarIcon,
    ChartBarIcon,
    ShieldCheckIcon,
    PencilSquareIcon,
    CheckBadgeIcon
} from '@heroicons/react/24/outline';
import { AuthAPI, EmployeeAPI } from '@/api';
import ToastNotification from '@/components/common/ToastNotification';
import { useCurrentUser, useAuth } from '@/hooks/useAuth';
import { Helmet } from 'react-helmet-async';

const Profile: React.FC = () => {
    const { t, theme } = useApp();
    const navigate = useNavigate();
    const { user, loading: userLoading, isAuthenticated } = useCurrentUser();
    const { employee } = useAuth();

    const [formDataUser, setFormDataUser] = useState({
        full_name: '',
        email: '',
        username: '',
    });

    const [formDataEmployee, setFormEmployee] = useState({
        phone: '',
        address: '',
        bank_account: '',
        bank_name: '',
        notes: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        skills: '',
        certificates: '',
        avatar_url: '',
        employee_code: '',
        full_name: '',
        email: '',
        gender: '',
        birth_date: '',
        identity_number: '',
        position: '',
        job_title: '',
        level: '',
        department_id: 0,
        department_name: '',
        manager_id: null as number | null,
        hire_date: '',
        probation_end_date: '',
        contract_type: '',
        contract_end_date: '',
        salary: 0,
        tax_code: '',
        status: '',
        created_by: null as string | null,
        created_at: '',
        updated_at: '',
        user_account: {
            username: '',
            role: '',
            last_login: null as string | null
        },
        stats: {
            total_tasks: 0,
            completed_tasks: 0,
            pending_tasks: 0,
            overdue_tasks: 0,
            pending_leaves: 0,
            approved_leaves: 0
        }
    });

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
    const [activeTab, setActiveTab] = useState('personal');

    useEffect(() => {
        if (!isAuthenticated && !userLoading) {
            navigate('/auth/login');
        } else if (user) {
            setFormDataUser({
                full_name: user.full_name || '',
                email: user.email || '',
                username: user.username || '',
            });
        }
    }, [isAuthenticated, user, userLoading, navigate]);

    useEffect(() => {
        if (!isAuthenticated && !userLoading) {
            navigate('/auth/login');
        } else if (user?.employee_id) {
            const fetchEmployee = async () => {
                try {
                    const response: any = employee;
                    if (response.success && response.data) {
                        setFormEmployee({
                            phone: response.data.phone || '',
                            address: response.data.address || '',
                            bank_account: response.data.bank_account || '',
                            bank_name: response.data.bank_name || '',
                            notes: response.data.notes || '',
                            emergency_contact_name: response.data.emergency_contact_name || '',
                            emergency_contact_phone: response.data.emergency_contact_phone || '',
                            skills: response.data.skills || '',
                            certificates: response.data.certificates || '',
                            avatar_url: response.data.avatar_url || '',
                            employee_code: response.data.employee_code || '',
                            full_name: response.data.full_name || '',
                            email: response.data.email || '',
                            gender: response.data.gender || '',
                            birth_date: response.data.birth_date || '',
                            identity_number: response.data.identity_number || '',
                            position: response.data.position || '',
                            job_title: response.data.job_title || '',
                            level: response.data.level || '',
                            department_id: response.data.department_id || 0,
                            department_name: response.data.department_name || '',
                            manager_id: response.data.manager_id || null,
                            hire_date: response.data.hire_date || '',
                            probation_end_date: response.data.probation_end_date || '',
                            contract_type: response.data.contract_type || '',
                            contract_end_date: response.data.contract_end_date || '',
                            salary: response.data.salary || 0,
                            tax_code: response.data.tax_code || '',
                            status: response.data.status || '',
                            created_by: response.data.created_by || null,
                            created_at: response.data.created_at || '',
                            updated_at: response.data.updated_at || '',
                            user_account: response.data.user_account || {
                                username: '',
                                role: '',
                                last_login: null
                            },
                            stats: response.data.stats || {
                                total_tasks: 0,
                                completed_tasks: 0,
                                pending_tasks: 0,
                                overdue_tasks: 0,
                                pending_leaves: 0,
                                approved_leaves: 0
                            }
                        });
                    }
                } catch (error) {
                    console.error('Error fetching employee data:', error);
                }
            };

            fetchEmployee();
        }
    }, [user, userLoading, isAuthenticated, navigate, employee]);

    const handleChangeUser = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormDataUser((prev) => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    };

    const handleChangeEmployee = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const editableFields = [
            'phone', 'address', 'bank_account', 'bank_name', 'notes',
            'emergency_contact_name', 'emergency_contact_phone', 'skills',
            'certificates', 'avatar_url'
        ];
        if (editableFields.includes(name)) {
            setFormEmployee((prev) => ({ ...prev, [name]: value }));
            if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
        }
    };

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!formDataUser.full_name) newErrors.full_name = t('fullNameRequired');
        if (!formDataUser.email) {
            newErrors.email = t('emailRequired');
        } else if (!/\S+@\S+\.\S+/.test(formDataUser.email)) {
            newErrors.email = t('invalidEmail');
        }
        if (!formDataUser.username) newErrors.username = t('usernameRequired');
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmitUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!validateForm()) return;

        setLoading(true);
        try {
            await AuthAPI.updateProfile(formDataUser);
            setToastMessage(t('profileUpdateSuccess'));
            setToastType('success');
            setToastVisible(true);
        } catch (error: any) {
            setToastMessage(error.response?.data?.message || t('profileUpdateFailed'));
            setToastType('error');
            setToastVisible(true);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitEmployee = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setLoading(true);

            const updatedData = {
                phone: formDataEmployee.phone,
                address: formDataEmployee.address,
                bank_account: formDataEmployee.bank_account,
                bank_name: formDataEmployee.bank_name,
                notes: formDataEmployee.notes,
                emergency_contact_name: formDataEmployee.emergency_contact_name,
                emergency_contact_phone: formDataEmployee.emergency_contact_phone,

                // ✅ FIX HERE
                skills: formDataEmployee.skills
                    ? formDataEmployee.skills
                        .split(",")
                        .map((s: string) => s.trim())
                        .filter(Boolean)
                    : [],

                certificates: formDataEmployee.certificates
                    ? formDataEmployee.certificates
                        .split(",")
                        .map((c: string) => c.trim())
                        .filter(Boolean)
                    : [],

                avatar_url: formDataEmployee.avatar_url,
            };

            if (user?.employee_id) {
                await EmployeeAPI.updateEmployee(
                    user.employee_id.toString(),
                    updatedData
                );

                setToastMessage(t("employeeUpdateSuccess"));
                setToastType("success");
                setToastVisible(true);
            }
        } catch (error: any) {
            setToastMessage(
                error.response?.data?.message || t("employeeUpdateFailed")
            );
            setToastType("error");
            setToastVisible(true);
        } finally {
            setLoading(false);
        }
    };

    if (userLoading || !isAuthenticated) return null;

    const genderOptions = [
        { value: 'male', label: t('male') },
        { value: 'female', label: t('female') },
        { value: 'other', label: t('other') }
    ];

    const statusOptions = [
        { value: 'active', label: t('active'), color: '#10b981' },
        { value: 'inactive', label: t('inactive'), color: '#6b7280' },
        { value: 'on_leave', label: t('onLeave'), color: '#f59e0b' },
        { value: 'terminated', label: t('terminated'), color: '#ef4444' }
    ];

    const levelOptions = [
        { value: 'intern', label: t('intern') },
        { value: 'junior', label: t('junior') },
        { value: 'senior', label: t('senior') },
        { value: 'expert', label: t('expert') },
        { value: 'manager', label: t('manager') }
    ];

    const currentStatus = statusOptions.find(o => o.value === formDataEmployee.status);

    return (
        <>
            <Helmet>
                <title>{t('profileSettings')} | YourApp</title>
            </Helmet>

            <div className="profile-container">
                <style>{`
                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }

                    .profile-container {
                        min-height: 100vh;
                        background: ${theme === 'dark' ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : '#f5f7fa'};
                        padding: 2rem;
                    }

                    .profile-wrapper {
                        max-width: 1400px;
                        margin: 0 auto;
                    }

                    /* Profile Header */
                    .profile-header {
                        background: ${theme === 'dark' ? '#1f2937' : 'white'};
                        border-radius: 1rem;
                        padding: 2rem;
                        margin-bottom: 2rem;
                        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                        display: flex;
                        align-items: center;
                        gap: 2rem;
                        flex-wrap: wrap;
                    }

                    .avatar-section {
                        position: relative;
                    }

                    .avatar {
                        width: 120px;
                        height: 120px;
                        border-radius: 50%;
                        object-fit: cover;
                        border: 4px solid ${theme === 'dark' ? '#4a5568' : '#e2e8f0'};
                    }

                    .avatar-placeholder {
                        width: 120px;
                        height: 120px;
                        border-radius: 50%;
                        background: ${theme === 'dark' ? '#374151' : '#e2e8f0'};
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    }

                    .avatar-placeholder svg {
                        width: 60px;
                        height: 60px;
                        color: ${theme === 'dark' ? '#6b7280' : '#94a3b8'};
                    }

                    .profile-info {
                        flex: 1;
                    }

                    .profile-name {
                        font-size: 2rem;
                        font-weight: bold;
                        color: ${theme === 'dark' ? '#f3f4f6' : '#1f2937'};
                        margin-bottom: 0.5rem;
                    }

                    .profile-role {
                        display: inline-block;
                        padding: 0.25rem 1rem;
                        background: ${theme === 'dark' ? '#374151' : '#e0e7ff'};
                        color: ${theme === 'dark' ? '#60a5fa' : '#4f46e5'};
                        border-radius: 9999px;
                        font-size: 0.875rem;
                        font-weight: 500;
                        margin-bottom: 1rem;
                    }

                    .profile-meta {
                        display: flex;
                        gap: 1.5rem;
                        flex-wrap: wrap;
                    }

                    .meta-item {
                        display: flex;
                        align-items: center;
                        gap: 0.5rem;
                        color: ${theme === 'dark' ? '#9ca3af' : '#6b7280'};
                        font-size: 0.875rem;
                    }

                    .meta-item svg {
                        width: 18px;
                        height: 18px;
                    }

                    .status-badge {
                        display: inline-flex;
                        align-items: center;
                        gap: 0.5rem;
                        padding: 0.25rem 0.75rem;
                        background: ${currentStatus?.color}20;
                        color: ${currentStatus?.color};
                        border-radius: 9999px;
                        font-size: 0.875rem;
                        font-weight: 500;
                    }

                    /* Tabs */
                    .profile-tabs {
                        display: flex;
                        gap: 0.5rem;
                        background: ${theme === 'dark' ? '#1f2937' : 'white'};
                        border-radius: 0.75rem;
                        padding: 0.5rem;
                        margin-bottom: 2rem;
                        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                    }

                    .tab-button {
                        flex: 1;
                        padding: 0.75rem 1.5rem;
                        border: none;
                        background: transparent;
                        color: ${theme === 'dark' ? '#9ca3af' : '#6b7280'};
                        font-size: 0.875rem;
                        font-weight: 500;
                        border-radius: 0.5rem;
                        cursor: pointer;
                        transition: all 0.3s;
                    }

                    .tab-button:hover {
                        background: ${theme === 'dark' ? '#374151' : '#f3f4f6'};
                    }

                    .tab-button.active {
                        background: ${theme === 'dark' ? '#3b82f6' : '#4f46e5'};
                        color: white;
                    }

                    /* Cards */
                    .profile-card {
                        background: ${theme === 'dark' ? '#1f2937' : 'white'};
                        border-radius: 1rem;
                        padding: 2rem;
                        margin-bottom: 2rem;
                        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
                    }

                    .card-title {
                        display: flex;
                        align-items: center;
                        gap: 0.75rem;
                        font-size: 1.25rem;
                        font-weight: 600;
                        color: ${theme === 'dark' ? '#f3f4f6' : '#1f2937'};
                        margin-bottom: 1.5rem;
                        padding-bottom: 0.75rem;
                        border-bottom: 2px solid ${theme === 'dark' ? '#374151' : '#e5e7eb'};
                    }

                    .card-title svg {
                        width: 24px;
                        height: 24px;
                        color: ${theme === 'dark' ? '#60a5fa' : '#4f46e5'};
                    }

                    /* Form Grid */
                    .form-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
                        gap: 1.5rem;
                    }

                    .form-group {
                        display: flex;
                        flex-direction: column;
                        gap: 0.5rem;
                    }

                    .form-group label {
                        font-size: 0.875rem;
                        font-weight: 500;
                        color: ${theme === 'dark' ? '#d1d5db' : '#374151'};
                    }

                    .form-group input,
                    .form-group select,
                    .form-group textarea {
                        padding: 0.625rem 0.875rem;
                        border: 1px solid ${theme === 'dark' ? '#374151' : '#d1d5db'};
                        border-radius: 0.5rem;
                        background: ${theme === 'dark' ? '#374151' : 'white'};
                        color: ${theme === 'dark' ? '#f3f4f6' : '#1f2937'};
                        font-size: 0.875rem;
                        transition: all 0.3s;
                    }

                    .form-group input:focus,
                    .form-group select:focus,
                    .form-group textarea:focus {
                        outline: none;
                        border-color: ${theme === 'dark' ? '#60a5fa' : '#4f46e5'};
                        ring: 2px solid ${theme === 'dark' ? '#60a5fa' : '#4f46e5'}20;
                    }

                    .readonly-field {
                        padding: 0.625rem 0.875rem;
                        background: ${theme === 'dark' ? '#374151' : '#f3f4f6'};
                        border: 1px solid ${theme === 'dark' ? '#4a5568' : '#e5e7eb'};
                        border-radius: 0.5rem;
                        color: ${theme === 'dark' ? '#9ca3af' : '#6b7280'};
                        font-size: 0.875rem;
                    }

                    /* Stats Grid */
                    .stats-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 1rem;
                        margin-top: 1rem;
                    }

                    .stat-card {
                        padding: 1rem;
                        background: ${theme === 'dark' ? '#374151' : '#f9fafb'};
                        border-radius: 0.75rem;
                        text-align: center;
                    }

                    .stat-value {
                        font-size: 1.5rem;
                        font-weight: bold;
                        color: ${theme === 'dark' ? '#60a5fa' : '#4f46e5'};
                        margin-bottom: 0.25rem;
                    }

                    .stat-label {
                        font-size: 0.75rem;
                        color: ${theme === 'dark' ? '#9ca3af' : '#6b7280'};
                    }

                    /* Buttons */
                    .button-group {
                        display: flex;
                        gap: 1rem;
                        margin-top: 2rem;
                        justify-content: flex-end;
                    }

                    .btn-primary {
                        padding: 0.625rem 1.5rem;
                        background: ${theme === 'dark' ? '#3b82f6' : '#4f46e5'};
                        color: white;
                        border: none;
                        border-radius: 0.5rem;
                        font-size: 0.875rem;
                        font-weight: 500;
                        cursor: pointer;
                        transition: all 0.3s;
                        display: inline-flex;
                        align-items: center;
                        gap: 0.5rem;
                    }

                    .btn-primary:hover {
                        background: ${theme === 'dark' ? '#2563eb' : '#4338ca'};
                        transform: translateY(-1px);
                    }

                    .btn-primary:disabled {
                        opacity: 0.5;
                        cursor: not-allowed;
                    }

                    .btn-secondary {
                        padding: 0.625rem 1.5rem;
                        background: ${theme === 'dark' ? '#4b5563' : '#6b7280'};
                        color: white;
                        border: none;
                        border-radius: 0.5rem;
                        font-size: 0.875rem;
                        font-weight: 500;
                        cursor: pointer;
                        transition: all 0.3s;
                    }

                    .btn-secondary:hover {
                        background: ${theme === 'dark' ? '#374151' : '#4b5563'};
                    }

                    .error-text {
                        color: #ef4444;
                        font-size: 0.75rem;
                        margin-top: 0.25rem;
                    }

                    @media (max-width: 768px) {
                        .profile-container {
                            padding: 1rem;
                        }
                        
                        .profile-header {
                            flex-direction: column;
                            text-align: center;
                        }
                        
                        .profile-meta {
                            justify-content: center;
                        }
                        
                        .form-grid {
                            grid-template-columns: 1fr;
                        }
                    }
                `}</style>

                <div className="profile-wrapper">
                    {/* Header */}
                    <div className="profile-header">
                        <div className="avatar-section">
                            {formDataEmployee.avatar_url ? (
                                <img src={formDataEmployee.avatar_url} alt="Avatar" className="avatar" />
                            ) : (
                                <div className="avatar-placeholder">
                                    <UserIcon />
                                </div>
                            )}
                        </div>
                        <div className="profile-info">
                            <h1 className="profile-name">{formDataEmployee.full_name || formDataUser.full_name}</h1>
                            <div className="profile-role">{formDataEmployee.position || t('employee')}</div>
                            <div className="profile-meta">
                                <div className="meta-item">
                                    <EnvelopeIcon />
                                    <span>{formDataEmployee.email || formDataUser.email}</span>
                                </div>
                                {formDataEmployee.phone && (
                                    <div className="meta-item">
                                        <PhoneIcon />
                                        <span>{formDataEmployee.phone}</span>
                                    </div>
                                )}
                                {formDataEmployee.department_name && (
                                    <div className="meta-item">
                                        <BriefcaseIcon />
                                        <span>{formDataEmployee.department_name}</span>
                                    </div>
                                )}
                                <div className="status-badge">
                                    <CheckBadgeIcon />
                                    <span>{currentStatus?.label || formDataEmployee.status}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="profile-tabs">
                        <button
                            className={`tab-button ${activeTab === 'personal' ? 'active' : ''}`}
                            onClick={() => setActiveTab('personal')}
                        >
                            {t('personalInfo')}
                        </button>
                        <button
                            className={`tab-button ${activeTab === 'work' ? 'active' : ''}`}
                            onClick={() => setActiveTab('work')}
                        >
                            {t('workInfo')}
                        </button>
                        <button
                            className={`tab-button ${activeTab === 'financial' ? 'active' : ''}`}
                            onClick={() => setActiveTab('financial')}
                        >
                            {t('financialInfo')}
                        </button>
                        <button
                            className={`tab-button ${activeTab === 'skills' ? 'active' : ''}`}
                            onClick={() => setActiveTab('skills')}
                        >
                            {t('skills')}
                        </button>
                    </div>

                    {/* Account Information */}
                    <form onSubmit={handleSubmitUser}>
                        <div className="profile-card">
                            <div className="card-title">
                                <ShieldCheckIcon />
                                <span>{t('accountInformation')}</span>
                            </div>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>{t('fullName')} *</label>
                                    <input
                                        type="text"
                                        name="full_name"
                                        value={formDataUser.full_name}
                                        onChange={handleChangeUser}
                                    />
                                    {errors.full_name && <div className="error-text">{errors.full_name}</div>}
                                </div>
                                <div className="form-group">
                                    <label>{t('email')} *</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formDataUser.email}
                                        onChange={handleChangeUser}
                                    />
                                    {errors.email && <div className="error-text">{errors.email}</div>}
                                </div>
                                <div className="form-group">
                                    <label>{t('username')}</label>
                                    <input
                                        type="text"
                                        name="username"
                                        value={formDataUser.username}
                                        onChange={handleChangeUser}
                                    />
                                    {errors.username && <div className="error-text">{errors.username}</div>}
                                </div>
                                <div className="form-group">
                                    <label>{t('role')}</label>
                                    <div className="readonly-field">{formDataEmployee.user_account.role || t('employee')}</div>
                                </div>
                            </div>
                            <div className="button-group">
                                <button type="submit" className="btn-primary" disabled={loading}>
                                    <PencilSquareIcon style={{ width: '16px', height: '16px' }} />
                                    {loading ? t('saving') : t('saveChanges')}
                                </button>
                            </div>
                        </div>
                    </form>

                    {user?.employee_id && (
                        <form onSubmit={handleSubmitEmployee}>
                            {/* Personal Information Tab */}
                            {activeTab === 'personal' && (
                                <>
                                    <div className="profile-card">
                                        <div className="card-title">
                                            <UserIcon />
                                            <span>{t('basicInformation')}</span>
                                        </div>
                                        <div className="form-grid">
                                            <div className="form-group">
                                                <label>{t('employeeCode')}</label>
                                                <div className="readonly-field">{formDataEmployee.employee_code}</div>
                                            </div>
                                            <div className="form-group">
                                                <label>{t('gender')}</label>
                                                <div className="readonly-field">
                                                    {genderOptions.find(o => o.value === formDataEmployee.gender)?.label || formDataEmployee.gender || '—'}
                                                </div>
                                            </div>
                                            <div className="form-group">
                                                <label>{t('birthDate')}</label>
                                                <div className="readonly-field">{formDataEmployee.birth_date || '—'}</div>
                                            </div>
                                            <div className="form-group">
                                                <label>{t('identityNumber')}</label>
                                                <div className="readonly-field">{formDataEmployee.identity_number || '—'}</div>
                                            </div>
                                            <div className="form-group">
                                                <label>{t('phone')}</label>
                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    value={formDataEmployee.phone}
                                                    onChange={handleChangeEmployee}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label>{t('address')}</label>
                                                <textarea
                                                    name="address"
                                                    value={formDataEmployee.address}
                                                    onChange={handleChangeEmployee}
                                                    rows={3}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label>{t('emergencyContactName')}</label>
                                                <input
                                                    type="text"
                                                    name="emergency_contact_name"
                                                    value={formDataEmployee.emergency_contact_name}
                                                    onChange={handleChangeEmployee}
                                                />
                                            </div>
                                            <div className="form-group">
                                                <label>{t('emergencyContactPhone')}</label>
                                                <input
                                                    type="tel"
                                                    name="emergency_contact_phone"
                                                    value={formDataEmployee.emergency_contact_phone}
                                                    onChange={handleChangeEmployee}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Statistics */}
                                    <div className="profile-card">
                                        <div className="card-title">
                                            <ChartBarIcon />
                                            <span>{t('statistics')}</span>
                                        </div>
                                        <div className="stats-grid">
                                            <div className="stat-card">
                                                <div className="stat-value">{formDataEmployee.stats.total_tasks}</div>
                                                <div className="stat-label">{t('totalTasks')}</div>
                                            </div>
                                            <div className="stat-card">
                                                <div className="stat-value">{formDataEmployee.stats.completed_tasks}</div>
                                                <div className="stat-label">{t('completedTasks')}</div>
                                            </div>
                                            <div className="stat-card">
                                                <div className="stat-value">{formDataEmployee.stats.pending_tasks}</div>
                                                <div className="stat-label">{t('pendingTasks')}</div>
                                            </div>
                                            <div className="stat-card">
                                                <div className="stat-value">{formDataEmployee.stats.overdue_tasks}</div>
                                                <div className="stat-label">{t('overdueTasks')}</div>
                                            </div>
                                            <div className="stat-card">
                                                <div className="stat-value">{formDataEmployee.stats.pending_leaves}</div>
                                                <div className="stat-label">{t('pendingLeaves')}</div>
                                            </div>
                                            <div className="stat-card">
                                                <div className="stat-value">{formDataEmployee.stats.approved_leaves}</div>
                                                <div className="stat-label">{t('approvedLeaves')}</div>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* Work Information Tab */}
                            {activeTab === 'work' && (
                                <div className="profile-card">
                                    <div className="card-title">
                                        <BriefcaseIcon />
                                        <span>{t('workInformation')}</span>
                                    </div>
                                    <div className="form-grid">
                                        <div className="form-group">
                                            <label>{t('position')}</label>
                                            <div className="readonly-field">{formDataEmployee.position || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('jobTitle')}</label>
                                            <div className="readonly-field">{formDataEmployee.job_title || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('level')}</label>
                                            <div className="readonly-field">
                                                {levelOptions.find(o => o.value === formDataEmployee.level)?.label || formDataEmployee.level || '—'}
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('department')}</label>
                                            <div className="readonly-field">{formDataEmployee.department_name || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('managerId')}</label>
                                            <div className="readonly-field">{formDataEmployee.manager_id || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('status')}</label>
                                            <div className="readonly-field">
                                                {statusOptions.find(o => o.value === formDataEmployee.status)?.label || formDataEmployee.status || '—'}
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('hireDate')}</label>
                                            <div className="readonly-field">{formDataEmployee.hire_date || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('probationEndDate')}</label>
                                            <div className="readonly-field">{formDataEmployee.probation_end_date || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('contractType')}</label>
                                            <div className="readonly-field">{formDataEmployee.contract_type || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('contractEndDate')}</label>
                                            <div className="readonly-field">{formDataEmployee.contract_end_date || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('notes')}</label>
                                            <textarea
                                                name="notes"
                                                value={formDataEmployee.notes}
                                                onChange={handleChangeEmployee}
                                                rows={3}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Financial Information Tab */}
                            {activeTab === 'financial' && (
                                <div className="profile-card">
                                    <div className="card-title">
                                        <BanknotesIcon />
                                        <span>{t('financialInfo')}</span>
                                    </div>
                                    <div className="form-grid">
                                        <div className="form-group">
                                            <label>{t('salary')}</label>
                                            <div className="readonly-field">
                                                {formDataEmployee.salary?.toLocaleString()} {t('vnd')}
                                            </div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('taxCode')}</label>
                                            <div className="readonly-field">{formDataEmployee.tax_code || '—'}</div>
                                        </div>
                                        <div className="form-group">
                                            <label>{t('bankAccount')}</label>
                                            <input
                                                type="text"
                                                name="bank_account"
                                                value={formDataEmployee.bank_account}
                                                onChange={handleChangeEmployee}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>{t('bankName')}</label>
                                            <input
                                                type="text"
                                                name="bank_name"
                                                value={formDataEmployee.bank_name}
                                                onChange={handleChangeEmployee}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Skills Tab */}
                            {activeTab === 'skills' && (
                                <div className="profile-card">
                                    <div className="card-title">
                                        <AcademicCapIcon />
                                        <span>{t('skillsAndCertificates')}</span>
                                    </div>
                                    <div className="form-grid">
                                        <div className="form-group">
                                            <label>{t('skills')}</label>
                                            <textarea
                                                name="skills"
                                                value={formDataEmployee.skills}
                                                onChange={handleChangeEmployee}
                                                placeholder={t('enterSkills')}
                                                rows={4}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>{t('certificates')}</label>
                                            <textarea
                                                name="certificates"
                                                value={formDataEmployee.certificates}
                                                onChange={handleChangeEmployee}
                                                placeholder={t('enterCertificates')}
                                                rows={4}
                                            />
                                        </div>
                                        <div className="form-group">
                                            <label>{t('avatarUrl')}</label>
                                            <input
                                                type="text"
                                                name="avatar_url"
                                                value={formDataEmployee.avatar_url}
                                                onChange={handleChangeEmployee}
                                                placeholder={t('enterAvatarUrl')}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* System Information */}
                            <div className="profile-card">
                                <div className="card-title">
                                    <CalendarIcon />
                                    <span>{t('systemInformation')}</span>
                                </div>
                                <div className="form-grid">
                                    <div className="form-group">
                                        <label>{t('createdBy')}</label>
                                        <div className="readonly-field">{formDataEmployee.created_by || '—'}</div>
                                    </div>
                                    <div className="form-group">
                                        <label>{t('createdAt')}</label>
                                        <div className="readonly-field">{formDataEmployee.created_at || '—'}</div>
                                    </div>
                                    <div className="form-group">
                                        <label>{t('updatedAt')}</label>
                                        <div className="readonly-field">{formDataEmployee.updated_at || '—'}</div>
                                    </div>
                                    <div className="form-group">
                                        <label>{t('lastLogin')}</label>
                                        <div className="readonly-field">{formDataEmployee.user_account.last_login || '—'}</div>
                                    </div>
                                </div>
                            </div>

                            <div className="button-group">
                                <button type="submit" className="btn-primary" disabled={loading}>
                                    <PencilSquareIcon style={{ width: '16px', height: '16px' }} />
                                    {loading ? t('saving') : t('saveEmployeeChanges')}
                                </button>
                                <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
                                    {t('goBack')}
                                </button>
                            </div>
                        </form>
                    )}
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

export default Profile;