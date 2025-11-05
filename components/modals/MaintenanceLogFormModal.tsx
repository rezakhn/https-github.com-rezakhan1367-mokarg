import React, { useState } from 'react';
import { MaintenanceLog } from '../../types';
import { Modal, ShamsiDatePicker } from '../common';

interface MaintenanceLogFormModalProps {
    assetId: string;
    onSave: (log: MaintenanceLog) => void;
    onClose: () => void;
}

export const MaintenanceLogFormModal = ({ assetId, onSave, onClose }: MaintenanceLogFormModalProps) => {
    const [formData, setFormData] = useState({
        assetId: assetId,
        date: new Date().toISOString().split('T')[0],
        type: 'scheduled',
        description: '',
        cost: 0
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as MaintenanceLog);
    };

    return (
        <Modal title="ثبت گزارش نگهداری" onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>تاریخ</label>
                        <ShamsiDatePicker value={formData.date} onChange={date => setFormData({...formData, date: date})} />
                    </div>
                    <div className="form-group">
                        <label>نوع</label>
                        <select name="type" value={formData.type} onChange={handleChange}>
                            <option value="scheduled">دوره‌ای</option>
                            <option value="repair">تعمیر</option>
                            <option value="inspection">بازرسی</option>
                        </select>
                    </div>
                </div>
                <div className="form-group">
                    <label>شرح</label>
                    <textarea name="description" value={formData.description} onChange={handleChange} required></textarea>
                </div>
                <div className="form-group">
                    <label>هزینه</label>
                    <input type="number" name="cost" value={formData.cost} onChange={handleChange} />
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
            </form>
        </Modal>
    );
};