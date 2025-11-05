import React, { useState } from 'react';
import { SalesOrder, Contact, Product } from '../../types';
import { Modal, ShamsiDatePicker } from '../common';

interface SalesOrderFormModalProps {
    order?: SalesOrder | null;
    customers: Contact[];
    products: Product[];
    onSave: (order: SalesOrder) => void;
    onClose: () => void;
}

export const SalesOrderFormModal = ({ order, customers, products, onSave, onClose }: SalesOrderFormModalProps) => {
    const [formData, setFormData] = useState(order || {
        customerId: '',
        orderDate: new Date().toISOString().split('T')[0],
        items: [{ productId: '', quantity: 1, salePrice: 0 }],
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        deliveryStatus: 'undelivered',
        notes: '',
    });
    const isNew = !order?.id;

    const handleItemChange = (index: number, field: string, value: any) => {
        setFormData(currentData => {
            const newItems = [...currentData.items];
            const originalItem = newItems[index];
            
            let updatedItem;
            if (field === 'productId') {
                const product = products.find(p => p.id === value);
                updatedItem = { ...originalItem, productId: value, salePrice: product?.salePrice || 0 };
            } else {
                updatedItem = { ...originalItem, [field]: value };
            }
            
            newItems[index] = updatedItem;
            return { ...currentData, items: newItems };
        });
    };

    const addItem = () => setFormData({ ...formData, items: [...formData.items, { productId: '', quantity: 1, salePrice: 0 }] });
    const removeItem = (index: number) => setFormData({ ...formData, items: formData.items.filter((_, i) => i !== index) });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as SalesOrder);
    };

    const total = formData.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);

    return (
        <Modal title={order ? "ویرایش سفارش" : "ثبت سفارش جدید"} onClose={onClose} size="lg">
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>مشتری</label>
                        <select name="customerId" value={formData.customerId} onChange={(e) => setFormData({ ...formData, customerId: e.target.value })} required disabled={!isNew}>
                            <option value="">انتخاب مشتری</option>
                            {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label>تاریخ سفارش</label>
                        <ShamsiDatePicker value={formData.orderDate} onChange={date => setFormData({ ...formData, orderDate: date })} />
                    </div>
                </div>
                <hr style={{margin: '16px 0'}} />
                <h4>اقلام سفارش</h4>
                {formData.items.map((item, index) => (
                    <div key={index} className="grid" style={{ gridTemplateColumns: '3fr 1fr 2fr 1fr', alignItems: 'flex-end', gap: '8px', marginBottom: '8px' }}>
                        <select value={item.productId} onChange={e => handleItemChange(index, 'productId', e.target.value)} required>
                            <option value="">انتخاب محصول</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        <input type="number" placeholder="تعداد" value={item.quantity} onChange={e => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 1)} min="1" required />
                        <input type="number" placeholder="قیمت واحد" value={item.salePrice} onChange={e => handleItemChange(index, 'salePrice', parseFloat(e.target.value) || 0)} required />
                        <button type="button" className="btn btn-danger btn-sm" title="حذف سطر" onClick={() => removeItem(index)}><span className="icon">delete</span></button>
                    </div>
                ))}
                <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}><span className="icon">add</span> افزودن سطر</button>
                <div style={{textAlign: 'left', fontWeight: 'bold', marginTop: '16px'}}>مبلغ کل: {total.toLocaleString('fa-IR')} ریال</div>
                <hr style={{margin: '16px 0'}} />
                 <div className="form-group">
                    <label>یادداشت‌های سفارش</label>
                    <textarea 
                        name="notes" 
                        value={formData.notes || ''} 
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="جزئیات خاص یا نکات مربوط به این سفارش..."
                    ></textarea>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
            </form>
        </Modal>
    );
};