import React, { useState } from 'react';
import { Expense } from '../../types';
import { Modal, ShamsiDatePicker } from '../common';

interface ExpenseFormModalProps {
    expense?: Expense | null;
    onSave: (expense: Expense) => void;
    onClose: () => void;
}

export const ExpenseFormModal = ({ expense, onSave, onClose }: ExpenseFormModalProps) => {
    const [formData, setFormData] = useState(expense || { description: '', amount: 0, date: new Date().toISOString().split('T')[0] });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as Expense);
    };

    return (
        <Modal title={expense ? "ویرایش هزینه" : "ثبت هزینه جدید"} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>شرح</label>
                    <input type="text" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} required/>
                </div>
                 <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>مبلغ</label>
                        <input type="number" value={formData.amount} onChange={e => setFormData({...formData, amount: parseFloat(e.target.value)})} required/>
                    </div>
                    <div className="form-group">
                        <label>تاریخ</label>
                        <ShamsiDatePicker value={formData.date} onChange={date => setFormData({...formData, date: date})} />
                    </div>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
            </form>
        </Modal>
    );
};