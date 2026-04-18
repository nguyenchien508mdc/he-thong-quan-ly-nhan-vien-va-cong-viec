// frontend/src/pages/leaves/Create.tsx
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
    ArrowLeft,
    Save,
    Calendar,
    FileText,
    Upload,
    X,
    CheckCircle,
    AlertCircle,
    Clock,
    Info,
    HelpCircle,
    Paperclip,
    Image as ImageIcon,
    File,
    Trash2,
    Plus,
    Minus
} from 'lucide-react';

// APIs
import * as LeaveAPI from '@/api/leave.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Employee } from '@/types';

// ============================
// TYPES
// ============================
type LeaveType = 'annual' | 'sick' | 'unpaid' | 'maternity' | 'paternity' | 'bereavement' | 'other';

interface LeaveFormData {
    leaveType: LeaveType;
    startDate: string;
    endDate: string;
    reason: string;
    attachments: File[];
}

// ============================
// CONFIGURATION
// ============================
const LEAVE_TYPE_CONFIG: Record<LeaveType, { label: string; description: string; color: string; bg: string; icon: string; maxDays?: number }> = {
    annual: {
        label: 'Nghỉ phép năm',
        description: 'Nghỉ phép theo quy định của công ty',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: '🏖️',
        maxDays: 12
    },
    sick: {
        label: 'Nghỉ ốm',
        description: 'Nghỉ do ốm đau, bệnh tật (cần giấy chứng nhận)',
        color: '#8b5cf6',
        bg: '#f5f3ff',
        icon: '🤒',
        maxDays: 30
    },
    unpaid: {
        label: 'Nghỉ không lương',
        description: 'Nghỉ không hưởng lương',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: '💰'
    },
    maternity: {
        label: 'Nghỉ thai sản',
        description: 'Nghỉ thai sản cho lao động nữ',
        color: '#ec4899',
        bg: '#fdf2f8',
        icon: '👶',
        maxDays: 180
    },
    paternity: {
        label: 'Nghỉ thai sản (nam)',
        description: 'Nghỉ thai sản cho lao động nam',
        color: '#06b6d4',
        bg: '#ecfeff',
        icon: '👶',
        maxDays: 30
    },
    bereavement: {
        label: 'Nghỉ tang lễ',
        description: 'Nghỉ việc riêng do tang lễ',
        color: '#64748b',
        bg: '#f1f5f9',
        icon: '🕊️',
        maxDays: 3
    },
    other: {
        label: 'Nghỉ khác',
        description: 'Các loại nghỉ khác',
        color: '#6b7280',
        bg: '#f3f4f6',
        icon: '📝'
    }
};

// ============================
// RICH TEXT EDITOR (Simple)
// ============================
interface RichTextEditorProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

const RichTextEditor = ({ value, onChange, placeholder }: RichTextEditorProps) => {
    const editorRef = useRef<HTMLDivElement>(null);

    // sync value -> editor
    useEffect(() => {
        if (editorRef.current && editorRef.current.innerHTML !== value) {
            editorRef.current.innerHTML = value || '';
        }
    }, [value]);

    const applyFormat = (command: string) => {
        document.execCommand(command, false);

        if (editorRef.current) {
            onChange(editorRef.current.innerHTML);
        }
    };

    return (
        <div className="rich-editor">
            {/* Toolbar */}
            <div className="editor-toolbar">
                <button type="button" onClick={() => applyFormat('bold')}><strong>B</strong></button>
                <button type="button" onClick={() => applyFormat('italic')}><em>I</em></button>
                <button type="button" onClick={() => applyFormat('underline')}><u>U</u></button>
                <button type="button" onClick={() => applyFormat('insertUnorderedList')}>•</button>
                <button type="button" onClick={() => applyFormat('insertOrderedList')}>1.</button>
            </div>

            {/* Editor */}
            <div
                ref={editorRef}
                className="editor-content"
                contentEditable
                data-placeholder={placeholder}
                onInput={(e) => onChange(e.currentTarget.innerHTML)}
            />

            {/* CSS inline luôn */}
            <style>
                {`
                .editor-content {
                    min-height: 120px;
                    border: 1px solid #ccc;
                    padding: 10px;
                    border-radius: 6px;
                    outline: none;
                }

                .editor-content:empty:before {
                    content: attr(data-placeholder);
                    color: #999;
                }

                .editor-toolbar {
                    margin-bottom: 6px;
                }

                .editor-toolbar button {
                    margin-right: 4px;
                    padding: 4px 8px;
                    cursor: pointer;
                }
                `}
            </style>
        </div>
    );
};

// ============================
// FILE UPLOAD COMPONENT
// ============================
interface FileUploadProps {
    files: File[];
    onAdd: (files: File[]) => void;
    onRemove: (index: number) => void;
    maxSize?: number; // MB
    accept?: string;
}

const FileUpload = ({ files, onAdd, onRemove, maxSize = 5, accept = "image/*,application/pdf,.doc,.docx" }: FileUploadProps) => {
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const handleFileSelect = (selectedFiles: FileList | null) => {
        if (!selectedFiles) return;

        const validFiles: File[] = [];
        const errors: string[] = [];

        Array.from(selectedFiles).forEach(file => {
            if (file.size > maxSize * 1024 * 1024) {
                errors.push(`${file.name} vượt quá ${maxSize}MB`);
            } else {
                validFiles.push(file);
            }
        });

        if (errors.length > 0) {
            alert(errors.join('\n'));
        }

        if (validFiles.length > 0) {
            onAdd(validFiles);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        handleFileSelect(e.dataTransfer.files);
    };

    const getFileIcon = (file: File) => {
        if (file.type.startsWith('image/')) return <ImageIcon size={16} />;
        if (file.type === 'application/pdf') return <File size={16} />;
        return <Paperclip size={16} />;
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    return (
        <div className="file-upload">
            <div
                className={`dropzone ${isDragging ? 'dragging' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    type="file"
                    ref={(ref) => { fileInputRef.current = ref; }}
                    onChange={(e) => handleFileSelect(e.target.files)}
                    multiple
                    accept={accept}
                    style={{ display: 'none' }}
                />
                <Upload size={32} />
                <p>Kéo thả file vào đây hoặc click để chọn</p>
                <span className="hint">Hỗ trợ: JPG, PNG, PDF, DOC, DOCX (Tối đa {maxSize}MB/file)</span>
            </div>

            {files.length > 0 && (
                <div className="file-list">
                    <div className="file-list-header">
                        <span>Đã chọn ({files.length} file)</span>
                    </div>
                    {files.map((file, index) => (
                        <div key={index} className="file-item">
                            <div className="file-icon">{getFileIcon(file)}</div>
                            <div className="file-info">
                                <div className="file-name">{file.name}</div>
                                <div className="file-size">{formatFileSize(file.size)}</div>
                            </div>
                            <button className="remove-file" onClick={() => onRemove(index)}>
                                <Trash2 size={14} />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function CreateLeave() {
    const navigate = useNavigate();
    const { employee } = useAuth();

    const [formData, setFormData] = useState<LeaveFormData>({
        leaveType: 'annual',
        startDate: '',
        endDate: '',
        reason: '',
        attachments: []
    });

    const [leaveBalance, setLeaveBalance] = useState<number>(12);
    const [totalDays, setTotalDays] = useState<number>(0);
    const [loading, setLoading] = useState(false);
    const [loadingBalance, setLoadingBalance] = useState(true);
    const [dateError, setDateError] = useState<string>('');

    // Fetch leave balance
    const fetchLeaveBalance = useCallback(async () => {
        if (!employee?.id) return;
        setLoadingBalance(true);
        try {
            const balance = await LeaveAPI.getMyLeaveBalance();
            setLeaveBalance(balance);
        } catch (error) {
            console.error('Failed to fetch leave balance:', error);
            setLeaveBalance(12);
        } finally {
            setLoadingBalance(false);
        }
    }, [employee?.id]);

    useEffect(() => {
        fetchLeaveBalance();
    }, [fetchLeaveBalance]);

    // Calculate total days when dates change
    useEffect(() => {
        if (formData.startDate && formData.endDate) {
            const start = new Date(formData.startDate);
            const end = new Date(formData.endDate);

            if (end < start) {
                setDateError('Ngày kết thúc phải sau ngày bắt đầu');
                setTotalDays(0);
                return;
            }

            const diffTime = Math.abs(end.getTime() - start.getTime());
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
            setTotalDays(diffDays);
            setDateError('');

            // Check balance for annual leave
            if (formData.leaveType === 'annual' && diffDays > leaveBalance) {
                setDateError(`Số ngày nghỉ (${diffDays}) vượt quá số ngày còn lại (${leaveBalance})`);
            }
        } else {
            setTotalDays(0);
            setDateError('');
        }
    }, [formData.startDate, formData.endDate, formData.leaveType, leaveBalance]);

    const handleChange = (field: keyof LeaveFormData, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));

        // Reset end date if leave type changes
        if (field === 'leaveType') {
            setFormData(prev => ({ ...prev, endDate: '' }));
        }
    };

    const handleAddFiles = (newFiles: File[]) => {
        setFormData(prev => ({
            ...prev,
            attachments: [...prev.attachments, ...newFiles]
        }));
    };

    const handleRemoveFile = (index: number) => {
        setFormData(prev => ({
            ...prev,
            attachments: prev.attachments.filter((_, i) => i !== index)
        }));
    };

    const validateForm = (): boolean => {
        if (!formData.startDate) {
            alert('Vui lòng chọn ngày bắt đầu');
            return false;
        }
        if (!formData.endDate) {
            alert('Vui lòng chọn ngày kết thúc');
            return false;
        }
        if (dateError) {
            alert(dateError);
            return false;
        }
        if (formData.leaveType === 'annual' && totalDays > leaveBalance) {
            alert(`Số ngày nghỉ (${totalDays}) vượt quá số ngày còn lại (${leaveBalance})`);
            return false;
        }
        return true;
    };

    const handleSubmit = async () => {
        if (!validateForm()) return;

        setLoading(true);
        try {
            const payload = new FormData();
            payload.append('leaveType', formData.leaveType);
            payload.append('startDate', formData.startDate);
            payload.append('endDate', formData.endDate);
            payload.append('reason', formData.reason);
            formData.attachments.forEach(file => {
                payload.append('attachments', file);
            });

            await LeaveAPI.createLeave(payload as any);
            alert('Gửi đơn nghỉ phép thành công!');
            navigate('/leaves');
        } catch (error: any) {
            console.error('Failed to create leave:', error);
            const message = error.response?.data?.message || 'Có lỗi xảy ra, vui lòng thử lại';
            alert(message);
        } finally {
            setLoading(false);
        }
    };

    const getLeaveTypeInfo = () => {
        return LEAVE_TYPE_CONFIG[formData.leaveType];
    };

    const typeInfo = getLeaveTypeInfo();

    return (
        <div className="create-leave-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <button className="back-btn" onClick={() => navigate('/leaves')}>
                        <ArrowLeft size={18} />
                        Quay lại
                    </button>
                    <div>
                        <h1>Đăng ký nghỉ phép</h1>
                        <p>Nhập thông tin đơn xin nghỉ phép</p>
                    </div>
                </div>
                <div className="header-right">
                    <button className="cancel-btn" onClick={() => navigate('/leaves')}>
                        Hủy
                    </button>
                    <button className="submit-btn" onClick={handleSubmit} disabled={loading}>
                        {loading ? (
                            <>Đang gửi...</>
                        ) : (
                            <>
                                <Save size={16} />
                                Gửi đơn
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Leave Balance Card */}
            <div className="balance-card">
                <div className="balance-icon">
                    <Calendar size={24} />
                </div>
                <div className="balance-info">
                    <div className="balance-label">Số ngày nghỉ phép còn lại</div>
                    {loadingBalance ? (
                        <div className="balance-value loading">...</div>
                    ) : (
                        <div className="balance-value">{leaveBalance} ngày</div>
                    )}
                </div>
                <div className="balance-note">
                    <Info size={14} />
                    <span>Nghỉ phép năm được tính từ ngày 01/01 đến 31/12</span>
                </div>
            </div>

            {/* Form Content */}
            <div className="form-container">
                <div className="form-grid">
                    {/* Left Column */}
                    <div className="form-left">
                        {/* Leave Type Selection */}
                        <div className="form-group">
                            <label>Loại nghỉ phép <span className="required">*</span></label>
                            <div className="leave-types-grid">
                                {Object.entries(LEAVE_TYPE_CONFIG).map(([key, config]) => (
                                    <button
                                        key={key}
                                        type="button"
                                        className={`leave-type-btn ${formData.leaveType === key ? 'active' : ''}`}
                                        style={{
                                            background: formData.leaveType === key ? config.bg : '#f8fafc',
                                            borderColor: formData.leaveType === key ? config.color : '#e2e8f0',
                                            color: formData.leaveType === key ? config.color : '#64748b'
                                        }}
                                        onClick={() => handleChange('leaveType', key as LeaveType)}
                                    >
                                        <span className="type-icon">{config.icon}</span>
                                        <span className="type-label">{config.label}</span>
                                    </button>
                                ))}
                            </div>
                            <div className="type-description" style={{ color: typeInfo.color }}>
                                <HelpCircle size={14} />
                                {typeInfo.description}
                                {typeInfo.maxDays && (
                                    <span className="max-days"> (Tối đa {typeInfo.maxDays} ngày)</span>
                                )}
                            </div>
                        </div>

                        {/* Date Selection */}
                        <div className="form-row">
                            <div className="form-group">
                                <label>Ngày bắt đầu <span className="required">*</span></label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.startDate}
                                        onChange={(e) => handleChange('startDate', e.target.value)}
                                        className="form-input"
                                        min={new Date().toISOString().split('T')[0]}
                                    />
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Ngày kết thúc <span className="required">*</span></label>
                                <div className="input-wrapper">
                                    <Calendar size={16} />
                                    <input
                                        type="date"
                                        value={formData.endDate}
                                        onChange={(e) => handleChange('endDate', e.target.value)}
                                        className="form-input"
                                        min={formData.startDate || new Date().toISOString().split('T')[0]}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Total Days Display */}
                        {totalDays > 0 && (
                            <div className={`total-days ${dateError ? 'error' : ''}`}>
                                <div className="days-icon">
                                    <Clock size={18} />
                                </div>
                                <div className="days-info">
                                    <span className="days-label">Tổng số ngày nghỉ</span>
                                    <span className="days-value">{totalDays} ngày</span>
                                </div>
                                {dateError && (
                                    <div className="days-error">
                                        <AlertCircle size={14} />
                                        {dateError}
                                    </div>
                                )}
                                {formData.leaveType === 'annual' && !dateError && totalDays > 0 && (
                                    <div className="days-warning">
                                        {totalDays > leaveBalance ? (
                                            <AlertCircle size={14} />
                                        ) : (
                                            <CheckCircle size={14} />
                                        )}
                                        <span>Số ngày còn lại: {leaveBalance} ngày</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Reason */}
                        <div className="form-group">
                            <label>Lý do nghỉ</label>
                            <RichTextEditor
                                value={formData.reason}
                                onChange={(value) => handleChange('reason', value)}
                                placeholder="Nhập lý do nghỉ phép chi tiết..."
                            />
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="form-right">
                        {/* File Upload */}
                        <div className="form-group">
                            <label>Chứng từ đính kèm (nếu có)</label>
                            <FileUpload
                                files={formData.attachments}
                                onAdd={handleAddFiles}
                                onRemove={handleRemoveFile}
                                maxSize={5}
                                accept="image/*,.pdf,.doc,.docx"
                            />
                            <p className="field-hint">
                                <Info size={12} />
                                Nghỉ ốm cần có giấy chứng nhận của bệnh viện
                            </p>
                        </div>

                        {/* Summary Card */}
                        <div className="summary-card">
                            <h4>Thông tin đơn nghỉ</h4>
                            <div className="summary-item">
                                <span>Loại nghỉ:</span>
                                <strong>{typeInfo.label}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Thời gian:</span>
                                <strong>
                                    {formData.startDate ? new Date(formData.startDate).toLocaleDateString('vi-VN') : '—'}
                                    {' → '}
                                    {formData.endDate ? new Date(formData.endDate).toLocaleDateString('vi-VN') : '—'}
                                </strong>
                            </div>
                            <div className="summary-item">
                                <span>Số ngày:</span>
                                <strong className="days-highlight">{totalDays} ngày</strong>
                            </div>
                            <div className="summary-item">
                                <span>Trạng thái:</span>
                                <span className="status-badge pending">
                                    <Clock size={12} />
                                    Chờ duyệt
                                </span>
                            </div>
                            {formData.attachments.length > 0 && (
                                <div className="summary-item">
                                    <span>Đính kèm:</span>
                                    <strong>{formData.attachments.length} file</strong>
                                </div>
                            )}
                        </div>

                        {/* Important Notes */}
                        <div className="notes-card">
                            <h4>Lưu ý quan trọng</h4>
                            <ul>
                                <li>Đơn nghỉ phép cần được gửi trước ít nhất 3 ngày làm việc</li>
                                <li>Nghỉ ốm cần có giấy chứng nhận của cơ sở y tế</li>
                                <li>Nghỉ phép năm không được vượt quá số ngày còn lại</li>
                                <li>Đơn sẽ được xử lý trong vòng 2 ngày làm việc</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

            <style>{`
                .create-leave-page {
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

                /* Balance Card */
                .balance-card {
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-radius: 20px;
                    padding: 20px 24px;
                    margin-bottom: 24px;
                    display: flex;
                    align-items: center;
                    gap: 20px;
                    color: white;
                }

                .balance-icon {
                    width: 56px;
                    height: 56px;
                    background: rgba(255,255,255,0.2);
                    border-radius: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .balance-info {
                    flex: 1;
                }

                .balance-label {
                    font-size: 13px;
                    opacity: 0.8;
                }

                .balance-value {
                    font-size: 32px;
                    font-weight: 700;
                }

                .balance-value.loading {
                    opacity: 0.6;
                }

                .balance-note {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    opacity: 0.7;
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

                /* Leave Types Grid */
                .leave-types-grid {
                    display: grid;
                    grid-template-columns: repeat(4, 1fr);
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .leave-type-btn {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 6px;
                    padding: 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    background: #f8fafc;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .leave-type-btn:hover {
                    transform: translateY(-2px);
                }

                .type-icon {
                    font-size: 24px;
                }

                .type-label {
                    font-size: 11px;
                    font-weight: 500;
                }

                .type-description {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    padding: 8px 12px;
                    background: #f8fafc;
                    border-radius: 8px;
                }

                .max-days {
                    font-size: 10px;
                    opacity: 0.7;
                }

                /* Total Days */
                .total-days {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    padding: 12px 16px;
                    background: #f8fafc;
                    border-radius: 12px;
                    margin-bottom: 24px;
                }

                .total-days.error {
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                }

                .days-icon {
                    width: 40px;
                    height: 40px;
                    background: white;
                    border-radius: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: #3b82f6;
                }

                .days-info {
                    flex: 1;
                }

                .days-label {
                    font-size: 11px;
                    color: #64748b;
                    display: block;
                }

                .days-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                }

                .days-error {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 12px;
                    color: #dc2626;
                }

                .days-warning {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    color: #f59e0b;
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
                    min-height: 120px;
                    padding: 12px;
                    font-size: 13px;
                    line-height: 1.5;
                    outline: none;
                }

                .editor-content[placeholder]:empty:before {
                    content: attr(placeholder);
                    color: #94a3b8;
                }

                /* File Upload */
                .file-upload {
                    margin-top: 4px;
                }

                .dropzone {
                    border: 2px dashed #e2e8f0;
                    border-radius: 12px;
                    padding: 32px;
                    text-align: center;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .dropzone:hover, .dropzone.dragging {
                    border-color: #667eea;
                    background: #f5f3ff;
                }

                .dropzone svg {
                    color: #94a3b8;
                    margin-bottom: 12px;
                }

                .dropzone p {
                    font-size: 13px;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                .hint {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .file-list {
                    margin-top: 12px;
                }

                .file-list-header {
                    font-size: 12px;
                    font-weight: 500;
                    color: #64748b;
                    margin-bottom: 8px;
                }

                .file-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 8px 12px;
                    background: #f8fafc;
                    border-radius: 8px;
                    margin-bottom: 6px;
                }

                .file-icon {
                    color: #64748b;
                }

                .file-info {
                    flex: 1;
                }

                .file-name {
                    font-size: 12px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .file-size {
                    font-size: 10px;
                    color: #94a3b8;
                }

                .remove-file {
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #94a3b8;
                }

                .remove-file:hover {
                    color: #dc2626;
                }

                .field-hint {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 8px;
                }

                /* Summary Card */
                .summary-card {
                    background: #f8fafc;
                    border-radius: 16px;
                    padding: 20px;
                    margin-bottom: 20px;
                }

                .summary-card h4 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 16px 0;
                    padding-bottom: 12px;
                    border-bottom: 1px solid #e2e8f0;
                }

                .summary-item {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 10px 0;
                    border-bottom: 1px solid #e2e8f0;
                }

                .summary-item:last-child {
                    border-bottom: none;
                }

                .summary-item span:first-child {
                    font-size: 12px;
                    color: #64748b;
                }

                .summary-item strong {
                    font-size: 13px;
                    color: #1e293b;
                }

                .days-highlight {
                    color: #3b82f6;
                    font-size: 16px;
                }

                .status-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 12px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .status-badge.pending {
                    background: #fffbeb;
                    color: #f59e0b;
                }

                /* Notes Card */
                .notes-card {
                    background: #fffbeb;
                    border-radius: 16px;
                    padding: 20px;
                    border: 1px solid #fde68a;
                }

                .notes-card h4 {
                    font-size: 14px;
                    font-weight: 600;
                    color: #92400e;
                    margin: 0 0 12px 0;
                }

                .notes-card ul {
                    margin: 0;
                    padding-left: 20px;
                }

                .notes-card li {
                    font-size: 12px;
                    color: #78350f;
                    margin-bottom: 8px;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .form-grid {
                        grid-template-columns: 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .create-leave-page {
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

                    .balance-card {
                        flex-direction: column;
                        text-align: center;
                    }

                    .leave-types-grid {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .form-row {
                        grid-template-columns: 1fr;
                    }

                    .form-container {
                        padding: 20px;
                    }
                }
            `}</style>
        </div>
    );
}