import React, { useState } from 'react';
import { Purchase, Contact, InventoryItem } from '../../types';
import { Modal, ShamsiDatePicker } from '../common';

interface PurchaseFormModalProps {
    purchase?: Purchase | null;
    suppliers: Contact[];
    inventoryItems: InventoryItem[];
    onSave: (purchase: Purchase) => void;
    onClose: () => void;
}

export const PurchaseFormModal = ({ purchase, suppliers, inventoryItems, onSave, onClose }: PurchaseFormModalProps) => {
    const [formData, setFormData] = useState(purchase || { supplierId: '', purchaseDate: new Date().toISOString().split('T')[0], items: [{ inventoryItemId: '', quantity: 1, cost: 0 }] });
    const isNew = !purchase?.id;

    const handleItemChange = (index: number, field: string, value: any) => {
        const newItems = [...formData.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setFormData({ ...formData, items: newItems });
    };

    const addItem = () => setFormData({ ...formData, items: [...formData.items, { inventoryItemId: '', quantity: 1, cost: 0 }] });
    const removeItem = (index: number) => setFormData({ ...formData, items: formData.items.filter((_, i) => i !== index) });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as Purchase);
    };

    return (
        <Modal title={purchase ? "مشاهده خرید" : "ثبت خرید جدید"} onClose={onClose} size="lg">
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>تامین‌کننده</label>
                        <select name="supplierId" value={formData.supplierId} onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })} required disabled={!isNew}>
                            <option value="">انتخاب کنید</option>
                            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>تاریخ خرید</label>
                        <ShamsiDatePicker value={formData.purchaseDate} onChange={date => setFormData({ ...formData, purchaseDate: date })} />
                    </div>
                </div>
                <hr style={{margin: '16px 0'}} />
                <h4>اقلام خرید</h4>
                {formData.items.map((item, index) => (
                    <div key={index} className="grid" style={{ gridTemplateColumns: '3fr 1fr 2fr 1fr', alignItems: 'flex-end', gap: '8px', marginBottom: '8px' }}>
                        <div className="form-group" style={{marginBottom: 0}}>
                            {index === 0 && <label>کالا</label>}
                            <select value={item.inventoryItemId} onChange={e => handleItemChange(index, 'inventoryItemId', e.target.value)} required disabled={!isNew}>
                                <option value="">انتخاب کالا</option>
                                {inventoryItems.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                            </select>
                        </div>
                        <div className="form-group" style={{marginBottom: 0}}>
                            {index === 0 && <label>تعداد</label>}
                            <input type="number" placeholder="تعداد" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value))} min="1" required disabled={!isNew} />
                        </div>
                        <div className="form-group" style={{marginBottom: 0}}>
                             {index === 0 && <label>هزینه واحد</label>}
                            <input type="number" placeholder="هزینه واحد" value={item.cost} onChange={e => handleItemChange(index, 'cost', parseFloat(e.target.value))} required disabled={!isNew} />
                        </div>
                        {isNew && <button type="button" className="btn btn-danger btn-sm" title="حذف سطر" onClick={() => removeItem(index)}><span className="icon">delete</span></button>}
                    </div>
                ))}
                {isNew && <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}><span className="icon">add</span> افزودن سطر</button>}
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>بستن</button>
                    {isNew && <button type="submit" className="btn btn-primary">ذخیره</button>}
                </div>
            </form>
        </Modal>
    );
};