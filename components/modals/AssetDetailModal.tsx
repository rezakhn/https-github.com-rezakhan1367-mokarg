import React, { useMemo } from 'react';
import { Asset, MaintenanceLog } from '../../types';
import { formatDate, formatCurrency } from '../../utils/helpers';
import { Modal, StatusBadge } from '../common';

interface AssetDetailModalProps {
    asset: Asset;
    db: any;
    setModal: (modal: any) => void;
    onClose: () => void;
}

export const AssetDetailModal = ({ asset, db, setModal, onClose }: AssetDetailModalProps) => {

    const maintenanceHistory = useMemo(() => {
        return db.maintenanceLogs
            .filter((log: MaintenanceLog) => log.assetId === asset.id)
            .sort((a: MaintenanceLog, b: MaintenanceLog) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [asset.id, db.maintenanceLogs]);

    return (
        <Modal title={`جزئیات دارایی: ${asset.name}`} onClose={onClose} size="xl">
            <div>
                <div className="grid grid-cols-3 card" style={{ gap: '24px' }}>
                    <div><strong>تاریخ خرید:</strong> {formatDate(asset.purchaseDate)}</div>
                    <div><strong>هزینه خرید:</strong> {formatCurrency(asset.purchaseCost)}</div>
                    <div><strong>وضعیت:</strong> <StatusBadge type={asset.status} /></div>
                    <div><strong>شماره سریال:</strong> {asset.serialNumber || '-'}</div>
                    <div><strong>مکان:</strong> {asset.location || '-'}</div>
                </div>

                <div className="card mt-4">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h4>تاریخچه نگهداری و تعمیرات</h4>
                        <button className="btn btn-primary" onClick={() => setModal({ type: 'maintenanceLogForm', data: { assetId: asset.id } })}>
                            <span className="icon">add</span> ثبت گزارش جدید
                        </button>
                    </div>
                    <div className="table-wrapper" style={{ maxHeight: '40vh' }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>تاریخ</th>
                                    <th>نوع</th>
                                    <th>شرح</th>
                                    <th>هزینه</th>
                                </tr>
                            </thead>
                            <tbody>
                                {maintenanceHistory.length > 0 ? (
                                    maintenanceHistory.map((log: MaintenanceLog) => (
                                        <tr key={log.id}>
                                            <td>{formatDate(log.date)}</td>
                                            <td>{log.type === 'scheduled' ? 'دوره‌ای' : log.type === 'repair' ? 'تعمیر' : 'بازرسی'}</td>
                                            <td>{log.description}</td>
                                            <td>{formatCurrency(log.cost)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr className="table-empty-row">
                                        <td colSpan={4}>هنوز گزارشی برای این دارایی ثبت نشده است.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </Modal>
    );
};