import React, { useMemo } from 'react';
import { InventoryItem } from '../types';
import { KpiCard, DonutChart } from '../components/common';
import { formatCurrency, exportToCsv } from '../utils/helpers';

interface InventoryReportViewProps {
    db: any;
    setModal: (modal: any) => void;
}

export const InventoryReportView: React.FC<InventoryReportViewProps> = ({ db, setModal }) => {

    const reportData = useMemo(() => {
        const inventoryItems: InventoryItem[] = db.inventoryItems || [];
        const totalItems = inventoryItems.length;
        const totalValue = inventoryItems.reduce((sum, item) => sum + (item.quantity * item.averageCost), 0);
        const lowStockItems = inventoryItems.filter(item => item.quantity < item.stockThreshold);
        const lowStockCount = lowStockItems.length;

        const stockByType = inventoryItems.reduce((acc, item) => {
            const type = item.type || 'unknown';
            if (!acc[type]) {
                acc[type] = { count: 0, value: 0 };
            }
            acc[type].count += 1;
            acc[type].value += item.quantity * item.averageCost;
            return acc;
        }, {} as { [key: string]: { count: number, value: number } });

        const topValueItems = [...inventoryItems]
            .map(item => ({ ...item, totalValue: item.quantity * item.averageCost }))
            .sort((a, b) => b.totalValue - a.totalValue)
            .slice(0, 10);
            
        return {
            totalItems,
            totalValue,
            lowStockCount,
            lowStockItems,
            stockByType,
            topValueItems,
        };
    }, [db]);

    const donutChartData = useMemo(() => {
        const typeLabels: { [key: string]: string } = {
            raw: 'مواد اولیه',
            assembled: 'قطعات مونتاژی',
            product: 'محصولات نهایی'
        };
        if (!reportData.stockByType) return [];
        // FIX: Add type assertion for 'data' to resolve TypeScript error where 'value' property was not found on type 'unknown'.
        return Object.entries(reportData.stockByType).map(([type, data]) => ({
            label: typeLabels[type] || type,
            value: (data as { count: number; value: number }).value
        }));
    }, [reportData.stockByType]);

    const handleExportLowStock = () => {
        const dataToExport = reportData.lowStockItems.map(item => ({
            'نام کالا': item.name,
            'نوع': item.type,
            'موجودی فعلی': item.quantity,
            'حد آستانه': item.stockThreshold,
            'کمبود': item.stockThreshold - item.quantity,
            'ارزش موجودی': formatCurrency(item.quantity * item.averageCost)
        }));
        if(dataToExport.length > 0) {
            exportToCsv(`گزارش-موجودی-کم-${new Date().toISOString().split('T')[0]}.csv`, dataToExport);
        }
    };
    
    const handleExportTopValue = () => {
        const dataToExport = reportData.topValueItems.map(item => ({
            'نام کالا': item.name,
            'ارزش کل موجودی': formatCurrency(item.totalValue),
            'موجودی فعلی': item.quantity,
            'میانگین هزینه': formatCurrency(item.averageCost)
        }));
        if(dataToExport.length > 0) {
            exportToCsv(`گزارش-کالاهای-باارزش-${new Date().toISOString().split('T')[0]}.csv`, dataToExport);
        }
    };

    if (reportData.totalItems === 0) {
        return (
            <div className="empty-state">
                <span className="icon">inventory</span>
                <h3>انبار شما خالی است</h3>
                <p>هیچ کالایی برای گزارش‌گیری وجود ندارد. ابتدا کالاها را در بخش انبار تعریف کنید.</p>
                 <button className="btn btn-primary" onClick={() => setModal({ type: 'inventoryItemForm', data: null })}>
                    <span className="icon">add</span> افزودن اولین کالا
                </button>
            </div>
        );
    }

    return (
        <>
            <div className="grid grid-cols-3">
                <KpiCard label="تعداد کل کالاها" value={reportData.totalItems.toLocaleString('fa-IR')} icon="inventory_2" />
                <KpiCard label="ارزش کل انبار" value={formatCurrency(reportData.totalValue)} icon="account_balance_wallet" />
                <KpiCard label="کالاهای با موجودی کم" value={reportData.lowStockCount.toLocaleString('fa-IR')} icon="warning" />
            </div>

            <div className="grid grid-cols-3">
                <div className="card">
                    <h3>ارزش انبار بر اساس نوع</h3>
                    <DonutChart data={donutChartData} />
                </div>
                <div className="card col-span-2">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h3>۱۰ کالای باارزش انبار</h3>
                         <button className="btn btn-secondary" onClick={handleExportTopValue} disabled={reportData.topValueItems.length === 0}>
                            <span className="icon">download</span> صدور CSV
                        </button>
                    </div>
                     <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>نام کالا</th>
                                    <th>ارزش کل</th>
                                    <th>تعداد</th>
                                    <th>میانگین هزینه</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.topValueItems.map(item => (
                                    <tr key={item.id}>
                                        <td>{item.name}</td>
                                        <td className="fw-bold">{formatCurrency(item.totalValue)}</td>
                                        <td>{item.quantity.toLocaleString('fa-IR')}</td>
                                        <td>{formatCurrency(item.averageCost)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <div className="card">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h3>لیست کالاهای با موجودی کم</h3>
                    <button className="btn btn-secondary" onClick={handleExportLowStock} disabled={reportData.lowStockItems.length === 0}>
                        <span className="icon">download</span> صدور CSV
                    </button>
                </div>
                {reportData.lowStockItems.length > 0 ? (
                    <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>نام کالا</th>
                                    <th>موجودی فعلی</th>
                                    <th>حد آستانه</th>
                                    <th>کمبود</th>
                                    <th>عملیات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.lowStockItems.map(item => (
                                    <tr key={item.id} className="low-stock-row">
                                        <td>{item.name}</td>
                                        <td className="fw-bold text-danger">{item.quantity.toLocaleString('fa-IR')}</td>
                                        <td>{item.stockThreshold.toLocaleString('fa-IR')}</td>
                                        <td>{(item.stockThreshold - item.quantity).toLocaleString('fa-IR')}</td>
                                        <td>
                                            <button className="btn btn-sm btn-secondary" onClick={() => setModal({ type: 'inventoryLedger', data: item })}>
                                                <span className="icon">history</span> کاردکس
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-light text-center">هیچ کالایی با موجودی کم وجود ندارد.</p>
                )}
            </div>
        </>
    );
};