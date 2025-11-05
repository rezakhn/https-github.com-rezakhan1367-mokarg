import React, { useState, useMemo } from 'react';
import { Employee, WorkLog, SalaryPayment } from '../../types';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { Modal, GroupedBarChart, ShamsiDatePicker } from '../common';

interface EmployeeSalaryHistoryModalProps {
    employee: Employee;
    workLogs: WorkLog[];
    salaryPayments: SalaryPayment[];
    onFinalize: (sp: any) => void;
    onAddInstallment: (id: string, inst: any) => void;
    onClose: () => void;
}

export const EmployeeSalaryHistoryModal = ({ employee, workLogs, salaryPayments, onFinalize, onAddInstallment, onClose }: EmployeeSalaryHistoryModalProps) => {
    const [installmentData, setInstallmentData] = useState<{ [key: string]: { amount: string, date: string } }>({});
    const [highlightedPaymentId, setHighlightedPaymentId] = useState<string | null>(null);
    
    const newPeriod = useMemo(() => {
        const lastPayment = salaryPayments.sort((a,b) => new Date(b.periodEndDate).getTime() - new Date(a.periodEndDate).getTime())[0];
        const lastPaymentDate = lastPayment ? new Date(lastPayment.periodEndDate) : new Date(0);
        
        const relevantLogs = workLogs.filter(wl => wl.employeeId === employee.id && new Date(wl.date) > lastPaymentDate);
        
        if (relevantLogs.length === 0) return null;
        
        const startDate = new Date(Math.min(...relevantLogs.map(wl => new Date(wl.date).getTime()))).toISOString().split('T')[0];
        const endDate = new Date(Math.max(...relevantLogs.map(wl => new Date(wl.date).getTime()))).toISOString().split('T')[0];
        
        let totalSalary = 0;
        const totalOvertime = relevantLogs.reduce((sum, log) => sum + log.overtimeHours, 0);

        if (employee.paymentType === 'daily') {
            const workDays = relevantLogs.filter(log => log.hoursWorked > 0).length;
            totalSalary = (workDays * employee.wageRate) + (totalOvertime * employee.overtimeRate);
        } else { // hourly
            const totalHours = relevantLogs.reduce((sum, log) => sum + log.hoursWorked, 0);
            totalSalary = (totalHours * employee.wageRate) + (totalOvertime * employee.overtimeRate);
        }

        return { startDate, endDate, totalSalary, logs: relevantLogs };
    }, [employee, workLogs, salaryPayments]);

    const chartData = useMemo(() => {
        if (!salaryPayments || salaryPayments.length === 0) return [];
        
        const sortedPayments = [...salaryPayments].sort((a, b) => new Date(a.periodStartDate).getTime() - new Date(b.periodStartDate).getTime());

        return sortedPayments.map(sp => ({
            label: new Date(sp.periodEndDate).toLocaleDateString('fa-IR', { year: 'numeric', month: 'short' }),
            values: [sp.totalSalary, sp.paidAmount]
        }));
    }, [salaryPayments]);

    const handleFinalize = () => {
        if(newPeriod) {
            onFinalize({
                employeeId: employee.id,
                periodStartDate: newPeriod.startDate,
                periodEndDate: newPeriod.endDate,
                totalSalary: newPeriod.totalSalary,
                paidAmount: 0,
                paymentDate: new Date().toISOString().split('T')[0],
                installments: []
            });
        }
    };
    
    const handleInstallmentChange = (paymentId: string, field: 'amount' | 'date', value: string) => {
        if (field === 'amount' && value && !/^\d*\.?\d*$/.test(value)) {
            return; // Allow only numbers and a single dot
        }

        setInstallmentData(prev => {
            const currentData = prev[paymentId] || { amount: '', date: new Date().toISOString().split('T')[0] };
            return {
                ...prev,
                [paymentId]: {
                    ...currentData,
                    [field]: value
                }
            };
        });
    };

    const handleAddInstallment = (paymentId: string) => {
        const data = installmentData[paymentId];
        const amount = parseFloat(data?.amount);
        if (data && !isNaN(amount) && amount > 0) {
            onAddInstallment(paymentId, { date: data.date, amount });
            setInstallmentData(prev => ({ ...prev, [paymentId]: { amount: '', date: new Date().toISOString().split('T')[0] } }));
            
            // Highlight the row for feedback
            setHighlightedPaymentId(paymentId);
            setTimeout(() => setHighlightedPaymentId(null), 2500);
        }
    };


    return (
        <Modal title={`حقوق و دستمزد: ${employee.name}`} onClose={onClose} size="xl">
            <div className="grid grid-cols-2">
                <div className="card">
                    <h4>محاسبه دوره جدید</h4>
                    {newPeriod ? (
                        <>
                            <p>دوره: {formatDate(newPeriod.startDate)} تا {formatDate(newPeriod.endDate)}</p>
                            <p>تعداد روزهای کاری/ساعات: {newPeriod.logs.length}</p>
                            <p className="fw-bold mt-4">مبلغ قابل پرداخت: {formatCurrency(newPeriod.totalSalary)}</p>
                            <button className="btn btn-primary mt-4" onClick={handleFinalize}>نهایی کردن و افزودن به تاریخچه</button>
                        </>
                    ) : (
                        <p>هیچ کارکرد ثبت‌شده جدیدی از آخرین دوره حقوقی یافت نشد.</p>
                    )}
                </div>
                <div className="card">
                    <h4>تاریخچه پرداخت</h4>
                    {chartData.length > 0 && (
                        <div className="chart-container mb-4" style={{borderBottom: '1px solid var(--border-color)', paddingBottom: '16px'}}>
                             <GroupedBarChart 
                                data={chartData} 
                                seriesLabels={['حقوق کل', 'پرداختی']}
                                formatter={formatCurrency}
                            />
                        </div>
                    )}
                    {salaryPayments.length > 0 ? (
                        <div className="table-wrapper" style={{maxHeight: '400px'}}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>دوره</th>
                                        <th>مبلغ کل</th>
                                        <th>پرداختی</th>
                                        <th>مانده</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {salaryPayments.sort((a,b) => new Date(b.periodEndDate).getTime() - new Date(a.periodEndDate).getTime()).map(sp => {
                                        const remainder = sp.totalSalary - sp.paidAmount;
                                        return (
                                            <React.Fragment key={sp.id}>
                                                <tr className={highlightedPaymentId === sp.id ? 'tr-highlight' : ''}>
                                                    <td>{formatDate(sp.periodStartDate)} - {formatDate(sp.periodEndDate)}</td>
                                                    <td>{formatCurrency(sp.totalSalary)}</td>
                                                    <td>{formatCurrency(sp.paidAmount)}</td>
                                                    <td className={remainder > 0 ? 'text-danger' : 'text-success'}>{formatCurrency(remainder)}</td>
                                                </tr>
                                                {sp.installments && sp.installments.length > 0 && (
                                                    <tr>
                                                        <td colSpan={4} style={{padding: '8px 16px', backgroundColor: 'var(--background-color)'}}>
                                                            <div style={{fontWeight: '500', fontSize: '13px', marginBottom: '4px'}}>پرداخت‌های ثبت شده:</div>
                                                            <ul className="activity-list" style={{margin: 0}}>
                                                                {sp.installments.map((inst, index) => (
                                                                    <li key={index} style={{padding: '4px 0', borderBottomColor: 'var(--border-color)'}}>
                                                                        <span>قسط: {formatCurrency(inst.amount)}</span>
                                                                        <span className="date">{formatDate(inst.date)}</span>
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </td>
                                                    </tr>
                                                )}
                                                {remainder > 0 && (
                                                    <tr>
                                                        <td colSpan={4} style={{ padding: 0 }}>
                                                            <div className="installment-form-wrapper">
                                                                <div className="d-flex gap-2 align-items-center">
                                                                    <input type="text" inputMode="decimal" placeholder="مبلغ قسط" className="w-100" value={installmentData[sp.id]?.amount || ''} onChange={e => handleInstallmentChange(sp.id, 'amount', e.target.value)} />
                                                                    <div style={{flex: '1 1 50%'}}><ShamsiDatePicker value={installmentData[sp.id]?.date || new Date().toISOString().split('T')[0]} onChange={date => handleInstallmentChange(sp.id, 'date', date)} /></div>
                                                                    <button className="btn btn-sm btn-primary" onClick={() => handleAddInstallment(sp.id)}>ثبت قسط</button>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )}
                                            </React.Fragment>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : <p>تاریخچه‌ای برای نمایش وجود ندارد.</p>}
                </div>
            </div>
        </Modal>
    );
};