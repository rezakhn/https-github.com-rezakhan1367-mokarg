import React, { useState, useMemo } from 'react';
import { SalesOrder, Expense, SalaryPayment, Payment, Contact, InventoryItem, Purchase } from '../types';
import { formatDate, formatCurrency, exportToCsv } from '../utils/helpers';
import { KpiCard, LineChart, StatusBadge, Modal, DonutChart, ShamsiDatePicker } from '../components/common';

interface FinancialsViewProps {
    db: any;
    setModal: (modal: any) => void;
    onSaveExpense: (expense: Expense) => void;
    onDelete: (id: string, type: string) => void;
}

export const FinancialsView = ({db, setModal, onSaveExpense, onDelete}: FinancialsViewProps) => {
    const [activeTab, setActiveTab] = useState('pnl');
    const [showExpenseChart, setShowExpenseChart] = useState(false);
    
    // P&L State
    const [pnlReportData, setPnlReportData] = useState<any>(null);
    const [pnlDates, setPnlDates] = useState({
        start: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0]
    });
    
    // Price Trend State
    const [selectedItemId, setSelectedItemId] = useState('');

    // Customer Report State
    const [selectedCustomerId, setSelectedCustomerId] = useState('');
    const [customerReportData, setCustomerReportData] = useState<any>(null);
    const [customerDates, setCustomerDates] = useState({
         start: new Date(new Date().setFullYear(new Date().getFullYear() - 1)).toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0]
    });

    // Expense State
    const [expenseDates, setExpenseDates] = useState({
        start: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0],
        end: new Date().toISOString().split('T')[0]
    });

    const priceData = useMemo(() => {
        if (!selectedItemId) {
            return [];
        }
        const data: { x: string, y: number }[] = [];
        db.purchases.forEach((p: Purchase) => {
            p.items.forEach(item => {
                if (item.inventoryItemId === selectedItemId) {
                    data.push({ x: p.purchaseDate, y: item.cost });
                }
            });
        });
        return data.sort((a, b) => new Date(a.x).getTime() - new Date(b.x).getTime());
    }, [selectedItemId, db.purchases]);

    const filteredExpenses = useMemo(() => {
        const startDate = new Date(expenseDates.start);
        const endDate = new Date(expenseDates.end);
        endDate.setHours(23, 59, 59, 999); // Include the whole end day
        
        return db.expenses.filter((expense: Expense) => {
            const expenseDate = new Date(expense.date);
            return expenseDate >= startDate && expenseDate <= endDate;
        });
    }, [db.expenses, expenseDates]);
    
    const expenseChartData = useMemo(() => {
      const categories: { [key: string]: number } = {};
      const keywords: { [key: string]: string[] } = {
          'اجاره': ['اجاره'],
          'حقوق و دستمزد': ['حقوق', 'دستمزد', 'پاداش'],
          'قبوض': ['آب', 'برق', 'گاز', 'تلفن', 'اینترنت'],
          'حمل و نقل': ['پیک', 'اسنپ', 'کرایه', 'حمل'],
      };
      const othersCategory = 'متفرقه';

      filteredExpenses.forEach((exp: Expense) => {
          let foundCategory = false;
          for (const category in keywords) {
              if (keywords[category].some(k => exp.description.toLowerCase().includes(k))) {
                  categories[category] = (categories[category] || 0) + exp.amount;
                  foundCategory = true;
                  break;
              }
          }
          if (!foundCategory) {
              categories[othersCategory] = (categories[othersCategory] || 0) + exp.amount;
          }
      });

      return Object.entries(categories)
          .filter(([, value]) => value > 0)
          .map(([label, value]) => ({ label, value }));
    }, [filteredExpenses]);
    
    const handleGeneratePnlReport = () => {
        const startDate = new Date(pnlDates.start);
        const endDate = new Date(pnlDates.end);
        endDate.setHours(23, 59, 59, 999);
        
        const fulfilledOrders = db.salesOrders.filter((o: SalesOrder) => {
            const orderDate = new Date(o.orderDate);
            return o.fulfillmentStatus === 'fulfilled' && orderDate >= startDate && orderDate <= endDate;
        });
        
        const revenue = fulfilledOrders.reduce((total: number, order: SalesOrder) => 
            total + order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0), 0);
            
        const cogs = fulfilledOrders.reduce((total: number, order: SalesOrder) => total + order.costOfGoodsSold, 0);
        
        const grossProfit = revenue - cogs;
        
        const expenses = db.expenses.filter((e: Expense) => {
            const expenseDate = new Date(e.date);
            return expenseDate >= startDate && expenseDate <= endDate;
        }).reduce((total: number, e: Expense) => total + e.amount, 0);

        let totalSalariesPaid = 0;
        db.salaryPayments.forEach((sp: SalaryPayment) => {
            (sp.installments || []).forEach((inst: { date: string, amount: number }) => {
                const instDate = new Date(inst.date);
                if (instDate >= startDate && instDate <= endDate) {
                    totalSalariesPaid += inst.amount;
                }
            });
        });
        
        const totalOperatingExpenses = expenses + totalSalariesPaid;
        const netProfit = grossProfit - totalOperatingExpenses;
        
        setPnlReportData({
            revenue,
            cogs,
            grossProfit,
            expenses,
            totalSalariesPaid,
            totalOperatingExpenses,
            netProfit,
            period: `${formatDate(pnlDates.start)} تا ${formatDate(pnlDates.end)}`
        });
    };

    const handleGenerateCustomerReport = () => {
        if (!selectedCustomerId) return;
        const customer = db.contacts.find((c: Contact) => c.id === selectedCustomerId);
        if (!customer) return;

        const startDate = new Date(customerDates.start);
        const endDate = new Date(customerDates.end);
        endDate.setHours(23, 59, 59, 999);


        const orders = db.salesOrders.filter((o: SalesOrder) => {
            const orderDate = new Date(o.orderDate);
            return o.customerId === selectedCustomerId && orderDate >= startDate && orderDate <= endDate;
        });

        const totalValue = orders.reduce((sum: number, o: SalesOrder) => sum + o.items.reduce((s, i) => s + i.quantity * i.salePrice, 0), 0);
        const totalPaid = db.payments.filter((p: Payment) => orders.some(o => o.id === p.salesOrderId)).reduce((sum: number, p: Payment) => sum + p.amount, 0);

        setCustomerReportData({
            customer,
            orders,
            kpis: {
                totalOrders: orders.length,
                totalValue: totalValue,
                totalPaid: totalPaid,
                balance: totalValue - totalPaid,
            },
            period: `${formatDate(customerDates.start)} تا ${formatDate(customerDates.end)}`
        });
    };

    const handlePnlExport = () => {
        if (!pnlReportData) return;
        const data = [
            { "شرح": "درآمد فروش", "مبلغ": pnlReportData.revenue },
            { "شرح": "بهای تمام شده کالای فروش رفته (COGS)", "مبلغ": pnlReportData.cogs },
            { "شرح": "سود ناخالص", "مبلغ": pnlReportData.grossProfit },
            { "شرح": "هزینه‌های عمومی", "مبلغ": pnlReportData.expenses },
            { "شرح": "حقوق پرداخت شده", "مبلغ": pnlReportData.totalSalariesPaid },
            { "شرح": "جمع هزینه‌های عملیاتی", "مبلغ": pnlReportData.totalOperatingExpenses },
            { "شرح": "سود خالص", "مبلغ": pnlReportData.netProfit },
        ];
        exportToCsv(`pnl-report-${pnlDates.start}-to-${pnlDates.end}.csv`, data);
    };

    const handleCustomerReportExport = () => {
        if (!customerReportData) return;
        
        const paymentsByOrderId = db.payments.reduce((acc: {[key: string]: number}, p: Payment) => {
            if (!acc[p.salesOrderId]) acc[p.salesOrderId] = 0;
            acc[p.salesOrderId] += p.amount;
            return acc;
        }, {});

        const rows = customerReportData.orders.map((order: SalesOrder) => {
            const orderTotal = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);
            const paidAmount = paymentsByOrderId[order.id] || 0;
            const balance = orderTotal - paidAmount;
            return {
                "شماره سفارش": order.id.slice(-6),
                "تاریخ": formatDate(order.orderDate),
                "مبلغ کل": orderTotal,
                "مبلغ پرداختی": paidAmount,
                "مانده": balance,
                "وضعیت پرداخت": order.paymentStatus,
                "وضعیت آماده سازی": order.fulfillmentStatus
            };
        });

        exportToCsv(`customer-report-${customerReportData.customer.name}-${customerDates.start}-to-${customerDates.end}.csv`, rows);
    };

    const handlePriceTrendExport = () => {
        if (!selectedItemId || priceData.length === 0) return;

        const selectedItem = db.inventoryItems.find((i: InventoryItem) => i.id === selectedItemId);
        const itemName = selectedItem?.name || 'item';
        const filename = `price-trend-${itemName.replace(/\s+/g, '-')}.csv`;

        const rows = priceData.map(point => ({
            "تاریخ": formatDate(point.x),
            "قیمت": point.y
        }));

        exportToCsv(filename, rows);
    };

    return (
        <>
             <div className="tabs">
                <button className={`tab-button ${activeTab === 'pnl' ? 'active' : ''}`} onClick={() => setActiveTab('pnl')}>سود و زیان</button>
                <button className={`tab-button ${activeTab === 'price_trend' ? 'active' : ''}`} onClick={() => setActiveTab('price_trend')}>روند قیمت خرید</button>
                <button className={`tab-button ${activeTab === 'customer_report' ? 'active' : ''}`} onClick={() => setActiveTab('customer_report')}>گزارش مشتری</button>
                <button className={`tab-button ${activeTab === 'expenses' ? 'active' : ''}`} onClick={() => setActiveTab('expenses')}>هزینه‌ها</button>
            </div>
            
            {activeTab === 'pnl' && (
                <div className="card">
                    <div className="d-flex justify-content-between align-items-center">
                        <h3>صورت سود و زیان (P&L)</h3>
                        {pnlReportData && <button className="btn btn-secondary" onClick={handlePnlExport}><span className="icon">download</span> صدور CSV</button>}
                    </div>
                    <div className="grid grid-cols-3 align-items-end" style={{gap: "16px", marginBottom: "24px"}}>
                        <div className="form-group">
                            <label>از تاریخ</label>
                            <ShamsiDatePicker value={pnlDates.start} onChange={date => setPnlDates({...pnlDates, start: date})} />
                        </div>
                        <div className="form-group">
                            <label>تا تاریخ</label>
                            <ShamsiDatePicker value={pnlDates.end} onChange={date => setPnlDates({...pnlDates, end: date})} />
                        </div>
                        <div className="form-group">
                            <button className="btn btn-primary w-100" onClick={handleGeneratePnlReport}>تولید گزارش</button>
                        </div>
                    </div>
                    
                    {pnlReportData && (
                        <div className="pnl-report">
                            <h4>گزارش برای دوره: {pnlReportData.period}</h4>
                            <div className="table-wrapper">
                                <table>
                                    <tbody>
                                        <tr className="is-clickable" onClick={() => setModal({ type: 'pnlDrillDown', data: { type: 'revenue', startDate: pnlDates.start, endDate: pnlDates.end } })}>
                                            <td>درآمد فروش <span className="icon" style={{fontSize: '16px'}}>launch</span></td>
                                            <td style={{textAlign: "left"}}>{formatCurrency(pnlReportData.revenue)}</td>
                                        </tr>
                                        <tr className="is-clickable" onClick={() => setModal({ type: 'pnlDrillDown', data: { type: 'cogs', startDate: pnlDates.start, endDate: pnlDates.end } })}>
                                            <td>بهای تمام شده کالای فروش رفته (COGS) <span className="icon" style={{fontSize: '16px'}}>launch</span></td>
                                            <td style={{textAlign: "left"}} className="text-danger">({formatCurrency(pnlReportData.cogs)})</td>
                                        </tr>
                                        <tr className="fw-bold" style={{borderTop: '1px solid var(--border-color)'}}><td>سود ناخالص</td><td style={{textAlign: "left"}}>{formatCurrency(pnlReportData.grossProfit)}</td></tr>
                                        <tr><td colSpan={2} style={{paddingTop: '24px', paddingBottom: '4px', fontWeight: '500', color: 'var(--text-light-color)'}}>هزینه‌های عملیاتی:</td></tr>
                                        <tr className="is-clickable" onClick={() => setModal({ type: 'pnlDrillDown', data: { type: 'expenses', startDate: pnlDates.start, endDate: pnlDates.end } })}>
                                            <td style={{paddingLeft: '32px'}}>هزینه‌های عمومی <span className="icon" style={{fontSize: '16px'}}>launch</span></td>
                                            <td style={{textAlign: "left"}} className="text-danger">({formatCurrency(pnlReportData.expenses)})</td>
                                        </tr>
                                        <tr className="is-clickable" onClick={() => setModal({ type: 'pnlDrillDown', data: { type: 'salaries', startDate: pnlDates.start, endDate: pnlDates.end } })}>
                                            <td style={{paddingLeft: '32px'}}>حقوق پرداخت شده <span className="icon" style={{fontSize: '16px'}}>launch</span></td>
                                            <td style={{textAlign: "left"}} className="text-danger">({formatCurrency(pnlReportData.totalSalariesPaid)})</td>
                                        </tr>
                                        <tr className="fw-bold" style={{borderTop: '2px solid var(--border-color)'}}><td>سود خالص</td><td style={{textAlign: "left"}} className={pnlReportData.netProfit >= 0 ? 'text-success' : 'text-danger'}>{formatCurrency(pnlReportData.netProfit)}</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}
            
            {activeTab === 'price_trend' && (
                <div className="card">
                    <div className="d-flex justify-content-between align-items-center">
                        <h3>نمودار روند قیمت خرید</h3>
                        {selectedItemId && priceData.length > 0 && (
                            <button className="btn btn-secondary" onClick={handlePriceTrendExport}>
                                <span className="icon">download</span> صدور CSV
                            </button>
                        )}
                    </div>
                    <div className="form-group" style={{maxWidth: '400px'}}>
                        <label>انتخاب ماده اولیه</label>
                        <select value={selectedItemId} onChange={e => setSelectedItemId(e.target.value)}>
                            <option value="">یک کالا را انتخاب کنید</option>
                            {db.inventoryItems.filter((i: InventoryItem) => i.type === 'raw').map((item: InventoryItem) => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                    </div>
                    <LineChart data={priceData} label={db.inventoryItems.find((i: InventoryItem) => i.id === selectedItemId)?.name || ''} />
                </div>
            )}

            {activeTab === 'customer_report' && (
                 <div className="card">
                    <h3>گزارش مشتری</h3>
                    <div className="grid grid-cols-4 align-items-end" style={{gap: "16px", marginBottom: "24px"}}>
                       <div className="form-group">
                          <label>مشتری</label>
                          <select value={selectedCustomerId} onChange={e => setSelectedCustomerId(e.target.value)}>
                              <option value="">انتخاب مشتری</option>
                              {db.contacts.filter((c: Contact) => c.type === 'customer').map((c: Contact) => (
                                  <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                          </select>
                      </div>
                      <div className="form-group">
                          <label>از تاریخ</label>
                          <ShamsiDatePicker value={customerDates.start} onChange={date => setCustomerDates({...customerDates, start: date})} />
                      </div>
                      <div className="form-group">
                          <label>تا تاریخ</label>
                          <ShamsiDatePicker value={customerDates.end} onChange={date => setCustomerDates({...customerDates, end: date})} />
                      </div>
                      <div className="form-group">
                        <button className="btn btn-primary w-100" onClick={handleGenerateCustomerReport}>تولید گزارش</button>
                      </div>
                    </div>
                    {customerReportData && (
                        <div className="card" style={{marginTop: '24px', backgroundColor: 'var(--background-color)'}}>
                            <div className="d-flex justify-content-between align-items-center mb-4">
                                <h4>گزارش برای {customerReportData.customer.name} ({customerReportData.period})</h4>
                                <button className="btn btn-secondary" onClick={handleCustomerReportExport}>
                                    <span className="icon">download</span> صدور CSV
                                </button>
                            </div>
                            <div className="grid grid-cols-4">
                                <KpiCard label="تعداد سفارشات" value={customerReportData.kpis.totalOrders} icon="receipt_long"/>
                                <KpiCard label="حجم کل فروش" value={formatCurrency(customerReportData.kpis.totalValue)} icon="payments"/>
                                <KpiCard label="جمع پرداختی" value={formatCurrency(customerReportData.kpis.totalPaid)} icon="check_circle"/>
                                <KpiCard label="مانده حساب" value={formatCurrency(customerReportData.kpis.balance)} icon="account_balance_wallet"/>
                            </div>
                            <div className="table-wrapper mt-4">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>شماره سفارش</th>
                                            <th>تاریخ</th>
                                            <th>مبلغ کل</th>
                                            <th>وضعیت پرداخت</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customerReportData.orders.map((order: SalesOrder) => {
                                            const total = order.items.reduce((sum, item) => sum + item.quantity * item.salePrice, 0);
                                            return (
                                            <tr key={order.id}>
                                                <td>{order.id.slice(-6)}</td>
                                                <td>{formatDate(order.orderDate)}</td>
                                                <td>{formatCurrency(total)}</td>
                                                <td><StatusBadge type={order.paymentStatus} /></td>
                                            </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                 </div>
            )}

            {activeTab === 'expenses' && (
                 db.expenses.length === 0 ? (
                    <div className="empty-state">
                        <span className="icon">receipt_long</span>
                        <h3>هنوز هزینه‌ای ثبت نشده است</h3>
                        <p>هزینه‌های عملیاتی مانند اجاره، قبوض و... را برای محاسبه دقیق سود و زیان ثبت کنید.</p>
                        <button className="btn btn-primary" onClick={() => setModal({ type: 'expenseForm', data: null })}>
                            <span className="icon">add</span> ثبت اولین هزینه
                        </button>
                    </div>
                 ) : (
                 <div className="card">
                    <div className="d-flex justify-content-between align-items-center mb-4">
                        <h3>لیست هزینه‌ها</h3>
                        <div className="d-flex gap-2">
                             <button className="btn btn-secondary" onClick={() => setShowExpenseChart(true)}>
                                <span className="icon">pie_chart</span> نمایش نمودار
                            </button>
                             <button className="btn btn-primary" onClick={() => setModal({type: 'expenseForm', data: null})}>
                                <span className="icon">add</span> ثبت هزینه جدید
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-4" style={{borderBottom: '1px solid var(--border-color)', marginBottom: '16px', paddingBottom: '16px'}}>
                        <div className="form-group">
                            <label>از تاریخ</label>
                            <ShamsiDatePicker value={expenseDates.start} onChange={date => setExpenseDates({...expenseDates, start: date})} />
                        </div>
                        <div className="form-group">
                            <label>تا تاریخ</label>
                            <ShamsiDatePicker value={expenseDates.end} onChange={date => setExpenseDates({...expenseDates, end: date})} />
                        </div>
                    </div>
                     <div className="table-wrapper">
                        <table>
                            <thead>
                                <tr>
                                    <th>شرح</th>
                                    <th>مبلغ</th>
                                    <th>تاریخ</th>
                                    <th>عملیات</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredExpenses.length > 0 ? (
                                    filteredExpenses.map((expense: Expense) => (
                                        <tr key={expense.id}>
                                            <td>{expense.description}</td>
                                            <td>{formatCurrency(expense.amount)}</td>
                                            <td>{formatDate(expense.date)}</td>
                                            <td>
                                                 <button className="btn btn-sm" title="ویرایش" onClick={() => setModal({type: 'expenseForm', data: expense})}><span className="icon">edit</span></button>
                                                 <button className="btn btn-sm btn-danger" title="حذف" onClick={() => setModal({type: 'confirmDelete', data: {item: expense, collection: 'expenses'}})}><span className="icon">delete</span></button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr className="table-empty-row">
                                        <td colSpan={4}>هیچ هزینه‌ای در این بازه زمانی یافت نشد.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                     </div>
                 </div>
                 )
            )}
            {showExpenseChart && (
                <Modal title={`نمودار هزینه‌ها (${formatDate(expenseDates.start)} تا ${formatDate(expenseDates.end)})`} onClose={() => setShowExpenseChart(false)} size="lg">
                    <DonutChart data={expenseChartData} />
                </Modal>
            )}
        </>
    );
};