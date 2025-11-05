import React, { useMemo } from 'react';
import { Modal } from '../common';
import { SalesOrder, Expense, SalaryPayment, Contact, Employee } from '../../types';
import { formatDate, formatCurrency } from '../../utils/helpers';

interface PnlDrillDownModalProps {
    data: {
        type: 'revenue' | 'cogs' | 'expenses' | 'salaries';
        startDate: string;
        endDate: string;
    };
    db: any;
    onClose: () => void;
}

const titles = {
    revenue: 'جزئیات درآمد فروش',
    cogs: 'جزئیات بهای تمام شده کالا',
    expenses: 'جزئیات هزینه‌های عمومی',
    salaries: 'جزئیات حقوق پرداخت شده'
};

export const PnlDrillDownModal = ({ data, db, onClose }: PnlDrillDownModalProps) => {
    const { type, startDate, endDate } = data;

    const content = useMemo(() => {
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        if (type === 'revenue' || type === 'cogs') {
            const fulfilledOrders = db.salesOrders.filter((o: SalesOrder) => {
                const orderDate = new Date(o.orderDate);
                return o.fulfillmentStatus === 'fulfilled' && orderDate >= start && orderDate <= end;
            });

            return (
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>شماره سفارش</th>
                                <th>مشتری</th>
                                <th>تاریخ</th>
                                <th>درآمد</th>
                                <th>COGS</th>
                                <th>سود ناخالص</th>
                            </tr>
                        </thead>
                        <tbody>
                            {fulfilledOrders.map((order: SalesOrder) => {
                                const customer = db.contacts.find((c: Contact) => c.id === order.customerId);
                                const revenue = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);
                                const profit = revenue - order.costOfGoodsSold;
                                return (
                                    <tr key={order.id}>
                                        <td>#{order.id.slice(-6)}</td>
                                        <td>{customer?.name || 'N/A'}</td>
                                        <td>{formatDate(order.orderDate)}</td>
                                        <td>{formatCurrency(revenue)}</td>
                                        <td>{formatCurrency(order.costOfGoodsSold)}</td>
                                        <td className={profit >= 0 ? 'text-success' : 'text-danger'}>{formatCurrency(profit)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            );
        }

        if (type === 'expenses') {
            const expenses = db.expenses.filter((e: Expense) => {
                const expenseDate = new Date(e.date);
                return expenseDate >= start && expenseDate <= end;
            });
            return (
                <div className="table-wrapper">
                    <table>
                        <thead><tr><th>شرح</th><th>تاریخ</th><th>مبلغ</th></tr></thead>
                        <tbody>
                            {expenses.map((expense: Expense) => (
                                <tr key={expense.id}>
                                    <td>{expense.description}</td>
                                    <td>{formatDate(expense.date)}</td>
                                    <td>{formatCurrency(expense.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        }

        if (type === 'salaries') {
            const payments: any[] = [];
            db.salaryPayments.forEach((sp: SalaryPayment) => {
                (sp.installments || []).forEach((inst, index) => {
                    const instDate = new Date(inst.date);
                    if (instDate >= start && instDate <= end) {
                        const employee = db.employees.find((e: Employee) => e.id === sp.employeeId);
                        payments.push({
                            id: `${sp.id}-${index}`,
                            employeeName: employee?.name || 'N/A',
                            date: inst.date,
                            amount: inst.amount
                        });
                    }
                });
            });
            return (
                 <div className="table-wrapper">
                    <table>
                        <thead><tr><th>کارمند</th><th>تاریخ پرداخت</th><th>مبلغ</th></tr></thead>
                        <tbody>
                            {payments.map(p => (
                                <tr key={p.id}>
                                    <td>{p.employeeName}</td>
                                    <td>{formatDate(p.date)}</td>
                                    <td>{formatCurrency(p.amount)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            );
        }

        return null;

    }, [type, startDate, endDate, db]);


    return (
        <Modal title={titles[type]} onClose={onClose} size="lg">
            <p className="text-light">نمایش جزئیات برای دوره: {formatDate(startDate)} تا {formatDate(endDate)}</p>
            {content}
             <div className="modal-footer">
                <button type="button" className="btn btn-primary" onClick={onClose}>بستن</button>
            </div>
        </Modal>
    );
};
