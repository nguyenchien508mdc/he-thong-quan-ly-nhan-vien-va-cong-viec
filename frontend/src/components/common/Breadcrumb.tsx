// frontend/src/components/common/Breadcrumb.tsx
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
            case 'compact':
                return 'breadcrumb-compact';
            case 'large':
                return 'breadcrumb-large';
            default:
                return 'breadcrumb-default';
        }
    };

    const getColorClass = () => {
        switch (color) {
            case 'primary':
                return 'breadcrumb-primary';
            case 'secondary':
                return 'breadcrumb-secondary';
            default:
                return 'breadcrumb-default-color';
        }
    };

    const handleClick = (item: BreadcrumbItem, index: number) => {
        if (item.onClick) {
            item.onClick();
        }
        onNavigate?.(item, index);
    };

    const renderLink = (item: BreadcrumbItem, children: React.ReactNode, isLast: boolean) => {
        const linkClass = `breadcrumb-link ${isLast ? 'breadcrumb-active' : ''} ${getColorClass()}`;

        if (!item.href) return <span className={linkClass}>{children}</span>;

        if (useRouterLink && item.href) {
            return (
                <Link
                    to={item.href}
                    className={linkClass}
                    onClick={() => handleClick(item, finalPaths.indexOf(item))}
                >
                    {children}
                </Link>
            );
        }

        return (
            <a
                href={item.href}
                className={linkClass}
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
                                    <span className={`breadcrumb-text ${getColorClass()}`}>
                                        {path.name}
                                    </span>
                                ) : (
                                    renderLink(path, path.name, isLast)
                                )}
                            </div>

                            {!isLast && (
                                <span className={`breadcrumb-separator ${getColorClass()}`} aria-hidden="true">
                                    {separator}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>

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

                .breadcrumb-text {
                    font-weight: 500;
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

                /* Link Styles */
                .breadcrumb-link {
                    transition: all 0.2s ease;
                    text-decoration: none;
                    cursor: pointer;
                }

                .breadcrumb-link.breadcrumb-active {
                    cursor: default;
                    font-weight: 500;
                }

                /* Variant Styles */
                .breadcrumb-default {
                    font-size: 14px;
                }

                .breadcrumb-compact {
                    font-size: 12px;
                }

                .breadcrumb-large {
                    font-size: 16px;
                }

                /* Color Themes */
                /* Default Color */
                .breadcrumb-default-color .breadcrumb-link {
                    color: #6b7280;
                }

                .breadcrumb-default-color .breadcrumb-link:hover {
                    color: #4b5563;
                }

                .breadcrumb-default-color .breadcrumb-active {
                    color: #111827;
                }

                .breadcrumb-default-color .breadcrumb-separator {
                    color: #9ca3af;
                }

                /* Primary Color */
                .breadcrumb-primary .breadcrumb-link {
                    color: #2563eb;
                }

                .breadcrumb-primary .breadcrumb-link:hover {
                    color: #1d4ed8;
                }

                .breadcrumb-primary .breadcrumb-active {
                    color: #1e40af;
                }

                .breadcrumb-primary .breadcrumb-separator {
                    color: #60a5fa;
                }

                /* Secondary Color */
                .breadcrumb-secondary .breadcrumb-link {
                    color: #9333ea;
                }

                .breadcrumb-secondary .breadcrumb-link:hover {
                    color: #7e22ce;
                }

                .breadcrumb-secondary .breadcrumb-active {
                    color: #581c87;
                }

                .breadcrumb-secondary .breadcrumb-separator {
                    color: #a855f7;
                }

                /* Dark Mode Styles */
                @media (prefers-color-scheme: dark) {
                    /* Default Dark */
                    .breadcrumb-default-color .breadcrumb-link {
                        color: #9ca3af;
                    }

                    .breadcrumb-default-color .breadcrumb-link:hover {
                        color: #d1d5db;
                    }

                    .breadcrumb-default-color .breadcrumb-active {
                        color: #f3f4f6;
                    }

                    .breadcrumb-default-color .breadcrumb-separator {
                        color: #6b7280;
                    }

                    /* Primary Dark */
                    .breadcrumb-primary .breadcrumb-link {
                        color: #60a5fa;
                    }

                    .breadcrumb-primary .breadcrumb-link:hover {
                        color: #93c5fd;
                    }

                    .breadcrumb-primary .breadcrumb-active {
                        color: #bfdbfe;
                    }

                    .breadcrumb-primary .breadcrumb-separator {
                        color: #3b82f6;
                    }

                    /* Secondary Dark */
                    .breadcrumb-secondary .breadcrumb-link {
                        color: #a855f7;
                    }

                    .breadcrumb-secondary .breadcrumb-link:hover {
                        color: #c084fc;
                    }

                    .breadcrumb-secondary .breadcrumb-active {
                        color: #d8b4fe;
                    }

                    .breadcrumb-secondary .breadcrumb-separator {
                        color: #9333ea;
                    }
                }
            `}</style>
        </nav>
    );
};

// Sub-component: Breadcrumb with schema.org markup for SEO
interface SeoBreadcrumbProps extends BreadcrumbProps {
    jsonLd?: boolean;
}

export const SeoBreadcrumb: React.FC<SeoBreadcrumbProps> = ({
    jsonLd = true,
    ...props
}) => {
    const schemaData = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: props.paths.map((path, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: path.name,
            item: path.href || window.location.href,
        })),
    };

    return (
        <>
            {jsonLd && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaData) }}
                />
            )}
            <Breadcrumb {...props} />
        </>
    );
};

// Sub-component: Breadcrumb with dropdown for collapsed items
interface DropdownBreadcrumbProps extends BreadcrumbProps {
    dropdownLabel?: string;
}

export const DropdownBreadcrumb: React.FC<DropdownBreadcrumbProps> = ({
    paths,
    dropdownLabel = 'More',
    ...props
}) => {
    const [isOpen, setIsOpen] = React.useState(false);
    const dropdownRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (paths.length <= 3) {
        return <Breadcrumb paths={paths} {...props} />;
    }

    const firstItem = paths[0];
    const lastItems = paths.slice(-2);
    const hiddenItems = paths.slice(1, -2);

    return (
        <nav className="dropdown-breadcrumb-container" aria-label="Breadcrumb">
            <ol className="dropdown-breadcrumb-list">
                {/* First item */}
                <li className="dropdown-breadcrumb-item">
                    {firstItem.href ? (
                        <Link to={firstItem.href} className="dropdown-breadcrumb-link">
                            {firstItem.icon && <span className="dropdown-breadcrumb-icon">{firstItem.icon}</span>}
                            {firstItem.name}
                        </Link>
                    ) : (
                        <span className="dropdown-breadcrumb-text">{firstItem.name}</span>
                    )}
                </li>

                {/* Separator */}
                <li className="dropdown-breadcrumb-separator">
                    <span>{defaultSeparator}</span>
                </li>

                {/* Dropdown for hidden items */}
                <li className="dropdown-breadcrumb-dropdown" ref={dropdownRef as React.Ref<HTMLLIElement>}>
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="dropdown-breadcrumb-dropdown-button"
                        aria-expanded={isOpen}
                    >
                        <span>{dropdownLabel}</span>
                        <svg
                            className={`dropdown-breadcrumb-chevron ${isOpen ? 'rotate-180' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </button>

                    {isOpen && (
                        <div className="dropdown-breadcrumb-menu">
                            {hiddenItems.map((item, idx) => (
                                <Link
                                    key={idx}
                                    to={item.href || '#'}
                                    className="dropdown-breadcrumb-menu-item"
                                    onClick={() => setIsOpen(false)}
                                >
                                    {item.icon && <span className="dropdown-breadcrumb-menu-icon">{item.icon}</span>}
                                    {item.name}
                                </Link>
                            ))}
                        </div>
                    )}
                </li>

                {/* Separator */}
                <li className="dropdown-breadcrumb-separator">
                    <span>{defaultSeparator}</span>
                </li>

                {/* Last two items */}
                {lastItems.map((item, idx) => {
                    const isLast = idx === lastItems.length - 1;
                    return (
                        <li key={idx} className="dropdown-breadcrumb-item">
                            {!isLast && item.href ? (
                                <Link to={item.href} className="dropdown-breadcrumb-link">
                                    {item.name}
                                </Link>
                            ) : (
                                <span className="dropdown-breadcrumb-text dropdown-breadcrumb-text-active">
                                    {item.name}
                                </span>
                            )}
                            {!isLast && (
                                <span className="dropdown-breadcrumb-inner-separator">
                                    {defaultSeparator}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>

            <style>{`
                /* Dropdown Breadcrumb Styles */
                .dropdown-breadcrumb-container {
                    font-size: 14px;
                }

                .dropdown-breadcrumb-list {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin: 0;
                    padding: 0;
                    list-style: none;
                }

                .dropdown-breadcrumb-item {
                    display: flex;
                    align-items: center;
                }

                .dropdown-breadcrumb-link {
                    color: #6b7280;
                    text-decoration: none;
                    transition: color 0.2s ease;
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                }

                .dropdown-breadcrumb-link:hover {
                    color: #374151;
                }

                .dropdown-breadcrumb-text {
                    color: #374151;
                }

                .dropdown-breadcrumb-text-active {
                    font-weight: 500;
                    color: #111827;
                }

                .dropdown-breadcrumb-icon {
                    margin-right: 4px;
                }

                .dropdown-breadcrumb-separator {
                    color: #9ca3af;
                    display: flex;
                    align-items: center;
                }

                .dropdown-breadcrumb-inner-separator {
                    margin-left: 8px;
                    color: #9ca3af;
                }

                /* Dropdown Button */
                .dropdown-breadcrumb-dropdown {
                    position: relative;
                }

                .dropdown-breadcrumb-dropdown-button {
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    background: none;
                    border: none;
                    cursor: pointer;
                    color: #6b7280;
                    transition: color 0.2s ease;
                    font-size: 14px;
                }

                .dropdown-breadcrumb-dropdown-button:hover {
                    color: #374151;
                }

                .dropdown-breadcrumb-chevron {
                    width: 16px;
                    height: 16px;
                    transition: transform 0.2s ease;
                }

                .rotate-180 {
                    transform: rotate(180deg);
                }

                /* Dropdown Menu */
                .dropdown-breadcrumb-menu {
                    position: absolute;
                    top: 100%;
                    left: 0;
                    margin-top: 8px;
                    background-color: white;
                    border-radius: 8px;
                    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
                    border: 1px solid #e5e7eb;
                    z-index: 50;
                    min-width: 160px;
                }

                .dropdown-breadcrumb-menu-item {
                    display: block;
                    padding: 8px 16px;
                    font-size: 14px;
                    color: #374151;
                    text-decoration: none;
                    transition: background-color 0.2s ease;
                }

                .dropdown-breadcrumb-menu-item:hover {
                    background-color: #f3f4f6;
                }

                .dropdown-breadcrumb-menu-icon {
                    margin-right: 8px;
                }

                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .dropdown-breadcrumb-link {
                        color: #9ca3af;
                    }

                    .dropdown-breadcrumb-link:hover {
                        color: #d1d5db;
                    }

                    .dropdown-breadcrumb-text {
                        color: #d1d5db;
                    }

                    .dropdown-breadcrumb-text-active {
                        color: #f3f4f6;
                    }

                    .dropdown-breadcrumb-separator {
                        color: #6b7280;
                    }

                    .dropdown-breadcrumb-dropdown-button {
                        color: #9ca3af;
                    }

                    .dropdown-breadcrumb-dropdown-button:hover {
                        color: #d1d5db;
                    }

                    .dropdown-breadcrumb-menu {
                        background-color: #1f2937;
                        border-color: #374151;
                    }

                    .dropdown-breadcrumb-menu-item {
                        color: #d1d5db;
                    }

                    .dropdown-breadcrumb-menu-item:hover {
                        background-color: #374151;
                    }
                }
            `}</style>
        </nav>
    );
};

export default Breadcrumb;