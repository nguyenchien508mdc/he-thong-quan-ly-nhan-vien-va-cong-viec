// frontend/src/pages/assets/Assign.tsx
import { useState, useEffect, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    X,
    User,
    Calendar,
    FileText,
    CheckCircle,
    AlertCircle,
    Search,
    Users,
    Package,
    Laptop,
    Monitor,
    Printer,
    Smartphone,
    Truck,
    DollarSign,
    MapPin,
    Hash
} from 'lucide-react';

// APIs
import * as AssetAPI from '@/api/asset.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Asset, Employee } from '@/types';

// ============================
// TYPES
// ============================
type AssetType = 'computer' | 'monitor' | 'printer' | 'phone' | 'furniture' | 'other';

interface AssignFormData {
    employeeId: number;
    assignedDate: string;
    notes: string;
}

// ============================
// CONFIGURATION
// ============================
const TYPE_CONFIG: Record<AssetType, { label: string; icon: JSX.Element; color: string }> = {
    computer: { label: 'Máy tính', icon: <Laptop size={16} />, color: '#3b82f6' },
    monitor: { label: 'Màn hình', icon: <Monitor size={16} />, color: '#8b5cf6' },
    printer: { label: 'Máy in', icon: <Printer size={16} />, color: '#f59e0b' },
    phone: { label: 'Điện thoại', icon: <Smartphone size={16} />, color: '#10b981' },
    furniture: { label: 'Bàn ghế', icon: <Truck size={16} />, color: '#ec4899' },
    other: { label: 'Khác', icon: <Package size={16} />, color: '#64748b' }
};

// ============================
// ASSIGN MODAL COMPONENT
// ============================
interface AssignModalProps {
    isOpen: boolean;
    asset: Asset | null;
    onClose: () => void;
    onSuccess: () => void;
}

export default function AssignModal({ isOpen, asset, onClose, onSuccess }: AssignModalProps) {
    const navigate = useNavigate();
    // const { isAdmin, isHR } = useUserRole();

    const [formData, setFormData] = useState<AssignFormData>({
        employeeId: 0,
        assignedDate: new Date().toISOString().split('T')[0],
        notes: ''
    });

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);

    // Fetch employees
    useEffect(() => {
        if (isOpen) {
            fetchEmployees();
        }
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) {
            resetForm();
        }
    }, [isOpen]);

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            const data = await EmployeeAPI.getAllEmployees();
            setEmployees(data);
        } catch (error) {
            console.error('Failed to fetch employees:', error);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormData({
            employeeId: 0,
            assignedDate: new Date().toISOString().split('T')[0],
            notes: ''
        });
        setSearchTerm('');
        setSelectedEmployee(null);
        setShowEmployeeDropdown(false);
    };

    const filteredEmployees = employees.filter(emp =>
        emp.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.employee_code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const handleSelectEmployee = (employee: Employee) => {
        setSelectedEmployee(employee);
        setFormData(prev => ({ ...prev, employeeId: employee.id }));
        setSearchTerm(employee.full_name);
        setShowEmployeeDropdown(false);
    };

    const handleSubmit = async () => {
        if (!asset || !formData.employeeId) {
            alert('Vui lòng chọn nhân viên');
            return;
        }

        setSubmitting(true);
        try {
            await AssetAPI.assignAsset(String(asset.id), String(formData.employeeId));
            alert(`Đã cấp phát tài sản "${asset.name}" thành công!`);
            onSuccess();
            onClose();
        } catch (error: any) {
            console.error('Failed to assign asset:', error);
            const message = error.response?.data?.message || 'Cấp phát tài sản thất bại';
            alert(message);
        } finally {
            setSubmitting(false);
        }
    };

    if (!isOpen || !asset) return null;

    const typeConfig = TYPE_CONFIG[asset.type as AssetType] || TYPE_CONFIG.other;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container assign-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Cấp phát tài sản</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-body">
                    {/* Asset Info */}
                    <div className="asset-info-section">
                        <div className="asset-icon" style={{ backgroundColor: `${typeConfig.color}15`, color: typeConfig.color }}>
                            {typeConfig.icon}
                        </div>
                        <div className="asset-details">
                            <div className="asset-name">{asset.name}</div>
                            <div className="asset-code">{asset.asset_code}</div>
                            {asset.serial_number && (
                                <div className="asset-serial">
                                    <Hash size={12} />
                                    SN: {asset.serial_number}
                                </div>
                            )}
                            {asset.location && (
                                <div className="asset-location">
                                    <MapPin size={12} />
                                    {asset.location}
                                </div>
                            )}
                        </div>
                        <div className="asset-value">
                            <DollarSign size={14} />
                            {asset.current_value?.toLocaleString('vi-VN') || 0}đ
                        </div>
                    </div>

                    {/* Employee Selection */}
                    <div className="form-group">
                        <label>Chọn nhân viên <span className="required">*</span></label>
                        <div className="employee-selector">
                            <div className="selector-input" onClick={() => setShowEmployeeDropdown(!showEmployeeDropdown)}>
                                <User size={16} className="input-icon" />
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm nhân viên..."
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setShowEmployeeDropdown(true);
                                        if (e.target.value === '') {
                                            setSelectedEmployee(null);
                                            setFormData(prev => ({ ...prev, employeeId: 0 }));
                                        }
                                    }}
                                    className="employee-search-input"
                                />
                            </div>

                            {showEmployeeDropdown && (
                                <div className="dropdown-list">
                                    {loading ? (
                                        <div className="dropdown-loading">Đang tải...</div>
                                    ) : filteredEmployees.length === 0 ? (
                                        <div className="dropdown-empty">Không tìm thấy nhân viên</div>
                                    ) : (
                                        filteredEmployees.map(emp => (
                                            <div
                                                key={emp.id}
                                                className={`dropdown-item ${selectedEmployee?.id === emp.id ? 'selected' : ''}`}
                                                onClick={() => handleSelectEmployee(emp)}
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
                                                    <div className="employee-dept">{emp.department_id || '—'}</div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Selected Employee Info */}
                    {selectedEmployee && (
                        <div className="selected-employee-info">
                            <div className="info-header">
                                <Users size={14} />
                                <span>Thông tin nhân viên</span>
                            </div>
                            <div className="info-content">
                                <div className="info-row">
                                    <span>Họ tên:</span>
                                    <strong>{selectedEmployee.full_name}</strong>
                                </div>
                                <div className="info-row">
                                    <span>Mã NV:</span>
                                    <strong>{selectedEmployee.employee_code}</strong>
                                </div>
                                <div className="info-row">
                                    <span>Email:</span>
                                    <strong>{selectedEmployee.email || '—'}</strong>
                                </div>
                                <div className="info-row">
                                    <span>Phòng ban:</span>
                                    <strong>{selectedEmployee.department_id || '—'}</strong>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Assigned Date */}
                    <div className="form-group">
                        <label>Ngày cấp phát</label>
                        <div className="input-wrapper">
                            <Calendar size={16} />
                            <input
                                type="date"
                                value={formData.assignedDate}
                                onChange={(e) => setFormData(prev => ({ ...prev, assignedDate: e.target.value }))}
                                className="form-input"
                                max={new Date().toISOString().split('T')[0]}
                            />
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="form-group">
                        <label>Ghi chú (tùy chọn)</label>
                        <div className="input-wrapper">
                            <FileText size={16} />
                            <textarea
                                rows={3}
                                placeholder="Nhập ghi chú về việc cấp phát..."
                                value={formData.notes}
                                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                                className="form-textarea"
                            />
                        </div>
                    </div>

                    {/* Warning Note */}
                    <div className="warning-note">
                        <AlertCircle size={14} />
                        <span>Sau khi cấp phát, tài sản sẽ chuyển sang trạng thái "Đã cấp" và không thể cấp cho nhân viên khác cho đến khi thu hồi.</span>
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button
                        className="modal-btn assign"
                        onClick={handleSubmit}
                        disabled={!formData.employeeId || submitting}
                    >
                        {submitting ? (
                            <>Đang xử lý...</>
                        ) : (
                            <>
                                <CheckCircle size={16} />
                                Cấp phát
                            </>
                        )}
                    </button>
                </div>
            </div>

            <style>{`
                .modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0,0,0,0.5);
                    backdrop-filter: blur(4px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                }

                .modal-container {
                    background: white;
                    border-radius: 24px;
                    max-width: 90%;
                    max-height: 90vh;
                    overflow-y: auto;
                    animation: modalSlideIn 0.3s ease;
                }

                .assign-modal {
                    width: 550px;
                }

                @keyframes modalSlideIn {
                    from {
                        opacity: 0;
                        transform: translateY(-20px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }

                .modal-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 20px 24px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .modal-header h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0;
                }

                .modal-close {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                    transition: color 0.2s;
                }

                .modal-close:hover {
                    color: #475569;
                }

                .modal-body {
                    padding: 24px;
                }

                .modal-footer {
                    display: flex;
                    justify-content: flex-end;
                    gap: 12px;
                    padding: 16px 24px 24px;
                    border-top: 1px solid #f1f5f9;
                }

                .modal-btn {
                    padding: 10px 20px;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: none;
                }

                .modal-btn.cancel {
                    background: #f1f5f9;
                    color: #475569;
                }

                .modal-btn.cancel:hover {
                    background: #e2e8f0;
                }

                .modal-btn.assign {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    background: linear-gradient(135deg, #10b981, #059669);
                    color: white;
                }

                .modal-btn.assign:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(16,185,129,0.4);
                }

                .modal-btn.assign:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                /* Asset Info Section */
                .asset-info-section {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    padding: 16px;
                    background: #f8fafc;
                    border-radius: 16px;
                    margin-bottom: 24px;
                }

                .asset-icon {
                    width: 52px;
                    height: 52px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .asset-details {
                    flex: 1;
                }

                .asset-name {
                    font-size: 15px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .asset-code {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 2px;
                }

                .asset-serial, .asset-location {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 10px;
                    color: #64748b;
                    margin-top: 4px;
                }

                .asset-value {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 14px;
                    font-weight: 600;
                    color: #059669;
                }

                /* Form Group */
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
                    padding: 10px 12px 10px 38px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    resize: vertical;
                    font-family: inherit;
                }

                /* Employee Selector */
                .employee-selector {
                    position: relative;
                }

                .selector-input {
                    display: flex;
                    align-items: center;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    background: white;
                    cursor: pointer;
                }

                .input-icon {
                    margin-left: 12px;
                    color: #94a3b8;
                }

                .employee-search-input {
                    flex: 1;
                    padding: 10px 12px;
                    border: none;
                    outline: none;
                    font-size: 13px;
                    background: transparent;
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

                .dropdown-loading, .dropdown-empty {
                    padding: 20px;
                    text-align: center;
                    color: #94a3b8;
                    font-size: 13px;
                }

                .dropdown-item {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px;
                    cursor: pointer;
                    transition: background 0.2s;
                }

                .dropdown-item:hover {
                    background: #f8fafc;
                }

                .dropdown-item.selected {
                    background: #eff6ff;
                }

                .employee-avatar {
                    width: 40px;
                    height: 40px;
                    border-radius: 20px;
                    overflow: hidden;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    flex-shrink: 0;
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
                    font-size: 16px;
                    font-weight: 600;
                }

                .employee-info {
                    flex: 1;
                }

                .employee-name {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .employee-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .employee-dept {
                    font-size: 10px;
                    color: #3b82f6;
                    margin-top: 2px;
                }

                /* Selected Employee Info */
                .selected-employee-info {
                    background: #ecfdf5;
                    border-radius: 12px;
                    padding: 12px;
                    margin-bottom: 20px;
                    border: 1px solid #d1fae5;
                }

                .info-header {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 12px;
                    font-weight: 500;
                    color: #059669;
                    margin-bottom: 10px;
                    padding-bottom: 8px;
                    border-bottom: 1px solid #d1fae5;
                }

                .info-content {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .info-row {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    font-size: 12px;
                }

                .info-row span {
                    width: 70px;
                    color: #64748b;
                }

                .info-row strong {
                    color: #1e293b;
                }

                /* Warning Note */
                .warning-note {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 12px;
                    background: #fffbeb;
                    border-radius: 10px;
                    border: 1px solid #fde68a;
                    font-size: 11px;
                    color: #92400e;
                    margin-top: 20px;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .assign-modal {
                        width: 95%;
                    }

                    .asset-info-section {
                        flex-wrap: wrap;
                    }

                    .asset-value {
                        margin-left: auto;
                    }

                    .info-row {
                        flex-wrap: wrap;
                    }
                }
            `}</style>
        </div>
    );
}