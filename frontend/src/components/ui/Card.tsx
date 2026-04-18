// frontend/src/components/ui/Card.tsx
import React from 'react';

export type CardVariant = 'default' | 'elevated' | 'outlined' | 'flat';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg' | 'xl';
export type CardSize = 'sm' | 'md' | 'lg' | 'full';

export interface CardProps {
    title?: React.ReactNode;
    subtitle?: React.ReactNode;
    children: React.ReactNode;
    className?: string;
    variant?: CardVariant;
    padding?: CardPadding;
    size?: CardSize;
    action?: React.ReactNode;
    footer?: React.ReactNode;
    cover?: React.ReactNode;
    clickable?: boolean;
    onClick?: () => void;
    loading?: boolean;
    disabled?: boolean;
    hoverable?: boolean;
    rounded?: boolean;
    headerBackground?: boolean;
    id?: string;
    role?: string;
}

const Card: React.FC<CardProps> = ({
    title,
    subtitle,
    children,
    className = '',
    variant = 'default',
    padding = 'md',
    size = 'full',
    action,
    footer,
    cover,
    clickable = false,
    onClick,
    loading = false,
    disabled = false,
    hoverable = false,
    rounded = true,
    headerBackground = false,
    id,
    role = 'article',
}) => {
    const getVariantClass = () => {
        switch (variant) {
            case 'elevated': return 'card-elevated';
            case 'outlined': return 'card-outlined';
            case 'flat': return 'card-flat';
            default: return 'card-default';
        }
    };

    const getPaddingClass = () => {
        switch (padding) {
            case 'none': return 'card-padding-none';
            case 'sm': return 'card-padding-sm';
            case 'lg': return 'card-padding-lg';
            case 'xl': return 'card-padding-xl';
            default: return 'card-padding-md';
        }
    };

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'card-size-sm';
            case 'md': return 'card-size-md';
            case 'lg': return 'card-size-lg';
            default: return 'card-size-full';
        }
    };

    const roundedClass = rounded ? 'card-rounded' : 'card-rounded-none';
    const hoverClass = hoverable && !disabled ? 'card-hoverable' : '';
    const clickableClass = clickable && !disabled ? 'card-clickable' : '';
    const disabledClass = disabled ? 'card-disabled' : '';
    const headerBgClass = headerBackground ? 'card-header-bg' : '';

    const handleClick = () => {
        if (!disabled && !loading && clickable && onClick) {
            onClick();
        }
    };

    return (
        <>
            <div
                id={id}
                role={role}
                className={`card ${getVariantClass()} ${getSizeClass()} ${roundedClass} ${hoverClass} ${clickableClass} ${disabledClass} ${className}`}
                onClick={handleClick}
                aria-disabled={disabled}
                aria-busy={loading}
            >
                {cover && (
                    <div className="card-cover">
                        {cover}
                    </div>
                )}

                {(title || subtitle || action) && (
                    <div className={`card-header ${headerBgClass} ${getPaddingClass()}`}>
                        <div className="card-header-content">
                            {title && (
                                <h3 className={`card-title ${subtitle ? 'card-title-with-sub' : 'card-title-alone'}`}>
                                    {title}
                                </h3>
                            )}
                            {subtitle && (
                                <p className="card-subtitle">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                        {action && (
                            <div className="card-action">
                                {action}
                            </div>
                        )}
                    </div>
                )}

                {loading ? (
                    <div className={`card-loading ${getPaddingClass()}`}>
                        <div className="card-skeleton">
                            <div className="card-skeleton-line card-skeleton-line-3-4"></div>
                            <div className="card-skeleton-line card-skeleton-line-full"></div>
                            <div className="card-skeleton-line card-skeleton-line-5-6"></div>
                        </div>
                    </div>
                ) : (
                    <div className={`card-content ${getPaddingClass()}`}>
                        {children}
                    </div>
                )}

                {footer && !loading && (
                    <div className={`card-footer ${getPaddingClass()}`}>
                        {footer}
                    </div>
                )}
            </div>

            <style>{`
                /* Base Card Styles */
                .card {
                    overflow: hidden;
                    transition: all 0.2s ease;
                }
                
                /* Variants */
                .card-default {
                    background-color: white;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                .card-elevated {
                    background-color: white;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                }
                
                .card-elevated:hover {
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
                }
                
                .card-outlined {
                    background-color: white;
                    border: 1px solid #e5e7eb;
                }
                
                .card-flat {
                    background-color: #f9fafb;
                }
                
                /* Sizes */
                .card-size-sm {
                    max-width: 384px;
                }
                
                .card-size-md {
                    max-width: 448px;
                }
                
                .card-size-lg {
                    max-width: 512px;
                }
                
                .card-size-full {
                    width: 100%;
                }
                
                /* Rounded */
                .card-rounded {
                    border-radius: 8px;
                }
                
                .card-rounded-none {
                    border-radius: 0;
                }
                
                /* Padding */
                .card-padding-none {
                    padding: 0;
                }
                
                .card-padding-sm {
                    padding: 12px;
                }
                
                .card-padding-md {
                    padding: 16px;
                }
                
                .card-padding-lg {
                    padding: 24px;
                }
                
                .card-padding-xl {
                    padding: 32px;
                }
                
                /* Hover Effects */
                .card-hoverable {
                    transition: all 0.2s ease;
                }
                
                .card-hoverable:hover {
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
                    transform: translateY(-4px);
                }
                
                /* Clickable */
                .card-clickable {
                    cursor: pointer;
                }
                
                .card-clickable:active {
                    transform: scale(0.98);
                    transition: transform 0.1s ease;
                }
                
                /* Disabled */
                .card-disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }
                
                /* Cover */
                .card-cover {
                    overflow: hidden;
                }
                
                /* Header */
                .card-header {
                    display: flex;
                    align-items: flex-start;
                    justify-content: space-between;
                }
                
                .card-header-content {
                    flex: 1;
                    min-width: 0;
                }
                
                .card-header-bg {
                    background-color: #f9fafb;
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .card-title {
                    font-weight: 600;
                    color: #111827;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
                
                .card-title-with-sub {
                    font-size: 16px;
                }
                
                .card-title-alone {
                    font-size: 18px;
                }
                
                .card-subtitle {
                    font-size: 14px;
                    color: #6b7280;
                    margin-top: 4px;
                }
                
                .card-action {
                    flex-shrink: 0;
                }
                
                /* Loading Skeleton */
                .card-loading {
                    width: 100%;
                }
                
                .card-skeleton {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }
                
                .card-skeleton-line {
                    height: 16px;
                    background-color: #e5e7eb;
                    border-radius: 4px;
                    animation: card-pulse 1.5s ease-in-out infinite;
                }
                
                .card-skeleton-line-3-4 {
                    width: 75%;
                }
                
                .card-skeleton-line-full {
                    width: 100%;
                }
                
                .card-skeleton-line-5-6 {
                    width: 83.33%;
                }
                
                @keyframes card-pulse {
                    0%, 100% {
                        opacity: 1;
                    }
                    50% {
                        opacity: 0.5;
                    }
                }
                
                /* Footer */
                .card-footer {
                    border-top: 1px solid #e5e7eb;
                    background-color: #f9fafb;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .card-default {
                        background-color: #1f2937;
                    }
                    
                    .card-elevated {
                        background-color: #1f2937;
                    }
                    
                    .card-outlined {
                        background-color: #1f2937;
                        border-color: #374151;
                    }
                    
                    .card-flat {
                        background-color: rgba(31, 41, 55, 0.5);
                    }
                    
                    .card-header-bg {
                        background-color: rgba(17, 24, 39, 0.5);
                        border-bottom-color: #374151;
                    }
                    
                    .card-title {
                        color: #f9fafb;
                    }
                    
                    .card-subtitle {
                        color: #9ca3af;
                    }
                    
                    .card-skeleton-line {
                        background-color: #374151;
                    }
                    
                    .card-footer {
                        border-top-color: #374151;
                        background-color: rgba(17, 24, 39, 0.3);
                    }
                }
            `}</style>
        </>
    );
};

// Card sub-components for more granular control
export const CardHeader: React.FC<{
    children: React.ReactNode;
    className?: string;
    action?: React.ReactNode;
}> = ({ children, className = '', action }) => (
    <div className={`card-sub-header ${className}`}>
        <div className="card-sub-header-content">{children}</div>
        {action && <div className="card-sub-header-action">{action}</div>}
        <style>{`
            .card-sub-header {
                display: flex;
                align-items: flex-start;
                justify-content: space-between;
                gap: 16px;
            }
            
            .card-sub-header-content {
                flex: 1;
                min-width: 0;
            }
            
            .card-sub-header-action {
                flex-shrink: 0;
            }
        `}</style>
    </div>
);

export const CardTitle: React.FC<{
    children: React.ReactNode;
    className?: string;
}> = ({ children, className = '' }) => (
    <>
        <h3 className={`card-sub-title ${className}`}>
            {children}
        </h3>
        <style>{`
            .card-sub-title {
                font-size: 18px;
                font-weight: 600;
                color: #111827;
            }
            
            @media (prefers-color-scheme: dark) {
                .card-sub-title {
                    color: #f9fafb;
                }
            }
        `}</style>
    </>
);

export const CardSubtitle: React.FC<{
    children: React.ReactNode;
    className?: string;
}> = ({ children, className = '' }) => (
    <>
        <p className={`card-sub-subtitle ${className}`}>
            {children}
        </p>
        <style>{`
            .card-sub-subtitle {
                font-size: 14px;
                color: #6b7280;
            }
            
            @media (prefers-color-scheme: dark) {
                .card-sub-subtitle {
                    color: #9ca3af;
                }
            }
        `}</style>
    </>
);

export const CardContent: React.FC<{
    children: React.ReactNode;
    className?: string;
    padding?: CardPadding;
}> = ({ children, className = '', padding = 'md' }) => {
    const getPaddingClass = () => {
        switch (padding) {
            case 'none': return 'card-content-padding-none';
            case 'sm': return 'card-content-padding-sm';
            case 'lg': return 'card-content-padding-lg';
            case 'xl': return 'card-content-padding-xl';
            default: return 'card-content-padding-md';
        }
    };

    return (
        <>
            <div className={`card-content-sub ${getPaddingClass()} ${className}`}>
                {children}
            </div>
            <style>{`
                .card-content-sub {
                    width: 100%;
                }
                
                .card-content-padding-none {
                    padding: 0;
                }
                
                .card-content-padding-sm {
                    padding: 12px;
                }
                
                .card-content-padding-md {
                    padding: 16px;
                }
                
                .card-content-padding-lg {
                    padding: 24px;
                }
                
                .card-content-padding-xl {
                    padding: 32px;
                }
            `}</style>
        </>
    );
};

export const CardFooter: React.FC<{
    children: React.ReactNode;
    className?: string;
    padding?: CardPadding;
}> = ({ children, className = '', padding = 'md' }) => {
    const getPaddingClass = () => {
        switch (padding) {
            case 'none': return 'card-footer-padding-none';
            case 'sm': return 'card-footer-padding-sm';
            case 'lg': return 'card-footer-padding-lg';
            case 'xl': return 'card-footer-padding-xl';
            default: return 'card-footer-padding-md';
        }
    };

    return (
        <>
            <div className={`card-footer-sub ${getPaddingClass()} ${className}`}>
                {children}
            </div>
            <style>{`
                .card-footer-sub {
                    border-top: 1px solid #e5e7eb;
                    background-color: #f9fafb;
                }
                
                .card-footer-padding-none {
                    padding: 0;
                }
                
                .card-footer-padding-sm {
                    padding: 12px;
                }
                
                .card-footer-padding-md {
                    padding: 16px;
                }
                
                .card-footer-padding-lg {
                    padding: 24px;
                }
                
                .card-footer-padding-xl {
                    padding: 32px;
                }
                
                @media (prefers-color-scheme: dark) {
                    .card-footer-sub {
                        border-top-color: #374151;
                        background-color: rgba(17, 24, 39, 0.3);
                    }
                }
            `}</style>
        </>
    );
};

export const CardMedia: React.FC<{
    src: string;
    alt?: string;
    height?: string;
    className?: string;
}> = ({ src, alt = '', height = '200px', className = '' }) => (
    <>
        <div className={`card-media ${className}`} style={{ height }}>
            <img
                src={src}
                alt={alt}
                className="card-media-img"
            />
        </div>
        <style>{`
            .card-media {
                overflow: hidden;
            }
            
            .card-media-img {
                width: 100%;
                height: 100%;
                object-fit: cover;
                transition: transform 0.3s ease;
            }
            
            .card-media-img:hover {
                transform: scale(1.05);
            }
        `}</style>
    </>
);

// Card grid layout component
export interface CardGridProps {
    children: React.ReactNode;
    columns?: 1 | 2 | 3 | 4;
    gap?: 'sm' | 'md' | 'lg';
    className?: string;
}

export const CardGrid: React.FC<CardGridProps> = ({
    children,
    columns = 3,
    gap = 'md',
    className = '',
}) => {
    const getColumnClass = () => {
        switch (columns) {
            case 1: return 'card-grid-cols-1';
            case 2: return 'card-grid-cols-2';
            case 3: return 'card-grid-cols-3';
            case 4: return 'card-grid-cols-4';
            default: return 'card-grid-cols-3';
        }
    };

    const getGapClass = () => {
        switch (gap) {
            case 'sm': return 'card-grid-gap-sm';
            case 'lg': return 'card-grid-gap-lg';
            default: return 'card-grid-gap-md';
        }
    };

    return (
        <>
            <div className={`card-grid ${getColumnClass()} ${getGapClass()} ${className}`}>
                {children}
            </div>
            <style>{`
                .card-grid {
                    display: grid;
                }
                
                .card-grid-cols-1 {
                    grid-template-columns: repeat(1, minmax(0, 1fr));
                }
                
                .card-grid-cols-2 {
                    grid-template-columns: repeat(1, minmax(0, 1fr));
                }
                
                .card-grid-cols-3 {
                    grid-template-columns: repeat(1, minmax(0, 1fr));
                }
                
                .card-grid-cols-4 {
                    grid-template-columns: repeat(1, minmax(0, 1fr));
                }
                
                .card-grid-gap-sm {
                    gap: 12px;
                }
                
                .card-grid-gap-md {
                    gap: 16px;
                }
                
                .card-grid-gap-lg {
                    gap: 24px;
                }
                
                @media (min-width: 640px) {
                    .card-grid-cols-2 {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                    
                    .card-grid-cols-3 {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                    
                    .card-grid-cols-4 {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }
                
                @media (min-width: 1024px) {
                    .card-grid-cols-3 {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }
                    
                    .card-grid-cols-4 {
                        grid-template-columns: repeat(4, minmax(0, 1fr));
                    }
                }
            `}</style>
        </>
    );
};

// Predefined card variants
export const StatsCard: React.FC<{
    title: string;
    value: string | number;
    icon: React.ReactNode;
    trend?: {
        value: number;
        isPositive: boolean;
    };
    color?: 'blue' | 'green' | 'red' | 'yellow' | 'purple';
}> = ({ title, value, icon, trend, color = 'blue' }) => {
    const getColorClass = () => {
        switch (color) {
            case 'green': return 'stats-card-green';
            case 'red': return 'stats-card-red';
            case 'yellow': return 'stats-card-yellow';
            case 'purple': return 'stats-card-purple';
            default: return 'stats-card-blue';
        }
    };

    return (
        <>
            <Card padding="lg" hoverable>
                <div className="stats-card-container">
                    <div>
                        <p className="stats-card-title">{title}</p>
                        <p className="stats-card-value">{value}</p>
                        {trend && (
                            <p className={`stats-card-trend ${trend.isPositive ? 'stats-card-trend-up' : 'stats-card-trend-down'}`}>
                                {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}% from last month
                            </p>
                        )}
                    </div>
                    <div className={`stats-card-icon ${getColorClass()}`}>
                        {icon}
                    </div>
                </div>
            </Card>
            <style>{`
                .stats-card-container {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                }
                
                .stats-card-title {
                    font-size: 14px;
                    font-weight: 500;
                    color: #4b5563;
                }
                
                .stats-card-value {
                    font-size: 24px;
                    font-weight: 700;
                    color: #111827;
                    margin-top: 8px;
                }
                
                .stats-card-trend {
                    font-size: 14px;
                    margin-top: 8px;
                }
                
                .stats-card-trend-up {
                    color: #059669;
                }
                
                .stats-card-trend-down {
                    color: #dc2626;
                }
                
                .stats-card-icon {
                    padding: 12px;
                    border-radius: 9999px;
                }
                
                .stats-card-blue {
                    background-color: #eff6ff;
                    color: #2563eb;
                }
                
                .stats-card-green {
                    background-color: #ecfdf5;
                    color: #059669;
                }
                
                .stats-card-red {
                    background-color: #fef2f2;
                    color: #dc2626;
                }
                
                .stats-card-yellow {
                    background-color: #fffbeb;
                    color: #d97706;
                }
                
                .stats-card-purple {
                    background-color: #f5f3ff;
                    color: #7c3aed;
                }
                
                @media (prefers-color-scheme: dark) {
                    .stats-card-title {
                        color: #9ca3af;
                    }
                    
                    .stats-card-value {
                        color: #f9fafb;
                    }
                    
                    .stats-card-blue {
                        background-color: rgba(30, 58, 138, 0.2);
                        color: #60a5fa;
                    }
                    
                    .stats-card-green {
                        background-color: rgba(6, 78, 59, 0.2);
                        color: #34d399;
                    }
                    
                    .stats-card-red {
                        background-color: rgba(127, 29, 29, 0.2);
                        color: #f87171;
                    }
                    
                    .stats-card-yellow {
                        background-color: rgba(113, 63, 18, 0.2);
                        color: #fbbf24;
                    }
                    
                    .stats-card-purple {
                        background-color: rgba(76, 29, 149, 0.2);
                        color: #a78bfa;
                    }
                }
            `}</style>
        </>
    );
};

export const ProfileCard: React.FC<{
    name: string;
    role: string;
    avatar: string;
    stats: { label: string; value: number }[];
    onEdit?: () => void;
}> = ({ name, role, avatar, stats, onEdit }) => (
    <>
        <Card className="profile-card" padding="lg">
            <img
                src={avatar}
                alt={name}
                className="profile-card-avatar"
            />
            <h3 className="profile-card-name">{name}</h3>
            <p className="profile-card-role">{role}</p>

            <div className="profile-card-stats">
                {stats.map((stat, index) => (
                    <div key={index} className="profile-card-stat">
                        <p className="profile-card-stat-value">{stat.value}</p>
                        <p className="profile-card-stat-label">{stat.label}</p>
                    </div>
                ))}
            </div>

            {onEdit && (
                <button
                    onClick={onEdit}
                    className="profile-card-button"
                >
                    Edit Profile
                </button>
            )}
        </Card>
        <style>{`
            .profile-card {
                text-align: center;
            }
            
            .profile-card-avatar {
                width: 96px;
                height: 96px;
                border-radius: 9999px;
                margin: 0 auto;
                object-fit: cover;
            }
            
            .profile-card-name {
                margin-top: 16px;
                font-size: 18px;
                font-weight: 600;
                color: #111827;
            }
            
            .profile-card-role {
                font-size: 14px;
                color: #6b7280;
            }
            
            .profile-card-stats {
                margin-top: 24px;
                display: flex;
                justify-content: space-around;
            }
            
            .profile-card-stat {
                text-align: center;
            }
            
            .profile-card-stat-value {
                font-size: 20px;
                font-weight: 700;
                color: #111827;
            }
            
            .profile-card-stat-label {
                font-size: 12px;
                color: #6b7280;
            }
            
            .profile-card-button {
                margin-top: 24px;
                padding: 8px 16px;
                font-size: 14px;
                background-color: #2563eb;
                color: white;
                border-radius: 8px;
                transition: background-color 0.2s ease;
            }
            
            .profile-card-button:hover {
                background-color: #1d4ed8;
            }
            
            @media (prefers-color-scheme: dark) {
                .profile-card-name {
                    color: #f9fafb;
                }
                
                .profile-card-role {
                    color: #9ca3af;
                }
                
                .profile-card-stat-value {
                    color: #f9fafb;
                }
                
                .profile-card-stat-label {
                    color: #9ca3af;
                }
            }
        `}</style>
    </>
);

export default Card;