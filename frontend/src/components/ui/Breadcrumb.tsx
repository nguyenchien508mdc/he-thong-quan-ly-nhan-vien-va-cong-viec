// frontend/src/components/ui/Breadcrumb.tsx
import React from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
    name: string;
    href?: string;
    icon?: React.ReactNode;
    onClick?: () => void;
}

export interface BreadcrumbProps {
    paths: BreadcrumbItem[];
    separator?: React.ReactNode;
    homeItem?: BreadcrumbItem;
    maxItems?: number;
    showCurrentAsLast?: boolean;
    className?: string;
    variant?: 'default' | 'compact' | 'large';
    color?: 'default' | 'primary' | 'secondary';
    useRouterLink?: boolean;
    onNavigate?: (item: BreadcrumbItem, index: number) => void;
}

const defaultSeparator = (
    <svg
        className="breadcrumb-separator-svg"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
    >
        <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
        />
    </svg>
);

const Breadcrumb: React.FC<BreadcrumbProps> = ({
    paths,
    separator = defaultSeparator,
    homeItem,
    maxItems,
    showCurrentAsLast = true,
    className = '',
    variant = 'default',
    color = 'default',
    useRouterLink = true,
    onNavigate,
}) => {
    let allPaths = [...paths];
    if (homeItem) {
        allPaths = [homeItem, ...allPaths];
    }

    let displayPaths = [...allPaths];
    if (showCurrentAsLast && displayPaths.length > 0) {
        const lastItem = displayPaths[displayPaths.length - 1];
        displayPaths = [
            ...displayPaths.slice(0, -1),
            { ...lastItem, href: undefined, onClick: undefined },
        ];
    }

    let finalPaths = displayPaths;
    if (maxItems && displayPaths.length > maxItems) {
        const firstItem = displayPaths[0];
        const lastItems = displayPaths.slice(-(maxItems - 1));
        const collapsedItem: BreadcrumbItem = {
            name: '...',
            onClick: () => { },
        };
        finalPaths = [firstItem, collapsedItem, ...lastItems];
    }

    const getVariantClass = () => {
        switch (variant) {
            case 'compact': return 'breadcrumb-compact';
            case 'large': return 'breadcrumb-large';
            default: return 'breadcrumb-default';
        }
    };

    const handleClick = (item: BreadcrumbItem, index: number) => {
        if (item.onClick) {
            item.onClick();
        }
        onNavigate?.(item, index);
    };

    const renderLink = (item: BreadcrumbItem, children: React.ReactNode, isLast: boolean) => {
        if (!item.href) {
            return <span className={`breadcrumb-text breadcrumb-text-${color} breadcrumb-text-active`}>{children}</span>;
        }

        if (useRouterLink && item.href) {
            return (
                <Link
                    to={item.href}
                    className={`breadcrumb-link breadcrumb-link-${color}`}
                    onClick={() => handleClick(item, finalPaths.indexOf(item))}
                >
                    {children}
                </Link>
            );
        }

        return (
            <a
                href={item.href}
                className={`breadcrumb-link breadcrumb-link-${color}`}
                onClick={(e) => {
                    if (item.onClick) {
                        e.preventDefault();
                        handleClick(item, finalPaths.indexOf(item));
                    }
                }}
            >
                {children}
            </a>
        );
    };

    return (
        <>
            <nav
                className={`breadcrumb-container ${getVariantClass()} ${className}`}
                aria-label="Breadcrumb"
            >
                <ol className="breadcrumb-list">
                    {finalPaths.map((path, idx) => {
                        const isLast = idx === finalPaths.length - 1;
                        const isCollapsed = path.name === '...';

                        return (
                            <li
                                key={`${path.name}-${idx}`}
                                className="breadcrumb-item"
                                aria-current={isLast ? 'page' : undefined}
                            >
                                <div className="breadcrumb-content">
                                    {path.icon && (
                                        <span className="breadcrumb-icon">
                                            {path.icon}
                                        </span>
                                    )}
                                    {isCollapsed ? (
                                        <span className={`breadcrumb-text breadcrumb-text-${color}`}>
                                            {path.name}
                                        </span>
                                    ) : isLast ? (
                                        <span className={`breadcrumb-text breadcrumb-text-${color} breadcrumb-text-active`}>
                                            {path.name}
                                        </span>
                                    ) : (
                                        renderLink(path, path.name, isLast)
                                    )}
                                </div>

                                {!isLast && (
                                    <span className={`breadcrumb-separator breadcrumb-separator-${color}`} aria-hidden="true">
                                        {separator}
                                    </span>
                                )}
                            </li>
                        );
                    })}
                </ol>
            </nav>

            <style>{`
                /* Container Styles */
                .breadcrumb-container {
                    width: 100%;
                }
                
                .breadcrumb-list {
                    display: flex;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 4px;
                    margin: 0;
                    padding: 0;
                    list-style: none;
                }
                
                .breadcrumb-item {
                    display: flex;
                    align-items: center;
                }
                
                .breadcrumb-content {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                }
                
                .breadcrumb-icon {
                    flex-shrink: 0;
                    display: inline-flex;
                    align-items: center;
                    color: currentColor;
                }
                
                /* Text Styles */
                .breadcrumb-text {
                    font-weight: 500;
                    transition: color 0.2s ease;
                }
                
                .breadcrumb-text-active {
                    cursor: default;
                }
                
                /* Link Styles */
                .breadcrumb-link {
                    text-decoration: none;
                    transition: color 0.2s ease;
                    cursor: pointer;
                }
                
                /* Separator Styles */
                .breadcrumb-separator {
                    margin-left: 4px;
                    margin-right: 4px;
                    flex-shrink: 0;
                    display: inline-flex;
                    align-items: center;
                }
                
                .breadcrumb-separator-svg {
                    width: 16px;
                    height: 16px;
                    flex-shrink: 0;
                }
                
                /* Variant Sizes */
                .breadcrumb-default {
                    font-size: 14px;
                }
                
                .breadcrumb-compact {
                    font-size: 12px;
                }
                
                .breadcrumb-large {
                    font-size: 16px;
                }
                
                /* Default Color Theme */
                .breadcrumb-link-default {
                    color: #6b7280;
                }
                
                .breadcrumb-link-default:hover {
                    color: #4b5563;
                }
                
                .breadcrumb-text-default {
                    color: #6b7280;
                }
                
                .breadcrumb-text-default.breadcrumb-text-active {
                    color: #111827;
                }
                
                .breadcrumb-separator-default {
                    color: #9ca3af;
                }
                
                /* Primary Color Theme */
                .breadcrumb-link-primary {
                    color: #2563eb;
                }
                
                .breadcrumb-link-primary:hover {
                    color: #1d4ed8;
                }
                
                .breadcrumb-text-primary {
                    color: #2563eb;
                }
                
                .breadcrumb-text-primary.breadcrumb-text-active {
                    color: #1e40af;
                }
                
                .breadcrumb-separator-primary {
                    color: #60a5fa;
                }
                
                /* Secondary Color Theme */
                .breadcrumb-link-secondary {
                    color: #9333ea;
                }
                
                .breadcrumb-link-secondary:hover {
                    color: #7e22ce;
                }
                
                .breadcrumb-text-secondary {
                    color: #9333ea;
                }
                
                .breadcrumb-text-secondary.breadcrumb-text-active {
                    color: #581c87;
                }
                
                .breadcrumb-separator-secondary {
                    color: #a855f7;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    /* Default Dark */
                    .breadcrumb-link-default {
                        color: #9ca3af;
                    }
                    
                    .breadcrumb-link-default:hover {
                        color: #d1d5db;
                    }
                    
                    .breadcrumb-text-default {
                        color: #9ca3af;
                    }
                    
                    .breadcrumb-text-default.breadcrumb-text-active {
                        color: #f3f4f6;
                    }
                    
                    .breadcrumb-separator-default {
                        color: #6b7280;
                    }
                    
                    /* Primary Dark */
                    .breadcrumb-link-primary {
                        color: #60a5fa;
                    }
                    
                    .breadcrumb-link-primary:hover {
                        color: #93c5fd;
                    }
                    
                    .breadcrumb-text-primary {
                        color: #60a5fa;
                    }
                    
                    .breadcrumb-text-primary.breadcrumb-text-active {
                        color: #bfdbfe;
                    }
                    
                    .breadcrumb-separator-primary {
                        color: #3b82f6;
                    }
                    
                    /* Secondary Dark */
                    .breadcrumb-link-secondary {
                        color: #a855f7;
                    }
                    
                    .breadcrumb-link-secondary:hover {
                        color: #c084fc;
                    }
                    
                    .breadcrumb-text-secondary {
                        color: #a855f7;
                    }
                    
                    .breadcrumb-text-secondary.breadcrumb-text-active {
                        color: #d8b4fe;
                    }
                    
                    .breadcrumb-separator-secondary {
                        color: #9333ea;
                    }
                }
            `}</style>
        </>
    );
};

export default Breadcrumb;