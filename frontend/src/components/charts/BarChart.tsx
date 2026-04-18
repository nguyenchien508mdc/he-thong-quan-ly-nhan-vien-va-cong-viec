import React from "react";
import {
    BarChart as RechartsBarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from "recharts";

export interface BarSeries {
    key: string;
    name: string;
    color?: string;
}

export interface BarChartProps {
    data: any[];
    xKey: string;

    // single bar (optional)
    yKey?: string;
    color?: string;

    // multi bar (recommended)
    series?: BarSeries[];

    title?: string;
    height?: number;
    showGrid?: boolean;
    showLegend?: boolean;
}

const defaultColors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444"];

const BarChart: React.FC<BarChartProps> = ({
    data,
    xKey,
    yKey,
    color = "#3B82F6",
    series,
    title,
    height = 300,
    showGrid = true,
    showLegend = true,
}) => {
    const isMulti = !!series && series.length > 0;

    return (
        <div style={{ width: "100%" }}>
            {title && (
                <h3 style={{ marginBottom: 12, fontWeight: 600 }}>
                    {title}
                </h3>
            )}

            <ResponsiveContainer width="100%" height={height}>
                <RechartsBarChart data={data}>
                    {showGrid && (
                        <CartesianGrid strokeDasharray="3 3" />
                    )}

                    <XAxis dataKey={xKey} />
                    <YAxis />
                    <Tooltip />
                    {showLegend && isMulti && <Legend />}

                    {/* SINGLE BAR MODE */}
                    {!isMulti && yKey && (
                        <Bar
                            dataKey={yKey}
                            fill={color}
                            radius={[6, 6, 0, 0]}
                        />
                    )}

                    {/* MULTI BAR MODE */}
                    {isMulti &&
                        series.map((s, index) => (
                            <Bar
                                key={s.key}
                                dataKey={s.key}
                                name={s.name}
                                fill={s.color || defaultColors[index % defaultColors.length]}
                                radius={[6, 6, 0, 0]}
                            />
                        ))}
                </RechartsBarChart>
            </ResponsiveContainer>
        </div>
    );
};

export default BarChart;