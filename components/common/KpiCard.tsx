import React from 'react';

interface KpiCardProps {
    label: string;
    value: string;
    icon: string;
    isClickable?: boolean;
    onClick?: () => void;
}

export const KpiCard = ({ label, value, icon, isClickable, onClick }: KpiCardProps) => (
  <div 
    className={`card kpi-card ${isClickable ? 'is-clickable' : ''}`}
    onClick={onClick}
    role={isClickable ? 'button' : 'figure'}
    tabIndex={isClickable ? 0 : -1}
    onKeyDown={e => { if (isClickable && e.key === 'Enter') onClick?.(); }}
  >
    <div className="d-flex justify-content-between align-items-center">
        <div>
            <div className="label">{label}</div>
            <div className="value">{value}</div>
        </div>
        <span className="icon" style={{fontSize: '48px', color: 'var(--primary-color)', opacity: '0.7'}}>{icon}</span>
    </div>
  </div>
);