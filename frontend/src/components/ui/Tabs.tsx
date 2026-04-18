// frontend/src/components/ui/Tabs.tsx
import React, { useState, useEffect, useCallback, Children, isValidElement } from 'react';

export type TabVariant = 'default' | 'pills' | 'underline' | 'rounded';
export type TabSize = 'sm' | 'md' | 'lg';
export type TabPosition = 'top' | 'bottom' | 'left' | 'right';

export interface TabItem {
    label: string;
    key?: string;
    disabled?: boolean;
    icon?: React.ReactNode;
    content?: React.ReactNode;
}

export interface TabsProps {
    tabs: string[] | TabItem[];
    activeIndex?: number;
    activeKey?: string;
    onChange?: (index: number, key?: string) => void;
    children?: React.ReactNode;
    variant?: TabVariant;
    size?: TabSize;
    position?: TabPosition;
    vertical?: boolean;
    fullWidth?: boolean;
    animated?: boolean;
    scrollable?: boolean;
    className?: string;
    tabClassName?: string;
    activeTabClassName?: string;
    panelClassName?: string;
    disabled?: boolean;
    loading?: boolean;
}

const Tabs: React.FC<TabsProps> = ({
    tabs,
    activeIndex: externalIndex,
    activeKey: externalKey,
    onChange,
    children,
    variant = 'default',
    size = 'md',
    position = 'top',
    vertical = false,
    fullWidth = false,
    animated = true,
    scrollable = false,
    className = '',
    tabClassName = '',
    activeTabClassName = '',
    panelClassName = '',
    disabled = false,
    loading = false,
}) => {
    const normalizedTabs: TabItem[] = tabs.map(tab => {
        if (typeof tab === 'string') {
            return { label: tab };
        }
        return tab;
    });

    const getIndexByKey = useCallback((key?: string): number => {
        if (!key) return 0;
        const index = normalizedTabs.findIndex(tab => tab.key === key);
        return index >= 0 ? index : 0;
    }, [normalizedTabs]);

    const [internalIndex, setInternalIndex] = useState(() => {
        if (externalKey !== undefined) return getIndexByKey(externalKey);
        return externalIndex !== undefined ? externalIndex : 0;
    });

    const currentIndex = externalIndex ?? (externalKey !== undefined ? getIndexByKey(externalKey) : internalIndex);
    const currentTab = normalizedTabs[currentIndex];

    useEffect(() => {
        if (externalIndex !== undefined && externalIndex !== internalIndex) {
            setInternalIndex(externalIndex);
        }
    }, [externalIndex]);

    useEffect(() => {
        if (externalKey !== undefined) {
            const newIndex = getIndexByKey(externalKey);
            if (newIndex !== internalIndex) {
                setInternalIndex(newIndex);
            }
        }
    }, [externalKey, getIndexByKey]);

    const handleTabClick = (index: number, tab: TabItem) => {
        if (disabled || loading || tab.disabled) return;

        setInternalIndex(index);
        onChange?.(index, tab.key);
    };

    const getSizeClass = () => {
        switch (size) {
            case 'sm': return 'tabs-sm';
            case 'lg': return 'tabs-lg';
            default: return 'tabs-md';
        }
    };

    const getVariantClass = () => {
        switch (variant) {
            case 'pills': return 'tabs-pills';
            case 'underline': return 'tabs-underline';
            case 'rounded': return 'tabs-rounded';
            default: return 'tabs-default';
        }
    };

    const isVertical = vertical || position === 'left' || position === 'right';
    const isLeft = position === 'left';
    const isRight = position === 'right';
    const isBottom = position === 'bottom';

    const getTabClasses = (tab: TabItem, index: number) => {
        const isActive = index === currentIndex;
        const isDisabled = disabled || loading || tab.disabled;

        let classes = `tab-button ${getSizeClass()} ${tabClassName}`;
        if (isActive) classes += ` tab-active ${activeTabClassName}`;
        if (isDisabled) classes += ' tab-disabled';
        if (fullWidth && !isVertical) classes += ' tab-full-width';

        return classes;
    };

    const getTabContent = () => {
        if (children) {
            if (isValidElement(children)) {
                return children;
            }
            if (Array.isArray(children)) {
                return children[currentIndex];
            }
            return children;
        }
        return currentTab?.content;
    };

    if (loading) {
        return (
            <>
                <div className={`tabs-container ${className}`}>
                    <div className={`tabs-header tabs-header-${position} ${getVariantClass()}`}>
                        {normalizedTabs.map((_, idx) => (
                            <div key={idx} className="tab-skeleton" />
                        ))}
                    </div>
                    <div className="tabs-panel">
                        <div className="skeleton-content">
                            <div className="skeleton-line skeleton-line-3-4"></div>
                            <div className="skeleton-line"></div>
                        </div>
                    </div>
                </div>
                <style>{`
                    .tab-skeleton {
                        padding: 8px 16px;
                        font-size: 14px;
                        background-color: #e5e7eb;
                        border-radius: 4px;
                        animation: skeleton-pulse 1.5s ease-in-out infinite;
                        width: 100px;
                    }
                    
                    .skeleton-content {
                        animation: skeleton-pulse 1.5s ease-in-out infinite;
                    }
                    
                    .skeleton-line {
                        height: 16px;
                        background-color: #e5e7eb;
                        border-radius: 4px;
                        margin-bottom: 8px;
                    }
                    
                    .skeleton-line-3-4 {
                        width: 75%;
                    }
                    
                    @keyframes skeleton-pulse {
                        0%, 100% { opacity: 1; }
                        50% { opacity: 0.5; }
                    }
                    
                    @media (prefers-color-scheme: dark) {
                        .tab-skeleton,
                        .skeleton-line {
                            background-color: #374151;
                        }
                    }
                `}</style>
            </>
        );
    }

    return (
        <>
            <div className={`tabs-container ${className}`}>
                <div className={`tabs-header tabs-header-${position} ${getVariantClass()} ${scrollable ? 'tabs-scrollable' : ''}`}>
                    {normalizedTabs.map((tab, idx) => (
                        <button
                            key={tab.key || idx}
                            onClick={() => handleTabClick(idx, tab)}
                            disabled={disabled || loading || tab.disabled}
                            className={getTabClasses(tab, idx)}
                            role="tab"
                            aria-selected={idx === currentIndex}
                            aria-disabled={tab.disabled}
                            id={`tab-${idx}`}
                        >
                            {tab.icon && (
                                <span className="tab-icon">
                                    {tab.icon}
                                </span>
                            )}
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div
                    className={`tabs-panel ${animated ? 'tabs-panel-animated' : ''} ${panelClassName}`}
                    role="tabpanel"
                    aria-labelledby={`tab-${currentIndex}`}
                >
                    {getTabContent()}
                </div>
            </div>

            <style>{`
                .tabs-container {
                    display: flex;
                    flex-direction: column;
                }
                
                .tabs-header {
                    display: flex;
                    flex-direction: row;
                }
                
                .tabs-header-bottom {
                    order: 1;
                }
                
                .tabs-header-left,
                .tabs-header-right {
                    flex-direction: column;
                }
                
                .tabs-header-right {
                    order: 1;
                }
                
                .tabs-scrollable {
                    overflow-x: auto;
                }
                
                .tabs-scrollable::-webkit-scrollbar {
                    height: 4px;
                }
                
                /* Tab Button Base */
                .tab-button {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: 500;
                    white-space: nowrap;
                    transition: all 0.2s ease;
                    background: none;
                    border: none;
                    cursor: pointer;
                }
                
                .tab-disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                
                .tab-full-width {
                    flex: 1;
                }
                
                /* Size Variants */
                .tabs-sm .tab-button {
                    padding: 6px 12px;
                    font-size: 12px;
                    gap: 4px;
                }
                
                .tabs-sm .tab-icon {
                    width: 12px;
                    height: 12px;
                }
                
                .tabs-md .tab-button {
                    padding: 8px 16px;
                    font-size: 14px;
                    gap: 6px;
                }
                
                .tabs-md .tab-icon {
                    width: 16px;
                    height: 16px;
                }
                
                .tabs-lg .tab-button {
                    padding: 10px 20px;
                    font-size: 16px;
                    gap: 8px;
                }
                
                .tabs-lg .tab-icon {
                    width: 20px;
                    height: 20px;
                }
                
                /* Default Variant */
                .tabs-default {
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .tabs-default .tab-button {
                    color: #6b7280;
                }
                
                .tabs-default .tab-button:hover:not(.tab-disabled) {
                    color: #374151;
                }
                
                .tabs-default .tab-active {
                    border-bottom: 2px solid #3b82f6;
                    color: #2563eb;
                }
                
                /* Pills Variant */
                .tabs-pills {
                    gap: 8px;
                }
                
                .tabs-pills .tab-button {
                    color: #6b7280;
                    border-radius: 8px;
                }
                
                .tabs-pills .tab-button:hover:not(.tab-disabled) {
                    background-color: #f3f4f6;
                    color: #374151;
                }
                
                .tabs-pills .tab-active {
                    background-color: #3b82f6;
                    color: white;
                }
                
                .tabs-pills .tab-active:hover {
                    background-color: #2563eb;
                }
                
                /* Underline Variant */
                .tabs-underline {
                    gap: 24px;
                    border-bottom: 1px solid #e5e7eb;
                }
                
                .tabs-underline .tab-button {
                    color: #6b7280;
                }
                
                .tabs-underline .tab-button:hover:not(.tab-disabled) {
                    color: #374151;
                }
                
                .tabs-underline .tab-active {
                    border-bottom: 2px solid #3b82f6;
                    color: #2563eb;
                    margin-bottom: -1px;
                }
                
                /* Rounded Variant */
                .tabs-rounded {
                    gap: 4px;
                    padding: 4px;
                    background-color: #f3f4f6;
                    border-radius: 8px;
                }
                
                .tabs-rounded .tab-button {
                    color: #6b7280;
                    border-radius: 6px;
                }
                
                .tabs-rounded .tab-button:hover:not(.tab-disabled) {
                    background-color: #e5e7eb;
                    color: #374151;
                }
                
                .tabs-rounded .tab-active {
                    background-color: white;
                    color: #111827;
                    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
                }
                
                /* Tab Panel */
                .tabs-panel {
                    margin-top: 16px;
                }
                
                .tabs-panel-animated {
                    transition: all 0.2s ease;
                }
                
                .tabs-header-left + .tabs-panel,
                .tabs-header-right + .tabs-panel {
                    margin-top: 0;
                    flex: 1;
                }
                
                .tabs-header-left + .tabs-panel {
                    margin-left: 16px;
                }
                
                .tabs-header-right + .tabs-panel {
                    margin-right: 16px;
                }
                
                .tabs-header-bottom + .tabs-panel {
                    margin-top: 0;
                    margin-bottom: 16px;
                }
                
                /* Dark Mode */
                @media (prefers-color-scheme: dark) {
                    .tabs-default {
                        border-bottom-color: #374151;
                    }
                    
                    .tabs-default .tab-button {
                        color: #9ca3af;
                    }
                    
                    .tabs-default .tab-button:hover:not(.tab-disabled) {
                        color: #d1d5db;
                    }
                    
                    .tabs-default .tab-active {
                        color: #60a5fa;
                    }
                    
                    .tabs-pills .tab-button {
                        color: #9ca3af;
                    }
                    
                    .tabs-pills .tab-button:hover:not(.tab-disabled) {
                        background-color: #374151;
                        color: #d1d5db;
                    }
                    
                    .tabs-underline {
                        border-bottom-color: #374151;
                    }
                    
                    .tabs-underline .tab-button {
                        color: #9ca3af;
                    }
                    
                    .tabs-underline .tab-button:hover:not(.tab-disabled) {
                        color: #d1d5db;
                    }
                    
                    .tabs-underline .tab-active {
                        color: #60a5fa;
                    }
                    
                    .tabs-rounded {
                        background-color: #1f2937;
                    }
                    
                    .tabs-rounded .tab-button {
                        color: #9ca3af;
                    }
                    
                    .tabs-rounded .tab-button:hover:not(.tab-disabled) {
                        background-color: #374151;
                        color: #d1d5db;
                    }
                    
                    .tabs-rounded .tab-active {
                        background-color: #374151;
                        color: #f9fafb;
                    }
                }
            `}</style>
        </>
    );
};

// Sub-component for individual tab panels
export interface TabPaneProps {
    tab: string;
    key?: string;
    disabled?: boolean;
    icon?: React.ReactNode;
    children: React.ReactNode;
}

export const TabPane: React.FC<TabPaneProps> = ({ children }) => {
    return <>{children}</>;
};

// Alternative API using children
export interface TabsWithPanelsProps {
    children: React.ReactElement<TabPaneProps>[];
    activeKey?: string;
    onChange?: (key: string) => void;
    variant?: TabVariant;
    size?: TabSize;
    position?: TabPosition;
    vertical?: boolean;
    fullWidth?: boolean;
    className?: string;
}

export const TabsWithPanels: React.FC<TabsWithPanelsProps> = ({
    children,
    activeKey,
    onChange,
    variant = 'default',
    size = 'md',
    position = 'top',
    vertical = false,
    fullWidth = false,
    className = '',
}) => {
    const tabs: TabItem[] = Children.map(children, (child) => ({
        label: child.props.tab,
        key: child.props.key,
        disabled: child.props.disabled,
        icon: child.props.icon,
    })) || [];

    const [internalKey, setInternalKey] = useState(activeKey || tabs[0]?.key || '0');

    const currentKey = activeKey ?? internalKey;
    const currentIndex = tabs.findIndex(tab => tab.key === currentKey);
    const currentChild = Children.toArray(children)[currentIndex];

    const handleChange = (index: number, key?: string) => {
        if (key) {
            setInternalKey(key);
            onChange?.(key);
        }
    };

    return (
        <Tabs
            tabs={tabs}
            activeKey={currentKey}
            onChange={handleChange}
            variant={variant}
            size={size}
            position={position}
            vertical={vertical}
            fullWidth={fullWidth}
            className={className}
        >
            {currentChild}
        </Tabs>
    );
};

// Hook for managing tabs state
export const useTabs = (initialIndex: number = 0, initialKey?: string) => {
    const [activeIndex, setActiveIndex] = useState(initialIndex);
    const [activeKey, setActiveKey] = useState(initialKey);

    const setActive = (index: number, key?: string) => {
        setActiveIndex(index);
        if (key !== undefined) setActiveKey(key);
    };

    return {
        activeIndex,
        activeKey,
        setActive,
        tabProps: {
            activeIndex,
            activeKey,
            onChange: setActive,
        },
    };
};

export default Tabs;