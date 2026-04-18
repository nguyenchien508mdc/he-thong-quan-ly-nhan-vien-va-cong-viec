// frontend/src/pages/assets/Index.tsx
import { useState, useEffect, useCallback, useMemo, type JSX } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserRole } from '@/hooks/useAuth';
import {
    Laptop,
    Plus,
    Eye,
    Edit2,
    Trash2,
    Search,
    X,
    ChevronLeft,
    ChevronRight,
    Filter,
    RefreshCw,
    CheckCircle,
    AlertCircle,
    Clock,
    Wrench,
    Package,
    Monitor,
    Printer,
    Smartphone,
    Truck,
    User,
    DollarSign,
    Download,
    MoreVertical
} from 'lucide-react';

// APIs
import * as AssetAPI from '@/api/asset.api';
import * as EmployeeAPI from '@/api/employee.api';

// Types
import type { Asset, Employee } from '@/types';

// ============================
// TYPES
// ============================
type AssetStatus = 'available' | 'assigned' | 'maintenance' | 'damaged' | 'disposed';
type AssetType = 'computer' | 'monitor' | 'printer' | 'phone' | 'furniture' | 'other';

interface AssetFilters {
    search: string;
    status: AssetStatus | 'all';
    type: AssetType | 'all';
}

interface AssetWithDetails extends Asset {
    assigneeName?: string;
    assigneeCode?: string;
}

// ============================
// CONFIGURATION
// ============================
const STATUS_CONFIG: Record<AssetStatus, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    available: {
        label: 'Có sẵn',
        color: '#10b981',
        bg: '#ecfdf5',
        icon: <CheckCircle size={12} />
    },
    assigned: {
        label: 'Đã cấp',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <User size={12} />
    },
    maintenance: {
        label: 'Bảo trì',
        color: '#f59e0b',
        bg: '#fffbeb',
        icon: <Wrench size={12} />
    },
    damaged: {
        label: 'Hư hỏng',
        color: '#ef4444',
        bg: '#fef2f2',
        icon: <AlertCircle size={12} />
    },
    disposed: {
        label: 'Thanh lý',
        color: '#64748b',
        bg: '#f1f5f9',
        icon: <Package size={12} />
    }
};

const TYPE_CONFIG: Record<AssetType, { label: string; color: string; bg: string; icon: JSX.Element }> = {
    computer: { label: 'Máy tính', color: '#3b82f6', bg: '#eff6ff', icon: <Laptop size={14} /> },
    monitor: { label: 'Màn hình', color: '#8b5cf6', bg: '#f5f3ff', icon: <Monitor size={14} /> },
    printer: { label: 'Máy in', color: '#f59e0b', bg: '#fffbeb', icon: <Printer size={14} /> },
    phone: { label: 'Điện thoại', color: '#10b981', bg: '#ecfdf5', icon: <Smartphone size={14} /> },
    furniture: { label: 'Bàn ghế', color: '#ec4899', bg: '#fdf2f8', icon: <Truck size={14} /> },
    other: { label: 'Khác', color: '#64748b', bg: '#f1f5f9', icon: <Package size={14} /> }
};

// ============================
// DELETE CONFIRM MODAL
// ============================
interface DeleteConfirmModalProps {
    isOpen: boolean;
    assetName: string;
    onClose: () => void;
    onConfirm: () => void;
    loading: boolean;
}

const DeleteConfirmModal = ({ isOpen, assetName, onClose, onConfirm, loading }: DeleteConfirmModalProps) => {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container delete-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Xác nhận xóa</h3>
                    <button className="modal-close" onClick={onClose}>
                        <X size={20} />
                    </button>
                </div>
                <div className="modal-body">
                    <div className="delete-warning">
                        <Package size={48} />
                        <p>Bạn có chắc chắn muốn xóa tài sản <strong>{assetName}</strong>?</p>
                        <p className="warning-text">Hành động này không thể hoàn tác!</p>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button className="modal-btn delete" onClick={onConfirm} disabled={loading}>
                        {loading ? 'Đang xóa...' : 'Xóa tài sản'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// ASSIGN MODAL
// ============================
interface AssignModalProps {
    isOpen: boolean;
    asset: AssetWithDetails | null;
    employees: Employee[];
    onClose: () => void;
    onConfirm: (employeeId: number, notes?: string) => void;
    loading: boolean;
}

const AssignModal = ({ isOpen, asset, employees, onClose, onConfirm, loading }: AssignModalProps) => {
    const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (!isOpen) {
            setSelectedEmployeeId('');
            setNotes('');
        }
    }, [isOpen]);

    if (!isOpen || !asset) return null;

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
                    <div className="asset-info">
                        <div className="asset-name">{asset.name}</div>
                        <div className="asset-code">{asset.asset_code}</div>
                    </div>

                    <div className="form-group">
                        <label>Chọn nhân viên <span className="required">*</span></label>
                        <select
                            value={selectedEmployeeId}
                            onChange={(e) => setSelectedEmployeeId(e.target.value)}
                            className="form-select"
                        >
                            <option value="">Chọn nhân viên</option>
                            {employees.map(emp => (
                                <option key={emp.id} value={emp.id}>
                                    {emp.full_name} - {emp.employee_code}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="form-group">
                        <label>Ghi chú (tùy chọn)</label>
                        <textarea
                            rows={3}
                            placeholder="Nhập ghi chú về việc cấp phát..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="form-textarea"
                        />
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Hủy
                    </button>
                    <button
                        className="modal-btn assign"
                        onClick={() => onConfirm(parseInt(selectedEmployeeId), notes)}
                        disabled={!selectedEmployeeId || loading}
                    >
                        {loading ? 'Đang xử lý...' : 'Cấp phát'}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function AssetIndex() {
    const navigate = useNavigate();
    const { isAdmin, isHR } = useUserRole();

    const [assets, setAssets] = useState<AssetWithDetails[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<AssetFilters>({
        search: '',
        status: 'all',
        type: 'all'
    });
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(10);

    // Modal states
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteAsset, setDeleteAsset] = useState<AssetWithDetails | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [assignAsset, setAssignAsset] = useState<AssetWithDetails | null>(null);
    const [assigning, setAssigning] = useState(false);

    // Fetch data
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [assetsData, employeesData]: any[] = await Promise.all([
                AssetAPI.getAllAssets(),
                EmployeeAPI.getAllEmployees()
            ]);

            // Create employee map
            const employeeMap = new Map<number, Employee>();
            employeesData.data.forEach((emp: any) => {
                employeeMap.set(emp.id, emp);
            });

            // Enrich assets with assignee names
            const enrichedAssets = assetsData.data.map((asset: Asset) => ({
                ...asset,
                assigneeName: asset.assigned_to ? employeeMap.get(asset.assigned_to)?.full_name : undefined,
                assigneeCode: asset.assigned_to ? employeeMap.get(asset.assigned_to)?.employee_code : undefined
            }));

            setAssets(enrichedAssets);
            setEmployees(employeesData.data);
        } catch (error) {
            console.error('Failed to fetch assets:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Filter assets
    const filteredAssets = useMemo(() => {
        let result = [...assets];

        if (filters.search) {
            const searchLower = filters.search.toLowerCase();
            result = result.filter(a =>
                a.name?.toLowerCase().includes(searchLower) ||
                a.asset_code?.toLowerCase().includes(searchLower) ||
                a.type?.toLowerCase().includes(searchLower)
            );
        }

        if (filters.status !== 'all') {
            result = result.filter(a => a.status === filters.status);
        }

        if (filters.type !== 'all') {
            result = result.filter(a => a.type === filters.type);
        }

        return result;
    }, [assets, filters]);

    // Pagination
    const totalPages = Math.ceil(filteredAssets.length / pageSize);
    const paginatedAssets = filteredAssets.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [filters]);

    const handleDelete = async () => {
        if (!deleteAsset) return;
        setDeleting(true);
        try {
            await AssetAPI.deleteAsset(String(deleteAsset.id));
            await fetchData();
            setShowDeleteModal(false);
            setDeleteAsset(null);
        } catch (error) {
            console.error('Failed to delete asset:', error);
            alert('Không thể xóa tài sản này');
        } finally {
            setDeleting(false);
        }
    };

    const handleAssign = async (employeeId: number, notes?: string) => {
        if (!assignAsset) return;
        setAssigning(true);
        try {
            await AssetAPI.assignAsset(String(assignAsset.id), String(employeeId));
            await fetchData();
            setShowAssignModal(false);
            setAssignAsset(null);
        } catch (error) {
            console.error('Failed to assign asset:', error);
            alert('Cấp phát tài sản thất bại');
        } finally {
            setAssigning(false);
        }
    };

    const handleReturn = async (asset: AssetWithDetails) => {
        if (!confirm(`Xác nhận thu hồi tài sản "${asset.name}" từ ${asset.assigneeName}?`)) return;
        try {
            await AssetAPI.returnAsset(String(asset.id));
            await fetchData();
        } catch (error) {
            console.error('Failed to return asset:', error);
            alert('Thu hồi tài sản thất bại');
        }
    };

    const handleMaintenance = async (asset: AssetWithDetails) => {
        try {
            await AssetAPI.maintenanceAsset({
                id: Number(asset.id),
                notes: ""
            });
            await fetchData();
        } catch (error) {
            console.error('Failed to set maintenance:', error);
            alert('Chuyển trạng thái bảo trì thất bại');
        }
    };

    const getStatusBadge = (status: string) => {
        const config = STATUS_CONFIG[status as AssetStatus];
        if (!config) return <span className="status-badge">—</span>;
        return (
            <span className="status-badge" style={{ background: config.bg, color: config.color }}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    const getTypeBadge = (type: string) => {
        const config = TYPE_CONFIG[type as AssetType];
        if (!config) return <span className="type-badge">—</span>;
        return (
            <span className="type-badge" style={{ background: config.bg, color: config.color }}>
                {config.icon}
                {config.label}
            </span>
        );
    };

    // Statistics
    const stats = {
        total: assets.length,
        available: assets.filter(a => a.status === 'available').length,
        assigned: assets.filter(a => a.status === 'assigned').length,
        maintenance: assets.filter(a => a.status === 'maintenance').length,
        damaged: assets.filter(a => a.status === 'damaged').length,
        totalValue: assets.reduce((sum, a) => sum + (a.current_value || 0), 0)
    };

    if (loading) {
        return (
            <div className="assets-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách tài sản...</p>
            </div>
        );
    }

    return (
        <div className="assets-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Quản lý tài sản</h1>
                    <p>Quản lý tài sản công ty, thiết bị, và phân bổ cho nhân viên</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchData}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                    {(isAdmin || isHR) && (
                        <button className="add-btn" onClick={() => navigate('/assets/create')}>
                            <Plus size={18} />
                            Thêm tài sản
                        </button>
                    )}
                </div>
            </div>

            {/* Stats Summary */}
            <div className="stats-summary">
                <div className="stat-card">
                    <div className="stat-icon purple">
                        <Package size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.total}</span>
                        <span className="stat-label">Tổng tài sản</span>
                    </div>
                </div>
                <div className="stat-card available">
                    <div className="stat-icon green">
                        <CheckCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.available}</span>
                        <span className="stat-label">Có sẵn</span>
                    </div>
                </div>
                <div className="stat-card assigned">
                    <div className="stat-icon blue">
                        <User size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.assigned}</span>
                        <span className="stat-label">Đã cấp</span>
                    </div>
                </div>
                <div className="stat-card maintenance">
                    <div className="stat-icon orange">
                        <Wrench size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.maintenance}</span>
                        <span className="stat-label">Bảo trì</span>
                    </div>
                </div>
                <div className="stat-card damaged">
                    <div className="stat-icon red">
                        <AlertCircle size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.damaged}</span>
                        <span className="stat-label">Hư hỏng</span>
                    </div>
                </div>
                <div className="stat-card value">
                    <div className="stat-icon teal">
                        <DollarSign size={18} />
                    </div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.totalValue.toLocaleString('vi-VN')}đ</span>
                        <span className="stat-label">Tổng giá trị</span>
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="filter-bar">
                <div className="search-wrapper">
                    <Search size={16} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Tìm kiếm theo mã, tên, loại tài sản..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="search-input"
                    />
                </div>

                <button className="filter-toggle" onClick={() => setShowFilters(!showFilters)}>
                    <Filter size={16} />
                    Bộ lọc
                </button>

                {(filters.status !== 'all' || filters.type !== 'all' || filters.search) && (
                    <button
                        className="clear-filter"
                        onClick={() => setFilters({ search: '', status: 'all', type: 'all' })}
                    >
                        <X size={14} />
                        Xóa lọc
                    </button>
                )}
            </div>

            {/* Advanced Filters */}
            {showFilters && (
                <div className="advanced-filters">
                    <div className="filter-group">
                        <label>Tình trạng</label>
                        <select
                            value={filters.status}
                            onChange={(e) => setFilters({ ...filters, status: e.target.value as AssetStatus | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="available">Có sẵn</option>
                            <option value="assigned">Đã cấp</option>
                            <option value="maintenance">Bảo trì</option>
                            <option value="damaged">Hư hỏng</option>
                            <option value="disposed">Thanh lý</option>
                        </select>
                    </div>

                    <div className="filter-group">
                        <label>Loại tài sản</label>
                        <select
                            value={filters.type}
                            onChange={(e) => setFilters({ ...filters, type: e.target.value as AssetType | 'all' })}
                            className="filter-select"
                        >
                            <option value="all">Tất cả</option>
                            <option value="computer">Máy tính</option>
                            <option value="monitor">Màn hình</option>
                            <option value="printer">Máy in</option>
                            <option value="phone">Điện thoại</option>
                            <option value="furniture">Bàn ghế</option>
                            <option value="other">Khác</option>
                        </select>
                    </div>
                </div>
            )}

            {/* Result Count */}
            <div className="result-count">
                Tìm thấy <strong>{filteredAssets.length}</strong> tài sản
            </div>

            {/* Assets Table */}
            <div className="table-wrapper">
                <table className="assets-table">
                    <thead>
                        <tr>
                            <th>Mã tài sản</th>
                            <th>Tên tài sản</th>
                            <th>Loại</th>
                            <th>Tình trạng</th>
                            <th>Người đang sử dụng</th>
                            <th>Giá trị</th>
                            <th>Ngày mua</th>
                            <th>Hành động</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedAssets.length === 0 ? (
                            <tr>
                                <td colSpan={8} className="empty-row">
                                    <div className="empty-state">
                                        <Package size={48} />
                                        <p>Không tìm thấy tài sản nào</p>
                                        {(isAdmin || isHR) && (
                                            <button className="empty-btn" onClick={() => navigate('/assets/create')}>
                                                Thêm tài sản mới
                                            </button>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            paginatedAssets.map(asset => (
                                <tr key={asset.id} className="table-row">
                                    <td className="code-cell">{asset.asset_code}</td>
                                    <td className="name-cell">{asset.name}</td>
                                    <td>{getTypeBadge(asset.type || 'other')}</td>
                                    <td>{getStatusBadge(asset.status)}</td>
                                    <td className="assignee-cell">
                                        {asset.assigneeName ? (
                                            <div className="assignee-info">
                                                <div className="assignee-avatar">
                                                    {asset.assigneeName?.charAt(0) || '?'}
                                                </div>
                                                <div>
                                                    <div className="assignee-name">{asset.assigneeName}</div>
                                                    <div className="assignee-code">{asset.assigneeCode}</div>
                                                </div>
                                            </div>
                                        ) : (
                                            <span className="unassigned">—</span>
                                        )}
                                    </td>
                                    <td className="value-cell">
                                        {asset.current_value?.toLocaleString('vi-VN') || 0}đ
                                    </td>
                                    <td className="date-cell">
                                        {asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString('vi-VN') : '—'}
                                    </td>
                                    <td className="actions-cell">
                                        <button
                                            className="action-btn view"
                                            onClick={() => navigate(`/assets/${asset.id}`)}
                                            title="Xem chi tiết"
                                        >
                                            <Eye size={16} />
                                        </button>

                                        {(isAdmin || isHR) && (
                                            <>
                                                <button
                                                    className="action-btn edit"
                                                    onClick={() => navigate(`/assets/${asset.id}/edit`)}
                                                    title="Chỉnh sửa"
                                                >
                                                    <Edit2 size={16} />
                                                </button>

                                                {asset.status === 'available' && (
                                                    <button
                                                        className="action-btn assign"
                                                        onClick={() => {
                                                            setAssignAsset(asset);
                                                            setShowAssignModal(true);
                                                        }}
                                                        title="Cấp phát"
                                                    >
                                                        <User size={16} />
                                                    </button>
                                                )}

                                                {asset.status === 'assigned' && (
                                                    <button
                                                        className="action-btn return"
                                                        onClick={() => handleReturn(asset)}
                                                        title="Thu hồi"
                                                    >
                                                        <RefreshCw size={16} />
                                                    </button>
                                                )}

                                                {asset.status !== 'maintenance' && asset.status !== 'damaged' && (
                                                    <button
                                                        className="action-btn maintenance"
                                                        onClick={() => handleMaintenance(asset)}
                                                        title="Chuyển bảo trì"
                                                    >
                                                        <Wrench size={16} />
                                                    </button>
                                                )}

                                                <button
                                                    className="action-btn delete"
                                                    onClick={() => {
                                                        setDeleteAsset(asset);
                                                        setShowDeleteModal(true);
                                                    }}
                                                    title="Xóa"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div className="pagination">
                    <button
                        className="pagination-btn"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage(p => p - 1)}
                    >
                        <ChevronLeft size={16} />
                        Trước
                    </button>
                    <div className="pagination-pages">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                            let pageNum;
                            if (totalPages <= 5) {
                                pageNum = i + 1;
                            } else if (currentPage <= 3) {
                                pageNum = i + 1;
                            } else if (currentPage >= totalPages - 2) {
                                pageNum = totalPages - 4 + i;
                            } else {
                                pageNum = currentPage - 2 + i;
                            }
                            return (
                                <button
                                    key={pageNum}
                                    className={`pagination-page ${currentPage === pageNum ? 'active' : ''}`}
                                    onClick={() => setCurrentPage(pageNum)}
                                >
                                    {pageNum}
                                </button>
                            );
                        })}
                    </div>
                    <button
                        className="pagination-btn"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage(p => p + 1)}
                    >
                        Sau
                        <ChevronRight size={16} />
                    </button>
                </div>
            )}

            {/* Modals */}
            <DeleteConfirmModal
                isOpen={showDeleteModal}
                assetName={deleteAsset?.name || ''}
                onClose={() => {
                    setShowDeleteModal(false);
                    setDeleteAsset(null);
                }}
                onConfirm={handleDelete}
                loading={deleting}
            />

            <AssignModal
                isOpen={showAssignModal}
                asset={assignAsset}
                employees={employees}
                onClose={() => {
                    setShowAssignModal(false);
                    setAssignAsset(null);
                }}
                onConfirm={handleAssign}
                loading={assigning}
            />

            <style>{`
                .assets-page {
                    padding: 24px 32px;
                    max-width: 1400px;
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

                .header-left h1 {
                    font-size: 24px;
                    font-weight: 700;
                    background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
                    -webkit-background-clip: text;
                    -webkit-text-fill-color: transparent;
                    margin-bottom: 6px;
                }

                .header-left p {
                    color: #64748b;
                    font-size: 13px;
                }

                .header-right {
                    display: flex;
                    gap: 12px;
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
                    color: #475569;
                    cursor: pointer;
                }

                .add-btn {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    font-size: 13px;
                    font-weight: 500;
                    color: white;
                    cursor: pointer;
                }

                /* Stats Summary */
                .stats-summary {
                    display: grid;
                    grid-template-columns: repeat(6, 1fr);
                    gap: 12px;
                    margin-bottom: 24px;
                }

                .stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 12px;
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .stat-icon {
                    width: 40px;
                    height: 40px;
                    border-radius: 12px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.green { background: #ecfdf5; color: #10b981; }
                .stat-icon.blue { background: #eff6ff; color: #3b82f6; }
                .stat-icon.orange { background: #fffbeb; color: #f59e0b; }
                .stat-icon.red { background: #fef2f2; color: #ef4444; }
                .stat-icon.teal { background: #f0fdfa; color: #14b8a6; }

                .stat-value {
                    font-size: 18px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 10px;
                    color: #64748b;
                }

                /* Filter Bar */
                .filter-bar {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 16px;
                    align-items: center;
                    flex-wrap: wrap;
                }

                .search-wrapper {
                    position: relative;
                    flex: 1;
                    min-width: 240px;
                }

                .search-icon {
                    position: absolute;
                    left: 10px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #94a3b8;
                }

                .search-input {
                    width: 100%;
                    padding: 8px 12px 8px 34px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                }

                .filter-toggle {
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

                .clear-filter {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: #fef2f2;
                    border: 1px solid #fee2e2;
                    border-radius: 8px;
                    font-size: 12px;
                    color: #dc2626;
                    cursor: pointer;
                }

                /* Advanced Filters */
                .advanced-filters {
                    display: flex;
                    gap: 16px;
                    margin-bottom: 20px;
                    padding: 16px;
                    background: white;
                    border-radius: 12px;
                    flex-wrap: wrap;
                }

                .filter-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                    min-width: 180px;
                }

                .filter-group label {
                    font-size: 11px;
                    font-weight: 500;
                    color: #64748b;
                }

                .filter-select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 13px;
                    background: white;
                }

                /* Result Count */
                .result-count {
                    margin-bottom: 16px;
                    font-size: 13px;
                    color: #64748b;
                }

                .result-count strong {
                    color: #1e293b;
                }

                /* Table */
                .table-wrapper {
                    background: white;
                    border-radius: 16px;
                    overflow-x: auto;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .assets-table {
                    width: 100%;
                    border-collapse: collapse;
                    min-width: 1000px;
                }

                .assets-table th {
                    text-align: left;
                    padding: 14px 12px;
                    background: #f8fafc;
                    font-size: 12px;
                    font-weight: 600;
                    color: #475569;
                    border-bottom: 1px solid #e2e8f0;
                }

                .assets-table td {
                    padding: 12px;
                    font-size: 13px;
                    color: #475569;
                    border-bottom: 1px solid #f1f5f9;
                }

                .table-row:hover {
                    background: #f8fafc;
                }

                .code-cell {
                    font-family: monospace;
                    font-weight: 500;
                    color: #1e293b;
                }

                .name-cell {
                    font-weight: 500;
                    color: #1e293b;
                }

                .value-cell {
                    font-weight: 500;
                    color: #059669;
                }

                .date-cell {
                    font-size: 12px;
                    color: #94a3b8;
                }

                .status-badge, .type-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .assignee-cell {
                    min-width: 150px;
                }

                .assignee-info {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }

                .assignee-avatar {
                    width: 32px;
                    height: 32px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border-radius: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    color: white;
                    font-size: 12px;
                    font-weight: 600;
                }

                .assignee-name {
                    font-size: 13px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .assignee-code {
                    font-size: 10px;
                    color: #94a3b8;
                }

                .unassigned {
                    color: #94a3b8;
                }

                .actions-cell {
                    display: flex;
                    gap: 6px;
                    flex-wrap: wrap;
                }

                .action-btn {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: transparent;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .action-btn.view { color: #8b5cf6; }
                .action-btn.view:hover { background: #f5f3ff; }
                .action-btn.edit { color: #f59e0b; }
                .action-btn.edit:hover { background: #fffbeb; }
                .action-btn.assign { color: #10b981; }
                .action-btn.assign:hover { background: #ecfdf5; }
                .action-btn.return { color: #3b82f6; }
                .action-btn.return:hover { background: #eff6ff; }
                .action-btn.maintenance { color: #f59e0b; }
                .action-btn.maintenance:hover { background: #fffbeb; }
                .action-btn.delete { color: #ef4444; }
                .action-btn.delete:hover { background: #fef2f2; }

                /* Pagination */
                .pagination {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    gap: 8px;
                    margin-top: 24px;
                }

                .pagination-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 12px;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 12px;
                    cursor: pointer;
                }

                .pagination-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .pagination-pages {
                    display: flex;
                    gap: 4px;
                }

                .pagination-page {
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    background: white;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 13px;
                    cursor: pointer;
                }

                .pagination-page.active {
                    background: #3b82f6;
                    border-color: #3b82f6;
                    color: white;
                }

                /* Empty State */
                .empty-state {
                    text-align: center;
                    padding: 60px 20px;
                }

                .empty-state svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .empty-state p {
                    color: #94a3b8;
                    margin-bottom: 16px;
                }

                .empty-btn {
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    cursor: pointer;
                }

                .empty-row td {
                    padding: 0;
                }

                /* Loading */
                .assets-loading {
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

                @keyframes spin {
                    to { transform: rotate(360deg); }
                }

                /* Modal */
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
                    animation: modalSlideIn 0.3s ease;
                }

                .delete-modal {
                    width: 450px;
                }

                .assign-modal {
                    width: 500px;
                }

                @keyframes modalSlideIn {
                    from { opacity: 0; transform: translateY(-20px); }
                    to { opacity: 1; transform: translateY(0); }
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
                    border: none;
                }

                .modal-btn.cancel {
                    background: #f1f5f9;
                    color: #475569;
                }

                .modal-btn.delete {
                    background: #dc2626;
                    color: white;
                }

                .modal-btn.assign {
                    background: #10b981;
                    color: white;
                }

                .delete-warning {
                    text-align: center;
                    padding: 20px;
                }

                .delete-warning svg {
                    color: #dc2626;
                    margin-bottom: 16px;
                }

                .warning-text {
                    font-size: 12px;
                    color: #94a3b8;
                    margin-top: 8px;
                }

                .asset-info {
                    background: #f8fafc;
                    border-radius: 12px;
                    padding: 12px;
                    margin-bottom: 20px;
                    text-align: center;
                }

                .asset-name {
                    font-size: 14px;
                    font-weight: 600;
                    color: #1e293b;
                }

                .asset-code {
                    font-size: 11px;
                    color: #94a3b8;
                    margin-top: 4px;
                }

                .form-group {
                    margin-bottom: 20px;
                }

                .form-group label {
                    display: block;
                    font-size: 13px;
                    font-weight: 500;
                    color: #475569;
                    margin-bottom: 8px;
                }

                .required {
                    color: #ef4444;
                }

                .form-select, .form-textarea {
                    width: 100%;
                    padding: 10px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                }

                .form-textarea {
                    resize: vertical;
                }

                /* Responsive */
                @media (max-width: 1024px) {
                    .stats-summary {
                        grid-template-columns: repeat(3, 1fr);
                    }
                }

                @media (max-width: 768px) {
                    .assets-page {
                        padding: 16px;
                    }

                    .stats-summary {
                        grid-template-columns: repeat(2, 1fr);
                    }

                    .advanced-filters {
                        flex-direction: column;
                    }

                    .filter-group {
                        width: 100%;
                    }

                    .actions-cell {
                        flex-wrap: wrap;
                    }

                    .action-btn {
                        width: 28px;
                        height: 28px;
                    }
                }
            `}</style>
        </div>
    );
}