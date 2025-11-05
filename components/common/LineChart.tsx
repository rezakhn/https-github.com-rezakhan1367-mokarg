import React from 'react';

interface LineChartProps {
    data: { x: any, y: number }[];
    label: string;
}

export const LineChart = ({ data, label }: LineChartProps) => {
    if (!data || data.length < 2) {
        return <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light-color)' }}>برای رسم نمودار حداقل به دو نقطه داده نیاز است.</div>;
    }

    const padding = 50;
    const width = 800;
    const height = 300;
    const chartWidth = width - 2 * padding;
    const chartHeight = height - 2 * padding;

    const yMax = Math.max(...data.map(d => d.y)) * 1.1; // Add 10% padding to top
    const yMin = 0;

    const xPoints = data.map((_, i) => padding + (i / (data.length - 1)) * chartWidth);
    const yPoints = data.map(d => height - padding - ((d.y - yMin) / (yMax - yMin)) * chartHeight);

    const path = "M" + xPoints.map((p, i) => `${p},${yPoints[i]}`).join(" L");

    return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
            {/* Y Axis */}
            <line x1={padding} y1={padding} x2={padding} y2={height - padding} stroke="var(--border-color)" />
            <text x={padding - 10} y={padding} textAnchor="end" alignmentBaseline="middle" fill="var(--text-light-color)" fontSize="12">{Math.ceil(yMax).toLocaleString('fa-IR')}</text>
            <text x={padding - 10} y={height - padding} textAnchor="end" alignmentBaseline="middle" fill="var(--text-light-color)" fontSize="12">{yMin.toLocaleString('fa-IR')}</text>

            {/* X Axis */}
            <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--border-color)" />
             {data.map((d, i) => (
                <text key={i} x={xPoints[i]} y={height - padding + 20} textAnchor="middle" fill="var(--text-light-color)" fontSize="12">{new Date(d.x).toLocaleDateString('fa-IR', {month: 'short', day: 'numeric'})}</text>
            ))}

            {/* Data Line */}
            <path d={path} fill="none" stroke="var(--primary-color)" strokeWidth="2" />

            {/* Data Points */}
            {xPoints.map((p, i) => (
                <circle key={i} cx={p} cy={yPoints[i]} r="4" fill="var(--primary-color)" >
                    <title>{`${new Date(data[i].x).toLocaleDateString('fa-IR')}: ${data[i].y.toLocaleString('fa-IR')} ریال`}</title>
                </circle>
            ))}
             <text x={width/2} y={20} textAnchor="middle" fontWeight="bold" fill="var(--text-color)">{label}</text>
        </svg>
    );
};
