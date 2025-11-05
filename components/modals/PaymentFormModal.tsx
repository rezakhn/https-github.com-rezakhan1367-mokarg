import React, { useState } from 'react';
import { SalesOrder, Payment } from '../../types';
import { Modal, ShamsiDatePicker } from '../common';

interface PaymentFormModalProps {
    order: SalesOrder;
    onSave: (payment: Payment) => void;
    onClose: () => void;
}

export const PaymentFormModal = ({ order, onSave, onClose }: PaymentFormModalProps) => {
    const [formData, setFormData] = useState({
        salesOrderId: order.id,
        paymentDate: new Date().toISOString().split('T')[0],
        amount: 0,
        method: 'کارت‌خوان'
    });
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as Payment);
    };

    return (
        <Modal title={`ثبت پرداخت برای سفارش ${order.id.slice(-6)}`} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>مبلغ</label>
                        <input type="number" value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})} required/>
                    </div>
                    <div className="form-group">
                        <label>تاریخ پرداخت</label>
                        <ShamsiDatePicker value={formData.paymentDate} onChange={date => setFormData({...formData, paymentDate: date})} />
                    </div>
                </div>
                <div className="form-group">
                    <label>روش پرداخت</label>
                    <select value={formData.method} onChange={e => setFormData({...formData, method: e.target.value})}>
                        <option>کارت‌خوان</option>
                        <option>نقدی</option>
                        <option>انتقال بانکی</option>
                    </select>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ثبت پرداخت</button>
                </div>
            </form>
        </Modal>
    );
};