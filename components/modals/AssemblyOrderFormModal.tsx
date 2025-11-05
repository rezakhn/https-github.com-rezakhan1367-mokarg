import React, { useState } from 'react';
import { Part } from '../../types';
import { Modal } from '../common';

interface AssemblyOrderFormModalProps {
    data?: { partId: string, quantity: number };
    onSave: (order: { partId: string, quantity: number }) => void;
    parts: Part[];
    onClose: () => void;
}

export const AssemblyOrderFormModal = ({ data, onSave, parts, onClose }: AssemblyOrderFormModalProps) => {
    const [formData, setFormData] = useState({ partId: data?.partId || '', quantity: data?.quantity || 1 });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <Modal title="دستور مونتاژ جدید" onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>قطعه مونتاژی</label>
                    <select value={formData.partId} onChange={e => setFormData({ ...formData, partId: e.target.value })} required>
                        <option value="">انتخاب قطعه</option>
                        {parts.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                </div>
                <div className="form-group">
                    <label>تعداد</label>
                    <input type="number" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: parseInt(e.target.value) })} min="1" required />
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={onClose}>انصراف</button>
                    <button type="submit" className="btn btn-primary">ثبت دستور</button>
                </div>
            </form>
        </Modal>
    );
};