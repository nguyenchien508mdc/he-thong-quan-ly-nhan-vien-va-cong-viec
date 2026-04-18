// utils/crudHelpers.ts
import bcrypt from 'bcryptjs';
import type { ColumnConfig } from '@/components/common/CrudTable';

export const hashPassword = async (password: string): Promise<string> => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
};

export const getApiKey = (col: ColumnConfig) => col.apiField || col.field;

export const transformFieldNames = (data: any, columns: ColumnConfig[], toApi: boolean = true) => {
    const result: any = {};

    columns.forEach(col => {
        const sourceKey = toApi ? col.field : getApiKey(col);
        const targetKey = toApi ? getApiKey(col) : col.field;

        if (data[sourceKey] !== undefined) {
            result[targetKey] = data[sourceKey];
        }
    });

    return result;
};

export const normalizeValue = (value: any, dataType?: ColumnConfig['dataType']) => {
    switch (dataType) {
        case 'number':
            return value === '' || value === null ? null : Number(value);
        case 'boolean':
            return value === 1 || value === '1' || value === true;
        case 'json':
            return Array.isArray(value) ? JSON.stringify(value) : value;
        case 'string-array':
            return Array.isArray(value) ? value.map(String) : [];
        default:
            return value;
    }
};

export const cleanPayload = (obj: any) => {
    const result: any = {};

    Object.entries(obj).forEach(([k, v]) => {
        // Loại bỏ undefined, null, empty string
        if (v === undefined || v === null || v === '') return;
        // Loại bỏ array rỗng
        if (Array.isArray(v) && v.length === 0) return;

        result[k] = v;
    });

    return result;
};

export const defaultDataType = (column: ColumnConfig): ColumnConfig['dataType'] => {
    if (column.dataType) return column.dataType;

    switch (column.type) {
        case 'number':
            return 'number';
        case 'multi-select':
            return 'json';
        case 'select':
            return 'string';
        default:
            return 'string';
    }
};

export const getDirtyFields = (current: any, original: any, columns: ColumnConfig[]) => {
    const diff: any = {};

    columns.forEach(col => {
        // Bỏ qua readonly và hidden fields
        if (col.readonly || col.hiddenInForm) return;

        // QUAN TRỌNG: Dùng field (camelCase) làm key output
        const outputKey = col.field;
        const formField = col.field;

        let currVal = current[outputKey];
        let origVal = original[formField];

        // Ưu tiên lấy từ form field nếu có
        if (current[formField] !== undefined) {
            currVal = current[formField];
        }

        // Xử lý File
        if (currVal instanceof File) {
            diff[outputKey] = currVal;
            return;
        }

        let isDifferent = false;
        let finalValue: any = currVal;

        // Xử lý select
        if (col.type === 'select') {
            const currStr = String(currVal ?? '');
            const origStr = String(origVal ?? '');

            if (currStr !== origStr) {
                isDifferent = true;
                if (currStr === '') {
                    finalValue = null;
                } else if (col.dataType === 'number') {
                    finalValue = Number(currVal);
                } else {
                    finalValue = currVal;
                }
            }
        }
        // Xử lý multi-select
        else if (col.type === 'multi-select') {
            const currArr = Array.isArray(currVal) ? currVal : [];
            let origArr = origVal;

            if (typeof origVal === 'string') {
                try {
                    origArr = JSON.parse(origVal || '[]');
                } catch {
                    origArr = [];
                }
            }

            if (JSON.stringify(currArr) !== JSON.stringify(origArr)) {
                isDifferent = true;
                finalValue = currVal;
            }
        }
        // Xử lý number
        else if (col.type === 'number') {
            const currNum = (currVal === '' || currVal === null || currVal === undefined)
                ? null
                : Number(currVal);
            const origNum = (origVal === '' || origVal === null || origVal === undefined)
                ? null
                : Number(origVal);

            if (currNum !== origNum) {
                isDifferent = true;
                finalValue = currNum;
            }
        }
        // Xử lý date/datetime
        else if (col.type === 'date' || col.type === 'datetime') {
            const currDate = currVal === '' || currVal === null ? null : currVal;
            const origDate = origVal === '' || origVal === null ? null : origVal;

            if (currDate !== origDate) {
                isDifferent = true;
                finalValue = currDate;
            }
        }
        // Xử lý text/email/tel/textarea/password
        else {
            const currStr = String(currVal ?? '');
            const origStr = String(origVal ?? '');

            if (currStr !== origStr) {
                isDifferent = true;
                finalValue = currVal === '' ? null : currVal;
            }
        }

        // Chỉ thêm vào diff nếu có sự khác biệt
        if (isDifferent) {
            diff[outputKey] = finalValue; // Dùng outputKey (camelCase)
        }
    });

    return diff;
};

export const transformPayload = async (data: any, columns: ColumnConfig[]) => {
    let hasFile = false;
    const formData = new FormData();
    const jsonData: any = {};

    for (const col of columns) {
        // QUAN TRỌNG: Dùng field (camelCase) làm key output, không dùng apiKey
        const outputKey = col.field;
        let value = data[col.field];

        if (value === undefined) continue;

        if (col.type === 'file') {
            if (value instanceof File) {
                hasFile = true;
                formData.append(outputKey, value);
            }
            continue;
        }

        if (col.type === 'password') {
            if (!value) continue;
            jsonData['passwordHash'] = await hashPassword(value);
            continue;
        }

        // Dùng outputKey (camelCase) thay vì apiKey
        jsonData[outputKey] = value;
    }

    if (hasFile) {
        Object.keys(jsonData).forEach(key => {
            formData.append(key, jsonData[key]);
        });
        return formData;
    }

    return jsonData;
};

export const processSubmitData = (
    submitData: any,
    columns: ColumnConfig[],
    modalMode: 'create' | 'edit' | 'view',
    originalData: any
) => {
    // Bước 1: Normalize data
    if (!(submitData instanceof FormData)) {
        columns.forEach(col => {
            if (col.type === 'file') return;

            // QUAN TRỌNG: Dùng field (camelCase) làm key
            const key = col.field;
            let val = submitData[key];

            if (val === undefined) return;

            // Xử lý select
            if (col.type === 'select') {
                if (col.dataType === 'number' && val !== '' && val !== null && val !== undefined) {
                    submitData[key] = Number(val);
                } else if (val === '') {
                    submitData[key] = null;
                } else {
                    submitData[key] = String(val);
                }
                return;
            }

            // Xử lý multi-select
            if (col.type === 'multi-select') {
                const normalized = Array.isArray(val)
                    ? val.map(v => typeof v === 'object' ? v.value : v)
                    : [];
                submitData[key] = JSON.stringify(normalized);
                return;
            }

            // Xử lý number
            if (col.type === 'number') {
                if (val === '' || val === null || val === undefined) {
                    submitData[key] = null;
                } else {
                    submitData[key] = Number(val);
                }
                return;
            }

            // Xử lý date/datetime
            if ((col.type === 'date' || col.type === 'datetime') && val === '') {
                submitData[key] = null;
                return;
            }

            // Xử lý text/email/tel/textarea
            if (val === '') {
                submitData[key] = null;
                return;
            }

            const type = defaultDataType(col);
            submitData[key] = normalizeValue(val, type);
        });
    }

    // Bước 2: Xử lý theo mode
    if (modalMode === 'create') {
        // CREATE MODE: Gửi tất cả field không empty
        if (!(submitData instanceof FormData)) {
            submitData = cleanPayload(submitData);
        }
    }
    else if (modalMode === 'edit' && originalData) {
        // EDIT MODE: Chỉ gửi các field thay đổi
        if (!(submitData instanceof FormData)) {
            const dirtyFields = getDirtyFields(submitData, originalData, columns);

            // Nếu không có field nào thay đổi, trả về object rỗng
            if (Object.keys(dirtyFields).length === 0) {
                return {};
            }

            submitData = dirtyFields;
        }
    }

    return submitData;
};

export const formatMultiSelect = (value: any, options: any[]) => {
    let arr: string[] = [];

    try {
        if (typeof value === 'string') {
            arr = JSON.parse(value || '[]');
        } else if (Array.isArray(value)) {
            arr = value.map(v => (typeof v === 'object' ? v.value : v));
        }
    } catch {
        arr = [];
    }

    return arr
        .map(v => options.find(o => String(o.value) === String(v))?.label || v)
        .join(', ');
};

export const getVisiblePages = (current: number, total: number) => {
    if (total <= 1) return [1];

    const delta = 2;
    const range: number[] = [];
    const rangeWithDots: (number | string)[] = [];

    for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) {
        range.push(i);
    }

    if (current - delta > 2) {
        rangeWithDots.push(1, '...');
    } else {
        rangeWithDots.push(1);
    }

    rangeWithDots.push(...range);

    if (current + delta < total - 1) {
        rangeWithDots.push('...', total);
    } else {
        if (total > 1) {
            rangeWithDots.push(total);
        }
    }

    // Lọc bỏ trùng lặp nếu có
    const unique = rangeWithDots.filter((item, index, self) =>
        self.indexOf(item) === index
    );

    return unique;
};