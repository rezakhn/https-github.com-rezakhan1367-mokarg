import React from 'react';
import { formatCurrency } from '../../utils/helpers';

interface DonutChartProps {
    data: { label: string, value: number }[];
}

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'];

export const DonutChart = ({ data }: DonutChartProps) => {
    if (!data || data.length === 0) {
        return <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light-color)' }}>داده‌ای برای نمایش وجود ندارد.</div>;
    }

    const total = data.reduce((sum, item) => sum + item.value, 0);
    let cumulativePercent = 0;

    const paths = data.map((item, index) => {
        const percent = item.value / total;
        const startAngle = cumulativePercent * 360;
        const endAngle = (cumulativePercent + percent) * 360;
        cumulativePercent += percent;

        const largeArcFlag = percent > 0.5 ? 1 : 0;
        const x1 = 50 + 40 * Math.cos(Math.PI * (startAngle - 90) / 180);
        const y1 = 50 + 40 * Math.sin(Math.PI * (startAngle - 90) / 180);
        const x2 = 50 + 40 * Math.cos(Math.PI * (endAngle - 90) / 180);
        const y2 = 50 + 40 * Math.sin(Math.PI * (endAngle - 90) / 180);

        return (
            <path
                key={index}
                d={`M 50 50 L ${x1} ${y1} A 40 40 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
                fill={COLORS[index % COLORS.length]}
            >
              <title>{`${item.label}: ${formatCurrency(item.value)} (${(percent * 100).toFixed(1)}%)`}</title>
            </path>
        );
    });

    return (
        <div>
            <svg viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
                {paths}
                <circle cx="50" cy="50" r="25" fill="var(--card-background-color)" />
                 <text
                    x="50"
                    y="52"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="var(--text-color)"
                    fontSize="10"
                    fontWeight="bold"
                    style={{ transform: 'rotate(90deg) translate(0, -100px)' }}
                >
                    {formatCurrency(total)}
                </text>
            </svg>
            <ul className="chart-legend">
                {data.map((item, index) => (
                     <li key={index}>
                        <span className="legend-color-box" style={{backgroundColor: COLORS[index % COLORS.length]}}></span>
                        <span>{item.label}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};
