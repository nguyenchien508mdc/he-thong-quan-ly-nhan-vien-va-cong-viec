// frontend/src/components/ui/RichTextEditor.tsx
import React, { useState, useCallback, useMemo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import 'react-quill/dist/quill.bubble.css';

const ReactQuill = dynamic(
    async () => {
        const { default: RQ } = await import('react-quill');
        return function comp({ forwardedRef, ...props }: any) {
            return <RQ ref={forwardedRef} {...props} />;
        };
    },
    { ssr: false }
);

export type EditorTheme = 'snow' | 'bubble';
export type EditorSize = 'sm' | 'md' | 'lg';

export interface RichTextEditorProps {
    value?: string;
    onChange?: (value: string) => void;
    placeholder?: string;
    theme?: EditorTheme;
    size?: EditorSize;
    readOnly?: boolean;
    disabled?: boolean;
    label?: string;
    error?: string;
    hint?: string;
    required?: boolean;
    toolbar?: boolean | string[][] | { container: string[][] };
    modules?: any;
    formats?: string[];
    maxLength?: number;
    minHeight?: string | number;
    maxHeight?: string | number;
    className?: string;
    style?: React.CSSProperties;
    onFocus?: () => void;
    onBlur?: () => void;
    onSelectionChange?: (range: any, source: string) => void;
}

const defaultToolbar = [
    [{ header: [1, 2, 3, 4, 5, 6, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ color: [] }, { background: [] }],
    [{ list: 'ordered' }, { list: 'bullet' }, { list: 'check' }],
    [{ indent: '-1' }, { indent: '+1' }],
    [{ align: [] }],
    ['blockquote', 'code-block'],
    ['link', 'image', 'video'],
    ['clean'],
];

const defaultFormats = [
    'header',
    'bold', 'italic', 'underline', 'strike',
    'color', 'background',
    'list', 'bullet', 'check',
    'indent',
    'align',
    'blockquote', 'code-block',
    'link', 'image', 'video',
    'clean',
];

const RichTextEditor: React.FC<RichTextEditorProps> = ({
    value = '',
    onChange,
    placeholder = 'Write something...',
    theme = 'snow',
    size = 'md',
    readOnly = false,
    disabled = false,
    label,
    error,
    hint,
    required = false,
    toolbar = defaultToolbar,
    modules: customModules,
    formats = defaultFormats,
    maxLength,
    minHeight = 200,
    maxHeight,
    className = '',
    style,
    onFocus,
    onBlur,
    onSelectionChange,
}) => {
    const [editorValue, setEditorValue] = useState(value);
    const [charCount, setCharCount] = useState(0);
    const [isFocused, setIsFocused] = useState(false);

    useEffect(() => {
        const text = editorValue.replace(/<[^>]*>/g, '');
        setCharCount(text.length);
    }, [editorValue]);

    useEffect(() => {
        if (value !== editorValue) {
            setEditorValue(value);
        }
    }, [value]);

    const handleChange = useCallback((val: string) => {
        if (maxLength) {
            const text = val.replace(/<[^>]*>/g, '');
            if (text.length > maxLength) return;
        }

        setEditorValue(val);
        onChange?.(val);
    }, [onChange, maxLength]);

    const handleFocus = useCallback(() => {
        setIsFocused(true);
        onFocus?.();
    }, [onFocus]);

    const handleBlur = useCallback(() => {
        setIsFocused(false);
        onBlur?.();
    }, [onBlur]);

    const modules = useMemo(() => {
        if (customModules) return customModules;

        return {
            toolbar,
            clipboard: {
                matchVisual: false,
            },
        };
    }, [toolbar, customModules]);

    const editorConfig = {
        modules,
        formats,
        theme,
        readOnly: readOnly || disabled,
        placeholder,
        onFocus: handleFocus,
        onBlur: handleBlur,
        onChangeSelection: onSelectionChange,
    };

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'richtext-sm';
            case 'lg': return 'richtext-lg';
            default: return 'richtext-md';
        }
    };

    const editorStyles = {
        minHeight: typeof minHeight === 'number' ? `${minHeight}px` : minHeight,
        maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight,
        ...style,
    };

    return (
        <>
            <div className={`richtext-container ${className}`}>
                {label && (
                    <label className="richtext-label">
                        {label}
                        {required && <span className="richtext-required">*</span>}
                    </label>
                )}

                <div className="richtext-wrapper">
                    <div
                        className={`richtext-editor-wrapper ${getSizeClass()}
                            ${error ? 'richtext-error' : ''}
                            ${isFocused ? 'richtext-focused' : ''}
                            ${disabled ? 'richtext-disabled' : ''}
                        `}
                    >
                        <ReactQuill
                            forwardedRef={(ref: any) => { }}
                            value={editorValue}
                            onChange={handleChange}
                            {...editorConfig}
                            className="richtext-quill"
                            style={editorStyles}
                        />
                    </div>

                    {maxLength && (
                        <div className="richtext-char-count">
                            <span className={`richtext-char-count-text ${charCount > maxLength ? 'richtext-char-count-exceed' : ''}`}>
                                {charCount} / {maxLength} characters
                            </span>
                        </div>
                    )}
                </div>

                {error && (
                    <span className="richtext-error-message">
                        <svg className="richtext-error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </span>
                )}

                {hint && !error && (
                    <span className="richtext-hint">{hint}</span>
                )}
            </div>

            <style>{`
                .richtext-container {
                    display: flex;
                    flex-direction: column;
                    margin-bottom: 16px;
                }
                
                .richtext-label {
                    display: block;
                    margin-bottom: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    color: #374151;
                }
                
                .richtext-required {
                    color: #ef4444;
                    margin-left: 4px;
                }
                
                .richtext-wrapper {
                    position: relative;
                }
                
                .richtext-editor-wrapper {
                    border-radius: 8px;
                    overflow: hidden;
                    border: 1px solid #d1d5db;
                    transition: all 0.2s ease;
                }
                
                .richtext-editor-wrapper.richtext-focused {
                    border-color: #3b82f6;
                    ring: 2px solid #3b82f6;
                    ring-opacity: 0.2;
                }
                
                .richtext-editor-wrapper.richtext-error {
                    border-color: #ef4444;
                }
                
                .richtext-editor-wrapper.richtext-disabled {
                    opacity: 0.6;
                }
                
                /* Size variants */
                .richtext-sm .ql-editor {
                    font-size: 14px;
                }
                
                .richtext-md .ql-editor {
                    font-size: 16px;
                }
                
                .richtext-lg .ql-editor {
                    font-size: 18px;
                }
                
                /* Quill customization */
                .richtext-quill .ql-toolbar {
                    border-top-left-radius: 8px;
                    border-top-right-radius: 8px;
                    border-color: #e5e7eb;
                    background-color: #f9fafb;
                }
                
                .richtext-quill .ql-container {
                    border-bottom-left-radius: 8px;
                    border-bottom-right-radius: 8px;
                    border-color: #e5e7eb;
                    font-size: inherit;
                }
                
                .richtext-quill .ql-editor {
                    min-height: ${typeof minHeight === 'number' ? `${minHeight}px` : minHeight};
                    max-height: ${typeof maxHeight === 'number' ? `${maxHeight}px` : maxHeight};
                    overflow-y: auto;
                    background-color: white;
                    color: #1f2937;
                }
                
                .richtext-editor-wrapper.richtext-disabled .ql-editor {
                    background-color: #f3f4f6;
                    cursor: not-allowed;
                }
                
                .ql-editor.ql-blank::before {
                    color: #9ca3af;
                    font-style: normal;
                }
                
                /* Character Count */
                .richtext-char-count {
                    display: flex;
                    justify-content: flex-end;
                    margin-top: 4px;
                }
                
                .richtext-char-count-text {
                    font-size: 12px;
                    color: #6b7280;
                }
                
                .richtext-char-count-exceed {
                    color: #ef4444;
                }
                
                /* Error Message */
                .richtext-error-message {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    color: #ef4444;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                .richtext-error-icon {
                    height: 16px;
                    width: 16px;
                }
                
                /* Hint Message */
                .richtext-hint {
                    color: #6b7280;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                /* Custom Scrollbar */
                .ql-editor::-webkit-scrollbar {
                    width: 8px;
                }
                
                .ql-editor::-webkit-scrollbar-track {
                    background: #f1f1f1;
                    border-radius: 4px;
                }
                
                .ql-editor::-webkit-scrollbar-thumb {
                    background: #c1c1c1;
                    border-radius: 4px;
                }
                
                .ql-editor::-webkit-scrollbar-thumb:hover {
                    background: #a8a8a8;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .richtext-label {
                        color: #d1d5db;
                    }
                    
                    .richtext-editor-wrapper {
                        border-color: #4b5563;
                    }
                    
                    .richtext-quill .ql-toolbar {
                        border-color: #374151;
                        background-color: #111827;
                    }
                    
                    .richtext-quill .ql-toolbar .ql-stroke {
                        stroke: #9ca3af;
                    }
                    
                    .richtext-quill .ql-toolbar .ql-fill {
                        fill: #9ca3af;
                    }
                    
                    .richtext-quill .ql-toolbar .ql-picker {
                        color: #9ca3af;
                    }
                    
                    .richtext-quill .ql-toolbar button:hover .ql-stroke {
                        stroke: #60a5fa;
                    }
                    
                    .richtext-quill .ql-container {
                        border-color: #374151;
                    }
                    
                    .richtext-quill .ql-editor {
                        background-color: #1f2937;
                        color: #f3f4f6;
                    }
                    
                    .richtext-editor-wrapper.richtext-disabled .ql-editor {
                        background-color: #374151;
                    }
                    
                    .ql-editor.ql-blank::before {
                        color: #6b7280;
                    }
                    
                    .richtext-char-count-text {
                        color: #9ca3af;
                    }
                    
                    .richtext-hint {
                        color: #9ca3af;
                    }
                    
                    .ql-editor::-webkit-scrollbar-track {
                        background: #374151;
                    }
                    
                    .ql-editor::-webkit-scrollbar-thumb {
                        background: #4b5563;
                    }
                    
                    .ql-editor::-webkit-scrollbar-thumb:hover {
                        background: #6b7280;
                    }
                }
            `}</style>
        </>
    );
};

// Preset configurations
export const SimpleEditor: React.FC<RichTextEditorProps> = (props) => (
    <RichTextEditor
        {...props}
        toolbar={[
            ['bold', 'italic', 'underline'],
            [{ list: 'ordered' }, { list: 'bullet' }] as any[],
            ['link', 'clean'],
        ]}
        formats={['bold', 'italic', 'underline', 'list', 'bullet', 'link']}
    />
);

export const MinimalEditor: React.FC<RichTextEditorProps> = (props) => (
    <RichTextEditor
        {...props}
        theme="bubble"
        toolbar={false}
        placeholder="Write something..."
    />
);

export const FullEditor: React.FC<RichTextEditorProps> = (props) => (
    <RichTextEditor
        {...props}
        toolbar={defaultToolbar as any}
        formats={defaultFormats}
    />
);

// Hook for managing editor state
export const useRichTextEditor = (initialValue: string = '') => {
    const [value, setValue] = useState(initialValue);
    const [isValid, setIsValid] = useState(true);
    const [touched, setTouched] = useState(false);

    const handleChange = (newValue: string) => {
        setValue(newValue);
        if (touched) {
            setIsValid(newValue.trim().length > 0);
        }
    };

    const handleBlur = () => {
        setTouched(true);
        setIsValid(value.trim().length > 0);
    };

    const reset = () => {
        setValue(initialValue);
        setTouched(false);
        setIsValid(true);
    };

    const clear = () => {
        setValue('');
    };

    return {
        value,
        isValid,
        touched,
        handleChange,
        handleBlur,
        reset,
        clear,
        editorProps: {
            value,
            onChange: handleChange,
            onBlur: handleBlur,
        },
    };
};

export default RichTextEditor;