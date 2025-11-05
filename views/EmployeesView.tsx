import React from 'react';
import { Employee, WorkLog } from '../types';
import { formatCurrency } from '../utils/helpers';

interface EmployeesViewProps {
    db: any;
    setModal: (modal: any) => void;
    onDelete: (id: string) => void;
}

export const EmployeesView = ({ db, setModal, onDelete }: EmployeesViewProps) => {

    const handleOpenWorkLogModal = (employee: Employee) => {
        const todayStr = new Date().toISOString().split('T')[0];
        const todayLog = db.workLogs.find((wl: WorkLog) => wl.employeeId === employee.id && wl.date === todayStr);
        setModal({ type: 'workLogForm', data: { employee, workLog: todayLog } });
    };

    if (db.employees.length === 0) {
        return (
            <div className="empty-state">
                <span className="icon">group_add</span>
                <h3>هنوز کارمندی ثبت نشده است</h3>
                <p>برای شروع، اولین کارمند خود را اضافه کنید تا بتوانید کارکرد و حقوق او را مدیریت کنید.</p>
                <button className="btn btn-primary" onClick={() => setModal({ type: 'employeeForm', data: null })}>
                    <span className="icon">add</span> افزودن اولین کارمند
                </button>
            </div>
        );
    }

    return (
        <>
            <div className="card">
                <div className="d-flex justify-content-end mb-4">
                    <button className="btn btn-primary" onClick={() => setModal({type: 'employeeForm'})}>
                        <span className="icon">add</span> افزودن کارمند
                    </button>
                </div>
                <div className="table-wrapper">
                    <table>
                        <thead>
                            <tr>
                                <th>نام</th>
                                <th>موقعیت شغلی</th>
                                <th>نوع پرداخت</th>
                                <th>نرخ دستمزد</th>
                                <th>عملیات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {db.employees.map((employee: Employee) => (
                                <tr key={employee.id}>
                                    <td>{employee.name}</td>
                                    <td>{employee.position}</td>
                                    <td>{employee.paymentType === 'daily' ? 'روزمزد' : 'ساعتی'}</td>
                                    <td>{formatCurrency(employee.wageRate)}</td>
                                    <td>
                                        <button className="btn btn-sm" title="ثبت کارکرد روز" onClick={() => handleOpenWorkLogModal(employee)}><span className="icon">add_task</span></button>
                                        <button className="btn btn-sm" title="تقویم کارکرد" onClick={() => setModal({ type: 'workLogCalendar', data: employee })}><span className="icon">calendar_month</span></button>
                                        <button className="btn btn-sm" title="تاریخچه حقوق" onClick={() => setModal({ type: 'salaryHistory', data: employee })}><span className="icon">history</span></button>
                                        <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({ type: 'employeeForm', data: employee })}><span className="icon">edit</span></button>
                                        <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({ type: 'confirmDelete', data: { item: employee, collection: 'employees' } })}><span className="icon">delete</span></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
};