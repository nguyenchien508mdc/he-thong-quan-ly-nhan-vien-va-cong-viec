import React from "react";
import {
    LineChart as RechartsLineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from "recharts";

export interface LineSeries {
    key: string;
    name: string;
    color: string;
}

export interface LineChartProps {
    data: any[];
    xKey: string;
    series: LineSeries[];
    title?: string;
    height?: number;
    showGrid?: boolean;
}

const LineChart: React.FC<LineChartProps> = ({
    data,
    xKey,
    series,
    title,
    height = 300,
    showGrid = true,
}) => {
    return (
        <div style={{ width: "100%" }}>
            {title && (
                <h3 style={{ marginBottom: 12, fontWeight: 600 }}>
                    {title}
                </h3>
            )}

            <ResponsiveContainer width="100%" height={height}>
                <RechartsLineChart data={data}>
                    {showGrid && (
                        <CartesianGrid strokeDasharray="3 3" />
                    )}

                    <XAxis dataKey={xKey} />
                    <YAxis />
                    <Tooltip />
                    <Legend />

                    {series.map((s) => (
                        <Line
                            key={s.key}
                            type="monotone"
                            dataKey={s.key}
                            name={s.name}
                            stroke={s.color}
                            strokeWidth={2}
                            dot={{ r: 3 }}
                        />
                    ))}
                </RechartsLineChart>
            </ResponsiveContainer>
        </div>
    );
};

export default LineChart;