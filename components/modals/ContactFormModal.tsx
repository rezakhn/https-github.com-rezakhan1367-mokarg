import React, { useState } from 'react';
import { Contact } from '../../types';
import { Modal } from '../common';

interface ContactFormModalProps {
    contact?: Contact | null;
    onSave: (contact: Contact) => void;
    onClose: () => void;
}

export const ContactFormModal = ({ contact, onSave, onClose }: ContactFormModalProps) => {
    const [formData, setFormData] = useState(contact || { name: '', type: 'customer', phone: '', email: '', address: '', notes: '' });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData as Contact);
    };

    return (
        <Modal title={contact ? "ویرایش مخاطب" : "افزودن مخاطب"} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>نام</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} required />
                </div>
                <div className="form-group">
                    <label>نوع</label>
                    <select name="type" value={formData.type} onChange={handleChange}>
                        <option value="customer">مشتری</option>
                        <option value="supplier">تامین‌کننده</option>
                    </select>
                </div>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>تلفن</label>
                        <input type="tel" name="phone" value={formData.phone} onChange={handleChange} />
                    </div>
                    <div className="form-group">
                        <label>ایمیل</label>
                        <input type="email" name="email" value={formData.email} onChange={handleChange} />
                    </div>
                </div>
                <div className="form-group">
                    <label>آدرس</label>
                    <textarea name="address" value={formData.address} onChange={handleChange}></textarea>
                </div>
                <div className="form-group">
                    <label>یادداشت</label>
                    <textarea name="notes" value={formData.notes} onChange={handleChange}></textarea>
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ذخیره</button>
                </div>
            </form>
        </Modal>
    );
};