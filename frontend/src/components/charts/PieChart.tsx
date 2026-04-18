// frontend/src/components/charts/PieChart.tsx
import React from "react";
import {
    PieChart as RechartsPieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from "recharts";

export interface PieChartItem {
    name: string;
    value: number;
    color?: string;
}

export interface PieChartProps {
    data: PieChartItem[];
    title?: string;
    height?: number;
    showLegend?: boolean;
    showTooltip?: boolean;
    innerRadius?: number;
    outerRadius?: number;
}

const defaultColors = [
    "#3B82F6",
    "#10B981",
    "#F59E0B",
    "#EF4444",
    "#8B5CF6",
    "#EC4899",
];

const PieChart: React.FC<PieChartProps> = ({
    data,
    title,
    height = 300,
    showLegend = true,
    showTooltip = true,
    innerRadius = 60,
    outerRadius = 100,
}) => {
    return (
        <div style={{ width: "95%" }}>
            {title && (
                <h3 style={{ marginBottom: 12, fontWeight: 600 }}>
                    {title}
                </h3>
            )}

            <ResponsiveContainer width="100%" height={height}>
                <RechartsPieChart>
                    {showTooltip && <Tooltip />}
                    {showLegend && <Legend />}

                    <Pie
                        data={data}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={innerRadius}
                        outerRadius={outerRadius}
                        paddingAngle={2}
                    >
                        {data.map((entry, index) => (
                            <Cell
                                key={`cell-${index}`}
                                fill={
                                    entry.color ||
                                    defaultColors[index % defaultColors.length]
                                }
                            />
                        ))}
                    </Pie>
                </RechartsPieChart>
            </ResponsiveContainer>
        </div>
    );
};

export default PieChart;