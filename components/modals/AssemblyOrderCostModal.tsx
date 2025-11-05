import React, { useState } from 'react';
import { AssemblyOrder } from '../../types';
import { Modal } from '../common';
import { formatCurrency } from '../../utils/helpers';

interface AssemblyOrderCostModalProps {
    order: AssemblyOrder;
    onSave: (orderId: string, costs: { description: string, amount: number }[]) => void;
    onClose: () => void;
}

export const AssemblyOrderCostModal = ({ order, onSave, onClose }: AssemblyOrderCostModalProps) => {
    const [costs, setCosts] = useState(order.additionalCosts || []);
    const [newCost, setNewCost] = useState({ description: '', amount: '' });

    const handleAddCost = () => {
        const amount = parseFloat(newCost.amount);
        if (newCost.description && !isNaN(amount) && amount > 0) {
            setCosts([...costs, { description: newCost.description, amount }]);
            setNewCost({ description: '', amount: '' });
        }
    };

    const handleRemoveCost = (index: number) => {
        setCosts(costs.filter((_, i) => i !== index));
    };

    const handleSubmit = () => {
        onSave(order.id, costs);
    };

    const totalCost = costs.reduce((sum, cost) => sum + cost.amount, 0);

    return (
        <Modal title={`هزینه‌های اضافی دستور مونتاژ ${order.id.slice(-6)}`} onClose={onClose}>
            <div>
                <h4>هزینه‌های ثبت شده</h4>
                {costs.length > 0 ? (
                    <ul className="activity-list">
                        {costs.map((cost, index) => (
                            <li key={index}>
                                <span>{cost.description}: {formatCurrency(cost.amount)}</span>
                                <button className="btn btn-sm btn-danger" title="حذف هزینه" onClick={() => handleRemoveCost(index)}><span className="icon">delete</span></button>
                            </li>
                        ))}
                    </ul>
                ) : <p>هیچ هزینه اضافی ثبت نشده است.</p>}
                <p className="fw-bold mt-4">جمع کل: {formatCurrency(totalCost)}</p>
                <hr style={{ margin: '24px 0' }} />
                <h4>افزودن هزینه جدید</h4>
                <div className="grid grid-cols-3 align-items-end gap-2">
                    <div className="form-group col-span-2">
                        <label>شرح (مانند هزینه کارگر)</label>
                        <input type="text" value={newCost.description} onChange={e => setNewCost({ ...newCost, description: e.target.value })} />
                    </div>
                    <div className="form-group">
                        <label>مبلغ</label>
                        <input type="text" inputMode="decimal" value={newCost.amount} onChange={e => setNewCost({ ...newCost, amount: e.target.value })} />
                    </div>
                     <button type="button" className="btn btn-secondary mb-4" onClick={handleAddCost}>
                        <span className="icon">add</span> افزودن
                    </button>
                </div>
               
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="button" className="btn btn-primary" onClick={handleSubmit}>ذخیره هزینه‌ها</button>
                </div>
            </div>
        </Modal>
    );
};