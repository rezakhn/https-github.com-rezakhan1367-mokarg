import React, { useState } from 'react';
import { InventoryItem } from '../../types';
import { Modal } from '../common';

interface InventoryItemFormModalProps {
    item?: InventoryItem | null;
    onSave: (item: InventoryItem) => void;
    onClose: () => void;
}

export const InventoryItemFormModal = ({ item, onSave, onClose }: InventoryItemFormModalProps) => {
    const [formData, setFormData] = useState(item || { name: '', type: 'raw', quantity: 0, averageCost: 0, stockThreshold: 10 });
    const isNew = !item?.id;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as InventoryItem);
    };

    return (
        <Modal title={item ? "ویرایش کالا" : "افزودن کالای جدید"} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>نام کالا</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required />
                </div>
                <div className="form-group">
                    <label>نوع</label>
                    <select name="type" value={formData.type} onChange={handleChange}>
                        <option value="raw">ماده اولیه</option>
                        <option value="assembled">قطعه مونتاژی</option>
                        <option value="product">محصول نهایی</option>
                    </select>
                </div>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>موجودی اولیه</label>
                        <input type="number" name="quantity" value={formData.quantity} onChange={handleChange} required disabled={!isNew} />
                    </div>
                     <div className="form-group">
                        <label>هزینه اولیه (واحد)</label>
                        <input type="number" name="averageCost" value={formData.averageCost} onChange={handleChange} required disabled={!isNew} />
                    </div>
                </div>
                <div className="form-group">
                    <label>حد آستانه موجودی (برای هشدار)</label>
                    <input type="number" name="stockThreshold" value={formData.stockThreshold} onChange={handleChange} required />
                </div>

                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
            </form>
        </Modal>
    );
};