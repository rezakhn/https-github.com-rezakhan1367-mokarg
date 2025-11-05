import React, { useState, useEffect } from 'react';
import { Employee, WorkLog } from '../../types';
import { Modal, ShamsiDatePicker } from '../common';

interface WorkLogFormModalProps {
    employee: Employee;
    workLog?: WorkLog | null; // For editing existing log
    onSave: (log: WorkLog) => void;
    onClose: () => void;
}

export const WorkLogFormModal = ({ employee, workLog, onSave, onClose }: WorkLogFormModalProps) => {
    const [formData, setFormData] = useState({
        date: workLog?.date || new Date().toISOString().split('T')[0],
        hoursWorked: workLog?.hoursWorked || 0,
        overtimeHours: workLog?.overtimeHours || 0,
    });

    useEffect(() => {
        if (workLog) {
            setFormData({
                date: workLog.date,
                hoursWorked: workLog.hoursWorked,
                overtimeHours: workLog.overtimeHours,
            });
        }
    }, [workLog]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    };

    const handleDateChange = (date: string) => {
        setFormData(prev => ({ ...prev, date }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // The id will be generated or handled by the parent onSave function
        const logToSave: WorkLog = {
            ...(workLog || { id: '', employeeId: employee.id }),
            ...formData,
        };
        onSave(logToSave);
    };

    return (
        <Modal title={`ثبت کارکرد برای ${employee.name}`} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>تاریخ</label>
                    <ShamsiDatePicker value={formData.date} onChange={handleDateChange} />
                </div>
                <div className="grid grid-cols-2">
                    <div className="form-group">
                        <label>ساعات کاری عادی</label>
                        <input
                            type="number"
                            name="hoursWorked"
                            value={formData.hoursWorked}
                            onChange={handleChange}
                            min="0"
                            step="0.5"
                        />
                    </div>
                    <div className="form-group">
                        <label>ساعات اضافه‌کاری</label>
                        <input
                            type="number"
                            name="overtimeHours"
                            value={formData.overtimeHours}
                            onChange={handleChange}
                            min="0"
                            step="0.5"
                        />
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
