import React from 'react';

export const StatusBadge = ({ type }: { type: string }) => {
    const statusMap: { [key: string]: { text: string; className: string } } = {
        paid: { text: 'پرداخت شده', className: 'status-paid' },
        unpaid: { text: 'پرداخت نشده', className: 'status-unpaid' },
        partially_paid: { text: 'پرداخت ناقص', className: 'status-partially_paid' },
        fulfilled: { text: 'آماده شده', className: 'status-fulfilled' },
        pending: { text: 'در انتظار', className: 'status-pending' },
        delivered: { text: 'تحویل شده', className: 'status-delivered' },
        undelivered: { text: 'تحویل نشده', className: 'status-undelivered' },
        completed: { text: 'تکمیل شده', className: 'status-paid' },
        active: { text: 'فعال', className: 'status-active' },
        in_repair: { text: 'در حال تعمیر', className: 'status-in_repair' },
        decommissioned: { text: 'از کار افتاده', className: 'status-decommissioned' },
    };
    const { text, className } = statusMap[type] || { text: type, className: '' };
    return <span className={`status-badge ${className}`}>{text}</span>;
};