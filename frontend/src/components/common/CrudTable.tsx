// components/common/CrudTable.tsx
import React, { useState, useEffect } from 'react';
import { useApp } from '@/hooks/useApp';
import { useNavigate } from 'react-router-dom';
import {
    getApiKey,
    transformPayload,
    processSubmitData,
} from '@/utils/crudHelpers';
import { getCrudStyles } from './CrudTableStyles';
import { CrudTableView } from './CrudTableView';
import { renderFormField } from './CrudFormField';

export interface ColumnConfig {
    field: string;
    apiField?: string;
    header: string;
    type?: 'password' | 'file' | 'text' | 'number' | 'date' | 'datetime' | 'select' | 'multi-select' | 'textarea' | 'email' | 'tel';
    required?: boolean;
    dataType?: 'string' | 'number' | 'boolean' | 'json' | 'string-array';
    options?: Array<{ value: string | number | boolean; label: string }> | (() => Promise<Array<{ value: any; label: string }>>);
    foreignKey?: {
        table: string;
        displayField: string;
        valueField: string;
    };
    readonly?: boolean;
    hiddenInTable?: boolean;
    hiddenInForm?: boolean;
    width?: string;
    multiple?: boolean;
    format?: (value: any, row: any, options: any[]) => string;
}

interface CrudTableProps {
    tableName: string;
    title: string;
    columns: ColumnConfig[];
    apiFunctions: {
        fetch: (params: {
            page: number;
            limit: number;
            search?: string;
        }) => Promise<{
            data: any[];
            total: number;
        }>;
        create: (data: any) => Promise<any>;
        update: (id: string, data: any) => Promise<any>;
        remove: (id: string) => Promise<void>;
    };
}

const CrudTable: React.FC<CrudTableProps> = ({ tableName, title, columns, apiFunctions }) => {
    const { t, theme } = useApp();
    const [data, setData] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view'>('create');
    const [selectedItem, setSelectedItem] = useState<any>(null);
    const [formData, setFormData] = useState<Record<string, any>>({});
    const [searchTerm, setSearchTerm] = useState('');
    const [total, setTotal] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(10);
    const [toastVisible, setToastVisible] = useState(false);
    const [toastMessage, setToastMessage] = useState('');
    const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
    const [dynamicOptions, setDynamicOptions] = useState<Record<string, any[]>>({});
    const [originalData, setOriginalData] = useState<any>(null);

    const navigate = useNavigate();

    const isDirty = React.useMemo(() => {
        if (!originalData) return true;

        for (const key in formData) {
            const curr = formData[key];
            const orig = originalData[key];

            if (curr instanceof File) return true;

            if (JSON.stringify(curr ?? null) !== JSON.stringify(orig ?? null)) {
                return true;
            }
        }

        return false;
    }, [formData, originalData]);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        fetchData(currentPage, searchTerm);
    }, [currentPage]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setCurrentPage(1);
            fetchData(1, searchTerm);
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        const loadOptions = async () => {
            const newDynamicOptions: Record<string, any[]> = {};

            for (const col of columns) {
                if (typeof col.options === 'function') {
                    try {
                        const opts = await col.options();
                        newDynamicOptions[col.field] = opts;
                    } catch (error) {
                        console.error(`Failed to load options for ${col.field}:`, error);
                        newDynamicOptions[col.field] = [];
                    }
                }
            }

            setDynamicOptions(newDynamicOptions);
        };

        loadOptions();
    }, [columns]);

    const mapBeDataToFe = (beItem: any) => {
        const feItem: any = { ...beItem }; // Giữ lại tất cả fields gốc

        columns.forEach(col => {
            // beKey là tên field từ BE (snake_case nếu có apiField)
            const beKey = col.apiField || col.field;
            // feKey là tên field cho FE (luôn là camelCase)
            const feKey = col.field;

            // Nếu BE có field này, map sang FE
            if (beItem[beKey] !== undefined) {
                feItem[feKey] = beItem[beKey];
            }
        });

        return feItem;
    };

    const fetchData = async (page = currentPage, search = searchTerm) => {
        setLoading(true);
        try {
            const res: any = await apiFunctions.fetch({
                page,
                limit: itemsPerPage,
                search
            });

            const responseData = res.data || res;
            let items = responseData.data || responseData.items || responseData;
            const totalItems = responseData.total || res.total || 0;

            // MAP BE snake_case -> FE camelCase
            if (Array.isArray(items)) {
                items = items.map(item => mapBeDataToFe(item));
            }

            setData(Array.isArray(items) ? items : []);
            setTotal(totalItems);
        } catch (error) {
            showToast('Không thể tải dữ liệu', 'error');
            setData([]);
        } finally {
            setLoading(false);
        }
    };

    const handleCreate = () => {
        setModalMode('create');
        setSelectedItem(null);
        const initialData: Record<string, any> = {};
        columns.forEach(col => {
            if (!col.readonly && !col.hiddenInForm) {
                if (col.type === 'multi-select') {
                    initialData[col.field] = [];
                } else if (col.type === 'number') {
                    initialData[col.field] = '';
                } else {
                    initialData[col.field] = '';
                }
            }
        });
        setFormData(initialData);
        setOriginalData(null);
        setShowModal(true);
    };

    const handleEdit = (item: any) => {
        setModalMode('edit');
        setSelectedItem(item);

        const parsedItem: any = {};

        columns.forEach(col => {
            // QUAN TRỌNG: Lấy value từ cả 2 sources
            const apiKey = col.apiField || col.field; // snake_case từ BE
            const feKey = col.field; // camelCase

            // Ưu tiên lấy từ feKey (đã được map), fallback về apiKey
            let value = item[feKey] ?? item[apiKey];

            if (value === null || value === undefined) {
                value = '';
            }

            if (col.type === 'number') {
                value = value !== '' ? String(value) : '';
            }

            if (col.type === 'multi-select') {
                if (typeof value === 'string') {
                    try {
                        value = JSON.parse(value || '[]');
                    } catch {
                        value = [];
                    }
                }
                value = Array.isArray(value) ? value : [];
            }

            // Lưu vào form với key là feKey (camelCase)
            parsedItem[feKey] = value;

            // Đồng thời lưu cả apiKey nếu khác
            if (apiKey !== feKey) {
                parsedItem[apiKey] = value;
            }
        });

        setOriginalData({ ...parsedItem });
        setFormData(parsedItem);
        setShowModal(true);
    };

    const handleView = (item: any) => {
        setModalMode('view');
        setSelectedItem(item);

        const viewData: any = {};
        columns.forEach(col => {
            const feKey = col.field;
            const apiKey = col.apiField || col.field;

            // Ưu tiên lấy từ feKey
            viewData[feKey] = item[feKey] ?? item[apiKey];
        });

        setFormData(viewData);
        setShowModal(true);
    };

    const handleDelete = async (item: any) => {
        if (window.confirm(`Bạn có chắc muốn xóa ${item[columns[0]?.field] || 'mục này'}?`)) {
            try {
                await apiFunctions.remove(item.id);
                showToast('Xóa thành công', 'success');
                fetchData();
            } catch (error) {
                showToast('Xóa thất bại', 'error');
            }
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            console.log("🟡 FORM DATA INPUT:", formData);

            let submitData = await transformPayload(formData, columns);

            console.log("🟡 AFTER TRANSFORM:", submitData);

            submitData = processSubmitData(submitData, columns, modalMode, originalData);

            console.log("🚀 FINAL SUBMIT DATA:", submitData);

            if (modalMode === 'create') {
                await apiFunctions.create(submitData);
                showToast('Thêm mới thành công', 'success');
            } else {
                await apiFunctions.update(selectedItem.id, submitData);
                showToast('Cập nhật thành công', 'success');
            }

            setShowModal(false);
            fetchData();

        } catch (error) {
            console.error("❌ SUBMIT ERROR:", error);
            showToast('Lưu thất bại', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (field: string, value: any) => {
        setFormData(prev => ({
            ...prev,
            [field]: value,
            ...(() => {
                const col = columns.find(c => c.field === field);
                if (col?.apiField && col.apiField !== field) {
                    return { [col.apiField]: value };
                }
                return {};
            })()
        }));
    };

    const showToast = (message: string, type: 'success' | 'error' | 'info') => {
        setToastMessage(message);
        setToastType(type);
        setToastVisible(true);
        setTimeout(() => setToastVisible(false), 3000);
    };

    const getOptionsForField = (column: ColumnConfig) => {
        if (Array.isArray(column.options)) {
            return column.options;
        }
        return dynamicOptions[column.field] || [];
    };

    // Wrapper function để truyền vào CrudTableView
    const handleRenderFormField = (column: ColumnConfig) => {
        return renderFormField(
            column,
            formData,
            modalMode,
            dynamicOptions,
            handleInputChange
        );
    };

    const filteredData = Array.isArray(data) ? data : [];
    const totalPages = Math.ceil(total / itemsPerPage);

    return (
        <div className="crud-container">
            <style>{getCrudStyles(theme)}</style>

            <CrudTableView
                title={title}
                columns={columns}
                data={filteredData}
                loading={loading}
                searchTerm={searchTerm}
                total={total}
                currentPage={currentPage}
                itemsPerPage={itemsPerPage}
                totalPages={totalPages}
                showModal={showModal}
                modalMode={modalMode}
                formData={formData}
                dynamicOptions={dynamicOptions}
                toastVisible={toastVisible}
                toastMessage={toastMessage}
                toastType={toastType}
                onNavigateBack={() => navigate(-1)}
                onSearchChange={setSearchTerm}
                onCreate={handleCreate}
                onEdit={handleEdit}
                onView={handleView}
                onDelete={handleDelete}
                onModalClose={() => setShowModal(false)}
                onSubmit={handleSubmit}
                onInputChange={handleInputChange}
                onPageChange={setCurrentPage}
                onToastClose={() => setToastVisible(false)}
                renderFormField={handleRenderFormField}
                getOptionsForField={getOptionsForField}
                isDirty={isDirty}
            />
        </div>
    );
};

export default CrudTable;