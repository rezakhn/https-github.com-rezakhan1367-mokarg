import React, { useState } from 'react';
import { Asset } from '../../types';
import { Modal, ShamsiDatePicker } from '../common';

interface AssetFormModalProps {
    asset?: Asset | null;
    onSave: (asset: Asset) => void;
    onClose: () => void;
}

export const AssetFormModal = ({ asset, onSave, onClose }: AssetFormModalProps) => {
    const [formData, setFormData] = useState(asset || {
        name: '',
        purchaseDate: new Date().toISOString().split('T')[0],
        purchaseCost: 0,
        serialNumber: '',
        location: '',
        status: 'active'
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as Asset);
    };

    return (
        <Modal title={asset ? "ویرایش دارایی" : "افزودن دارایی"} onClose={onClose} size="lg">
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>نام دارایی</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required />
                </div>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>تاریخ خرید</label>
                        <ShamsiDatePicker value={formData.purchaseDate} onChange={date => setFormData({...formData, purchaseDate: date})} />
                    </div>
                    <div className="form-group">
                        <label>هزینه خرید</label>
                        <input type="number" name="purchaseCost" value={formData.purchaseCost} onChange={handleChange} required />
                    </div>
                </div>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>شماره سریال</label>
                        <input type="text" name="serialNumber" value={formData.serialNumber} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label>مکان</label>
                        <input type="text" name="location" value={formData.location} onChange={handleChange} />
                    </div>
                </div>
                <div className="form-group">
                    <label>وضعیت</label>
                    <select name="status" value={formData.status} onChange={handleChange}>
                        <option value="active">فعال</option>
                        <option value="in_repair">در حال تعمیر</option>
                        <option value="decommissioned">از کار افتاده</option>
                    </select>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
            </form>
        </Modal>
    );
};