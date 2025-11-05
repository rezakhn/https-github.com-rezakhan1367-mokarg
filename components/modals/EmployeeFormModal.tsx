import React, { useState } from 'react';
import { Employee } from '../../types';
import { Modal } from '../common';

interface EmployeeFormModalProps {
    employee?: Employee | null;
    onSave: (employee: Employee) => void;
    onClose: () => void;
}

export const EmployeeFormModal = ({ employee, onSave, onClose }: EmployeeFormModalProps) => {
    const [formData, setFormData] = useState(employee || { name: '', position: '', paymentType: 'daily', wageRate: 0, overtimeRate: 0 });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const val = e.target.type === 'number' ? parseFloat(value) : value;
        setFormData(prev => ({ ...prev, [name]: val }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as Employee);
    };

    return (
        <Modal title={employee ? "ویرایش کارمند" : "افزودن کارمند"} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>نام</label>
                        <input type="text" name="name" value={formData.name} onChange={handleChange} required />
                    </div>
                     <div className="form-group">
                        <label>موقعیت شغلی</label>
                        <input type="text" name="position" value={formData.position} onChange={handleChange} required />
                    </div>
                </div>
                 <div className="form-group">
                    <label>نوع پرداخت</label>
                    <select name="paymentType" value={formData.paymentType} onChange={handleChange}>
                        <option value="daily">روزمزد</option>
                        <option value="hourly">ساعتی</option>
                    </select>
                </div>
                 <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>نرخ دستمزد (روزانه/ساعتی)</label>
                        <input type="number" name="wageRate" value={formData.wageRate} onChange={handleChange} required />
                    </div>
                     <div className="form-group">
                        <label>نرخ اضافه‌کاری (ساعتی)</label>
                        <input type="number" name="overtimeRate" value={formData.overtimeRate} onChange={handleChange} required />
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