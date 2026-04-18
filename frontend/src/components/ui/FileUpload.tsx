// frontend/src/components/ui/FileUpload.tsx
import React, { useRef, useState, useCallback } from 'react';
import type { DragEvent } from 'react';

export type FileUploadVariant = 'default' | 'filled' | 'outline';
export type FileUploadSize = 'sm' | 'md' | 'lg';

export interface FileUploadProps {
    label?: string;
    multiple?: boolean;
    file?: File | null;
    files?: File[];
    onChange?: (files: File | File[] | null) => void;
    accept?: string;
    maxSize?: number;
    maxFiles?: number;
    showPreview?: boolean;
    showFileList?: boolean;
    placeholder?: string;
    size?: FileUploadSize;
    variant?: FileUploadVariant;
    disabled?: boolean;
    required?: boolean;
    error?: string;
    hint?: string;
    className?: string;
    clearable?: boolean;
    icon?: React.ReactNode;
    uploadUrl?: string;
    uploadHeaders?: Record<string, string>;
    uploadOnSelect?: boolean;
    onUploadProgress?: (progress: number) => void;
    onUploadSuccess?: (response: any) => void;
    onUploadError?: (error: Error) => void;
}

interface FileWithPreview extends File {
    preview?: string;
    uploadProgress?: number;
    uploadStatus?: 'pending' | 'uploading' | 'success' | 'error';
}

const FileUpload: React.FC<FileUploadProps> = ({
    label,
    multiple = false,
    file,
    files: externalFiles,
    onChange,
    accept,
    maxSize = 5 * 1024 * 1024,
    maxFiles = 10,
    showPreview = true,
    showFileList = true,
    placeholder = 'Click or drag files to upload',
    size = 'md',
    variant = 'default',
    disabled = false,
    required = false,
    error,
    hint,
    className = '',
    clearable = true,
    icon,
    uploadUrl,
    uploadHeaders = {},
    uploadOnSelect = false,
    onUploadProgress,
    onUploadSuccess,
    onUploadError,
}) => {
    const [internalFiles, setInternalFiles] = useState<FileWithPreview[]>(
        externalFiles || (file ? [file] : [])
    );
    const [dragActive, setDragActive] = useState(false);
    const [uploading, setUploading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'fileupload-sm';
            case 'lg': return 'fileupload-lg';
            default: return 'fileupload-md';
        }
    };

    const getVariantClass = () => {
        switch (variant) {
            case 'filled': return 'fileupload-filled';
            case 'outline': return 'fileupload-outline';
            default: return 'fileupload-default';
        }
    };

    const validateFile = useCallback((file: File): string | null => {
        if (maxSize && file.size > maxSize) {
            return `File size exceeds ${formatBytes(maxSize)}`;
        }
        if (accept) {
            const acceptedTypes = accept.split(',').map(t => t.trim());
            const fileType = file.type;
            const fileExtension = `.${file.name.split('.').pop()}`;

            const isValid = acceptedTypes.some(type => {
                if (type.endsWith('/*')) {
                    const baseType = type.slice(0, -2);
                    return fileType.startsWith(baseType);
                }
                if (type.startsWith('.')) {
                    return fileExtension.toLowerCase() === type.toLowerCase();
                }
                return fileType === type;
            });

            if (!isValid) {
                return `File type not accepted. Allowed: ${accept}`;
            }
        }
        return null;
    }, [maxSize, accept]);

    const formatBytes = (bytes: number): string => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const uploadFile = async (file: FileWithPreview) => {
        if (!uploadUrl) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            file.uploadStatus = 'uploading';
            setInternalFiles([...internalFiles]);

            const xhr = new XMLHttpRequest();
            xhr.open('POST', uploadUrl);

            Object.entries(uploadHeaders).forEach(([key, value]) => {
                xhr.setRequestHeader(key, value);
            });

            xhr.upload.onprogress = (event) => {
                if (event.lengthComputable) {
                    const progress = (event.loaded / event.total) * 100;
                    file.uploadProgress = progress;
                    onUploadProgress?.(progress);
                    setInternalFiles([...internalFiles]);
                }
            };

            xhr.onload = () => {
                if (xhr.status === 200) {
                    file.uploadStatus = 'success';
                    onUploadSuccess?.(JSON.parse(xhr.responseText));
                } else {
                    file.uploadStatus = 'error';
                    onUploadError?.(new Error(`Upload failed with status ${xhr.status}`));
                }
                setInternalFiles([...internalFiles]);
                setUploading(false);
            };

            xhr.onerror = () => {
                file.uploadStatus = 'error';
                onUploadError?.(new Error('Upload failed'));
                setInternalFiles([...internalFiles]);
                setUploading(false);
            };

            xhr.send(formData);
        } catch (err) {
            file.uploadStatus = 'error';
            onUploadError?.(err as Error);
            setInternalFiles([...internalFiles]);
            setUploading(false);
        }
    };

    const handleFiles = useCallback((selectedFiles: FileList | null) => {
        if (!selectedFiles) return;

        const newFiles: FileWithPreview[] = [];
        const errors: string[] = [];

        Array.from(selectedFiles).forEach(file => {
            const error = validateFile(file);
            if (error) {
                errors.push(`${file.name}: ${error}`);
            } else {
                const fileWithPreview = file as FileWithPreview;
                if (file.type.startsWith('image/')) {
                    fileWithPreview.preview = URL.createObjectURL(file);
                }
                newFiles.push(fileWithPreview);
            }
        });

        if (errors.length > 0) {
            alert(errors.join('\n'));
            return;
        }

        let updatedFiles: FileWithPreview[];
        if (multiple) {
            updatedFiles = [...internalFiles, ...newFiles].slice(0, maxFiles);
        } else {
            internalFiles.forEach(f => {
                if (f.preview) URL.revokeObjectURL(f.preview);
            });
            updatedFiles = newFiles.slice(0, 1);
        }

        setInternalFiles(updatedFiles);

        if (multiple) {
            onChange?.(updatedFiles);
        } else {
            onChange?.(updatedFiles[0] || null);
        }

        if (uploadOnSelect && uploadUrl) {
            setUploading(true);
            updatedFiles.forEach(file => uploadFile(file));
        }
    }, [internalFiles, multiple, maxFiles, validateFile, onChange, uploadOnSelect, uploadUrl]);

    const removeFile = (index: number) => {
        const file = internalFiles[index];
        if (file.preview) URL.revokeObjectURL(file.preview);

        const updatedFiles = internalFiles.filter((_, i) => i !== index);
        setInternalFiles(updatedFiles);

        if (multiple) {
            onChange?.(updatedFiles);
        } else {
            onChange?.(updatedFiles[0] || null);
        }
    };

    const clearFiles = () => {
        internalFiles.forEach(f => {
            if (f.preview) URL.revokeObjectURL(f.preview);
        });
        setInternalFiles([]);
        onChange?.(multiple ? [] : null);
    };

    const handleDrag = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (disabled) return;

        const droppedFiles = e.dataTransfer.files;
        handleFiles(droppedFiles);
    };

    const getFileIcon = (file: File) => {
        if (file.type.startsWith('image/')) return '🖼️';
        if (file.type === 'application/pdf') return '📄';
        if (file.type.includes('word')) return '📝';
        if (file.type.includes('excel') || file.type.includes('spreadsheet')) return '📊';
        if (file.type.startsWith('video/')) return '🎥';
        if (file.type.startsWith('audio/')) return '🎵';
        return '📎';
    };

    const displayFiles = externalFiles || internalFiles;
    const hasFiles = displayFiles.length > 0;

    return (
        <>
            <div className={`fileupload-container ${className}`}>
                {label && (
                    <label className="fileupload-label">
                        {label}
                        {required && <span className="fileupload-required">*</span>}
                    </label>
                )}

                <div
                    className={`fileupload-dropzone ${getSizeClass()} ${getVariantClass()} ${dragActive ? 'fileupload-drag-active' : ''} ${error ? 'fileupload-error' : ''} ${disabled ? 'fileupload-disabled' : ''}`}
                    onClick={() => !disabled && inputRef.current?.click()}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <div className="fileupload-icon-wrapper">
                        {icon || (
                            <svg
                                className={`fileupload-icon fileupload-icon-${size}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                                />
                            </svg>
                        )}
                    </div>

                    <p className={`fileupload-placeholder fileupload-placeholder-${size}`}>
                        {placeholder}
                    </p>

                    {accept && (
                        <p className="fileupload-accept">
                            Accepted: {accept}
                        </p>
                    )}

                    <p className="fileupload-maxsize">
                        Max size: {formatBytes(maxSize)}
                    </p>

                    <input
                        ref={inputRef}
                        type="file"
                        className="fileupload-hidden-input"
                        multiple={multiple}
                        accept={accept}
                        disabled={disabled}
                        onChange={(e) => handleFiles(e.target.files)}
                    />
                </div>

                {error && (
                    <span className="fileupload-error-message">
                        <svg className="fileupload-error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </span>
                )}
                {hint && !error && (
                    <span className="fileupload-hint">{hint}</span>
                )}

                {showFileList && hasFiles && (
                    <div className="fileupload-file-list">
                        {displayFiles.map((file, index) => (
                            <div key={index} className="fileupload-file-item">
                                <div className="fileupload-file-info">
                                    {showPreview && (file as FileWithPreview).type.startsWith('image/') && (file as FileWithPreview).preview && (
                                        <img
                                            src={(file as FileWithPreview).preview}
                                            alt={file.name}
                                            className="fileupload-file-preview"
                                        />
                                    )}
                                    {showPreview && !file.type.startsWith('image/') && (
                                        <div className="fileupload-file-icon">
                                            <span className="fileupload-file-icon-text">{getFileIcon(file)}</span>
                                        </div>
                                    )}

                                    <div className="fileupload-file-details">
                                        <p className="fileupload-file-name">{file.name}</p>
                                        <p className="fileupload-file-size">{formatBytes(file.size)}</p>
                                    </div>

                                    {(file as FileWithPreview).uploadProgress && (file as FileWithPreview).uploadStatus === 'uploading' && (
                                        <div className="fileupload-progress">
                                            <div className="fileupload-progress-bar">
                                                <div
                                                    className="fileupload-progress-fill"
                                                    style={{ width: `${(file as FileWithPreview).uploadProgress}%` }}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {(file as FileWithPreview).uploadStatus === 'success' && (
                                        <svg className="fileupload-status-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                        </svg>
                                    )}

                                    {(file as FileWithPreview).uploadStatus === 'error' && (
                                        <svg className="fileupload-status-error" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    )}

                                    {clearable && !disabled && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                removeFile(index);
                                            }}
                                            className="fileupload-remove-button"
                                        >
                                            <svg className="fileupload-remove-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}

                        {clearable && hasFiles && !disabled && (
                            <button onClick={clearFiles} className="fileupload-clear-all">
                                Clear all files
                            </button>
                        )}
                    </div>
                )}

                {uploading && (
                    <div className="fileupload-loading-overlay">
                        <div className="fileupload-spinner"></div>
                    </div>
                )}
            </div>

            <style>{`
                .fileupload-container {
                    display: flex;
                    flex-direction: column;
                    position: relative;
                }
                
                .fileupload-label {
                    display: block;
                    margin-bottom: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    color: #374151;
                }
                
                .fileupload-required {
                    color: #ef4444;
                    margin-left: 4px;
                }
                
                .fileupload-dropzone {
                    position: relative;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    border: 2px dashed;
                    border-radius: 8px;
                    transition: all 0.2s ease;
                    cursor: pointer;
                }
                
                .fileupload-dropzone.fileupload-disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                /* Size Variants */
                .fileupload-sm {
                    padding: 12px;
                }
                
                .fileupload-md {
                    padding: 16px;
                }
                
                .fileupload-lg {
                    padding: 24px;
                }
                
                /* Variant Styles */
                .fileupload-default {
                    background-color: white;
                    border-color: #d1d5db;
                }
                
                .fileupload-default:hover:not(.fileupload-disabled) {
                    border-color: #3b82f6;
                }
                
                .fileupload-filled {
                    background-color: #f3f4f6;
                    border-color: transparent;
                }
                
                .fileupload-filled:hover:not(.fileupload-disabled) {
                    background-color: #f9fafb;
                    border-color: #3b82f6;
                }
                
                .fileupload-outline {
                    background-color: transparent;
                    border-width: 2px;
                    border-color: #d1d5db;
                }
                
                .fileupload-outline:hover:not(.fileupload-disabled) {
                    border-color: #3b82f6;
                }
                
                .fileupload-drag-active {
                    border-color: #3b82f6;
                    background-color: #eff6ff;
                }
                
                .fileupload-error {
                    border-color: #ef4444;
                }
                
                .fileupload-icon-wrapper {
                    margin-bottom: 8px;
                }
                
                .fileupload-icon-sm {
                    width: 16px;
                    height: 16px;
                }
                
                .fileupload-icon-md {
                    width: 20px;
                    height: 20px;
                }
                
                .fileupload-icon-lg {
                    width: 24px;
                    height: 24px;
                }
                
                .fileupload-icon {
                    color: #9ca3af;
                }
                
                .fileupload-placeholder {
                    color: #4b5563;
                    text-align: center;
                }
                
                .fileupload-placeholder-sm {
                    font-size: 14px;
                }
                
                .fileupload-placeholder-md {
                    font-size: 16px;
                }
                
                .fileupload-placeholder-lg {
                    font-size: 18px;
                }
                
                .fileupload-accept,
                .fileupload-maxsize {
                    font-size: 12px;
                    color: #6b7280;
                    margin-top: 4px;
                }
                
                .fileupload-hidden-input {
                    display: none;
                }
                
                .fileupload-error-message {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    color: #ef4444;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                .fileupload-error-icon {
                    height: 16px;
                    width: 16px;
                }
                
                .fileupload-hint {
                    color: #6b7280;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                /* File List */
                .fileupload-file-list {
                    margin-top: 12px;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                }
                
                .fileupload-file-item {
                    padding: 8px;
                    background-color: #f9fafb;
                    border-radius: 8px;
                }
                
                .fileupload-file-info {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex: 1;
                    min-width: 0;
                }
                
                .fileupload-file-preview {
                    width: 40px;
                    height: 40px;
                    object-fit: cover;
                    border-radius: 4px;
                }
                
                .fileupload-file-icon {
                    width: 40px;
                    height: 40px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background-color: #e5e7eb;
                    border-radius: 4px;
                }
                
                .fileupload-file-icon-text {
                    font-size: 18px;
                }
                
                .fileupload-file-details {
                    flex: 1;
                    min-width: 0;
                }
                
                .fileupload-file-name {
                    font-size: 14px;
                    font-weight: 500;
                    color: #111827;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                
                .fileupload-file-size {
                    font-size: 12px;
                    color: #6b7280;
                }
                
                .fileupload-progress {
                    width: 80px;
                }
                
                .fileupload-progress-bar {
                    background-color: #bfdbfe;
                    border-radius: 4px;
                    height: 6px;
                }
                
                .fileupload-progress-fill {
                    background-color: #2563eb;
                    height: 6px;
                    border-radius: 4px;
                    transition: width 0.3s ease;
                }
                
                .fileupload-status-success {
                    width: 20px;
                    height: 20px;
                    color: #10b981;
                }
                
                .fileupload-status-error {
                    width: 20px;
                    height: 20px;
                    color: #ef4444;
                }
                
                .fileupload-remove-button {
                    color: #9ca3af;
                    transition: color 0.2s ease;
                }
                
                .fileupload-remove-button:hover {
                    color: #ef4444;
                }
                
                .fileupload-remove-icon {
                    width: 16px;
                    height: 16px;
                }
                
                .fileupload-clear-all {
                    font-size: 14px;
                    color: #dc2626;
                    transition: color 0.2s ease;
                    background: none;
                    border: none;
                    cursor: pointer;
                    text-align: left;
                }
                
                .fileupload-clear-all:hover {
                    color: #b91c1c;
                }
                
                /* Loading Overlay */
                .fileupload-loading-overlay {
                    position: absolute;
                    inset: 0;
                    background-color: rgba(255, 255, 255, 0.5);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 8px;
                }
                
                .fileupload-spinner {
                    animation: fileupload-spin 1s linear infinite;
                    border-radius: 9999px;
                    height: 32px;
                    width: 32px;
                    border-bottom: 2px solid #3b82f6;
                }
                
                @keyframes fileupload-spin {
                    from {
                        transform: rotate(0deg);
                    }
                    to {
                        transform: rotate(360deg);
                    }
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .fileupload-label {
                        color: #d1d5db;
                    }
                    
                    .fileupload-default {
                        background-color: #1f2937;
                        border-color: #4b5563;
                    }
                    
                    .fileupload-filled {
                        background-color: #374151;
                    }
                    
                    .fileupload-filled:hover:not(.fileupload-disabled) {
                        background-color: #4b5563;
                    }
                    
                    .fileupload-outline {
                        border-color: #4b5563;
                    }
                    
                    .fileupload-drag-active {
                        background-color: rgba(30, 58, 138, 0.2);
                    }
                    
                    .fileupload-placeholder {
                        color: #9ca3af;
                    }
                    
                    .fileupload-accept,
                    .fileupload-maxsize {
                        color: #9ca3af;
                    }
                    
                    .fileupload-hint {
                        color: #9ca3af;
                    }
                    
                    .fileupload-file-item {
                        background-color: #1f2937;
                    }
                    
                    .fileupload-file-icon {
                        background-color: #374151;
                    }
                    
                    .fileupload-file-name {
                        color: #f9fafb;
                    }
                    
                    .fileupload-file-size {
                        color: #9ca3af;
                    }
                    
                    .fileupload-loading-overlay {
                        background-color: rgba(31, 41, 55, 0.5);
                    }
                }
            `}</style>
        </>
    );
};

// Image upload specialized component
export const ImageUpload: React.FC<Omit<FileUploadProps, 'accept'>> = (props) => (
    <FileUpload {...props} accept="image/*" showPreview={true} />
);

// Document upload specialized component
export const DocumentUpload: React.FC<Omit<FileUploadProps, 'accept'>> = (props) => (
    <FileUpload {...props} accept=".pdf,.doc,.docx,.txt" />
);

export default FileUpload;