// frontend/src/pages/assets/Create.tsx
import { useState, useEffect, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Save,
    Package,
    X,
    Plus,
    DollarSign,
    Calendar,
    MapPin,
    FileText,
    Hash,
    Laptop,
    Monitor,
    Printer,
    Smartphone,
    Truck,
    HelpCircle,
    AlertCircle
} from 'lucide-react';

// APIs
import * as AssetAPI from '@/api/asset.api';

// Types
import type { Asset } from '@/types';

// ============================
// TYPES
// ============================
type AssetType = 'computer' | 'monitor' | 'printer' | 'phone' | 'furniture' | 'other';
type AssetStatus = 'available' | 'assigned' | 'maintenance' | 'damaged' | 'disposed';

interface AssetFormData {
    assetCode: string;
    name: string;
    type: AssetType;
    serialNumber: string;
    purchaseDate: string;
    purchasePrice: number;
    currentValue: number;
    location: string;
    notes: string;
    status: AssetStatus;
}

// ============================
// CONFIGURATION
// ============================
const TYPE_OPTIONS: { value: AssetType; label: string; icon: JSX.Element; color: string }[] = [
    { value: 'computer', label: 'Máy tính', icon: <Laptop size={18} />, color: '#3b82f6' },
    { value: 'monitor', label: 'Màn hình', icon: <Monitor size={18} />, color: '#8b5cf6' },
    { value: 'printer', label: 'Máy in', icon: <Printer size={18} />, color: '#f59e0b' },
    { value: 'phone', label: 'Điện thoại', icon: <Smartphone size={18} />, color: '#10b981' },
    { value: 'furniture', label: 'Bàn ghế', icon: <Truck size={18} />, color: '#ec4899' },
    { value: 'other', label: 'Khác', icon: <Package size={18} />, color: '#64748b' }
];

const STATUS_OPTIONS: { value: AssetStatus; label: string; color: string; bg: string }[] = [
    { value: 'available', label: 'Có sẵn', color: '#10b981', bg: '#ecfdf5' },
    { value: 'assigned', label: 'Đã cấp', color: '#3b82f6', bg: '#eff6ff' },
    { value: 'maintenance', label: 'Bảo trì', color: '#f59e0b', bg: '#fffbeb' },
    { value: 'damaged', label: 'Hư hỏng', color: '#ef4444', bg: '#fef2f2' },
    { value: 'disposed', label: 'Thanh lý', color: '#64748b', bg: '#f1f5f9' }
];

// ============================
// MAIN COMPONENT
// ============================
export default function CreateAsset() {
    const navigate = useNavigate();
    const { isAdmin, isHR } = useUserRole();

    const [formData, setFormData] = useState<AssetFormData>({
        assetCode: '',
        name: '',
        type: 'computer',
        serialNumber: '',
        purchaseDate: '',
        purchasePrice: 0,
        currentValue: 0,
        location: '',
        notes: '',
        status: 'available'
    });

    const [loading, setLoading] = useState(false);
    const [depreciationYears, setDepreciationYears] = useState(3);

    // Check permission
    useEffect(() => {
        if (!isAdmin && !isHR) {
            navigate('/assets');
        }
    }, [isAdmin, isHR, navigate]);

    // Auto-calculate current value based on purchase price and depreciation
    useEffect(() => {
        if (formData.purchasePrice && formData.purchaseDate) {
            const purchaseDate = new Date(formData.purchaseDate);
            const today = new Date();
            const yearsDiff = (today.getTime() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
            const depreciationRate = 1 / depreciationYears;
            const depreciationAmount = formData.purchasePrice * Math.min(depreciationRate * yearsDiff, 0.9);
            const calculatedValue = Math.max(0, formData.purchasePrice - depreciationAmount);
            setFormData(prev => ({ ...prev, currentValue: Math.round(calculatedValue) }));
        }
    }, [formData.purchasePrice, formData.purchaseDate, depreciationYears]);

    const handleChange = (field: keyof AssetFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const generateAssetCode = () => {
        const prefix = 'AST';
        const timestamp = Date.now().toString().slice(-6);
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
        const newCode = `${prefix}${timestamp}${random}`;
        handleChange('assetCode', newCode);
    };

    const validateForm = (): boolean => {
        if (!formData.assetCode.trim()) {
            alert('Vui lòng nhập mã tài sản');
            return false;
        }
        if (!formData.name.trim()) {
            alert('Vui lòng nhập tên tài sản');
            return false;
        }
        if (formData.purchasePrice < 0) {
            alert('Giá trị tài sản không hợp lệ');
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            const payload = {
                assetCode: formData.assetCode,
                name: formData.name,
                type: formData.type,
                serialNumber: formData.serialNumber || undefined,
                purchaseDate: formData.purchaseDate || undefined,
                purchasePrice: formData.purchasePrice || 0,
                currentValue: formData.currentValue || formData.purchasePrice,
                location: formData.location || undefined,
                notes: formData.notes || undefined,
                status: formData.status
            };

            await AssetAPI.createAsset(payload);
            alert('Thêm tài sản thành công!');
            navigate('/assets');
        } catch (error: any) {
            console.error('Failed to create asset:', error);
            const message = error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
            alert(message);
        } finally {
            setLoading(false);
        }
    };

    const selectedType = TYPE_OPTIONS.find(t => t.value === formData.type);
    const selectedStatus = STATUS_OPTIONS.find(s => s.value === formData.status);

    return (
        <div className="create-asset-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/assets')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Thêm tài sản mới</h1>
                        <p>Nhập thông tin chi tiết của tài sản, thiết bị</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="cancel-btn" onClick={() => navigate('/assets')}>
                        Hủy
                    </button>
                    <button className="submit-btn" onClick={handleSubmit} disabled={loading}>
                        {loading ? (
                            <>Đang lưu...</>
                        ) : (
                            <>
                                <Save size={16} />
                                Lưu tài sản
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Form Container */}
            <div className="form-container">
                <div className="form-grid">
                    {/* Left Column */}
                    <div className="form-left">
                        {/* Asset Code */}
                        <div className="form-group">
                            <label>Mã tài sản <span className="required">*</span></label>
                            <div className="code-input-wrapper">
                                <div className="input-wrapper">
                                    <Hash size={16} />
                                    <input
                                        type="text"
                                        placeholder="ASTxxxxxx"
                                        value={formData.assetCode}
                                        onChange={(e) => handleChange('assetCode', e.target.value)}
                                        className="form-input"
                                    />
                                </div>
                                <button type="button" className="generate-code-btn" onClick={generateAssetCode}>
                                    Tạo mã tự động
                                </button>
                            </div>
                        </div>

                        {/* Asset Name */}
                        <div className="form-group">
                            <label>Tên tài sản <span className="required">*</span></label>
                            <div className="input-wrapper">
                                <Package size={16} />
                                <input
                                    type="text"
                                    placeholder="VD: Laptop Dell XPS 15"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    className="form-input"
                                />
                            </div>
                        </div>

                        {/* Asset Type */}
                        <div className="form-group">
                            <label>Loại tài sản</label>
                            <div className="type-options">
                                {TYPE_OPTIONS.map(option => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        className={`type-btn ${formData.type === option.value ? 'active' : ''}`}
                                        style={{
                                            background: formData.type === option.value ? `${option.color}15` : '#f8fafc',
                                            borderColor: formData.type === option.value ? option.color : '#e2e8f0',
                                            color: formData.type === option.value ? option.color : '#64748b'
                                        }}
                                        onClick={() => handleChange('type', option.value)}
                                    >
                                        {option.icon}
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Serial Number */}
                        <div className="form-group">
                            <label>Số serial</label>
                            <div className="input-wrapper">
                                <Hash size={16} />
                                <input
                                    type="text"
                                    placeholder="Số serial của thiết bị"
                                    value={formData.serialNumber}
                                    onChange={(e) => handleChange('serialNumber', e.target.value)}
                                    className="form-input"
                                />
                            </div>
                        </div>

                        {/* Purchase Info */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Ngày mua</label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.purchaseDate}
                                        onChange={(e) => handleChange('purchaseDate', e.target.value)}
                                        className="form-input"
                                        max={new Date().toISOString().split('T')[0]}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Giá trị mua</label>
                                <div className="input-wrapper">
                                    <DollarSign size={16} />
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={formData.purchasePrice || ''}
                                        onChange={(e) => handleChange('purchasePrice', parseFloat(e.target.value))}
                                        className="form-input"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Current Value & Depreciation */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Giá trị hiện tại</label>
                                <div className="input-wrapper">
                                    <DollarSign size={16} />
                                    <input
                                        type="number"
                                        placeholder="0"
                                        value={formData.currentValue || ''}
                                        onChange={(e) => handleChange('currentValue', parseFloat(e.target.value))}
                                        className="form-input"
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Khấu hao (năm)</label>
                                <select
                                    value={depreciationYears}
                                    onChange={(e) => setDepreciationYears(parseInt(e.target.value))}
                                    className="form-select"
                                >
                                    <option value="1">1 năm</option>
                                    <option value="2">2 năm</option>
                                    <option value="3">3 năm</option>
                                    <option value="5">5 năm</option>
                                    <option value="10">10 năm</option>
                                </select>
                            </div>
                        </div>

                        {/* Location */}
                        <div className="form-group">
                            <label>Vị trí</label>
                            <div className="input-wrapper">
                                <MapPin size={16} />
                                <input
                                    type="text"
                                    placeholder="VD: Tầng 3, Phòng IT"
                                    value={formData.location}
                                    onChange={(e) => handleChange('location', e.target.value)}
                                    className="form-input"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="form-right">
                        {/* Status */}
                        <div className="form-group">
                            <label>Tình trạng</label>
                            <div className="status-options">
                                {STATUS_OPTIONS.map(option => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        className={`status-btn ${formData.status === option.value ? 'active' : ''}`}
                                        style={{
                                            background: formData.status === option.value ? option.bg : '#f8fafc',
                                            borderColor: formData.status === option.value ? option.color : '#e2e8f0',
                                            color: formData.status === option.value ? option.color : '#64748b'
                                        }}
                                        onClick={() => handleChange('status', option.value)}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Notes */}
                        <div className="form-group">
                            <label>Ghi chú</label>
                            <div className="input-wrapper">
                                <FileText size={16} />
                                <textarea
                                    rows={4}
                                    placeholder="Nhập ghi chú về tài sản..."
                                    value={formData.notes}
                                    onChange={(e) => handleChange('notes', e.target.value)}
                                    className="form-textarea"
                                />
                            </div>
                        </div>

                        {/* Preview Card */}
                        <div className="preview-card">
                            <h3>Thông tin tài sản</h3>
                            <div className="preview-content">
                                <div className="preview-icon" style={{ backgroundColor: `${selectedType?.color}15`, color: selectedType?.color }}>
                                    {selectedType?.icon}
                                </div>
                                <div className="preview-details">
                                    <div className="preview-name">{formData.name || 'Tên tài sản'}</div>
                                    <div className="preview-code">{formData.assetCode || 'Mã tài sản'}</div>
                                </div>
                            </div>
                            <div className="preview-stats">
                                <div className="preview-stat">
                                    <span>Loại:</span>
                                    <strong>{selectedType?.label}</strong>
                                </div>
                                <div className="preview-stat">
                                    <span>Trạng thái:</span>
                                    <strong style={{ color: selectedStatus?.color }}>{selectedStatus?.label}</strong>
                                </div>
                                <div className="preview-stat">
                                    <span>Giá trị:</span>
                                    <strong className="value">{formData.currentValue?.toLocaleString('vi-VN') || 0}đ</strong>
                                </div>
                                {formData.location && (
                                    <div className="preview-stat">
                                        <span>Vị trí:</span>
                                        <strong>{formData.location}</strong>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Help Box */}
                        <div className="help-box">
                            <HelpCircle size={16} />
                            <div className="help-content">
                                <strong>Lưu ý:</strong>
                                <ul>
                                    <li>Mã tài sản nên có cấu trúc thống nhất (VD: AST-XXX-XXX)</li>
                                    <li>Giá trị hiện tại sẽ được tính tự động theo khấu hao</li>
                                    <li>Tài sản có thể được cấp phát sau khi tạo</li>
                                    <li>Nhập số serial để dễ dàng quản lý bảo hành</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .create-asset-page {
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

                .form-select {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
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

                /* Code Input */
                .code-input-wrapper {
                    display: flex;
                    gap: 10px;
                }

                .code-input-wrapper .input-wrapper {
                    flex: 1;
                }

                .generate-code-btn {
                    padding: 0 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 12px;
                    cursor: pointer;
                    white-space: nowrap;
                }

                /* Type Options */
                .type-options {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 10px;
                }

                .type-btn {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                    padding: 10px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 12px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                /* Status Options */
                .status-options {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 10px;
                }

                .status-btn {
                    padding: 10px;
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

                .preview-content {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 16px;
                }

                .preview-icon {
                    width: 52px;
                    height: 52px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .preview-name {
                    font-size: 15px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .preview-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .preview-stats {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                }

                .preview-stat {
                    display: flex;
                    justify-content: space-between;
                    font-size: 12px;
                }

                .preview-stat span {
                    color: #64748b;
                }

                .preview-stat strong {
                    color: #1e293b;
                }

                .preview-stat .value {
                    color: #059669;
                }

                /* Help Box */
                .help-box {
                    display: flex;
                    gap: 12px;
                    padding: 16px;
                    background: #f0fdf4;
                    border-radius: 12px;
                    border: 1px solid #dcfce7;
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

                /* Responsive */
                @media (max-width: 1024px) {
                    .form-grid {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .create-asset-page {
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
                    }

                    .type-options {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .status-options {
                        grid-template-columns: 1fr;
                    }

                    .code-input-wrapper {
                        flex-direction: column;
                    }
                }
            `}</style>
        </div>
    );
}