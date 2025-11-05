import React from 'react';

interface BarChartProps {
  data: number[];
  labels: string[];
  formatter: (value: number) => string;
}

export const BarChart = ({ data, labels, formatter }: BarChartProps) => {
  if (!data || data.length === 0) {
    return <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-light-color)' }}>داده‌ای برای نمایش وجود ندارد.</div>;
  }

  const chartHeight = 250;
  const chartWidth = 600; 
  const yAxisLabelWidth = 70;
  const xAxisLabelHeight = 40;
  
  const contentWidth = chartWidth - yAxisLabelWidth;
  const contentHeight = chartHeight - xAxisLabelHeight;

  const maxValue = Math.max(...data, 1);
  const niceMaxValue = Math.ceil(maxValue / 10**Math.floor(Math.log10(maxValue))) * 10**Math.floor(Math.log10(maxValue));
  const numYTicks = 5;

  return (
    <div className="bar-chart-container">
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="xMidYMid meet" style={{ width: '100%', height: 'auto' }}>
        {Array.from({ length: numYTicks + 1 }).map((_, i) => {
          const y = contentHeight - (i / numYTicks) * contentHeight;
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
        
        {data.map((value, index) => {
          const barWidth = contentWidth / data.length * 0.7;
          const barHeight = value > 0 ? (value / niceMaxValue) * contentHeight : 0;
          const x = yAxisLabelWidth + (index / data.length) * contentWidth + ((contentWidth / data.length) * 0.15);

          return (
            <g key={`bar-group-${index}`}>
              <rect
                x={x}
                y={contentHeight - barHeight}
                width={barWidth}
                height={barHeight}
                className="chart-bar"
              >
                <title>{labels[index]}: {formatter(value)}</title>
              </rect>
              <text 
                x={x + barWidth / 2} 
                y={contentHeight + 20} 
                textAnchor="middle" 
                className="chart-label"
              >
                {labels[index]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};