// frontend/src/components/ui/DatePicker.tsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { format, parse, isValid, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';

export type DatePickerVariant = 'default' | 'filled' | 'outline';
export type DatePickerSize = 'sm' | 'md' | 'lg';
export type DatePickerMode = 'date' | 'datetime' | 'time' | 'range';

export interface DateRange {
    start: Date | null;
    end: Date | null;
}

export interface DatePickerProps {
    label?: string;
    error?: string;
    hint?: string;
    value?: Date | null;
    range?: DateRange;
    onChange?: (date: Date | null) => void;
    onRangeChange?: (range: DateRange) => void;
    mode?: DatePickerMode;
    minDate?: Date;
    maxDate?: Date;
    placeholder?: string;
    showTime?: boolean;
    dateFormat?: string;
    timeFormat?: string;
    size?: DatePickerSize;
    variant?: DatePickerVariant;
    disabled?: boolean;
    required?: boolean;
    fullWidth?: boolean;
    icon?: React.ReactNode;
    clearable?: boolean;
    className?: string;
    id?: string;
}

const DatePicker: React.FC<DatePickerProps> = ({
    label,
    error,
    hint,
    value = null,
    range = { start: null, end: null },
    onChange,
    onRangeChange,
    mode = 'date',
    minDate,
    maxDate,
    placeholder = 'Select date',
    showTime = false,
    dateFormat = 'yyyy-MM-dd',
    timeFormat = 'HH:mm',
    size = 'md',
    variant = 'default',
    disabled = false,
    required = false,
    fullWidth = true,
    icon,
    clearable = true,
    className = '',
    id,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [tempDate, setTempDate] = useState<Date | null>(value);
    const [tempRange, setTempRange] = useState<DateRange>(range);
    const [hoverDate, setHoverDate] = useState<Date | null>(null);
    const [timeValue, setTimeValue] = useState('');
    const pickerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'datepicker-sm';
            case 'lg': return 'datepicker-lg';
            default: return 'datepicker-md';
        }
    };

    const getVariantClass = () => {
        switch (variant) {
            case 'filled': return 'datepicker-filled';
            case 'outline': return 'datepicker-outline';
            default: return 'datepicker-default';
        }
    };

    const formatDate = useCallback((date: Date | null): string => {
        if (!date) return '';
        return format(date, dateFormat);
    }, [dateFormat]);

    const parseDate = useCallback((dateStr: string): Date | null => {
        const parsed = parse(dateStr, dateFormat, new Date());
        return isValid(parsed) ? parsed : null;
    }, [dateFormat]);

    const isDateDisabled = useCallback((date: Date): boolean => {
        if (minDate && isBefore(date, startOfDay(minDate))) return true;
        if (maxDate && isAfter(date, endOfDay(maxDate))) return true;
        return false;
    }, [minDate, maxDate]);

    const handleDateSelect = (date: Date) => {
        if (isDateDisabled(date)) return;

        if (mode === 'range') {
            if (!tempRange.start || (tempRange.start && tempRange.end)) {
                setTempRange({ start: date, end: null });
            } else if (tempRange.start && !tempRange.end) {
                if (isAfter(date, tempRange.start)) {
                    setTempRange({ start: tempRange.start, end: date });
                } else {
                    setTempRange({ start: date, end: tempRange.start });
                }
            }
        } else {
            setTempDate(date);
            if (!showTime) {
                onChange?.(date);
                setIsOpen(false);
            }
        }
    };

    const handleRangeConfirm = () => {
        if (tempRange.start && tempRange.end) {
            onRangeChange?.(tempRange);
            setIsOpen(false);
        }
    };

    const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newTime = e.target.value;
        setTimeValue(newTime);

        if (tempDate && newTime) {
            const [hours, minutes] = newTime.split(':');
            const newDate = new Date(tempDate);
            newDate.setHours(parseInt(hours), parseInt(minutes));
            onChange?.(newDate);
        }
    };

    const handleClear = () => {
        if (mode === 'range') {
            setTempRange({ start: null, end: null });
            onRangeChange?.({ start: null, end: null });
        } else {
            setTempDate(null);
            onChange?.(null);
            setTimeValue('');
        }
    };

    const getDaysInMonth = (date: Date): Date[] => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const days: Date[] = [];

        const firstDayOfWeek = firstDay.getDay();
        for (let i = firstDayOfWeek - 1; i >= 0; i--) {
            const day = new Date(year, month, -i);
            days.push(day);
        }

        for (let i = 1; i <= lastDay.getDate(); i++) {
            days.push(new Date(year, month, i));
        }

        const remainingDays = 42 - days.length;
        for (let i = 1; i <= remainingDays; i++) {
            days.push(new Date(year, month + 1, i));
        }

        return days;
    };

    const isDateSelected = (date: Date): boolean => {
        if (mode === 'range') {
            if (!tempRange.start) return false;
            if (tempRange.end) {
                return isAfter(date, tempRange.start) && isBefore(date, tempRange.end);
            }
            return format(date, 'yyyy-MM-dd') === format(tempRange.start, 'yyyy-MM-dd');
        }
        return tempDate ? format(date, 'yyyy-MM-dd') === format(tempDate, 'yyyy-MM-dd') : false;
    };

    const isInRange = (date: Date): boolean => {
        if (mode !== 'range') return false;
        if (!tempRange.start || !tempRange.end) return false;
        return isAfter(date, tempRange.start) && isBefore(date, tempRange.end);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const prevMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
    const nextMonth = () => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));

    const days = getDaysInMonth(currentMonth);
    const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    const pickerId = id || `datepicker-${Math.random().toString(36).substr(2, 9)}`;

    return (
        <>
            <div ref={pickerRef} className={`datepicker-container ${fullWidth ? 'datepicker-full-width' : ''} ${className}`}>
                {label && (
                    <label htmlFor={pickerId} className="datepicker-label">
                        {label}
                        {required && <span className="datepicker-required">*</span>}
                    </label>
                )}

                <div className="datepicker-input-wrapper">
                    {icon && (
                        <div className="datepicker-input-icon">
                            <span>{icon}</span>
                        </div>
                    )}

                    <input
                        ref={inputRef}
                        id={pickerId}
                        type="text"
                        value={mode === 'range'
                            ? `${formatDate(tempRange.start)} - ${formatDate(tempRange.end)}`
                            : formatDate(tempDate)
                        }
                        placeholder={placeholder}
                        onClick={() => !disabled && setIsOpen(!isOpen)}
                        readOnly
                        disabled={disabled}
                        className={`datepicker-input ${getSizeClass()} ${getVariantClass()} ${icon ? 'datepicker-input-with-icon' : ''} ${clearable && (tempDate || tempRange.start) ? 'datepicker-input-with-clear' : ''}`}
                    />

                    {clearable && (tempDate || tempRange.start) && !disabled && (
                        <button
                            onClick={handleClear}
                            className="datepicker-clear-button"
                        >
                            <svg className="datepicker-clear-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    )}
                </div>

                {error && (
                    <span className="datepicker-error">
                        <svg className="datepicker-error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {error}
                    </span>
                )}
                {hint && !error && (
                    <span className="datepicker-hint">{hint}</span>
                )}

                {isOpen && !disabled && (
                    <div className={`datepicker-dropdown ${getSizeClass()}`}>
                        <div className="datepicker-header">
                            <button onClick={prevMonth} className="datepicker-nav-button">
                                <svg className="datepicker-nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <span className="datepicker-month-title">
                                {format(currentMonth, 'MMMM yyyy')}
                            </span>
                            <button onClick={nextMonth} className="datepicker-nav-button">
                                <svg className="datepicker-nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        </div>

                        <div className="datepicker-weekdays">
                            {weekDays.map(day => (
                                <div key={day} className="datepicker-weekday">
                                    {day}
                                </div>
                            ))}
                        </div>

                        <div className="datepicker-days">
                            {days.map((date, index) => {
                                const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                                const isSelected = isDateSelected(date);
                                const inRange = isInRange(date);
                                const isDisabled = isDateDisabled(date);

                                return (
                                    <button
                                        key={index}
                                        onClick={() => !isDisabled && handleDateSelect(date)}
                                        disabled={isDisabled}
                                        className={`datepicker-day ${getSizeClass()} 
                                            ${!isCurrentMonth ? 'datepicker-day-other-month' : ''}
                                            ${isSelected ? 'datepicker-day-selected' : ''}
                                            ${inRange ? 'datepicker-day-in-range' : ''}
                                            ${isDisabled ? 'datepicker-day-disabled' : ''}
                                        `}
                                        onMouseEnter={() => setHoverDate(date)}
                                        onMouseLeave={() => setHoverDate(null)}
                                    >
                                        {format(date, 'd')}
                                    </button>
                                );
                            })}
                        </div>

                        {showTime && mode === 'date' && (
                            <div className="datepicker-time-section">
                                <input
                                    type="time"
                                    value={timeValue}
                                    onChange={handleTimeChange}
                                    className="datepicker-time-input"
                                />
                            </div>
                        )}

                        {mode === 'range' && tempRange.start && !tempRange.end && (
                            <div className="datepicker-range-info">
                                <p>Select end date</p>
                            </div>
                        )}

                        {mode === 'range' && tempRange.start && tempRange.end && (
                            <div className="datepicker-range-actions">
                                <button onClick={handleRangeConfirm} className="datepicker-range-apply">
                                    Apply Range
                                </button>
                                <button onClick={() => setTempRange({ start: null, end: null })} className="datepicker-range-clear">
                                    Clear
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <style>{`
                .datepicker-container {
                    position: relative;
                }
                
                .datepicker-full-width {
                    width: 100%;
                }
                
                .datepicker-label {
                    display: block;
                    margin-bottom: 6px;
                    font-size: 14px;
                    font-weight: 500;
                    color: #374151;
                }
                
                .datepicker-required {
                    color: #ef4444;
                    margin-left: 4px;
                }
                
                .datepicker-input-wrapper {
                    position: relative;
                }
                
                .datepicker-input-icon {
                    position: absolute;
                    inset-y: 0;
                    left: 0;
                    padding-left: 12px;
                    display: flex;
                    align-items: center;
                    pointer-events: none;
                    color: #9ca3af;
                }
                
                .datepicker-input {
                    width: 100%;
                    border-radius: 8px;
                    outline: none;
                    transition: all 0.2s ease;
                }
                
                .datepicker-input:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                .datepicker-input-with-icon {
                    padding-left: 40px;
                }
                
                .datepicker-input-with-clear {
                    padding-right: 40px;
                }
                
                .datepicker-clear-button {
                    position: absolute;
                    inset-y: 0;
                    right: 0;
                    padding-right: 12px;
                    display: flex;
                    align-items: center;
                    color: #9ca3af;
                    transition: color 0.2s ease;
                }
                
                .datepicker-clear-button:hover {
                    color: #4b5563;
                }
                
                .datepicker-clear-icon {
                    width: 16px;
                    height: 16px;
                }
                
                /* Size Variants */
                .datepicker-sm {
                    padding: 6px 12px;
                    font-size: 14px;
                }
                
                .datepicker-md {
                    padding: 8px 12px;
                    font-size: 16px;
                }
                
                .datepicker-lg {
                    padding: 10px 16px;
                    font-size: 18px;
                }
                
                /* Variant Styles */
                .datepicker-default {
                    border: 1px solid #d1d5db;
                    background-color: white;
                }
                
                .datepicker-default:focus {
                    border-color: #3b82f6;
                    ring: 2px solid #3b82f6;
                }
                
                .datepicker-filled {
                    border: 1px solid transparent;
                    background-color: #f3f4f6;
                }
                
                .datepicker-filled:focus {
                    background-color: white;
                    border-color: #3b82f6;
                }
                
                .datepicker-outline {
                    border: 2px solid #d1d5db;
                    background-color: transparent;
                }
                
                .datepicker-outline:focus {
                    border-color: #3b82f6;
                }
                
                /* Error & Hint */
                .datepicker-error {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    color: #ef4444;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                .datepicker-error-icon {
                    height: 16px;
                    width: 16px;
                }
                
                .datepicker-hint {
                    color: #6b7280;
                    font-size: 14px;
                    margin-top: 4px;
                }
                
                /* Dropdown */
                .datepicker-dropdown {
                    position: absolute;
                    z-index: 50;
                    margin-top: 8px;
                    background-color: white;
                    border-radius: 8px;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
                    border: 1px solid #e5e7eb;
                }
                
                .datepicker-dropdown.datepicker-sm {
                    width: 256px;
                }
                
                .datepicker-dropdown.datepicker-md {
                    width: 288px;
                }
                
                .datepicker-dropdown.datepicker-lg {
                    width: 320px;
                }
                
                /* Header */
                .datepicker-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 12px;
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .datepicker-nav-button {
                    padding: 4px;
                    border-radius: 4px;
                    transition: background-color 0.2s ease;
                }
                
                .datepicker-nav-button:hover {
                    background-color: #f3f4f6;
                }
                
                .datepicker-nav-icon {
                    width: 20px;
                    height: 20px;
                }
                
                .datepicker-month-title {
                    font-weight: 500;
                }
                
                /* Weekdays */
                .datepicker-weekdays {
                    display: grid;
                    grid-template-columns: repeat(7, 1fr);
                    gap: 4px;
                    padding: 8px;
                }
                
                .datepicker-weekday {
                    text-align: center;
                    font-size: 12px;
                    font-weight: 500;
                    color: #6b7280;
                }
                
                /* Days Grid */
                .datepicker-days {
                    display: grid;
                    grid-template-columns: repeat(7, 1fr);
                    gap: 4px;
                    padding: 8px;
                }
                
                .datepicker-day {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-radius: 9999px;
                    transition: all 0.2s ease;
                }
                
                .datepicker-day.datepicker-sm {
                    width: 32px;
                    height: 32px;
                    font-size: 14px;
                }
                
                .datepicker-day.datepicker-md {
                    width: 40px;
                    height: 40px;
                    font-size: 16px;
                }
                
                .datepicker-day.datepicker-lg {
                    width: 48px;
                    height: 48px;
                    font-size: 18px;
                }
                
                .datepicker-day-other-month {
                    color: #9ca3af;
                }
                
                .datepicker-day-selected {
                    background-color: #2563eb;
                    color: white;
                }
                
                .datepicker-day-selected:hover {
                    background-color: #1d4ed8;
                }
                
                .datepicker-day-in-range {
                    background-color: #dbeafe;
                }
                
                .datepicker-day:hover:not(.datepicker-day-selected):not(.datepicker-day-disabled) {
                    background-color: #f3f4f6;
                }
                
                .datepicker-day-disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                /* Time Section */
                .datepicker-time-section {
                    padding: 12px;
                    border-top: 1px solid #e5e7eb;
                }
                
                .datepicker-time-input {
                    width: 100%;
                    padding: 4px 12px;
                    border: 1px solid #d1d5db;
                    border-radius: 6px;
                    outline: none;
                }
                
                .datepicker-time-input:focus {
                    ring: 2px solid #3b82f6;
                }
                
                /* Range Actions */
                .datepicker-range-info {
                    padding: 12px;
                    border-top: 1px solid #e5e7eb;
                    text-align: center;
                    font-size: 14px;
                    color: #6b7280;
                }
                
                .datepicker-range-actions {
                    padding: 12px;
                    border-top: 1px solid #e5e7eb;
                    display: flex;
                    gap: 8px;
                }
                
                .datepicker-range-apply {
                    flex: 1;
                    padding: 4px 12px;
                    background-color: #2563eb;
                    color: white;
                    border-radius: 6px;
                    transition: background-color 0.2s ease;
                }
                
                .datepicker-range-apply:hover {
                    background-color: #1d4ed8;
                }
                
                .datepicker-range-clear {
                    flex: 1;
                    padding: 4px 12px;
                    border: 1px solid #d1d5db;
                    border-radius: 6px;
                    transition: background-color 0.2s ease;
                }
                
                .datepicker-range-clear:hover {
                    background-color: #f9fafb;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .datepicker-label {
                        color: #d1d5db;
                    }
                    
                    .datepicker-default {
                        border-color: #4b5563;
                        background-color: #1f2937;
                        color: white;
                    }
                    
                    .datepicker-filled {
                        background-color: #374151;
                        color: white;
                    }
                    
                    .datepicker-filled:focus {
                        background-color: #1f2937;
                    }
                    
                    .datepicker-outline {
                        border-color: #4b5563;
                        color: white;
                    }
                    
                    .datepicker-hint {
                        color: #9ca3af;
                    }
                    
                    .datepicker-dropdown {
                        background-color: #1f2937;
                        border-color: #374151;
                    }
                    
                    .datepicker-header {
                        border-bottom-color: #374151;
                    }
                    
                    .datepicker-nav-button:hover {
                        background-color: #374151;
                    }
                    
                    .datepicker-month-title {
                        color: white;
                    }
                    
                    .datepicker-weekday {
                        color: #9ca3af;
                    }
                    
                    .datepicker-day-other-month {
                        color: #6b7280;
                    }
                    
                    .datepicker-day-in-range {
                        background-color: rgba(30, 58, 138, 0.3);
                    }
                    
                    .datepicker-day:hover:not(.datepicker-day-selected):not(.datepicker-day-disabled) {
                        background-color: #374151;
                    }
                    
                    .datepicker-time-section {
                        border-top-color: #374151;
                    }
                    
                    .datepicker-time-input {
                        background-color: #374151;
                        border-color: #4b5563;
                        color: white;
                    }
                    
                    .datepicker-range-info {
                        border-top-color: #374151;
                        color: #9ca3af;
                    }
                    
                    .datepicker-range-actions {
                        border-top-color: #374151;
                    }
                    
                    .datepicker-range-clear {
                        border-color: #4b5563;
                        color: #d1d5db;
                    }
                    
                    .datepicker-range-clear:hover {
                        background-color: #374151;
                    }
                }
            `}</style>
        </>
    );
};

// Range DatePicker component
export const RangeDatePicker: React.FC<Omit<DatePickerProps, 'mode' | 'value' | 'onChange'>> = (props) => (
    <DatePicker {...props} mode="range" />
);

// DateTimePicker component
export const DateTimePicker: React.FC<Omit<DatePickerProps, 'mode' | 'showTime'>> = (props) => (
    <DatePicker {...props} mode="datetime" showTime={true} />
);

export default DatePicker;