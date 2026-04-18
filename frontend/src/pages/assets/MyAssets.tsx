// frontend/src/pages/assets/MyAssets.tsx
import { useState, useEffect, useCallback, type JSX } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
    Laptop,
    Package,
    Search,
    RefreshCw,
    Eye,
    Calendar,
    DollarSign,
    Wrench,
    AlertCircle,
    CheckCircle,
    User,
    Monitor,
    Printer,
    Smartphone,
    Truck,
    Info,
    Download,
    ChevronLeft,
    ChevronRight
} from 'lucide-react';

// APIs
import * as AssetAPI from '@/api/asset.api';

// Types
import type { Asset } from '@/types';

// ============================
// TYPES
// ============================
type AssetStatus = 'available' | 'assigned' | 'maintenance' | 'damaged' | 'disposed';
type AssetType = 'computer' | 'monitor' | 'printer' | 'phone' | 'furniture' | 'other';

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
        label: 'Đang sử dụng',
        color: '#3b82f6',
        bg: '#eff6ff',
        icon: <User size={12} />
    },
    maintenance: {
        label: 'Đang bảo trì',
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
        label: 'Đã thanh lý',
        color: '#64748b',
        bg: '#f1f5f9',
        icon: <Package size={12} />
    }
};

const TYPE_CONFIG: Record<AssetType, { label: string; icon: JSX.Element; color: string }> = {
    computer: { label: 'Máy tính', icon: <Laptop size={20} />, color: '#3b82f6' },
    monitor: { label: 'Màn hình', icon: <Monitor size={20} />, color: '#8b5cf6' },
    printer: { label: 'Máy in', icon: <Printer size={20} />, color: '#f59e0b' },
    phone: { label: 'Điện thoại', icon: <Smartphone size={20} />, color: '#10b981' },
    furniture: { label: 'Bàn ghế', icon: <Truck size={20} />, color: '#ec4899' },
    other: { label: 'Khác', icon: <Package size={20} />, color: '#64748b' }
};

// ============================
// ASSET CARD COMPONENT
// ============================
interface AssetCardProps {
    asset: Asset;
    onView: () => void;
}

const AssetCard = ({ asset, onView }: AssetCardProps) => {
    const statusConfig = STATUS_CONFIG[asset.status as AssetStatus] || STATUS_CONFIG.assigned;
    const typeConfig = TYPE_CONFIG[asset.type as AssetType] || TYPE_CONFIG.other;

    return (
        <div className="asset-card" onClick={onView}>
            <div className="asset-card-header">
                <div className="asset-icon" style={{ backgroundColor: `${typeConfig.color}15`, color: typeConfig.color }}>
                    {typeConfig.icon}
                </div>
                <div className="asset-info">
                    <h3 className="asset-name">{asset.name}</h3>
                    <span className="asset-code">{asset.asset_code}</span>
                </div>
                <div className="asset-status" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                    {statusConfig.icon}
                    {statusConfig.label}
                </div>
            </div>

            <div className="asset-card-body">
                {asset.type && (
                    <div className="asset-detail">
                        <span className="detail-label">Loại:</span>
                        <span className="detail-value">{typeConfig.label}</span>
                    </div>
                )}
                {asset.serial_number && (
                    <div className="asset-detail">
                        <span className="detail-label">Số serial:</span>
                        <span className="detail-value">{asset.serial_number}</span>
                    </div>
                )}
                {asset.assigned_date && (
                    <div className="asset-detail">
                        <Calendar size={14} />
                        <span className="detail-label">Ngày cấp:</span>
                        <span className="detail-value">{new Date(asset.assigned_date).toLocaleDateString('vi-VN')}</span>
                    </div>
                )}
                {asset.current_value && (
                    <div className="asset-detail">
                        <DollarSign size={14} />
                        <span className="detail-label">Giá trị:</span>
                        <span className="detail-value highlight">{asset.current_value.toLocaleString('vi-VN')}đ</span>
                    </div>
                )}
                {asset.location && (
                    <div className="asset-detail">
                        <span className="detail-label">Vị trí:</span>
                        <span className="detail-value">{asset.location}</span>
                    </div>
                )}
                {asset.notes && (
                    <div className="asset-detail notes">
                        <span className="detail-label">Ghi chú:</span>
                        <span className="detail-value">{asset.notes}</span>
                    </div>
                )}
            </div>

            <div className="asset-card-footer">
                <button className="view-detail-btn" onClick={(e) => { e.stopPropagation(); onView(); }}>
                    <Eye size={14} />
                    Xem chi tiết
                </button>
            </div>
        </div>
    );
};

// ============================
// ASSET DETAIL MODAL
// ============================
interface AssetDetailModalProps {
    isOpen: boolean;
    asset: Asset | null;
    onClose: () => void;
}

const AssetDetailModal = ({ isOpen, asset, onClose }: AssetDetailModalProps) => {
    if (!isOpen || !asset) return null;

    const statusConfig = STATUS_CONFIG[asset.status as AssetStatus] || STATUS_CONFIG.assigned;
    const typeConfig = TYPE_CONFIG[asset.type as AssetType] || TYPE_CONFIG.other;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-container detail-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h3>Chi tiết tài sản</h3>
                    <button className="modal-close" onClick={onClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div className="modal-body">
                    <div className="detail-header">
                        <div className="detail-icon" style={{ backgroundColor: `${typeConfig.color}15`, color: typeConfig.color }}>
                            {typeConfig.icon}
                        </div>
                        <div>
                            <h2>{asset.name}</h2>
                            <p>{asset.asset_code}</p>
                        </div>
                        <div className="detail-status" style={{ background: statusConfig.bg, color: statusConfig.color }}>
                            {statusConfig.icon}
                            {statusConfig.label}
                        </div>
                    </div>

                    <div className="detail-info-grid">
                        <div className="info-item">
                            <span className="info-label">Loại tài sản</span>
                            <span className="info-value">{typeConfig.label}</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">Số serial</span>
                            <span className="info-value">{asset.serial_number || '—'}</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">Ngày cấp</span>
                            <span className="info-value">{asset.assigned_date ? new Date(asset.assigned_date).toLocaleDateString('vi-VN') : '—'}</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">Ngày mua</span>
                            <span className="info-value">{asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString('vi-VN') : '—'}</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">Giá trị</span>
                            <span className="info-value highlight">{asset.current_value?.toLocaleString('vi-VN') || 0}đ</span>
                        </div>
                        <div className="info-item">
                            <span className="info-label">Vị trí</span>
                            <span className="info-value">{asset.location || '—'}</span>
                        </div>
                        <div className="info-item full-width">
                            <span className="info-label">Ghi chú</span>
                            <span className="info-value">{asset.notes || '—'}</span>
                        </div>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="modal-btn cancel" onClick={onClose}>
                        Đóng
                    </button>
                </div>
            </div>
        </div>
    );
};

// ============================
// MAIN COMPONENT
// ============================
export default function MyAssets() {
    const { employee } = useAuth();

    const [assets, setAssets] = useState<Asset[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState<string>('all');
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize] = useState(6);

    const fetchMyAssets = useCallback(async () => {
        if (!employee?.id) return;
        setLoading(true);
        try {
            const data: any = await AssetAPI.getAssetsByEmployee(String(employee.id));
            setAssets(data.data);
        } catch (error) {
            console.error('Failed to fetch my assets:', error);
        } finally {
            setLoading(false);
        }
    }, [employee?.id]);

    useEffect(() => {
        fetchMyAssets();
    }, [fetchMyAssets]);

    // Filter assets
    const filteredAssets = assets.filter(asset => {
        if (searchTerm && !asset.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
            !asset.asset_code.toLowerCase().includes(searchTerm.toLowerCase())) {
            return false;
        }
        if (filterType !== 'all' && asset.type !== filterType) {
            return false;
        }
        return true;
    });

    // Pagination
    const totalPages = Math.ceil(filteredAssets.length / pageSize);
    const paginatedAssets = filteredAssets.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize
    );

    // Statistics
    const stats = {
        total: assets.length,
        totalValue: assets.reduce((sum, a) => sum + (a.current_value || 0), 0),
        byType: {
            computer: assets.filter(a => a.type === 'computer').length,
            monitor: assets.filter(a => a.type === 'monitor').length,
            printer: assets.filter(a => a.type === 'printer').length,
            phone: assets.filter(a => a.type === 'phone').length,
            furniture: assets.filter(a => a.type === 'furniture').length,
            other: assets.filter(a => a.type === 'other').length
        }
    };

    if (loading) {
        return (
            <div className="my-assets-loading">
                <div className="loading-spinner">
                    <div className="spinner-circle" />
                </div>
                <p>Đang tải danh sách tài sản của bạn...</p>
            </div>
        );
    }

    return (
        <div className="my-assets-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <h1>Tài sản của tôi</h1>
                    <p>Danh sách tài sản, thiết bị đang được cấp phát cho bạn</p>
                </div>
                <div className="header-right">
                    <button className="refresh-btn" onClick={fetchMyAssets}>
                        <RefreshCw size={16} />
                        Làm mới
                    </button>
                </div>
            </div>

            {/* Stats Summary */}
            {assets.length > 0 && (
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
                    <div className="stat-card">
                        <div className="stat-icon teal">
                            <DollarSign size={18} />
                        </div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.totalValue.toLocaleString('vi-VN')}đ</span>
                            <span className="stat-label">Tổng giá trị</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Filter Bar */}
            {assets.length > 0 && (
                <>
                    <div className="filter-bar">
                        <div className="search-wrapper">
                            <Search size={16} className="search-icon" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm theo tên, mã tài sản..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="search-input"
                            />
                        </div>
                        <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            className="filter-select"
                        >
                            <option value="all">Tất cả loại</option>
                            <option value="computer">Máy tính</option>
                            <option value="monitor">Màn hình</option>
                            <option value="printer">Máy in</option>
                            <option value="phone">Điện thoại</option>
                            <option value="furniture">Bàn ghế</option>
                            <option value="other">Khác</option>
                        </select>
                    </div>

                    {/* Result Count */}
                    <div className="result-count">
                        Tìm thấy <strong>{filteredAssets.length}</strong> tài sản
                    </div>
                </>
            )}

            {/* Assets Grid */}
            {assets.length === 0 ? (
                <div className="empty-state">
                    <Package size={64} />
                    <h3>Chưa có tài sản nào</h3>
                    <p>Bạn chưa được cấp phát tài sản nào.</p>
                    <p className="empty-hint">Liên hệ với bộ phận IT hoặc HR để được hỗ trợ.</p>
                </div>
            ) : filteredAssets.length === 0 ? (
                <div className="empty-state">
                    <Search size={48} />
                    <h3>Không tìm thấy tài sản</h3>
                    <p>Không có tài sản nào phù hợp với từ khóa tìm kiếm.</p>
                    <button className="clear-search-btn" onClick={() => { setSearchTerm(''); setFilterType('all'); }}>
                        Xóa tìm kiếm
                    </button>
                </div>
            ) : (
                <>
                    <div className="assets-grid">
                        {paginatedAssets.map(asset => (
                            <AssetCard
                                key={asset.id}
                                asset={asset}
                                onView={() => {
                                    setSelectedAsset(asset);
                                    setShowDetailModal(true);
                                }}
                            />
                        ))}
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
                </>
            )}

            {/* Info Note */}
            <div className="info-note">
                <Info size={16} />
                <div className="info-content">
                    <strong>Lưu ý:</strong>
                    <ul>
                        <li>Tài sản được cấp phát phải được bảo quản và sử dụng đúng mục đích</li>
                        <li>Khi có vấn đề về tài sản, vui lòng báo cáo ngay với bộ phận IT</li>
                        <li>Khi thôi việc, cần hoàn trả đầy đủ tài sản đã được cấp</li>
                    </ul>
                </div>
            </div>

            {/* Detail Modal */}
            <AssetDetailModal
                isOpen={showDetailModal}
                asset={selectedAsset}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedAsset(null);
                }}
            />

            <style>{`
                .my-assets-page {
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

                .refresh-btn {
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

                /* Stats Summary */
                .stats-summary {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 16px;
                    margin-bottom: 24px;
                }

                .stat-card {
                    background: white;
                    border-radius: 16px;
                    padding: 16px;
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                }

                .stat-icon {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .stat-icon.purple { background: #f5f3ff; color: #8b5cf6; }
                .stat-icon.teal { background: #f0fdfa; color: #14b8a6; }

                .stat-value {
                    font-size: 20px;
                    font-weight: 700;
                    color: #1e293b;
                    line-height: 1.2;
                }

                .stat-label {
                    font-size: 11px;
                    color: #64748b;
                }

                /* Filter Bar */
                .filter-bar {
                    display: flex;
                    gap: 12px;
                    margin-bottom: 20px;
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

                .filter-select {
                    padding: 8px 12px;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 13px;
                    background: white;
                    min-width: 140px;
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

                /* Assets Grid */
                .assets-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
                    gap: 20px;
                    margin-bottom: 24px;
                }

                .asset-card {
                    background: white;
                    border-radius: 20px;
                    padding: 20px;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.05);
                    transition: all 0.3s ease;
                    cursor: pointer;
                }

                .asset-card:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 20px rgba(0,0,0,0.1);
                }

                .asset-card-header {
                    display: flex;
                    align-items: center;
                    gap: 14px;
                    margin-bottom: 16px;
                }

                .asset-icon {
                    width: 48px;
                    height: 48px;
                    border-radius: 14px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .asset-info {
                    flex: 1;
                }

                .asset-name {
                    font-size: 16px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 4px 0;
                }

                .asset-code {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .asset-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 4px 10px;
                    border-radius: 20px;
                    font-size: 11px;
                    font-weight: 500;
                }

                .asset-card-body {
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    margin-bottom: 16px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .asset-detail {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    font-size: 12px;
                    color: #64748b;
                }

                .asset-detail svg {
                    color: #94a3b8;
                }

                .detail-label {
                    min-width: 70px;
                    color: #94a3b8;
                }

                .detail-value {
                    color: #475569;
                }

                .detail-value.highlight {
                    color: #059669;
                    font-weight: 500;
                }

                .asset-detail.notes {
                    align-items: flex-start;
                }

                .asset-card-footer {
                    display: flex;
                    justify-content: flex-end;
                }

                .view-detail-btn {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 10px;
                    font-size: 12px;
                    color: #475569;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .view-detail-btn:hover {
                    background: #f1f5f9;
                }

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
                    padding: 80px 20px;
                    background: white;
                    border-radius: 20px;
                }

                .empty-state svg {
                    color: #cbd5e1;
                    margin-bottom: 16px;
                }

                .empty-state h3 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin-bottom: 8px;
                }

                .empty-state p {
                    color: #94a3b8;
                }

                .empty-hint {
                    font-size: 12px;
                    margin-top: 8px;
                }

                .clear-search-btn {
                    margin-top: 16px;
                    padding: 8px 20px;
                    background: linear-gradient(135deg, #667eea, #764ba2);
                    border: none;
                    border-radius: 10px;
                    color: white;
                    cursor: pointer;
                }

                /* Info Note */
                .info-note {
                    display: flex;
                    gap: 12px;
                    padding: 16px 20px;
                    background: #f0fdf4;
                    border-radius: 12px;
                    margin-top: 24px;
                    border: 1px solid #dcfce7;
                }

                .info-content {
                    flex: 1;
                }

                .info-content strong {
                    font-size: 12px;
                    color: #166534;
                    display: block;
                    margin-bottom: 8px;
                }

                .info-content ul {
                    margin: 0;
                    padding-left: 20px;
                }

                .info-content li {
                    font-size: 11px;
                    color: #166534;
                    margin-bottom: 4px;
                }

                /* Loading */
                .my-assets-loading {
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
                    max-height: 90vh;
                    overflow-y: auto;
                    animation: modalSlideIn 0.3s ease;
                }

                .detail-modal {
                    width: 550px;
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

                .detail-header {
                    display: flex;
                    align-items: center;
                    gap: 16px;
                    margin-bottom: 24px;
                    padding-bottom: 16px;
                    border-bottom: 1px solid #f1f5f9;
                }

                .detail-icon {
                    width: 56px;
                    height: 56px;
                    border-radius: 16px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                .detail-header h2 {
                    font-size: 18px;
                    font-weight: 600;
                    color: #1e293b;
                    margin: 0 0 4px 0;
                }

                .detail-header p {
                    font-size: 12px;
                    color: #94a3b8;
                    margin: 0;
                }

                .detail-status {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 6px 14px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: 500;
                    margin-left: auto;
                }

                .detail-info-grid {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);
                    gap: 16px;
                }

                .info-item {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                .info-item.full-width {
                    grid-column: 1 / -1;
                }

                .info-label {
                    font-size: 11px;
                    color: #94a3b8;
                }

                .info-value {
                    font-size: 14px;
                    font-weight: 500;
                    color: #1e293b;
                }

                .info-value.highlight {
                    color: #059669;
                }

                /* Responsive */
                @media (max-width: 768px) {
                    .my-assets-page {
                        padding: 16px;
                    }

                    .assets-grid {
                        grid-template-columns: 1fr;
                    }

                    .filter-bar {
                        flex-direction: column;
                    }

                    .search-wrapper {
                        width: 100%;
                    }

                    .filter-select {
                        width: 100%;
                    }

                    .detail-info-grid {
                        grid-template-columns: 1fr;
                    }

                    .detail-header {
                        flex-wrap: wrap;
                    }

                    .detail-status {
                        margin-left: 0;
                    }
                }
            `}</style>
        </div>
    );
}