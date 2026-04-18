// frontend/src/hooks/useExport.ts
import { useCallback } from 'react';

export type ExportFormat = 'csv' | 'json' | 'xml' | 'txt' | 'excel';
export type ExportDelimiter = ',' | ';' | '\t' | '|';

export interface ExportOptions {
    /** Filename without extension */
    filename?: string;
    /** Export format */
    format?: ExportFormat;
    /** Delimiter for CSV (default: ',') */
    delimiter?: ExportDelimiter;
    /** Whether to include headers in CSV (default: true) */
    includeHeaders?: boolean;
    /** Whether to pretty print JSON (default: true) */
    prettyPrint?: boolean;
    /** Custom data transformer */
    transformer?: (data: any[]) => any[];
    /** Columns to include (for CSV) */
    columns?: string[];
    /** Custom column headers mapping */
    columnHeaders?: Record<string, string>;
    /** Date format for date fields */
    dateFormat?: string;
    /** Callback when export starts */
    onExportStart?: () => void;
    /** Callback when export completes */
    onExportComplete?: () => void;
    /** Callback when export errors */
    onExportError?: (error: Error) => void;
    /** Root element name for XML export */
    rootName?: string;
    /** Item element name for XML export */
    itemName?: string;
}

export interface UseExportReturn {
    /** Export data to CSV format */
    exportToCSV: (data: any[], options?: ExportOptions) => void;
    /** Export data to JSON format */
    exportToJSON: (data: any[], options?: ExportOptions) => void;
    /** Export data to XML format */
    exportToXML: (data: any[], options?: ExportOptions) => void;
    /** Export data to TXT format */
    exportToTXT: (data: any[], options?: ExportOptions) => void;
    /** Export data to Excel (CSV with .xls extension) */
    exportToExcel: (data: any[], options?: ExportOptions) => void;
    /** Generic export function */
    exportData: (data: any[], format: ExportFormat, options?: ExportOptions) => void;
    /** Copy data to clipboard */
    copyToClipboard: (data: any[], options?: ExportOptions) => Promise<void>;
    /** Download blob as file */
    downloadBlob: (blob: Blob, filename: string) => void;
}

export const useExport = (): UseExportReturn => {
    // Format date values
    const formatValue = (value: any, dateFormat?: string): string => {
        if (value === null || value === undefined) return '';
        if (value instanceof Date) {
            if (dateFormat === 'iso') return value.toISOString();
            return value.toLocaleDateString();
        }
        if (typeof value === 'object') {
            return JSON.stringify(value);
        }
        return String(value);
    };

    // Escape CSV field (handle quotes, commas, newlines)
    const escapeCSVField = (field: string, delimiter: string = ','): string => {
        if (field === null || field === undefined) return '';

        const stringField = String(field);
        const needsQuoting = stringField.includes(delimiter) ||
            stringField.includes('"') ||
            stringField.includes('\n') ||
            stringField.includes('\r');

        if (needsQuoting) {
            return `"${stringField.replace(/"/g, '""')}"`;
        }
        return stringField;
    };

    // Convert data to CSV
    const convertToCSV = (data: any[], options: ExportOptions): string => {
        const {
            delimiter = ',',
            includeHeaders = true,
            columns,
            columnHeaders,
            transformer,
        } = options;

        let processedData = transformer ? transformer(data) : data;

        if (!processedData || processedData.length === 0) return '';

        // Determine columns to include
        let allColumns: string[];
        if (columns) {
            allColumns = columns;
        } else {
            allColumns = Object.keys(processedData[0]);
        }

        // Generate headers
        const headers = allColumns.map(col =>
            escapeCSVField(columnHeaders?.[col] || col, delimiter)
        );

        // Generate rows
        const rows = processedData.map(row => {
            return allColumns.map(col => {
                const value = formatValue(row[col], options.dateFormat);
                return escapeCSVField(value, delimiter);
            }).join(delimiter);
        });

        // Combine headers and rows
        const csvLines = includeHeaders ? [headers.join(delimiter), ...rows] : rows;
        return csvLines.join('\n');
    };

    // Convert data to JSON
    const convertToJSON = (data: any[], options: ExportOptions): string => {
        const { prettyPrint = true, transformer } = options;
        let processedData = transformer ? transformer(data) : data;

        if (prettyPrint) {
            return JSON.stringify(processedData, null, 2);
        }
        return JSON.stringify(processedData);
    };

    // Convert data to XML
    const convertToXML = (data: any[], options: ExportOptions): string => {
        const { transformer, rootName = 'data', itemName = 'item' } = options;
        let processedData = transformer ? transformer(data) : data;

        const valueToXML = (value: any, key?: string): string => {
            if (value === null || value === undefined) return '';
            if (value instanceof Date) return value.toISOString();
            if (typeof value === 'object' && !Array.isArray(value)) {
                return Object.entries(value)
                    .map(([k, v]) => `<${k}>${valueToXML(v)}</${k}>`)
                    .join('');
            }
            if (Array.isArray(value)) {
                return value.map(item => `<${itemName}>${valueToXML(item)}</${itemName}>`).join('');
            }
            return String(value).replace(/[<>&]/g, (c) => {
                if (c === '<') return '&lt;';
                if (c === '>') return '&gt;';
                if (c === '&') return '&amp;';
                return c;
            });
        };

        const items = processedData.map(item => {
            return `<${itemName}>${valueToXML(item)}</${itemName}>`;
        }).join('\n');

        return `<?xml version="1.0" encoding="UTF-8"?>\n<${rootName}>\n${items}\n</${rootName}>`;
    };

    // Convert data to TXT (simple format)
    const convertToTXT = (data: any[], options: ExportOptions): string => {
        const { transformer, columns } = options;
        let processedData = transformer ? transformer(data) : data;

        if (!processedData || processedData.length === 0) return '';

        const allColumns = columns || Object.keys(processedData[0]);

        const lines = processedData.map(row => {
            return allColumns.map(col => formatValue(row[col])).join(' | ');
        });

        return lines.join('\n');
    };

    // Download blob as file
    const downloadBlob = useCallback((blob: Blob, filename: string): void => {
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);

        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }, []);

    // Generic export function
    const exportData = useCallback((
        data: any[],
        format: ExportFormat,
        options: ExportOptions = {}
    ): void => {
        const {
            filename = `export_${new Date().toISOString().split('T')[0]}`,
            onExportStart,
            onExportComplete,
            onExportError,
        } = options;

        if (!data || data.length === 0) {
            const error = new Error('No data to export');
            onExportError?.(error);
            console.error('Export error:', error);
            return;
        }

        try {
            onExportStart?.();

            let content = '';
            let extension = '';
            let mimeType = '';

            switch (format) {
                case 'csv':
                    content = convertToCSV(data, options);
                    extension = 'csv';
                    mimeType = 'text/csv;charset=utf-8;';
                    break;
                case 'json':
                    content = convertToJSON(data, options);
                    extension = 'json';
                    mimeType = 'application/json';
                    break;
                case 'xml':
                    content = convertToXML(data, options);
                    extension = 'xml';
                    mimeType = 'application/xml';
                    break;
                case 'txt':
                    content = convertToTXT(data, options);
                    extension = 'txt';
                    mimeType = 'text/plain;charset=utf-8;';
                    break;
                case 'excel':
                    content = convertToCSV(data, { ...options, delimiter: ',' });
                    extension = 'xls';
                    mimeType = 'application/vnd.ms-excel';
                    break;
            }

            const blob = new Blob([content], { type: mimeType });
            downloadBlob(blob, `${filename}.${extension}`);
            onExportComplete?.();
        } catch (error) {
            onExportError?.(error as Error);
            console.error('Export error:', error);
        }
    }, [downloadBlob]);

    // Export to CSV
    const exportToCSV = useCallback((data: any[], options: ExportOptions = {}): void => {
        exportData(data, 'csv', options);
    }, [exportData]);

    // Export to JSON
    const exportToJSON = useCallback((data: any[], options: ExportOptions = {}): void => {
        exportData(data, 'json', options);
    }, [exportData]);

    // Export to XML
    const exportToXML = useCallback((data: any[], options: ExportOptions = {}): void => {
        exportData(data, 'xml', options);
    }, [exportData]);

    // Export to TXT
    const exportToTXT = useCallback((data: any[], options: ExportOptions = {}): void => {
        exportData(data, 'txt', options);
    }, [exportData]);

    // Export to Excel
    const exportToExcel = useCallback((data: any[], options: ExportOptions = {}): void => {
        exportData(data, 'excel', options);
    }, [exportData]);

    // Copy to clipboard
    const copyToClipboard = useCallback(async (data: any[], options: ExportOptions = {}): Promise<void> => {
        const { format = 'csv', onExportError } = options;

        try {
            let content = '';

            switch (format) {
                case 'csv':
                    content = convertToCSV(data, options);
                    break;
                case 'json':
                    content = convertToJSON(data, options);
                    break;
                case 'xml':
                    content = convertToXML(data, options);
                    break;
                default:
                    content = convertToCSV(data, options);
            }

            await navigator.clipboard.writeText(content);
        } catch (error) {
            onExportError?.(error as Error);
            throw error;
        }
    }, []);

    return {
        exportToCSV,
        exportToJSON,
        exportToXML,
        exportToTXT,
        exportToExcel,
        exportData,
        copyToClipboard,
        downloadBlob,
    };
};

// Utility function to export large datasets in chunks
export const useLargeExport = () => {
    const { exportData } = useExport();

    const exportLargeData = async (
        fetchChunk: (page: number) => Promise<any[]>,
        totalPages: number,
        format: ExportFormat,
        options: ExportOptions = {}
    ): Promise<void> => {
        const { onExportStart, onExportComplete, onExportError } = options;
        const allData: any[] = [];

        onExportStart?.();

        try {
            for (let page = 1; page <= totalPages; page++) {
                const chunk = await fetchChunk(page);
                allData.push(...chunk);

                // Optional: Update progress
                const progress = (page / totalPages) * 100;
                options.onExportStart?.();
            }

            exportData(allData, format, options);
            onExportComplete?.();
        } catch (error) {
            onExportError?.(error as Error);
        }
    };

    return { exportLargeData };
};

export default useExport;