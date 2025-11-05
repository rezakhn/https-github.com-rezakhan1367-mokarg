import React from 'react';

interface GroupedBarChartProps {
  data: { label: string; values: number[] }[];
  seriesLabels: string[];
  formatter: (value: number) => string;
}

const seriesColors = ['var(--primary-color)', 'var(--success-color)', 'var(--warning-color)'];

export const GroupedBarChart = ({ data, seriesLabels, formatter }: GroupedBarChartProps) => {
  if (!data || data.length === 0) {
    return <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light-color)' }}>داده‌ای برای نمایش وجود ندارد.</div>;
  }

  const chartHeight = 300;
  const chartWidth = 700; 
  const yAxisLabelWidth = 80;
  const xAxisLabelHeight = 40;
  const legendHeight = 30;
  
  const contentWidth = chartWidth - yAxisLabelWidth;
  const contentHeight = chartHeight - xAxisLabelHeight - legendHeight;

  const allValues = data.flatMap(d => d.values);
  const maxValue = Math.max(...allValues, 1);
  const niceMaxValue = Math.ceil(maxValue / 10**Math.floor(Math.log10(maxValue))) * 10**Math.floor(Math.log10(maxValue));
  const numYTicks = 5;

  return (
    <div className="bar-chart-container">
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: 'auto' }}>
        {/* Legend */}
        <g transform={`translate(${yAxisLabelWidth}, 0)`}>
            {seriesLabels.map((label, i) => (
                <g key={`legend-${i}`} transform={`translate(${i * 120}, 10)`}>
                    <rect x="0" y="0" width="12" height="12" fill={seriesColors[i % seriesColors.length]} rx="2" />
                    <text x="18" y="10" className="chart-label" style={{fontSize: '13px'}}>{label}</text>
                </g>
            ))}
        </g>
        
        {/* Y-axis Ticks and Gridlines */}
        {Array.from({ length: numYTicks + 1 }).map((_, i) => {
          const y = contentHeight - (i / numYTicks) * contentHeight + legendHeight;
          const value = (i / numYTicks) * niceMaxValue;
          return (
            <g key={`y-tick-${i}`}>
              <line 
                x1={yAxisLabelWidth} 
                y1={y} 
                x2={chartWidth} 
                y2={y} 
                stroke="var(--border-color)" 
                strokeDasharray="2,2" 
              />
              <text 
                x={yAxisLabelWidth - 8} 
                y={y} 
                textAnchor="end" 
                alignmentBaseline="middle" 
                className="chart-label"
              >
                {formatter(value).replace(' ریال', '')}
              </text>
            </g>
          );
        })}
        
        {/* Bars and X-axis Labels */}
        {data.map((group, groupIndex) => {
          const groupWidth = contentWidth / data.length;
          const barPadding = 0.2;
          const barWidth = (groupWidth * (1 - barPadding)) / group.values.length;
          const groupX = yAxisLabelWidth + groupIndex * groupWidth;

          return (
            <g key={`group-${groupIndex}`}>
                {group.values.map((value, barIndex) => {
                     const barHeight = value > 0 ? (value / niceMaxValue) * contentHeight : 0;
                     const x = groupX + (groupWidth * barPadding / 2) + barIndex * barWidth;
                     const y = contentHeight - barHeight + legendHeight;

                     return (
                        <rect
                            key={`bar-${groupIndex}-${barIndex}`}
                            x={x}
                            y={y}
                            width={barWidth}
                            height={barHeight}
                            fill={seriesColors[barIndex % seriesColors.length]}
                            className="chart-bar"
                        >
                            <title>{seriesLabels[barIndex]}: {formatter(value)}</title>
                        </rect>
                     );
                })}
              <text 
                x={groupX + groupWidth / 2} 
                y={contentHeight + legendHeight + 20} 
                textAnchor="middle" 
                className="chart-label"
              >
                {group.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
