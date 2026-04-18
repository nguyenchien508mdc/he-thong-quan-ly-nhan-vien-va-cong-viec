// frontend/src/components/ui/Avatar.tsx
import React, { useState, useMemo } from 'react';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type AvatarShape = 'circle' | 'rounded' | 'square';
export type AvatarStatus = 'online' | 'offline' | 'away' | 'busy' | 'none';

export const sizes = {
    xs: { width: '24px', height: '24px', fontSize: '12px' },
    sm: { width: '32px', height: '32px', fontSize: '14px' },
    md: { width: '40px', height: '40px', fontSize: '16px' },
    lg: { width: '48px', height: '48px', fontSize: '18px' },
    xl: { width: '56px', height: '56px', fontSize: '20px' },
    '2xl': { width: '80px', height: '80px', fontSize: '24px' },
};

export interface AvatarProps {
    name: string;
    src?: string;
    alt?: string;
    size?: AvatarSize;
    shape?: AvatarShape;
    status?: AvatarStatus;
    statusColor?: string;
    showStatus?: boolean;
    className?: string;
    bgColor?: string;
    textColor?: string;
    initials?: string;
    badge?: React.ReactNode;
    onClick?: () => void;
    lazyLoad?: boolean;
    fallbackIcon?: React.ReactNode;
}

const Avatar: React.FC<AvatarProps> = ({
    name,
    src,
    alt = 'Avatar',
    size = 'md',
    shape = 'circle',
    status = 'none',
    showStatus = false,
    className = '',
    bgColor,
    textColor,
    initials,
    badge,
    onClick,
    lazyLoad = true,
    fallbackIcon,
}) => {
    const [imageError, setImageError] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const getShapeClass = () => {
        switch (shape) {
            case 'circle': return 'avatar-circle';
            case 'rounded': return 'avatar-rounded';
            default: return 'avatar-square';
        }
    };

    const statusSizes = {
        xs: 'avatar-status-xs',
        sm: 'avatar-status-sm',
        md: 'avatar-status-md',
        lg: 'avatar-status-lg',
        xl: 'avatar-status-xl',
        '2xl': 'avatar-status-2xl',
    };

    const statusColors = {
        online: 'avatar-status-online',
        offline: 'avatar-status-offline',
        away: 'avatar-status-away',
        busy: 'avatar-status-busy',
        none: '',
    };

    const generatedInitials = useMemo(() => {
        if (initials) return initials;
        if (!name) return '?';

        const nameParts = name.trim().split(/\s+/);
        if (nameParts.length === 1) {
            return nameParts[0].charAt(0).toUpperCase();
        }
        return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
    }, [name, initials]);

    const getBackgroundColor = () => {
        if (bgColor) return bgColor;

        const colors = [
            '#ef4444', '#3b82f6', '#10b981', '#f59e0b',
            '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6',
            '#f97316', '#06b6d4', '#10b981', '#f43f5e',
        ];

        let hash = 0;
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash);
        }
        const index = Math.abs(hash) % colors.length;
        return colors[index];
    };

    const getTextColor = () => {
        if (textColor) return textColor;
        return '#ffffff';
    };

    const avatarBgColor = getBackgroundColor();
    const avatarTextColor = getTextColor();

    const handleImageLoad = () => {
        setIsLoading(false);
    };

    const handleImageError = () => {
        setImageError(true);
        setIsLoading(false);
    };

    const shouldShowImage = src && !imageError;
    const shouldShowInitials = !shouldShowImage && (name || initials);
    const shouldShowFallback = !shouldShowImage && !shouldShowInitials;

    const avatarContent = (
        <div
            className={`avatar-container ${getShapeClass()} ${onClick ? 'avatar-clickable' : ''} ${className}`}
            style={{
                width: sizes[size].width,
                height: sizes[size].height,
                fontSize: sizes[size].fontSize,
                backgroundColor: shouldShowImage ? undefined : avatarBgColor,
            }}
            onClick={onClick}
        >
            {/* Loading skeleton */}
            {isLoading && shouldShowImage && (
                <div className="avatar-skeleton" />
            )}

            {/* Image */}
            {shouldShowImage && (
                <img
                    src={src}
                    alt={alt}
                    className={`avatar-image ${getShapeClass()} ${isLoading ? 'avatar-image-hidden' : 'avatar-image-visible'}`}
                    onLoad={handleImageLoad}
                    onError={handleImageError}
                    loading={lazyLoad ? 'lazy' : 'eager'}
                />
            )}

            {/* Initials */}
            {shouldShowInitials && (
                <span className="avatar-initials" style={{ color: avatarTextColor }}>
                    {generatedInitials}
                </span>
            )}

            {/* Fallback Icon */}
            {shouldShowFallback && fallbackIcon && (
                <span className="avatar-fallback-icon">
                    {fallbackIcon}
                </span>
            )}

            {shouldShowFallback && !fallbackIcon && (
                <svg
                    className="avatar-fallback-svg"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
            )}

            {/* Badge */}
            {badge && (
                <div className="avatar-badge">
                    {typeof badge === 'string' ? (
                        <span className="avatar-badge-text">
                            {badge}
                        </span>
                    ) : (
                        badge
                    )}
                </div>
            )}
        </div>
    );

    if (showStatus && status !== 'none') {
        const statusColorClass = statusColors[status];
        const statusSizeClass = statusSizes[size];

        return (
            <>
                <div className="avatar-status-wrapper">
                    {avatarContent}
                    <span
                        className={`avatar-status-indicator ${statusSizeClass} ${statusColorClass}`}
                        aria-label={`Status: ${status}`}
                    />
                </div>
                <style>{`
                    .avatar-status-wrapper {
                        position: relative;
                        display: inline-block;
                    }
                    
                    .avatar-status-indicator {
                        position: absolute;
                        bottom: 0;
                        right: 0;
                        display: block;
                        border-radius: 9999px;
                        ring: 2px solid white;
                    }
                    
                    .avatar-status-xs {
                        width: 6px;
                        height: 6px;
                    }
                    
                    .avatar-status-sm {
                        width: 8px;
                        height: 8px;
                    }
                    
                    .avatar-status-md {
                        width: 10px;
                        height: 10px;
                    }
                    
                    .avatar-status-lg {
                        width: 12px;
                        height: 12px;
                    }
                    
                    .avatar-status-xl {
                        width: 14px;
                        height: 14px;
                    }
                    
                    .avatar-status-2xl {
                        width: 16px;
                        height: 16px;
                    }
                    
                    .avatar-status-online {
                        background-color: #10b981;
                    }
                    
                    .avatar-status-offline {
                        background-color: #9ca3af;
                    }
                    
                    .avatar-status-away {
                        background-color: #f59e0b;
                    }
                    
                    .avatar-status-busy {
                        background-color: #ef4444;
                    }
                    
                    @media (prefers-color-scheme: dark) {
                        .avatar-status-indicator {
                            ring: 2px solid #111827;
                        }
                    }
                `}</style>
            </>
        );
    }

    return (
        <>
            {avatarContent}
            <style>{`
                .avatar-container {
                    position: relative;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    overflow: hidden;
                    transition: all 0.2s ease;
                }
                
                .avatar-circle {
                    border-radius: 9999px;
                }
                
                .avatar-rounded {
                    border-radius: 8px;
                }
                
                .avatar-square {
                    border-radius: 0;
                }
                
                .avatar-clickable {
                    cursor: pointer;
                }
                
                .avatar-clickable:hover {
                    opacity: 0.8;
                }
                
                .avatar-skeleton {
                    position: absolute;
                    inset: 0;
                    background-color: #e5e7eb;
                    animation: avatar-pulse 1.5s ease-in-out infinite;
                }
                
                .avatar-image {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    transition: opacity 0.2s ease;
                }
                
                .avatar-image-hidden {
                    opacity: 0;
                }
                
                .avatar-image-visible {
                    opacity: 1;
                }
                
                .avatar-initials {
                    font-weight: 500;
                }
                
                .avatar-fallback-icon {
                    color: #9ca3af;
                }
                
                .avatar-fallback-svg {
                    width: 50%;
                    height: 50%;
                    color: #9ca3af;
                }
                
                .avatar-badge {
                    position: absolute;
                    bottom: -4px;
                    right: -4px;
                }
                
                .avatar-badge-text {
                    display: block;
                    width: 16px;
                    height: 16px;
                    font-size: 10px;
                    font-weight: bold;
                    background-color: #3b82f6;
                    color: white;
                    border-radius: 9999px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                
                @keyframes avatar-pulse {
                    0%, 100% {
                        opacity: 1;
                    }
                    50% {
                        opacity: 0.5;
                    }
                }
                
                @media (prefers-color-scheme: dark) {
                    .avatar-skeleton {
                        background-color: #374151;
                    }
                    
                    .avatar-fallback-icon {
                        color: #6b7280;
                    }
                    
                    .avatar-fallback-svg {
                        color: #6b7280;
                    }
                }
            `}</style>
        </>
    );
};

// Avatar Group component for displaying multiple avatars
export interface AvatarGroupProps {
    avatars: AvatarProps[];
    max?: number;
    size?: AvatarSize;
    shape?: AvatarShape;
    spacing?: 'sm' | 'md' | 'lg';
    showTooltip?: boolean;
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
    avatars,
    max = 5,
    size = 'md',
    shape = 'circle',
    spacing = 'md',
    showTooltip = true,
}) => {
    const [showAll, setShowAll] = useState(false);
    const visibleAvatars = showAll ? avatars : avatars.slice(0, max);
    const remainingCount = avatars.length - max;

    const getSpacingClass = () => {
        switch (spacing) {
            case 'sm': return 'avatar-group-spacing-sm';
            case 'lg': return 'avatar-group-spacing-lg';
            default: return 'avatar-group-spacing-md';
        }
    };

    return (
        <>
            <div className="avatar-group">
                <div className={`avatar-group-stack ${getSpacingClass()}`}>
                    {visibleAvatars.map((avatar, index) => (
                        <div
                            key={index}
                            className="avatar-group-item"
                            title={showTooltip ? avatar.name : undefined}
                        >
                            <Avatar {...avatar} size={size} shape={shape} />
                        </div>
                    ))}

                    {!showAll && remainingCount > 0 && (
                        <div
                            className="avatar-group-more"
                            style={{
                                width: sizes[size].width,
                                height: sizes[size].height,
                            }}
                            onClick={() => setShowAll(true)}
                        >
                            <span className="avatar-group-more-text">
                                +{remainingCount}
                            </span>
                        </div>
                    )}
                </div>
            </div>
            <style>{`
                .avatar-group {
                    display: flex;
                    align-items: center;
                }
                
                .avatar-group-stack {
                    display: flex;
                }
                
                .avatar-group-spacing-sm > * {
                    margin-left: -4px;
                }
                
                .avatar-group-spacing-md > * {
                    margin-left: -8px;
                }
                
                .avatar-group-spacing-lg > * {
                    margin-left: -12px;
                }
                
                .avatar-group-item {
                    border-radius: 9999px;
                    ring: 2px solid white;
                    transition: transform 0.2s ease;
                }
                
                .avatar-group-item:hover {
                    transform: scale(1.05);
                }
                
                .avatar-group-more {
                    border-radius: 9999px;
                    ring: 2px solid white;
                    background-color: #e5e7eb;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    transition: background-color 0.2s ease;
                }
                
                .avatar-group-more:hover {
                    background-color: #d1d5db;
                }
                
                .avatar-group-more-text {
                    font-size: 12px;
                    font-weight: 500;
                    color: #4b5563;
                }
                
                @media (prefers-color-scheme: dark) {
                    .avatar-group-item {
                        ring: 2px solid #1f2937;
                    }
                    
                    .avatar-group-more {
                        ring: 2px solid #1f2937;
                        background-color: #374151;
                    }
                    
                    .avatar-group-more:hover {
                        background-color: #4b5563;
                    }
                    
                    .avatar-group-more-text {
                        color: #9ca3af;
                    }
                }
            `}</style>
        </>
    );
};

// Predefined avatars for common use cases
export const UserAvatar: React.FC<Omit<AvatarProps, 'name'>> = (props) => (
    <Avatar name="User" {...props} />
);

export const AdminAvatar: React.FC<Omit<AvatarProps, 'name'>> = (props) => (
    <Avatar name="Admin" bgColor="#8b5cf6" {...props} />
);

export const SystemAvatar: React.FC<Omit<AvatarProps, 'name'>> = (props) => (
    <Avatar name="System" bgColor="#6b7280" {...props} />
);

export default Avatar;