// frontend\src\pages\employees\EmployeeEdit.tsx
import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Save,
    User,
    Mail,
    Phone,
    Calendar,
    MapPin,
    Briefcase,
    DollarSign,
    FileText,
    X,
    Plus,
    Upload,
    Image as ImageIcon,
    CheckCircle,
    AlertCircle,
    Building2,
    CreditCard,
    Hash,
    Cake,
    Heart,
    Trash2
} from 'lucide-react';

// APIs
import * as EmployeeAPI from '@/api/employee.api';
import * as DepartmentAPI from '@/api/department.api';

// Types
import type { Employee, Department } from '@/types';

// ============================
// TYPES
// ============================
type EmployeeGender = 'male' | 'female' | 'other';
type ContractType = 'official' | 'probation' | 'parttime' | 'contractor';
type EmployeeStatus = 'active' | 'probation' | 'on_leave' | 'resigned' | 'terminated';

interface EmployeeFormData {
    // Basic Info
    employeeCode: string;
    fullName: string;
    email: string;
    phone: string;
    gender: EmployeeGender;
    birthday: string;
    address: string;

    // Work Info
    departmentId: string;
    position: string;
    managerId: string;
    joinDate: string;

    // Contract & Salary
    contractType: ContractType;
    contractEndDate: string;
    salary: number;
    bankAccount: string;
    bankName: string;
    taxCode: string;

    // Skills & Status
    skills: string[];
    status: EmployeeStatus;

    // Avatar
    avatar?: File;
    avatarUrl?: string;
}

// ============================
// FORM SECTION COMPONENT
// ============================
interface FormSectionProps {
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
}

const FormSection = ({ title, icon, children }: FormSectionProps) => (
    <div className="form-section">
        <div className="form-section-header">
            {icon}
            <h3>{title}</h3>
        </div>
        <div className="form-section-content">
            {children}
        </div>
    </div>
);

// ============================
// MAIN COMPONENT
// ============================
export default function EditEmployee() {
    // const { id } = useParams<{ id: string }>();
    const id = "1";
    const navigate = useNavigate();
    const { isAdmin, isHR } = useUserRole();

    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(true);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
    const [skillInput, setSkillInput] = useState('');
    const [originalAvatarUrl, setOriginalAvatarUrl] = useState<string | null>(null);

    const [formData, setFormData] = useState<EmployeeFormData>({
        employeeCode: '',
        fullName: '',
        email: '',
        phone: '',
        gender: 'male',
        birthday: '',
        address: '',
        departmentId: '',
        position: '',
        managerId: '',
        joinDate: '',
        contractType: 'official',
        contractEndDate: '',
        salary: 0,
        bankAccount: '',
        bankName: '',
        taxCode: '',
        skills: [],
        status: 'active'
    });

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR) {
            navigate('/employees');
        }
    }, [isAdmin, isHR, navigate]);

    // Fetch employee data and departments
    const fetchData = useCallback(async () => {
        if (!id) return;
        setLoadingData(true);
        try {
            const [employeeData, departmentsData]: any[] = await Promise.all([
                EmployeeAPI.getEmployeeById(id.toString()),
                DepartmentAPI.getAllDepartments()
            ]);
            console.log(employeeData, departmentsData);


            // Convert snake_case from server to camelCase for form
            setFormData({
                employeeCode: employeeData.data.employee_code || '',
                fullName: employeeData.data.full_name || '',
                email: employeeData.data.email || '',
                phone: employeeData.data.phone || '',
                gender: employeeData.data.gender || 'male',
                birthday: employeeData.data.birthday ? employeeData.data.birthday.split('T')[0] : '',
                address: employeeData.data.address || '',
                departmentId: employeeData.data.department_id ? String(employeeData.data.department_id) : '',
                position: employeeData.data.position || '',
                managerId: employeeData.data.manager_id ? String(employeeData.data.manager_id) : '',
                joinDate: employeeData.data.join_date ? employeeData.data.join_date.split('T')[0] : '',
                contractType: employeeData.data.contract_type || 'official',
                contractEndDate: employeeData.data.contract_end_date ? employeeData.data.contract_end_date.split('T')[0] : '',
                salary: employeeData.data.salary || 0,
                bankAccount: employeeData.data.bank_account || '',
                bankName: employeeData.data.bank_name || '',
                taxCode: employeeData.data.tax_code || '',
                skills: employeeData.data.skills || [],
                status: employeeData.data.status || 'active'
            });

            if (employeeData.data.avatar_url) {
                setAvatarPreview(employeeData.avatar_url);
                setOriginalAvatarUrl(employeeData.data.avatar_url);
            }

            setDepartments(departmentsData.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
            alert('Không thể tải thông tin nhân viên');
            navigate('/');
        } finally {
            setLoadingData(false);
        }
    }, [id, navigate]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleChange = (field: keyof EmployeeFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) {
                alert('Ảnh không được vượt quá 5MB');
                return;
            }
            if (!file.type.startsWith('image/')) {
                alert('Vui lòng chọn file ảnh');
                return;
            }
            handleChange('avatar', file);
            const reader = new FileReader();
            reader.onloadend = () => setAvatarPreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };

    const handleRemoveAvatar = () => {
        setAvatarPreview(null);
        setOriginalAvatarUrl(null);
        handleChange('avatar', undefined);
    };

    const handleAddSkill = () => {
        if (skillInput.trim() && !formData.skills.includes(skillInput.trim())) {
            handleChange('skills', [...formData.skills, skillInput.trim()]);
            setSkillInput('');
        }
    };

    const handleRemoveSkill = (skill: string) => {
        handleChange('skills', formData.skills.filter(s => s !== skill));
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddSkill();
        }
    };

    const validateForm = (): boolean => {
        if (!formData.employeeCode.trim()) {
            alert('Vui lòng nhập mã nhân viên');
            return false;
        }
        if (!formData.fullName.trim()) {
            alert('Vui lòng nhập họ tên');
            return false;
        }
        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            alert('Email không hợp lệ');
            return false;
        }
        if (formData.phone && !/^[0-9]{10,11}$/.test(formData.phone)) {
            alert('Số điện thoại không hợp lệ (10-11 số)');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;
        if (!id) return;

        setLoading(true);
        try {
            const payload = new FormData();

            // Append all form data (using camelCase as per API expectation)
            Object.entries(formData).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    if (key === 'skills') {
                        payload.append(key, JSON.stringify(value));
                    } else if (key === 'avatar' && value instanceof File) {
                        payload.append(key, value);
                    } else if (key === 'salary') {
                        payload.append(key, String(value));
                    } else {
                        payload.append(key, String(value));
                    }
                }
            });

            // If avatar was removed and no new avatar selected
            if (!avatarPreview && !originalAvatarUrl) {
                payload.append('removeAvatar', 'true');
            }

            await EmployeeAPI.updateEmployee(id, payload as any);
            alert('Cập nhật thông tin nhân viên thành công!');
            navigate(`/employees/${id}`);
        } catch (error: any) {
            console.error('Failed to update employee:', error);
            const message = error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
            alert(message);
        } finally {
            setLoading(false);
        }
    };

    if (loadingData) {
        return (
            <div className="edit-employee-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải thông tin nhân viên...</p>
            </div>
        );
    }

    return (
        <div className="edit-employee-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate(`/employees/${id}`)}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Chỉnh sửa nhân viên</h1>
                        <p>Cập nhật thông tin chi tiết của nhân viên</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="cancel-btn" onClick={() => navigate(`/employees/${id}`)}>
                        Hủy
                    </button>
                    <button className="submit-btn" onClick={handleSubmit} disabled={loading}>
                        {loading ? (
                            <>Đang lưu...</>
                        ) : (
                            <>
                                <Save size={16} />
                                Lưu thay đổi
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Form Content */}
            <div className="form-container">
                {/* Avatar Section */}
                <div className="avatar-section">
                    <div className="avatar-wrapper">
                        {avatarPreview ? (
                            <div className="avatar-with-remove">
                                <img src={avatarPreview} alt="Avatar preview" className="avatar-preview" />
                                <button className="remove-avatar-btn" onClick={handleRemoveAvatar}>
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ) : (
                            <div className="avatar-placeholder">
                                <ImageIcon size={48} />
                                <span>Chưa có ảnh</span>
                            </div>
                        )}
                    </div>
                    <label className="upload-avatar-btn">
                        <Upload size={16} />
                        {avatarPreview ? 'Đổi ảnh đại diện' : 'Tải ảnh đại diện'}
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            hidden
                        />
                    </label>
                    <p className="upload-hint">Hỗ trợ: JPG, PNG, GIF. Tối đa 5MB</p>
                </div>

                {/* Form Fields */}
                <div className="form-sections">
                    {/* Basic Information */}
                    <FormSection title="Thông tin cơ bản" icon={<User size={18} />}>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Mã nhân viên <span className="required">*</span></label>
                                <div className="input-wrapper">
                                    <Hash size={16} />
                                    <input
                                        type="text"
                                        placeholder="NV001"
                                        value={formData.employeeCode}
                                        onChange={(e) => handleChange('employeeCode', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Họ tên <span className="required">*</span></label>
                                <div className="input-wrapper">
                                    <User size={16} />
                                    <input
                                        type="text"
                                        placeholder="Nguyễn Văn A"
                                        value={formData.fullName}
                                        onChange={(e) => handleChange('fullName', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Email</label>
                                <div className="input-wrapper">
                                    <Mail size={16} />
                                    <input
                                        type="email"
                                        placeholder="example@company.com"
                                        value={formData.email}
                                        onChange={(e) => handleChange('email', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Số điện thoại</label>
                                <div className="input-wrapper">
                                    <Phone size={16} />
                                    <input
                                        type="tel"
                                        placeholder="0912345678"
                                        value={formData.phone}
                                        onChange={(e) => handleChange('phone', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Giới tính</label>
                                <div className="radio-group">
                                    <label className="radio-label">
                                        <input
                                            type="radio"
                                            value="male"
                                            checked={formData.gender === 'male'}
                                            onChange={(e) => handleChange('gender', e.target.value as EmployeeGender)}
                                        />
                                        <Heart size={14} />
                                        Nam
                                    </label>
                                    <label className="radio-label">
                                        <input
                                            type="radio"
                                            value="female"
                                            checked={formData.gender === 'female'}
                                            onChange={(e) => handleChange('gender', e.target.value as EmployeeGender)}
                                        />
                                        <Heart size={14} />
                                        Nữ
                                    </label>
                                    <label className="radio-label">
                                        <input
                                            type="radio"
                                            value="other"
                                            checked={formData.gender === 'other'}
                                            onChange={(e) => handleChange('gender', e.target.value as EmployeeGender)}
                                        />
                                        <Heart size={14} />
                                        Khác
                                    </label>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Ngày sinh</label>
                                <div className="input-wrapper">
                                    <Cake size={16} />
                                    <input
                                        type="date"
                                        value={formData.birthday}
                                        onChange={(e) => handleChange('birthday', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="form-group full-width">
                            <label>Địa chỉ</label>
                            <div className="input-wrapper">
                                <MapPin size={16} />
                                <input
                                    type="text"
                                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                                    value={formData.address}
                                    onChange={(e) => handleChange('address', e.target.value)}
                                />
                            </div>
                        </div>
                    </FormSection>

                    {/* Work Information */}
                    <FormSection title="Thông tin công việc" icon={<Briefcase size={18} />}>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Phòng ban</label>
                                <div className="input-wrapper">
                                    <Building2 size={16} />
                                    <select
                                        value={formData.departmentId}
                                        onChange={(e) => handleChange('departmentId', e.target.value)}
                                    >
                                        <option value="">Chọn phòng ban</option>
                                        {departments.map(dept => (
                                            <option key={dept.id} value={dept.id}>{dept.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Chức vụ</label>
                                <div className="input-wrapper">
                                    <Briefcase size={16} />
                                    <input
                                        type="text"
                                        placeholder="Nhân viên / Trưởng phòng ..."
                                        value={formData.position}
                                        onChange={(e) => handleChange('position', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Ngày vào làm</label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.joinDate}
                                        onChange={(e) => handleChange('joinDate', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Trạng thái</label>
                                <div className="input-wrapper">
                                    <CheckCircle size={16} />
                                    <select
                                        value={formData.status}
                                        onChange={(e) => handleChange('status', e.target.value as EmployeeStatus)}
                                    >
                                        <option value="active">Đang làm</option>
                                        <option value="probation">Thử việc</option>
                                        <option value="on_leave">Nghỉ phép</option>
                                        <option value="resigned">Đã nghỉ</option>
                                        <option value="terminated">Bị sa thải</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    {/* Contract & Salary */}
                    <FormSection title="Hợp đồng & Lương" icon={<DollarSign size={18} />}>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Loại hợp đồng</label>
                                <select
                                    value={formData.contractType}
                                    onChange={(e) => handleChange('contractType', e.target.value as ContractType)}
                                    className="form-select"
                                >
                                    <option value="official">Chính thức</option>
                                    <option value="probation">Thử việc</option>
                                    <option value="parttime">Bán thời gian</option>
                                    <option value="contractor">Thầu khoán</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Ngày kết thúc hợp đồng</label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.contractEndDate}
                                        onChange={(e) => handleChange('contractEndDate', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Lương cơ bản</label>
                                <div className="input-wrapper">
                                    <DollarSign size={16} />
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={formData.salary || ''}
                                        onChange={(e) => handleChange('salary', parseFloat(e.target.value))}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Mã số thuế</label>
                                <div className="input-wrapper">
                                    <FileText size={16} />
                                    <input
                                        type="text"
                                        placeholder="Mã số thuế TNCN"
                                        value={formData.taxCode}
                                        onChange={(e) => handleChange('taxCode', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Số tài khoản ngân hàng</label>
                                <div className="input-wrapper">
                                    <CreditCard size={16} />
                                    <input
                                        type="text"
                                        placeholder="Số tài khoản"
                                        value={formData.bankAccount}
                                        onChange={(e) => handleChange('bankAccount', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Ngân hàng</label>
                                <div className="input-wrapper">
                                    <Building2 size={16} />
                                    <input
                                        type="text"
                                        placeholder="Tên ngân hàng"
                                        value={formData.bankName}
                                        onChange={(e) => handleChange('bankName', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    </FormSection>

                    {/* Skills */}
                    <FormSection title="Kỹ năng" icon={<FileText size={18} />}>
                        <div className="skills-container">
                            <div className="skills-list">
                                {formData.skills.map(skill => (
                                    <span key={skill} className="skill-tag">
                                        {skill}
                                        <button onClick={() => handleRemoveSkill(skill)}>
                                            <X size={12} />
                                        </button>
                                    </span>
                                ))}
                                {formData.skills.length === 0 && (
                                    <span className="skills-placeholder">Chưa có kỹ năng nào</span>
                                )}
                            </div>
                            <div className="skill-input-group">
                                <input
                                    type="text"
                                    placeholder="Thêm kỹ năng (VD: React, Python, Project Management...)"
                                    value={skillInput}
                                    onChange={(e) => setSkillInput(e.target.value)}
                                    onKeyPress={handleKeyPress}
                                />
                                <button type="button" onClick={handleAddSkill}>
                                    <Plus size={16} />
                                    Thêm
                                </button>
                            </div>
                            <p className="skills-hint">Nhấn Enter hoặc click "Thêm" để thêm kỹ năng</p>
                        </div>
                    </FormSection>
                </div>
            </div>

            <style>{`
                .edit-employee-page {
                    padding: 24px 32px;
                    max-width: 1000px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .page-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    margin-bottom: 28px;
                    flex-wrap: wrap;
                    gap: 16px;
                }

                .header-left {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                }

                .back-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .back-btn:hover {
                    background: #f8fafc;
                    border-color: #cbd5e1;
                }

                .header-left h1 {
                    font-size: 24px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 4px;
                }

                .header-left p {
                    color: #64748b;
                    font-size: 13px;
                }

                .header-right {
                    display: flex;
                    gap: 12px;
                }

                .cancel-btn {
                    padding: 10px 20px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .cancel-btn:hover {
                    background: #f8fafc;
                }

                .submit-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .submit-btn:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                .submit-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* Form Container */
                .form-container {
                    background: white;
                    border-radius: 24px;
                    padding: 32px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                /* Avatar Section */
                .avatar-section {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    margin-bottom: 32px;
                    padding-bottom: 24px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .avatar-wrapper {
                    width: 120px;
                    height: 120px;
                    border-radius: 60px;
                    overflow: hidden;
                    background: #f1f5f9;
                    margin-bottom: 16px;
                    position: relative;
                }

                .avatar-with-remove {
                    position: relative;
                    width: 100%;
                    height: 100%;
                }

                .avatar-preview {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .remove-avatar-btn {
                    position: absolute;
                    bottom: 0;
                    right: 0;
                    width: 32px;
                    height: 32px;
                    border-radius: 16px;
                    background: #ef4444;
                    border: none;
                    color: white;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    transition: all 0.2s;
                }

                .remove-avatar-btn:hover {
                    background: #dc2626;
                    transform: scale(1.05);
                }

                .avatar-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    color: #94a3b8;
                    font-size: 12px;
                }

                .upload-avatar-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 20px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .upload-avatar-btn:hover {
                    background: #f1f5f9;
                }

                .upload-hint {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 8px;
                }

                /* Form Sections */
                .form-sections {
                    display: flex;
                    flex-direction: column;
                    gap: 28px;
                }

                .form-section {
                    border: 1px solid #e2e8f0;
                    border-radius: 16px;
                    overflow: hidden;
                }

                .form-section-header {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 16px 20px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }

                .form-section-header svg {
                    color: #667eea;
                }

                .form-section-header h3 {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .form-section-content {
                    padding: 20px;
                }

                /* Form Rows & Groups */
                .form-row {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 20px;
                    margin-bottom: 16px;
                }

                .form-row:last-child {
                    margin-bottom: 0;
                }

                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .form-group.full-width {
                    grid-column: 1 / -1;
                }

                .form-group label {
                    font-size: 12px;
                    font-weight: 500;
                    color: #475569;
                }

                .required {
                    color: #ef4444;
                }

                .input-wrapper {
                    position: relative;
                }

                .input-wrapper svg {
                    position: absolute;
                    left: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .input-wrapper input,
                .input-wrapper select {
                    width: 100%;
                    padding: 10px 12px 10px 38px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    transition: all 0.2s;
                    background: white;
                }

                .input-wrapper input:focus,
                .input-wrapper select:focus {
                    outline: none;
                    border-color: #3b82f6;
                    box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
                }

                .form-select {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                }

                /* Radio Group */
                .radio-group {
                    display: flex;
                    gap: 20px;
                    padding: 8px 0;
                }

                .radio-label {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                }

                .radio-label input {
                    margin: 0;
                }

                /* Skills */
                .skills-container {
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 12px;
                }

                .skills-list {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 8px;
                    margin-bottom: 12px;
                    min-height: 40px;
                }

                .skill-tag {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 5px 12px;
                    background: linear-gradient(135deg, #eff6ff, #e0e7ff);
                    color: #4338ca;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                }

                .skill-tag button {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #4338ca;
                    display: flex;
                    align-items: center;
                    padding: 0;
                    opacity: 0.7;
                }

                .skill-tag button:hover {
                    opacity: 1;
                }

                .skills-placeholder {
                    color: #94a3b8;
                    font-size: 12px;
                    font-style: italic;
                }

                .skill-input-group {
                    display: flex;
                    gap: 10px;
                }

                .skill-input-group input {
                    flex: 1;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                }

                .skill-input-group input:focus {
                    outline: none;
                    border-color: #3b82f6;
                }

                .skill-input-group button {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 10px 20px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .skill-input-group button:hover {
                    background: #f1f5f9;
                }

                .skills-hint {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 8px;
                }

                /* Loading */
                .edit-employee-loading {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    height: 60vh;
                    gap: 16px;
                }

                .loading-spinner {
                    width: 50px;
                    height: 50px;
                }

                .spinner-circle {
                    width: 100%;
                    height: 100%;
                    border: 3px solid #e2e8f0;
                    border-top-color: #667eea;
                    border-radius: 50%;
                    animation: spin 0.8s linear infinite;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                .edit-employee-loading p {
                    color: #94a3b8;
                    font-size: 14px;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .edit-employee-page {
                        padding: 16px;
                    }

                    .page-header {
                        flex-direction: column;
                        align-items: stretch;
                    }

                    .header-left {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .header-right {
                        justify-content: flex-end;
                    }

                    .form-container {
                        padding: 20px;
                    }

                    .form-row {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }

                    .radio-group {
                        flex-wrap: wrap;
                        gap: 12px;
                    }
                }
            `}</style>
        </div>
    );
}