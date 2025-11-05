import React, { useMemo } from 'react';
import { Contact, SalesOrder, Purchase, Payment } from '../../types';
import { formatDate, formatCurrency } from '../../utils/helpers';
import { KpiCard, Modal, StatusBadge } from '../common';

interface ContactDetailModalProps {
    contact: Contact;
    db: any;
    onClose: () => void;
}

export const ContactDetailModal = ({ contact, db, onClose }: ContactDetailModalProps) => {
    const isCustomer = contact.type === 'customer';
    
    const transactions = useMemo(() => {
        if (isCustomer) {
            return db.salesOrders.filter((o: SalesOrder) => o.customerId === contact.id)
                .sort((a:SalesOrder, b:SalesOrder) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
        } else {
            return db.purchases.filter((p: Purchase) => p.supplierId === contact.id)
                .sort((a:Purchase, b:Purchase) => new Date(b.purchaseDate).getTime() - new Date(a.purchaseDate).getTime());
        }
    }, [contact, db, isCustomer]);

    const kpis = useMemo(() => {
        if (isCustomer) {
            const totalOrdersValue = transactions.reduce((total: number, order: SalesOrder) => 
                total + order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0), 0);
            const totalPaid = transactions.reduce((total: number, order: SalesOrder) => 
                total + db.payments.filter((p: Payment) => p.salesOrderId === order.id).reduce((sum: number, p: Payment) => sum + p.amount, 0), 0);
            return {
                count: transactions.length,
                totalValue: totalOrdersValue,
                debt: totalOrdersValue - totalPaid
            };
        } else {
             const totalPurchasesValue = transactions.reduce((total: number, purchase: Purchase) => 
                total + purchase.items.reduce((sum, item) => sum + item.quantity * item.cost, 0), 0);
            return {
                count: transactions.length,
                totalValue: totalPurchasesValue,
            }
        }
    }, [contact, db, isCustomer, transactions]);

    return (
        <Modal title={`جزئیات مخاطب: ${contact.name}`} onClose={onClose} size="xl">
            <div className="grid grid-cols-3">
                <div className="col-span-1 card">
                    <h4>اطلاعات تماس</h4>
                    <p><strong>تلفن:</strong> {contact.phone || '-'}</p>
                    <p><strong>ایمیل:</strong> {contact.email || '-'}</p>
                    <p><strong>آدرس:</strong> {contact.address || '-'}</p>
                    <hr className="my-4"/>
                    <h4>یادداشت‌ها</h4>
                    <p>{contact.notes || 'یادداشتی ثبت نشده.'}</p>
                </div>
                <div className="col-span-2">
                     <div className="grid grid-cols-3">
                        <KpiCard label={isCustomer ? "تعداد سفارشات" : "تعداد خریدها"} value={kpis.count.toString()} icon="receipt_long"/>
                        <KpiCard label={isCustomer ? "حجم کل فروش" : "حجم کل خرید"} value={formatCurrency(kpis.totalValue)} icon="payments"/>
                        {isCustomer && <KpiCard label="بدهی باقی‌مانده" value={formatCurrency(kpis.debt)} icon="account_balance_wallet"/>}
                    </div>
                     <div className="card mt-4">
                        <h4>تاریخچه تراکنش‌ها</h4>
                        <div className="table-wrapper" style={{maxHeight: '300px'}}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>شناسه</th>
                                        <th>تاریخ</th>
                                        <th>مبلغ کل</th>
                                        {isCustomer && <th>وضعیت پرداخت</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {transactions.length > 0 ? (
                                        transactions.map((tx: any) => {
                                            const total = isCustomer 
                                                ? tx.items.reduce((sum: number, i: any) => sum + i.quantity * i.salePrice, 0)
                                                : tx.items.reduce((sum: number, i: any) => sum + i.quantity * i.cost, 0);
                                            return (
                                                <tr key={tx.id}>
                                                    <td>{tx.id.slice(-6)}</td>
                                                    <td>{formatDate(isCustomer ? tx.orderDate : tx.purchaseDate)}</td>
                                                    <td>{formatCurrency(total)}</td>
                                                    {isCustomer && <td><StatusBadge type={tx.paymentStatus}/></td>}
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr className="table-empty-row">
                                            <td colSpan={isCustomer ? 4 : 3}>هیچ تراکنشی برای این مخاطب یافت نشد.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                     </div>
                </div>
            </div>
        </Modal>
    );
};