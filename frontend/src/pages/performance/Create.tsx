// frontend/src/pages/performance/Create.tsx
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole, useAuth } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Save,
    User,
    Calendar,
    Star,
    TrendingUp,
    Users,
    MessageCircle,
    Clock,
    Award,
    Target,
    CheckCircle,
    AlertCircle,
    FileText,
    HelpCircle,
    X,
    Plus
} from 'lucide-react';

// APIs
import * as PerformanceReviewAPI from '@/api/performanceReview.api';
import * as EmployeeAPI from '@/api/employee.api';
import * as DepartmentAPI from '@/api/department.api';

// Types
import type { Employee, Department } from '@/types';

// ============================
// TYPES
// ============================
type ReviewStatus = 'draft' | 'submitted' | 'approved' | 'completed';

interface PerformanceFormData {
    employeeId: string;
    reviewerId: string;
    reviewDate: string;
    reviewPeriodStart: string;
    reviewPeriodEnd: string;
    workQuality: number;
    productivity: number;
    teamwork: number;
    communication: number;
    punctuality: number;
    strengths: string;
    weaknesses: string;
    goals: string;
    recommendations: string;
    status: ReviewStatus;
}

// ============================
// CONFIGURATION
// ============================
const CRITERIA_CONFIG = [
    { key: 'workQuality', label: 'Chất lượng công việc', icon: <Star size={16} />, description: 'Đánh giá về chất lượng đầu ra công việc' },
    { key: 'productivity', label: 'Năng suất', icon: <TrendingUp size={16} />, description: 'Đánh giá về hiệu quả và tốc độ làm việc' },
    { key: 'teamwork', label: 'Làm việc nhóm', icon: <Users size={16} />, description: 'Khả năng phối hợp và hỗ trợ đồng nghiệp' },
    { key: 'communication', label: 'Giao tiếp', icon: <MessageCircle size={16} />, description: 'Kỹ năng truyền đạt và trao đổi thông tin' },
    { key: 'punctuality', label: 'Đúng giờ', icon: <Clock size={16} />, description: 'Tuân thủ thời gian làm việc và deadline' }
];

// ============================
// RICH TEXT EDITOR
// ============================
interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

const RichTextEditor = ({ value, onChange, placeholder }: RichTextEditorProps) => {
    const applyFormat = (command: string) => {
        document.execCommand(command, false);
        const content = document.getElementById('editor-content')?.innerHTML || '';
        onChange(content);
    };

    return (
        <div className="rich-editor">
            <div className="editor-toolbar">
                <button type="button" onClick={() => applyFormat('bold')} title="In đậm">
                    <strong>B</strong>
                </button>
                <button type="button" onClick={() => applyFormat('italic')} title="In nghiêng">
                    <em>I</em>
                </button>
                <button type="button" onClick={() => applyFormat('underline')} title="Gạch chân">
                    <u>U</u>
                </button>
                <button type="button" onClick={() => applyFormat('insertUnorderedList')} title="Danh sách">
                    •••
                </button>
                <button type="button" onClick={() => applyFormat('insertOrderedList')} title="Danh sách số">
                    1.
                </button>
            </div>
            <div
                id="editor-content"
                className="editor-content"
                contentEditable
                dangerouslySetInnerHTML={{ __html: value }}
                onInput={(e) => onChange(e.currentTarget.innerHTML)}
                placeholder={placeholder}
            />
        </div>
    );
};

// ============================
// RATING SLIDER COMPONENT
// ============================
interface RatingSliderProps {
    label: string;
    value: number;
    onChange: (value: number) => void;
    icon: React.ReactNode;
    description: string;
}

const RatingSlider = ({ label, value, onChange, icon, description }: RatingSliderProps) => {
    const getScoreLabel = (score: number) => {
        if (score >= 9) return 'Xuất sắc';
        if (score >= 7) return 'Tốt';
        if (score >= 5) return 'Đạt';
        if (score >= 3) return 'Trung bình';
        return 'Cần cải thiện';
    };

    const getScoreColor = (score: number) => {
        if (score >= 9) return '#10b981';
        if (score >= 7) return '#3b82f6';
        if (score >= 5) return '#f59e0b';
        return '#ef4444';
    };

    return (
        <div className="rating-slider">
            <div className="slider-header">
                <div className="slider-icon" style={{ color: getScoreColor(value) }}>
                    {icon}
                </div>
                <div className="slider-info">
                    <span className="slider-label">{label}</span>
                    <span className="slider-value" style={{ color: getScoreColor(value) }}>
                        {value}/10
                    </span>
                </div>
                <span className="slider-rating" style={{ color: getScoreColor(value) }}>
                    {getScoreLabel(value)}
                </span>
            </div>
            <input
                type="range"
                min="0"
                max="10"
                step="0.5"
                value={value}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="rating-input"
                style={{ accentColor: getScoreColor(value) }}
            />
            <div className="slider-description">{description}</div>
        </div>
    );
};

// ============================
// EMPLOYEE SELECTOR
// ============================
interface EmployeeSelectorProps {
    employees: Employee[];
    selectedId: string;
    onSelect: (id: string) => void;
    label: string;
    required?: boolean;
}

const EmployeeSelector = ({ employees, selectedId, onSelect, label, required }: EmployeeSelectorProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    const filteredEmployees = employees.filter(emp =>
        emp.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employeeCode?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedEmployee = employees.find(emp => emp.id === parseInt(selectedId));

    return (
        <div className="employee-selector">
            <label>{label} {required && <span className="required">*</span>}</label>
            <div className="selector-wrapper">
                <div className="selector-input" onClick={() => setShowDropdown(!showDropdown)}>
                    {selectedEmployee ? (
                        <div className="selected-employee">
                            <div className="employee-avatar">
                                {selectedEmployee.avatarUrl ? (
                                    <img src={selectedEmployee.avatarUrl} alt={selectedEmployee.fullName} />
                                ) : (
                                    <div className="avatar-placeholder">
                                        {selectedEmployee.fullName?.charAt(0) || '?'}
                                    </div>
                                )}
                            </div>
                            <div className="employee-info">
                                <div className="employee-name">{selectedEmployee.fullName}</div>
                                <div className="employee-code">{selectedEmployee.employeeCode}</div>
                            </div>
                        </div>
                    ) : (
                        <div className="placeholder">Chọn {label.toLowerCase()}...</div>
                    )}
                    <User size={16} className="dropdown-icon" />
                </div>

                {showDropdown && (
                    <div className="dropdown-list">
                        <div className="search-box">
                            <input
                                type="text"
                                placeholder="Tìm kiếm..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="employees-list">
                            {filteredEmployees.length === 0 ? (
                                <div className="empty-item">Không tìm thấy nhân viên</div>
                            ) : (
                                filteredEmployees.map(emp => (
                                    <div
                                        key={emp.id}
                                        className={`employee-item ${selectedId === String(emp.id) ? 'selected' : ''}`}
                                        onClick={() => {
                                            onSelect(String(emp.id));
                                            setShowDropdown(false);
                                            setSearchTerm('');
                                        }}
                                    >
                                        <div className="employee-avatar small">
                                            {emp.avatarUrl ? (
                                                <img src={emp.avatarUrl} alt={emp.fullName} />
                                            ) : (
                                                <div className="avatar-placeholder">
                                                    {emp.fullName?.charAt(0) || '?'}
                                                </div>
                                            )}
                                        </div>
                                        <div className="employee-info">
                                            <div className="employee-name">{emp.fullName}</div>
                                            <div className="employee-code">{emp.employeeCode}</div>
                                            <div className="employee-dept">{emp.departmentName || '—'}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function CreatePerformance() {
    const navigate = useNavigate();
    const { user, employee } = useAuth();
    const { isAdmin, isHR, isManager } = useUserRole();

    const [formData, setFormData] = useState<PerformanceFormData>({
        employeeId: '',
        reviewerId: '',
        reviewDate: new Date().toISOString().split('T')[0],
        reviewPeriodStart: '',
        reviewPeriodEnd: '',
        workQuality: 7,
        productivity: 7,
        teamwork: 7,
        communication: 7,
        punctuality: 7,
        strengths: '',
        weaknesses: '',
        goals: '',
        recommendations: '',
        status: 'draft'
    });

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(true);
    const [overallScore, setOverallScore] = useState(0);

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR && !isManager) {
            navigate('/performance');
        }
    }, [isAdmin, isHR, isManager, navigate]);

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoadingData(true);
        try {
            const [employeesData, departmentsData] = await Promise.all([
                EmployeeAPI.getAllEmployees(),
                DepartmentAPI.getAllDepartments()
            ]);
            setEmployees(employeesData);
            setDepartments(departmentsData);

            // Set current user as reviewer if manager
            if (employee?.id && (isManager || isHR)) {
                setFormData(prev => ({ ...prev, reviewerId: String(employee.id) }));
            }
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoadingData(false);
        }
    }, [employee?.id, isManager, isHR]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Calculate overall score
    useEffect(() => {
        const scores = [
            formData.workQuality,
            formData.productivity,
            formData.teamwork,
            formData.communication,
            formData.punctuality
        ];
        const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
        setOverallScore(Math.round(avg * 10) / 10);
    }, [formData.workQuality, formData.productivity, formData.teamwork, formData.communication, formData.punctuality]);

    const handleChange = (field: keyof PerformanceFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const validateForm = (): boolean => {
        if (!formData.employeeId) {
            alert('Vui lòng chọn nhân viên cần đánh giá');
            return false;
        }
        if (!formData.reviewerId) {
            alert('Vui lòng chọn người đánh giá');
            return false;
        }
        if (!formData.reviewDate) {
            alert('Vui lòng chọn ngày đánh giá');
            return false;
        }
        return true;
    };

    const handleSubmit = async (status: ReviewStatus) => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            const payload = {
                employeeId: parseInt(formData.employeeId),
                reviewerId: parseInt(formData.reviewerId),
                reviewDate: formData.reviewDate,
                reviewPeriodStart: formData.reviewPeriodStart || undefined,
                reviewPeriodEnd: formData.reviewPeriodEnd || undefined,
                workQuality: formData.workQuality,
                productivity: formData.productivity,
                teamwork: formData.teamwork,
                communication: formData.communication,
                punctuality: formData.punctuality,
                overallScore: overallScore,
                strengths: formData.strengths || undefined,
                weaknesses: formData.weaknesses || undefined,
                goals: formData.goals || undefined,
                recommendations: formData.recommendations || undefined,
                status: status
            };

            await PerformanceReviewAPI.createReview(payload);
            const message = status === 'draft'
                ? 'Đã lưu bản nháp đánh giá!'
                : 'Đã gửi đánh giá để duyệt!';
            alert(message);
            navigate('/performance');
        } catch (error: any) {
            console.error('Failed to create review:', error);
            const message = error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
            alert(message);
        } finally {
            setLoading(false);
        }
    };

    const getScoreColor = (score: number) => {
        if (score >= 9) return '#10b981';
        if (score >= 7) return '#3b82f6';
        if (score >= 5) return '#f59e0b';
        return '#ef4444';
    };

    if (loadingData) {
        return (
            <div className="create-performance-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải dữ liệu...</p>
            </div>
        );
    }

    return (
        <div className="create-performance-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/performance')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Tạo đánh giá mới</h1>
                        <p>Đánh giá hiệu suất làm việc của nhân viên</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="cancel-btn" onClick={() => navigate('/performance')}>
                        Hủy
                    </button>
                    <button className="draft-btn" onClick={() => handleSubmit('draft')} disabled={loading}>
                        {loading ? 'Đang lưu...' : 'Lưu nháp'}
                    </button>
                    <button className="submit-btn" onClick={() => handleSubmit('submitted')} disabled={loading}>
                        {loading ? 'Đang gửi...' : 'Gửi duyệt'}
                    </button>
                </div>
            </div>

            {/* Form Container */}
            <div className="form-container">
                <div className="form-grid">
                    {/* Left Column */}
                    <div className="form-left">
                        {/* Employee & Reviewer Selection */}
                        <div className="form-row">
                            <EmployeeSelector
                                employees={employees}
                                selectedId={formData.employeeId}
                                onSelect={(id) => handleChange('employeeId', id)}
                                label="Nhân viên được đánh giá"
                                required
                            />
                            <EmployeeSelector
                                employees={employees}
                                selectedId={formData.reviewerId}
                                onSelect={(id) => handleChange('reviewerId', id)}
                                label="Người đánh giá"
                                required
                            />
                        </div>

                        {/* Review Date & Period */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Ngày đánh giá <span className="required">*</span></label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.reviewDate}
                                        onChange={(e) => handleChange('reviewDate', e.target.value)}
                                        className="form-input"
                                        max={new Date().toISOString().split('T')[0]}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Kỳ đánh giá (từ)</label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.reviewPeriodStart}
                                        onChange={(e) => handleChange('reviewPeriodStart', e.target.value)}
                                        className="form-input"
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Đến</label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.reviewPeriodEnd}
                                        onChange={(e) => handleChange('reviewPeriodEnd', e.target.value)}
                                        className="form-input"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Rating Criteria */}
                        <div className="criteria-section">
                            <h3>Tiêu chí đánh giá</h3>
                            {CRITERIA_CONFIG.map(criteria => (
                                <RatingSlider
                                    key={criteria.key}
                                    label={criteria.label}
                                    value={formData[criteria.key as keyof PerformanceFormData] as number}
                                    onChange={(value) => handleChange(criteria.key as keyof PerformanceFormData, value)}
                                    icon={criteria.icon}
                                    description={criteria.description}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="form-right">
                        {/* Overall Score Preview */}
                        <div className="overall-score-card">
                            <div className="score-header">
                                <Award size={18} />
                                <span>Điểm tổng hợp</span>
                            </div>
                            <div className="score-value" style={{ color: getScoreColor(overallScore) }}>
                                {overallScore}
                            </div>
                            <div className="score-label">/10</div>
                            <div className="score-rating" style={{ color: getScoreColor(overallScore) }}>
                                {overallScore >= 9 ? 'Xuất sắc' :
                                    overallScore >= 7 ? 'Tốt' :
                                        overallScore >= 5 ? 'Đạt' :
                                            overallScore >= 3 ? 'Trung bình' : 'Cần cải thiện'}
                            </div>
                        </div>

                        {/* Strengths */}
                        <div className="form-group">
                            <label>Điểm mạnh</label>
                            <RichTextEditor
                                value={formData.strengths}
                                onChange={(value) => handleChange('strengths', value)}
                                placeholder="Những điểm mạnh, thành tích nổi bật..."
                            />
                        </div>

                        {/* Weaknesses */}
                        <div className="form-group">
                            <label>Điểm cần cải thiện</label>
                            <RichTextEditor
                                value={formData.weaknesses}
                                onChange={(value) => handleChange('weaknesses', value)}
                                placeholder="Những điểm yếu, kỹ năng cần phát triển..."
                            />
                        </div>

                        {/* Goals */}
                        <div className="form-group">
                            <label>Mục tiêu phát triển</label>
                            <RichTextEditor
                                value={formData.goals}
                                onChange={(value) => handleChange('goals', value)}
                                placeholder="Mục tiêu cần đạt được trong thời gian tới..."
                            />
                        </div>

                        {/* Recommendations */}
                        <div className="form-group">
                            <label>Khuyến nghị</label>
                            <RichTextEditor
                                value={formData.recommendations}
                                onChange={(value) => handleChange('recommendations', value)}
                                placeholder="Đề xuất, khuyến nghị cho nhân viên..."
                            />
                        </div>

                        {/* Help Box */}
                        <div className="help-box">
                            <HelpCircle size={16} />
                            <div className="help-content">
                                <strong>Lưu ý:</strong>
                                <ul>
                                    <li>Đánh giá cần khách quan và công bằng</li>
                                    <li>Điểm số từ 0-10 (0: Rất kém, 10: Xuất sắc)</li>
                                    <li>Nên có ví dụ cụ thể cho từng tiêu chí</li>
                                    <li>Bản nháp có thể chỉnh sửa sau</li>
                                    <li>Sau khi gửi duyệt, cần có sự phê duyệt từ cấp trên</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .create-performance-page {
                    padding: 24px 32px;
                    max-width: 1200px;
                    margin: 0 auto;
                    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
                    min-height: 100vh;
                }

                /* Header */
                .page-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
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
                }

                .draft-btn {
                    padding: 10px 20px;
                    background: #f1f5f9;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                    cursor: pointer;
                }

                .submit-btn {
                    padding: 10px 24px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                }

                .submit-btn:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(102,126,234,0.4);
                }

                .submit-btn:disabled, .draft-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* Form Container */
                .form-container {
                    background: white;
                    border-radius: 20px;
                    padding: 32px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .form-grid {
                    display: grid;
                    grid-template-columns: 1fr 380px;
                    gap: 32px;
                }

                /* Form Groups */
                .form-group {
                    margin-bottom: 20px;
                }

                .form-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .required {
                    color: #ef4444;
                }

                .form-row {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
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

                .form-input {
                    width: 100%;
                    padding: 10px 12px 10px 38px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                }

                .form-input:focus {
                    outline: none;
                    border-color: #3b82f6;
                }

                /* Employee Selector */
                .employee-selector {
                    margin-bottom: 0;
                }

                .selector-wrapper {
                    position: relative;
                }

                .selector-input {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    background: white;
                    cursor: pointer;
                }

                .selected-employee {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .employee-avatar {
                    width: 32px;
                    height: 32px;
                    border-radius: 16px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                }

                .employee-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .employee-avatar.small {
                    width: 36px;
                    height: 36px;
                    border-radius: 18px;
                }

                .avatar-placeholder {
                    width: 100%;
                    height: 100%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 12px;
                    font-weight: 600;
                }

                .employee-name {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .employee-code {
                    font-size: 10px;
                    color: #94a3b8;
                }

                .employee-dept {
                    font-size: 10px;
                    color: #3b82f6;
                    margin-top: 2px;
                }

                .placeholder {
                    color: #94a3b8;
                }

                .dropdown-icon {
                    color: #94a3b8;
                }

                .dropdown-list {
                    position: absolute;
                    top: 100%;
                    left: 0;
                    right: 0;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    margin-top: 4px;
                    z-index: 10;
                    max-height: 280px;
                    overflow-y: auto;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                }

                .search-box {
                    padding: 10px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .search-box input {
                    width: 100%;
                    padding: 6px 10px;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                }

                .employees-list {
                    max-height: 200px;
                    overflow-y: auto;
                }

                .employee-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px;
                    cursor: pointer;
                }

                .employee-item:hover {
                    background: #f8fafc;
                }

                .employee-item.selected {
                    background: #eff6ff;
                }

                .empty-item {
                    padding: 20px;
                    text-align: center;
                    color: #94a3b8;
                    font-size: 12px;
                }

                /* Criteria Section */
                .criteria-section {
                    margin-top: 24px;
                }

                .criteria-section h3 {
                    font-size: 15px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 16px;
                }

                .rating-slider {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 12px;
                }

                .slider-header {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .slider-icon {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .slider-info {
                    flex: 1;
                }

                .slider-label {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .slider-value {
                    font-size: 14px;
                    font-weight: 700;
                    margin-left: 8px;
                }

                .slider-rating {
                    font-size: 11px;
                    font-weight: 500;
                }

                .rating-input {
                    width: 100%;
                    height: 4px;
                    -webkit-appearance: none;
                    background: #e2e8f0;
                    border-radius: 4px;
                    margin-bottom: 8px;
                }

                .rating-input::-webkit-slider-thumb {
                    -webkit-appearance: none;
                    width: 16px;
                    height: 16px;
                    border-radius: 50%;
                    cursor: pointer;
                }

                .slider-description {
                    font-size: 10px;
                    color: #94a3b8;
                }

                /* Rich Text Editor */
                .rich-editor {
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    overflow: hidden;
                }

                .editor-toolbar {
                    display: flex;
                    gap: 4px;
                    padding: 8px;
                    background: #f8fafc;
                    border-bottom: 1px solid #e2e8f0;
                }

                .editor-toolbar button {
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    color: #64748b;
                }

                .editor-toolbar button:hover {
                    background: #e2e8f0;
                }

                .editor-content {
                    min-height: 100px;
                    padding: 12px;
                    font-size: 13px;
                    line-height: 1.5;
                    outline: none;
                }

                .editor-content[placeholder]:empty:before {
                    content: attr(placeholder);
                    color: #94a3b8;
                }

                /* Overall Score Card */
                .overall-score-card {
                    background: linear-gradient(135deg, #667eea15, #764ba215);
                    border-radius: 16px;
                    padding: 20px;
                    text-align: center;
                    margin-bottom: 24px;
                }

                .score-header {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    font-size: 13px;
                    color: #64748b;
                    margin-bottom: 12px;
                }

                .score-value {
                    font-size: 48px;
                    font-weight: 700;
                    line-height: 1;
                }

                .score-label {
                    font-size: 14px;
                    color: #64748b;
                }

                .score-rating {
                    font-size: 13px;
                    font-weight: 600;
                    margin-top: 8px;
                }

                /* Help Box */
                .help-box {
                    display: flex;
                    gap: 12px;
                    padding: 16px;
                    background: #f0fdf4;
                    border-radius: 12px;
                    border: 1px solid #dcfce7;
                    margin-top: 20px;
                }

                .help-content {
                    flex: 1;
                }

                .help-content strong {
                    font-size: 12px;
                    color: #166534;
                    display: block;
                    margin-bottom: 8px;
                }

                .help-content ul {
                    margin: 0;
                    padding-left: 20px;
                }

                .help-content li {
                    font-size: 11px;
                    color: #166534;
                    margin-bottom: 4px;
                }

                /* Loading */
                .create-performance-loading {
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

                /* Responsive */
                @media (max-width: 1024px) {
                    .form-grid {
                        grid-template-columns: 1fr;
                    }

                    .form-row {
                        grid-template-columns: 1fr;
                        gap: 16px;
                    }
                }

                @media (max-width: 768px) {
                    .create-performance-page {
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
                }
            `}</style>
        </div>
    );
}