// frontend/src/pages/attendance/ManualRecord.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Save,
    User,
    Calendar,
    Clock,
    FileText,
    AlertCircle,
    CheckCircle,
    XCircle,
    Wifi,
    Briefcase,
    Users,
    Search,
    RefreshCw,
    Info,
    HelpCircle,
    Plane
} from 'lucide-react';

// APIs
import * as AttendanceAPI from '@/api/attendance.api';
import * as EmployeeAPI from '@/api/employee.api';
import * as DepartmentAPI from '@/api/department.api';

// Types
import type { Employee, Department } from '@/types';

// ============================
// TYPES
// ============================
import type { AttendanceStatus } from '@/types';

interface ManualRecordFormData {
    employeeId: string;
    workDate: string;
    checkIn: string;
    checkOut: string;
    status: AttendanceStatus;
    note: string;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<
    AttendanceStatus,
    {
        label: string;
        color: string;
        bg: string;
        icon: JSX.Element;
        description: string;
    }
> = {
    present: {
        label: 'Đi làm đúng giờ',
        color: '#10b981',
        bg: '#ecfdf5',
        icon: <CheckCircle size={16} />,
        description: 'Nhân viên đi làm đúng giờ, check-in trước 8:00'
    },

    absent: {
        label: 'Vắng mặt',
        color: '#ef4444',
        bg: '#fef2f2',
        icon: <XCircle size={16} />,
        description: 'Nhân viên không có mặt tại nơi làm việc'
    },

    late: {
        label: 'Đi muộn',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <AlertCircle size={16} />,
        description: 'Nhân viên đi làm muộn, check-in sau 8:00'
    },

    early_leave: {
        label: 'Về sớm',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <AlertCircle size={16} />,
        description: 'Nhân viên về sớm hơn giờ quy định'
    },

    remote: {
        label: 'Làm từ xa',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <Wifi size={16} />,
        description: 'Nhân viên làm việc từ xa, không check-in tại văn phòng'
    },

    holiday: {
        label: 'Ngày lễ',
        color: '#8b5cf6',
        bg: '#f5f3ff',
        icon: <Calendar size={16} />,
        description: 'Ngày nghỉ lễ theo quy định'
    },

    leave: {
        label: 'Nghỉ phép',
        color: '#6366f1',
        bg: '#eef2ff',
        icon: <Plane size={16} />,
        description: 'Nhân viên đang trong thời gian nghỉ phép'
    }
};

// ============================
// EMPLOYEE SELECTOR COMPONENT
// ============================
interface EmployeeSelectorProps {
    employees: Employee[];
    selectedId: string;
    onSelect: (id: string) => void;
    loading: boolean;
}

const EmployeeSelector = ({ employees, selectedId, onSelect, loading }: EmployeeSelectorProps) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showDropdown, setShowDropdown] = useState(false);

    const filteredEmployees = employees.filter(emp =>
        emp.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employee_code?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const selectedEmployee = employees.find(emp => emp.id === parseInt(selectedId));

    return (
        <div className="employee-selector">
            <label>Chọn nhân viên <span className="required">*</span></label>
            <div className="selector-wrapper">
                <div className="selector-input" onClick={() => setShowDropdown(!showDropdown)}>
                    {selectedEmployee ? (
                        <div className="selected-employee">
                            <div className="employee-avatar">
                                {selectedEmployee.avatar_url ? (
                                    <img src={selectedEmployee.avatar_url} alt={selectedEmployee.full_name} />
                                ) : (
                                    <div className="avatar-placeholder">
                                        {selectedEmployee.full_name?.charAt(0) || '?'}
                                    </div>
                                )}
                            </div>
                            <div className="employee-info">
                                <div className="employee-name">{selectedEmployee.full_name}</div>
                                <div className="employee-code">{selectedEmployee.employee_code}</div>
                            </div>
                        </div>
                    ) : (
                        <div className="placeholder">Chọn nhân viên...</div>
                    )}
                    <Users size={16} className="dropdown-icon" />
                </div>

                {showDropdown && (
                    <div className="dropdown-list">
                        <div className="search-box">
                            <Search size={14} />
                            <input
                                type="text"
                                placeholder="Tìm kiếm nhân viên..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className="employees-list">
                            {loading ? (
                                <div className="loading-item">Đang tải...</div>
                            ) : filteredEmployees.length === 0 ? (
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
                                        <div className="employee-avatar">
                                            {emp.avatar_url ? (
                                                <img src={emp.avatar_url} alt={emp.full_name} />
                                            ) : (
                                                <div className="avatar-placeholder">
                                                    {emp.full_name?.charAt(0) || '?'}
                                                </div>
                                            )}
                                        </div>
                                        <div className="employee-info">
                                            <div className="employee-name">{emp.full_name}</div>
                                            <div className="employee-code">{emp.employee_code}</div>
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
export default function ManualRecord() {
    const navigate = useNavigate();
    const { isAdmin, isHR } = useUserRole();

    const [formData, setFormData] = useState<ManualRecordFormData>({
        employeeId: '',
        workDate: new Date().toISOString().split('T')[0],
        checkIn: '',
        checkOut: '',
        status: 'present',
        note: ''
    });

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingData, setLoadingData] = useState(true);
    const [existingRecord, setExistingRecord] = useState<any>(null);
    const [checkingRecord, setCheckingRecord] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR) {
            navigate('/attendance');
        }
    }, [isAdmin, isHR, navigate]);

    // Fetch employees
    const fetchData = useCallback(async () => {
        setLoadingData(true);
        try {
            const [employeesData, departmentsData]: any[] = await Promise.all([
                EmployeeAPI.getAllEmployees(),
                DepartmentAPI.getAllDepartments()
            ]);
            setEmployees(employeesData.data);
            setDepartments(departmentsData.data);
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoadingData(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Check existing record when employee or date changes
    useEffect(() => {
        let isMounted = true;

        const checkExisting = async () => {
            if (!formData.employeeId || !formData.workDate) return;

            setCheckingRecord(true);

            try {
                const records: any = await AttendanceAPI.getAttendanceByDateRange({
                    employeeId: parseInt(formData.employeeId),
                    startDate: formData.workDate,
                    endDate: formData.workDate,
                });

                if (!isMounted) return;

                const record = records.data.find(
                    (r: any) => r.work_date === formData.workDate
                );

                setExistingRecord(record || null);

                setFormData(prev => ({
                    ...prev,
                    checkIn: record?.check_in?.slice(0, 5) ?? '',
                    checkOut: record?.check_out?.slice(0, 5) ?? '',
                    status: record?.status ?? 'present',
                    note: record?.note ?? ''
                }));

            } catch (error) {
                console.error('Failed to check existing record:', error);
            } finally {
                if (isMounted) setCheckingRecord(false);
            }
        };

        checkExisting();

        return () => {
            isMounted = false;
        };
    }, [formData.employeeId, formData.workDate]);

    const handleChange = (field: keyof ManualRecordFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const calculateTotalHours = () => {
        if (!formData.checkIn || !formData.checkOut) return 0;
        const [inHour, inMin] = formData.checkIn.split(':').map(Number);
        const [outHour, outMin] = formData.checkOut.split(':').map(Number);
        let totalMinutes = (outHour * 60 + outMin) - (inHour * 60 + inMin);
        if (totalMinutes < 0) totalMinutes += 24 * 60;
        return totalMinutes / 60;
    };

    const calculateOvertime = () => {
        // Assuming standard work hours: 8:00 - 17:00 (8 hours)
        if (!formData.checkOut) return 0;
        const [outHour, outMin] = formData.checkOut.split(':').map(Number);
        const standardEndHour = 17;
        const standardEndMin = 0;
        let overtimeMinutes = (outHour * 60 + outMin) - (standardEndHour * 60 + standardEndMin);
        if (overtimeMinutes < 0) overtimeMinutes = 0;
        return overtimeMinutes / 60;
    };

    const validateForm = (): boolean => {
        if (!formData.employeeId) {
            alert('Vui lòng chọn nhân viên');
            return false;
        }
        if (!formData.workDate) {
            alert('Vui lòng chọn ngày làm việc');
            return false;
        }
        if (!formData.checkIn && !formData.checkOut && formData.status !== 'remote') {
            alert('Vui lòng nhập ít nhất check-in hoặc check-out');
            return false;
        }
        if (formData.checkIn && formData.checkOut) {
            const totalHours = calculateTotalHours();
            if (totalHours < 0) {
                alert('Giờ check-out phải sau giờ check-in');
                return false;
            }
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setSubmitting(true);
        try {
            const totalHours = calculateTotalHours();
            const overtimeHours = calculateOvertime();

            const payload = {
                employeeId: parseInt(formData.employeeId),
                workDate: formData.workDate,
                checkIn: formData.checkIn ? `${formData.checkIn}:00` : null,
                checkOut: formData.checkOut ? `${formData.checkOut}:00` : null,
                status: formData.status,
                totalHours: totalHours,
                overtimeHours: overtimeHours,
                note: formData.note || undefined
            };

            if (existingRecord) {
                await AttendanceAPI.updateAttendance(String(existingRecord.id), payload);
                alert('Cập nhật chấm công thành công!');
            } else {
                await AttendanceAPI.createAttendance(payload);
                alert('Thêm chấm công thành công!');
            }

            // Reset form
            setFormData({
                employeeId: '',
                workDate: new Date().toISOString().split('T')[0],
                checkIn: '',
                checkOut: '',
                status: 'present',
                note: ''
            });
            setExistingRecord(null);

            // Optional: navigate back or stay
            // navigate('/attendance');
        } catch (error: any) {
            console.error('Failed to save attendance:', error);
            const message = error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
            alert(message);
        } finally {
            setSubmitting(false);
        }
    };

    const getEmployeeName = () => {
        const emp = employees.find(e => e.id === parseInt(formData.employeeId));
        return emp?.full_name || '';
    };

    const totalHours = formData.checkIn && formData.checkOut ? calculateTotalHours().toFixed(1) : 0;
    const overtimeHours = formData.checkOut ? calculateOvertime().toFixed(1) : 0;

    if (loadingData) {
        return (
            <div className="manual-record-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải dữ liệu...</p>
            </div>
        );
    }

    return (
        <div className="manual-record-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/attendance')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Ghi nhận chấm công thủ công</h1>
                        <p>Hỗ trợ ghi nhận chấm công khi nhân viên quên check-in/check-out</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Info Alert */}
            <div className="info-alert">
                <Info size={18} />
                <span>Chỉ sử dụng tính năng này khi nhân viên quên check-in/check-out. Vui lòng nhập chính xác thời gian thực tế.</span>
            </div>

            {/* Form Container */}
            <div className="form-container">
                <div className="form-grid">
                    {/* Left Column */}
                    <div className="form-left">
                        {/* Employee Selection */}
                        <EmployeeSelector
                            employees={employees}
                            selectedId={formData.employeeId}
                            onSelect={(id) => handleChange('employeeId', id)}
                            loading={loadingData}
                        />

                        {/* Work Date */}
                        <div className="form-group">
                            <label>Ngày làm việc <span className="required">*</span></label>
                            <div className="input-wrapper">
                                <Calendar size={16} />
                                <input
                                    type="date"
                                    value={formData.workDate}
                                    onChange={(e) => handleChange('workDate', e.target.value)}
                                    className="form-input"
                                    max={new Date().toISOString().split('T')[0]}
                                />
                            </div>
                        </div>

                        {/* Check-in & Check-out */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Giờ check-in</label>
                                <div className="input-wrapper">
                                    <Clock size={16} />
                                    <input
                                        type="time"
                                        value={formData.checkIn}
                                        onChange={(e) => handleChange('checkIn', e.target.value)}
                                        className="form-input"
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Giờ check-out</label>
                                <div className="input-wrapper">
                                    <Clock size={16} />
                                    <input
                                        type="time"
                                        value={formData.checkOut}
                                        onChange={(e) => handleChange('checkOut', e.target.value)}
                                        className="form-input"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Status */}
                        <div className="form-group">
                            <label>Trạng thái <span className="required">*</span></label>
                            <div className="status-options">
                                {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        className={`status-btn ${formData.status === key ? 'active' : ''}`}
                                        style={{
                                            background: formData.status === key ? config.bg : '#f8fafc',
                                            borderColor: formData.status === key ? config.color : '#e2e8f0',
                                            color: formData.status === key ? config.color : '#64748b'
                                        }}
                                        onClick={() => handleChange('status', key as AttendanceStatus)}
                                    >
                                        {config.icon}
                                        {config.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Note */}
                        <div className="form-group">
                            <label>Ghi chú</label>
                            <div className="input-wrapper">
                                <FileText size={16} />
                                <textarea
                                    rows={3}
                                    placeholder="Nhập ghi chú (VD: Nhân viên quên check-in, đã xác nhận qua điện thoại...)"
                                    value={formData.note}
                                    onChange={(e) => handleChange('note', e.target.value)}
                                    className="form-textarea"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Preview */}
                    <div className="form-right">
                        <div className="preview-card">
                            <h3>Thông tin chấm công</h3>

                            {checkingRecord && (
                                <div className="preview-loading">
                                    <div className="loading-dots">Đang kiểm tra...</div>
                                </div>
                            )}

                            {!checkingRecord && (
                                <>
                                    <div className="preview-row">
                                        <span>Nhân viên:</span>
                                        <strong>{getEmployeeName() || '—'}</strong>
                                    </div>
                                    <div className="preview-row">
                                        <span>Ngày:</span>
                                        <strong>{new Date(formData.workDate).toLocaleDateString('vi-VN')}</strong>
                                    </div>
                                    <div className="preview-row">
                                        <span>Check-in:</span>
                                        <strong>{formData.checkIn || '—'}</strong>
                                    </div>
                                    <div className="preview-row">
                                        <span>Check-out:</span>
                                        <strong>{formData.checkOut || '—'}</strong>
                                    </div>
                                    <div className="preview-row">
                                        <span>Tổng giờ:</span>
                                        <strong className="hours-value">{totalHours}h</strong>
                                    </div>
                                    <div className="preview-row">
                                        <span>Tăng ca:</span>
                                        <strong className="overtime-value">{overtimeHours}h</strong>
                                    </div>
                                    <div className="preview-row">
                                        <span>Trạng thái:</span>
                                        <span
                                            className="status-preview"
                                            style={{
                                                background: STATUS_CONFIG[formData.status]?.bg,
                                                color: STATUS_CONFIG[formData.status]?.color
                                            }}
                                        >
                                            {STATUS_CONFIG[formData.status]?.icon}
                                            {STATUS_CONFIG[formData.status]?.label}
                                        </span>
                                    </div>
                                    {existingRecord && (
                                        <div className="preview-warning">
                                            <AlertCircle size={14} />
                                            <span>Đã có bản ghi chấm công cho ngày này. Hành động này sẽ cập nhật bản ghi hiện tại.</span>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        <div className="info-box">
                            <HelpCircle size={16} />
                            <div className="info-content">
                                <strong>Lưu ý:</strong>
                                <ul>
                                    <li>Giờ làm việc tiêu chuẩn: 8:00 - 17:00 (8 tiếng)</li>
                                    <li>Tăng ca được tính sau 17:00</li>
                                    <li>Đi muộn: Check-in sau 8:00</li>
                                    <li>Về sớm: Check-out trước 17:00</li>
                                    <li>Làm từ xa: Không yêu cầu check-in/check-out</li>
                                </ul>
                            </div>
                        </div>

                        <div className="form-actions">
                            <button className="cancel-btn" onClick={() => navigate('/attendance')}>
                                Hủy
                            </button>
                            <button className="submit-btn" onClick={handleSubmit} disabled={submitting}>
                                {submitting ? (
                                    <>Đang lưu...</>
                                ) : (
                                    <>
                                        <Save size={16} />
                                        {existingRecord ? 'Cập nhật' : 'Lưu chấm công'}
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .manual-record-page {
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
                    align-items: flex-start;
                    margin-bottom: 24px;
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

                .refresh-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    cursor: pointer;
                }

                /* Info Alert */
                .info-alert {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 14px 20px;
                    background: #eff6ff;
                    border-radius: 12px;
                    margin-bottom: 24px;
                    color: #1e40af;
                    font-size: 13px;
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
                    grid-template-columns: 1fr 360px;
                    gap: 32px;
                }

                /* Form Groups */
                .form-group {
                    margin-bottom: 24px;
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
                    grid-template-columns: 1fr 1fr;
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

                .form-textarea {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    resize: vertical;
                    font-family: inherit;
                }

                /* Employee Selector */
                .employee-selector {
                    margin-bottom: 24px;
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
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                }

                .search-box {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 10px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .search-box input {
                    flex: 1;
                    border: none;
                    outline: none;
                    font-size: 13px;
                }

                .employees-list {
                    max-height: 250px;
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

                .loading-item, .empty-item {
                    padding: 20px;
                    text-align: center;
                    color: #94a3b8;
                    font-size: 13px;
                }

                /* Status Options */
                .status-options {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 10px;
                }

                .status-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 16px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 12px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                /* Preview Card */
                .preview-card {
                    background: #f8fafc;
                    border-radius: 16px;
                    padding: 20px;
                    margin-bottom: 20px;
                }

                .preview-card h3 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 16px 0;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .preview-row {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 10px 0;
                    border-bottom: 1px solid #e2e8f0;
                }

                .preview-row:last-child {
                    border-bottom: none;
                }

                .preview-row span {
                    font-size: 12px;
                    color: #64748b;
                }

                .preview-row strong {
                    font-size: 13px;
                    color: #1e293b;
                }

                .hours-value {
                    color: #3b82f6;
                }

                .overtime-value {
                    color: #f59e0b;
                }

                .status-preview {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .preview-warning {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 12px;
                    padding: 10px;
                    background: #fffbeb;
                    border-radius: 8px;
                    font-size: 11px;
                    color: #d97706;
                }

                .preview-loading {
                    text-align: center;
                    padding: 40px;
                    color: #94a3b8;
                }

                /* Info Box */
                .info-box {
                    display: flex;
                    gap: 12px;
                    padding: 16px;
                    background: #f0fdf4;
                    border-radius: 12px;
                    margin-bottom: 20px;
                    border: 1px solid #dcfce7;
                }

                .info-content {
                    flex: 1;
                }

                .info-content strong {
                    font-size: 12px;
                    color: #166534;
                    display: block;
                    margin-bottom: 8px;
                }

                .info-content ul {
                    margin: 0;
                    padding-left: 20px;
                }

                .info-content li {
                    font-size: 11px;
                    color: #166534;
                    margin-bottom: 4px;
                }

                /* Form Actions */
                .form-actions {
                    display: flex;
                    gap: 12px;
                }

                .cancel-btn {
                    flex: 1;
                    padding: 10px;
                    background: #f1f5f9;
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                }

                .submit-btn {
                    flex: 2;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    padding: 10px;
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

                .submit-btn:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* Loading */
                .manual-record-loading {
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

                .loading-dots {
                    color: #94a3b8;
                }

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .form-grid {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .manual-record-page {
                        padding: 16px;
                    }

                    .header-left {
                        flex-direction: column;
                        align-items: flex-start;
                    }

                    .form-container {
                        padding: 20px;
                    }

                    .form-row {
                        grid-template-columns: 1fr;
                    }

                    .status-options {
                        justify-content: center;
                    }

                    .form-actions {
                        flex-direction: column;
                    }
                }
            `}</style>
        </div>
    );
}