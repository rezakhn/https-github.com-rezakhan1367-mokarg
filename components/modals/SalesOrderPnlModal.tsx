import React, { useMemo } from 'react';
import { SalesOrder, Contact, Product } from '../../types';
import { formatCurrency, calculateRecipeCost } from '../../utils/helpers';
import { Modal, StatusBadge } from '../common';

interface SalesOrderPnlModalProps {
    order: SalesOrder;
    db: any;
    onClose: () => void;
}

export const SalesOrderPnlModal = ({ order, db, onClose }: SalesOrderPnlModalProps) => {
    const customer = db.contacts.find((c: Contact) => c.id === order.customerId);

    const pnlData = useMemo(() => {
        const isFulfilled = order.fulfillmentStatus === 'fulfilled';

        const revenue = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);

        const cogs = isFulfilled 
            ? order.costOfGoodsSold 
            : order.items.reduce((totalCost, orderItem) => {
                const product = db.products.find((p: Product) => p.id === orderItem.productId);
                if (product) {
                    return totalCost + calculateRecipeCost(product.recipe, db.parts, db.inventoryItems) * orderItem.quantity;
                }
                return totalCost;
            }, 0);

        const grossProfit = revenue - cogs;
        const margin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;

        return { revenue, cogs, grossProfit, margin, isFulfilled };
    }, [order, db]);

    return (
        <Modal title={`صورت سود و زیان سفارش #${order.id.slice(-6)}`} onClose={onClose}>
            <div className="order-pnl-modal-content">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <div>
                        <h4 style={{marginBottom: 0}}>{customer?.name || 'مشتری نامشخص'}</h4>
                        <p className="text-light">وضعیت سفارش: <StatusBadge type={order.fulfillmentStatus} /></p>
                    </div>
                    <div className="text-left">
                        <div className="fw-bold" style={{fontSize: '22px'}}>
                            {formatCurrency(pnlData.grossProfit)}
                        </div>
                        <div className="text-light">سود ناخالص</div>
                    </div>
                </div>

                {!pnlData.isFulfilled && (
                    <div className="alerts-panel" style={{backgroundColor: 'var(--primary-color-translucent)', borderColor: 'var(--primary-color)'}}>
                        <h3 style={{color: 'var(--primary-color)'}}><span className="icon">info</span>توجه</h3>
                        <p style={{marginBottom: 0}}>این سفارش هنوز آماده‌سازی نشده است. بهای تمام شده کالا (COGS) یک **تخمین** بر اساس هزینه‌های فعلی است. مقدار دقیق پس از آماده‌سازی نهایی محاسبه خواهد شد.</p>
                    </div>
                )}
                
                <div className="pnl-report">
                    <div className="table-wrapper">
                        <table>
                            <tbody>
                                <tr>
                                    <td>درآمد فروش</td>
                                    <td style={{ textAlign: "left" }}>{formatCurrency(pnlData.revenue)}</td>
                                </tr>
                                <tr>
                                    <td>بهای تمام شده کالا (COGS)</td>
                                    <td style={{ textAlign: "left" }} className="text-danger">({formatCurrency(pnlData.cogs)})</td>
                                </tr>
                                <tr className="fw-bold" style={{ borderTop: '2px solid var(--border-color)' }}>
                                    <td>سود ناخالص</td>
                                    <td style={{ textAlign: "left" }} className={pnlData.grossProfit >= 0 ? 'text-success' : 'text-danger'}>
                                        {formatCurrency(pnlData.grossProfit)}
                                    </td>
                                </tr>
                                <tr>
                                    <td>حاشیه سود ناخالص</td>
                                    <td style={{ textAlign: "left" }} className={pnlData.margin >= 0 ? 'text-success' : 'text-danger'}>
                                        {pnlData.margin.toFixed(1)}%
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
                {order.notes && (
                    <div className="mt-4">
                        <h4 style={{marginBottom: '8px'}}>یادداشت‌ها</h4>
                        <p style={{
                            whiteSpace: 'pre-wrap',
                            marginBottom: 0,
                            backgroundColor: 'var(--background-color)',
                            padding: '12px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)'
                        }}>{order.notes}</p>
                    </div>
                )}
                 <div className="modal-footer">
                    <button type="button" className="btn btn-primary" onClick={onClose}>بستن</button>
                </div>
            </div>
        </Modal>
    );
};