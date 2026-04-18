// frontend/src/components/charts/ProgressChart.tsx
import React from "react";

export interface ProgressChartProps {
    value: number; // 0 - 100
    title?: string;
    height?: number;
    color?: string;
    showLabel?: boolean;
    showPercent?: boolean;
}

const ProgressChart: React.FC<ProgressChartProps> = ({
    value,
    title,
    height = 80,
    color = "#3B82F6",
    showLabel = true,
    showPercent = true,
}) => {
    const safeValue = Math.max(0, Math.min(100, value));

    return (
        <div style={{ width: "95%" }}>
            {title && (
                <div style={{ marginBottom: 8, fontWeight: 600 }}>
                    {title}
                </div>
            )}

            <div
                style={{
                    width: "100%",
                    height: height,
                    background: "#E5E7EB",
                    borderRadius: 8,
                    position: "relative",
                    overflow: "hidden",
                }}
            >
                {/* progress bar */}
                <div
                    style={{
                        width: `${safeValue}%`,
                        height: "100%",
                        background: color,
                        transition: "width 0.5s ease",
                    }}
                />

                {/* label */}
                {showLabel && (
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 600,
                            color: "#111827",
                        }}
                    >
                        {showPercent ? `${safeValue}%` : ""}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProgressChart;