import React from 'react';
import { InventoryItem, InventoryTransaction } from '../../types';
import { formatDate, formatCurrency } from '../../utils/helpers';
import { Modal } from '../common';

interface InventoryLedgerModalProps {
    item: InventoryItem;
    transactions: InventoryTransaction[];
    onClose: () => void;
}

export const InventoryLedgerModal = ({ item, transactions, onClose }: InventoryLedgerModalProps) => {
    return (
        <Modal title={`کاردکس کالا: ${item.name}`} onClose={onClose} size="lg">
            <div className="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>تاریخ</th>
                            <th>نوع تراکنش</th>
                            <th>تغییر</th>
                            <th>هزینه/ارزش</th>
                            <th>شناسه مرتبط</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions.length > 0 ? (
                            transactions.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(t => (
                                <tr key={t.id}>
                                    <td>{formatDate(t.date)}</td>
                                    <td>{t.type}</td>
                                    <td className={t.quantityChange > 0 ? 'text-success' : 'text-danger'}>{t.quantityChange}</td>
                                    <td>{formatCurrency(t.costContext)}</td>
                                    <td>{t.relatedId?.slice(-4) || '-'}</td>
                                </tr>
                            ))
                        ) : (
                            <tr className="table-empty-row">
                                <td colSpan={5}>هیچ تراکنشی برای این کالا ثبت نشده است.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </Modal>
    );
};